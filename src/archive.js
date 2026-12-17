export const recovery = '/srv/recovery'
export const fullBackup = 'backups/portal-0900.tar.gz'
export const partialBackup = 'backups/portal-0930.tar.gz'
export const orderFile = 'dist/assets/orders.js'
const manifest = recovery + '/SHA256SUMS'
const restore = recovery + '/restore'
const truncated = 'export const page = "ord'
const truncatedHash = 'ea375212482116d2e81b0d40d8a16eb4a5a21da04b3912586f5ce9cd81e16978'

// 模拟终端同步返回结果。样例按 UTF-8 加末尾换行预计算，测试用 Node.js 复核。
const release = {
  'dist/.release': ['v2', '81db67b6a5702b9b68f0016f061c409bf3fb16d062fc854d1b424bb4e9c28c56'],
  'dist/index.html': ['<main id="portal"></main>\n<script type="module" src="/assets/app.js"></script>',
    'fcee6ace0b3e214c9bb7c87bc0ad024e6746bea43365d8f29d4e73c52279608f'],
  'dist/assets/app.js': ['export const orders = () => import("./orders.js")',
    'aba10288785af04d510b3a5116b1ec52d0bc07f257a1f50e67defb9b93e6235f'],
  [orderFile]: ['export const page = "orders"', '67fda75ee3f9d37a69e733b645574bac32b48ebaa39fabbc9a2d7fb6d240d8f9']
}
const names = Object.keys(release)
const full = recovery + '/' + fullBackup
const partial = recovery + '/' + partialBackup
export const recoveryFiles = {
  [manifest]: names.map(name => release[name][1] + '  ' + name).join('\n'),
  [full]: '[模拟 gzip 归档，请用 tar -tzf 查看成员]',
  [partial]: '[模拟 gzip 归档，请用 tar -tzf 查看成员]'
}
for (const name of names) {
  recoveryFiles[recovery + '/' + name] = release[name][0]
  recoveryFiles[restore + '/' + name] = release[name][0]
}

export const shaHint = 'sha256sum 计算 SHA-256（Secure Hash Algorithm，安全散列算法）的摘要。-c 是 check（按清单校验）。'
const tar = 'tar 取自 tape archiver（归档工具）。-z 使用 gzip 压缩或解压，-f 是 file（归档文件名）。'
export const createHint = tar + '-c 是 create（创建），归档文件名后写要备份的目录。'
export const listHint = tar + '-t 是 list（列出成员），只查看包内路径。'
export const extractHint = tar + '-x 是 extract（提取），大写 -C 是 change directory（切换目录），指定解包位置。'
export const archiveCommands = [
  ['sha256sum', shaHint, 'sha256sum ' + orderFile],
  ['sha256sum', shaHint, 'sha256sum -c SHA256SUMS'],
  ['tar', createHint, 'tar -czf ' + fullBackup + ' dist'],
  ['tar', listHint, 'tar -tzf ' + fullBackup],
  ['tar', extractHint, 'tar -xzf ' + fullBackup + ' -C restore'],
  ['curl', '用 -I（--head）发送 HEAD 请求，核对隔离站的订单脚本', 'curl -I http://restore.test/assets/orders.js']
]

export function archiveState(id, done) {
  return {
    id,
    damaged: id === 'checksum' && !done.has('repair'),
    missing: id === 'restore' || id === 'recovery',
    created: id === 'restore' || id === 'recovery' || done.has('archive'),
    extracted: done.has('extract'),
    switched: done.has('repair') && id === 'recovery'
  }
}

export function archiveVisible(path, state) {
  if (!state) return false
  if (path === full) return state.created
  if (path === partial) return state.id === 'recovery'
  if (path.startsWith(restore + '/')) return state.extracted
  if (path === recovery + '/' + orderFile) return !state.missing
  return true
}

export function archiveText(path, state) {
  if (path === recovery + '/' + orderFile && state.damaged) return truncated
  return recoveryFiles[path]
}

