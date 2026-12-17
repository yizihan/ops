import { build } from './files.js'

export const operationCommands = [
  ['ss', 'socket statistics。-l（listening）监听，-t（TCP）传输控制协议，-n（numeric）数字地址和端口，-p（processes）进程', 'ss -ltnp'],
  ['systemctl', 'system control，管理 systemd 服务。status 查看状态，start 启动服务', 'systemctl status orders-api'],
  ['systemctl', 'system control，start 启动本章的订单服务', 'systemctl start orders-api'],
  ['df', 'disk free，查看文件系统余量。-h（human-readable）用易读单位，-i（inodes）查看索引节点', 'df -h .'],
  ['df', 'disk free，-i（inodes）检查可用索引节点数', 'df -i .'],
  ['du', 'disk usage，查看目录占用。-h（human-readable）用易读单位，-d（depth）指定深度，-s（summarize）只看合计', 'du -h -d 1 .'],
  ['npm', '可用 Node package manager 助记。run 运行 package.json 中的脚本，clean:cache 是项目自定义的清理脚本', 'npm run clean:cache'],
  ['npm', '可用 Node package manager 助记。run build 执行项目定义的构建脚本', 'npm run build']
]

export function sockets(args, running, previewPid = 2178) {
  const flags = args.join('').replaceAll('-', '')
  if (!args.every(arg => /^-[ltnp]+$/.test(arg)) || ![...'ltnp'].every(flag => flags.includes(flag))) {
    throw new Error('本练习用 ss -ltnp 同时查看监听地址、TCP 端口和进程。')
  }
  const rows = [
    'State  Recv-Q Send-Q Local Address:Port Peer Address:Port Process',
    'LISTEN 0      511          0.0.0.0:80        0.0.0.0:*    users:(("nginx",pid=42,fd=6))'
  ]
  if (previewPid) rows.push('LISTEN 0      511        127.0.0.1:5173      0.0.0.0:*    users:(("node",pid=' + previewPid + ',fd=19))')
  if (running) rows.push('LISTEN 0      511        127.0.0.1:3100      0.0.0.0:*    users:(("node",pid=8432,fd=21))')
  return { running, text: rows.join('\n') }
}

function service(args, lab, requireStep) {
  const [action, name] = args
  if (args.length !== 2 || !['orders-api', 'orders-api.service'].includes(name) ||
      !['status', 'start'].includes(action)) {
    throw new Error('本练习只支持 systemctl status orders-api 和 systemctl start orders-api。')
  }
  if (action === 'start') {
    requireStep('startApi')
    return { action }
  }
  const state = lab.running ? 'active (running)\n  Main PID: 8432 (node)' : 'inactive (dead)'
  return { action, running: lab.running, text: 'orders-api.service - Orders API (Node.js)\n' +
    '    Loaded: loaded (/etc/systemd/system/orders-api.service; enabled)\n    Active: ' + state }
}

function diskFree(args, lab, resolve) {
  if (args.length > 2 || !['-h', '-i'].includes(args[0])) throw new Error('用法示例  df -h . 或 df -i .')
  const path = args.length === 2 ? resolve(args[1]) : null
  const project = !path || path === '/srv/build' || path.startsWith('/srv/build/')
  const inodes = args[0] === '-i'
  const rows = [inodes ? 'Filesystem     Inodes  IUsed   IFree IUse% Mounted on'
    : 'Filesystem     Size  Used Avail Use% Mounted on']
  if (!path || !project) rows.push(inodes ? '/dev/vda1     2097152 262144 1835008   13% /' : '/dev/vda1       32G   12G   20G  38% /')
  if (project) {
    if (inodes) rows.push(lab.cleaned ? '/dev/vdb1     1048576 131071  917505   13% /srv/build'
      : '/dev/vdb1     1048576 131072  917504   13% /srv/build')
    else rows.push(lab.cleaned ? '/dev/vdb1       16G   10G    6G  63% /srv/build'
      : '/dev/vdb1       16G   16G     0 100% /srv/build')
  }
  return { path, project, inodes, cleaned: lab.cleaned, text: rows.join('\n') }
}

function diskUsage(args, lab, resolve) {
  const usage = () => { throw new Error('用法示例  du -h -d 1 . 或 du -sh .cache') }
  const flags = []
  while (args[0]?.startsWith('-')) {
    const option = args.shift()
    if (option === '--max-depth=1') flags.push('d')
    else if (/^-[hs]+$/.test(option)) flags.push(...option.slice(1))
    else if (/^-h?d1?$/.test(option)) {
      if (!option.endsWith('1') && args.shift() !== '1') usage()
      if (option.includes('h')) flags.push('h')
      flags.push('d')
    } else usage()
  }
  const summary = flags.includes('s')
  if (!flags.includes('h') || summary === flags.includes('d') || args.length > 1) usage()
  const path = resolve(args[0] ?? '.')
  // 教学快照只记录子目录的汇总大小，样例文件本身不占用这些空间。
  const sizes = {
    [build + '/src']: '48M', [build + '/node_modules']: '1.3G',
    [build + '/dist']: '160M', [build + '/.cache']: lab.cleaned ? '4.0K' : '6.0G'
  }
  if (path !== build && !Object.hasOwn(sizes, path)) usage()
  const rows = []
  if (!summary && path === build) {
    for (const [dir, size] of Object.entries(sizes)) rows.push(size + '\t' + dir)
  }
  const total = path === build ? (lab.cleaned ? '1.5G' : '7.5G') : sizes[path]
  rows.push(total + '\t' + path)
  return { path, summary, text: rows.join('\n') }
}

export function runOperation(cmd, args, lab, resolve, requireStep) {
  if (cmd === 'ss') return sockets(args, lab.running)
  if (cmd === 'systemctl') return service(args, lab, requireStep)
  if (cmd === 'df') return diskFree(args, lab, resolve)
  if (cmd === 'du') return diskUsage(args, lab, resolve)
  if (cmd === 'npm') {
    if (resolve('.') !== build) throw new Error('请先用 cd ' + build + ' 进入构建目录。')
    const [run, script] = args
    if (args.length !== 2 || run !== 'run' || !['clean:cache', 'build'].includes(script)) {
      throw new Error('本项目只模拟 npm run clean:cache 和 npm run build。')
    }
    if (script === 'clean:cache') {
      requireStep('clearCache')
      return { script, text: '> clean:cache\n> rimraf .cache/webpack.pack' }
    }
    if (!lab.cleaned) throw new Error('ENOSPC: no space left on device, write')
    return { script, text: '> build\n> webpack --mode production\nwebpack compiled successfully' }
  }
}