function digest(root, name, state) {
  const path = root + '/' + name
  if (!archiveVisible(path, state)) return null
  return archiveText(path, state) === truncated ? truncatedHash : release[name][1]
}

function checksum(args, state, resolve) {
  if (args.length === 1) {
    const path = resolve(args[0])
    for (const root of [recovery, restore]) {
      const name = names.find(name => root + '/' + name === path)
      if (!name) continue
      const hash = digest(root, name, state)
      return { path, hash, text: hash + '  ' + args[0] }
    }
    throw new Error('请指定 dist 或 restore/dist 中的发布文件。')
  }
  if (args.length !== 2 || !['-c', '--check'].includes(args[0]) || resolve(args[1]) !== manifest) {
    throw new Error('用法示例  sha256sum -c SHA256SUMS')
  }
  const root = resolve('.')
  if (![recovery, restore].includes(root)) throw new Error('请先切到包含 dist 的目录，清单里的路径相对于当前目录。')
  const failed = []
  const lines = names.map(name => {
    const hash = digest(root, name, state)
    if (hash === release[name][1]) return name + ': OK'
    failed.push(name)
    return name + (hash ? ': FAILED' : ': FAILED open or read')
  })
  return { path: manifest, failed, exitCode: failed.length ? 1 : 0, text: lines.join('\n') }
}

function archive(args, state, resolve, requireStep) {
  const [flags, file, operand, dest] = args
  if (!file || !/^-(?:[ctx]z|z[ctx])f$/.test(flags)) {
    throw new Error('请用 tar -czf 创建、-tzf 列出或 -xzf 提取 gzip 归档，-f 后紧跟文件名。')
  }
  if (flags.includes('c')) {
    if (args.length !== 3 || resolve('.') !== recovery || !/^dist\/?$/.test(operand) ||
        file.replace(/^\.\//, '') !== fullBackup) {
      throw new Error('请在 ' + recovery + ' 下把 dist 归档到 ' + fullBackup + '，避免覆盖其他文件。')
    }
    requireStep('archive')
    return { action: 'archive', path: full }
  }
  const path = resolve(file)
  if (path !== full && path !== partial) throw new Error('请指定 backups 中的模拟归档。')
  if (flags.includes('t') && args.length === 2) {
    const members = ['dist/', 'dist/assets/', ...names.filter(name => path === full || name !== orderFile)]
    return { path, action: 'list', pipeline: ['tar -t'], text: members.join('\n') }
  }
  if (!flags.includes('x') || args.length !== 4 || operand !== '-C' || resolve(dest) !== restore) {
    throw new Error('请用 tar -xzf 归档文件 -C restore，只能解包到隔离目录。')
  }
  if (path !== full) throw new Error('这份归档缺少订单脚本。请核对清单后选择完整的备份。')
  requireStep('extract')
  return { action: 'extract', path, dest: restore }
}

function request(args, state) {
  const match = /^(?:http:\/\/)?(portal|restore)\.test(\/assets\/orders\.js|\/orders\/42|\/)$/.exec(args[1])
  if (args.length !== 2 || !['-I', '--head'].includes(args[0]) || !match) {
    throw new Error('请对 portal.test 或 restore.test 的 /、/orders/42 或 /assets/orders.js 发送 HEAD 请求。')
  }
  const [, site, uri] = match
  const restored = site === 'restore' || state.switched
  const script = uri === '/assets/orders.js'
  const found = restored ? state.extracted : !script || !state.missing
  const status = found ? 200 : 404
  const type = found && script ? 'application/javascript' : 'text/html'
  return { site, uri, status, restored, type, text: 'HTTP/1.1 ' + (found ? '200 OK' : '404 Not Found') +
    '\nContent-Type: ' + type + '\nX-Site: ' + site + (found ? '\nX-Release: v2' : '') }
}

export function runArchive(cmd, args, state, resolve, requireStep) {
  if (!state) throw new Error('请在备份与恢复阶段使用归档或校验命令。')
  if (cmd === 'sha256sum') return checksum(args, state, resolve)
  if (cmd === 'tar') return archive(args, state, resolve, requireStep)
  return request(args, state)
}
