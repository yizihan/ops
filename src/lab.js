import { checks, checkScript, config, current, deliveryConfigs, dockerfile, files, imageLines, portalError, proxy, root, style, tlsConfig } from './files.js'
import { networkCommands, runNetwork } from './network.js'
import { accessCommands, accessState, policyText, runAccess } from './access.js'
import { deliveryCommands, runDelivery } from './delivery.js'
import { containerHeaders, dockerCommands, dockerState, runDocker } from './docker.js'
import { operationCommands, runOperation } from './operations.js'
import { resourceCommands, resourceState, runResource } from './resources.js'
import { runSystemd, systemdCommands, systemdState } from './systemd.js'
import { archiveCommands, archiveState, archiveText, recoveryFiles, runArchive } from './archive.js'
import { snapshot } from './practice.js'
import { releaseCommands, releaseHeaders, releaseState, runRelease } from './release.js'

export const labCommands = [
  ['curl', '可记作 Client for URLs。大写 -I 对应 --head，发出 HTTP HEAD 请求，只取响应头。按当前场景选择地址。', 'curl -I http://portal.test/orders/42'],
  ...accessCommands,
  ...deliveryCommands,
  ['diff', 'difference，比较文件差异。-u（unified）用统一格式显示改动', 'diff -u portal.conf portal.conf.new'],
  ['cp', 'copy，复制文件。先写源文件，再写目标文件', 'cp portal.conf.new portal.conf'],
  ['nginx', '-t（test，测试）检查配置，不执行重载', 'nginx -t'],
  ['nginx', '-s（signal，信号）向主进程发送信号。reload 表示重新加载配置', 'nginx -s reload'],
  ['chmod', 'change mode，修改权限模式。g（group，所属组）+（增加）r（read，读权限），本题也支持 640', 'chmod g+r theme.css'],
  ...operationCommands,
  ...systemdCommands,
  ...archiveCommands,
  ...resourceCommands,
  ...releaseCommands,
  ...dockerCommands,
  ...networkCommands
]

// 从已通过的任务重建场景，刷新、切章和重置无需额外保存文件副本。
export function labFor(lesson, step, previous, requests, host) {
  const done = new Set(lesson.tasks.slice(0, step).map(task => task.action))
  const permissions = lesson.id === 'permissions'
  const tls = lesson.id === 'tls'
  const delivery = Object.hasOwn(deliveryConfigs, lesson.id) ? lesson.id : null
  const configured = !delivery && !['files', 'logs', 'routing'].includes(lesson.id)
  return {
    delivery,
    access: accessState(lesson, step, done, host),
    systemd: lesson.systemd ? systemdState(lesson.id, done) : null,
    archive: lesson.archive ? archiveState(lesson.id, done) : null,
    practice: lesson.practice ? { ...lesson.practice, done } : null,
    resource: resourceState(lesson.id, done.has('benchmark')),
    dns: lesson.id === 'dns',
    refreshed: done.has('expireDns'),
    tls,
    ...releaseState(lesson, step, previous),
    docker: dockerState(lesson, step, done, requests),
    next: lesson.tasks[step]?.action,
    edited: configured || done.has('copy'),
    tested: done.has('test'),
    loaded: (configured && !tls) || done.has('reload'),
    readable: !permissions || done.has('grant'),
    apiIncident: lesson.id === 'services',
    running: lesson.id !== 'services' || done.has('startApi'),
    cleaned: ['cpu', 'memory'].includes(lesson.id) || done.has('clearCache')
  }
}

export function readText(path, lab) {
  if (lab.practice && Object.hasOwn(lab.practice.files, path)) return snapshot(lab.practice.files[path], lab.practice.done)
  if (lab.archive && Object.hasOwn(recoveryFiles, path)) return archiveText(path, lab.archive)
  if (lab.access) {
    const text = policyText(path, lab.access)
    if (text !== undefined) return text
  }
  if (lab.tls && path === config) return tlsConfig
  if (lab.delivery && (path === config || path === config + '.new')) {
    return deliveryConfigs[lab.delivery][lab.edited || path !== config ? 1 : 0]
  }
  if (path === proxy && lab.docker?.edited) return files[proxy + '.new']
  if (path === dockerfile && lab.docker?.building) return imageLines.slice(0, lab.docker.written).join('\n')
  if (path === current) return 'releases/' + (lab.version ?? 'v1')
  if (path === checkScript && lab.writing) return checks.slice(0, lab.written).join('\n')
  if (path === config && lab.publishing) return files[config + '.new'].replace(root, current)
  if (path === portalError && lab.apiIncident) {
    return files[path] + '\n2026/12/14 11:23:51 [error] 42#42: connect() failed (111: Connection refused) while connecting to upstream, request: "HEAD /api/health HTTP/1.1", upstream: "http://127.0.0.1:3100/api/health"'
  }
  return files[path === config && lab.edited ? config + '.new' : path]
}

function compare(before, after, name) {
  if (before === after) return ''
  const lines = before.split('\n')
  const updated = after.split('\n')
  const i = lines.findIndex((line, pos) => line !== updated[pos])
  const start = Math.max(0, i - 3)
  const end = Math.min(lines.length, i + 4)
  const range = (start + 1) + ',' + (end - start)
  return ['--- ' + name, '+++ ' + name + '.new', '@@ -' + range + ' +' + range + ' @@',
    ...lines.slice(start, i).map(line => ' ' + line), '-' + lines[i], '+' + updated[i],
    ...lines.slice(i + 1, end).map(line => ' ' + line)].join('\n')
}

function headers(url, lab) {
  if (lab.docker) {
    const response = containerHeaders(url, lab.docker)
    if (response) return response
    if (!lab.docker.building) throw new Error('本章请使用模拟地址 http://127.0.0.1:8080，未发送实际请求。')
  }
  const match = /^(?:http:\/\/)?portal\.test(\/[^?#]*)?(?:[?#].*)?$/.exec(url)
  if (!match) throw new Error('这里只模拟 http://portal.test，未发送网络请求。')
  const uri = match[1] || '/'
  if (lab.publishing && !uri.startsWith('/api/')) return releaseHeaders(uri, lab.version)
  if (uri === '/api/health') {
    return lab.running === false
      ? { uri, status: 502, text: 'HTTP/1.1 502 Bad Gateway\nServer: nginx\nContent-Type: text/html' }
      : { uri, status: 200, text: 'HTTP/1.1 200 OK\nServer: nginx\nContent-Type: application/json' }
  }
  const file = root + (uri === '/' ? '/index.html' : uri)
  const missing = !Object.hasOwn(files, file)
  const status = file === style && lab.readable === false ? 403
    : missing && (!lab.loaded || uri.startsWith('/assets/') || uri.startsWith('/api/')) ? 404 : 200
  const type = status === 200 && file === style ? 'text/css' : 'text/html'
  const reason = { 200: 'OK', 403: 'Forbidden', 404: 'Not Found' }
  return { uri, status, text: 'HTTP/1.1 ' + status + ' ' + reason[status] + '\nServer: nginx\nContent-Type: ' + type }
}

export function runLab(cmd, args, lab, resolve, input) {
  if (lab.access || (!['curl', 'dig'].includes(cmd) && accessCommands.some(([name]) => name === cmd))) {
    return runAccess(cmd, args, lab.access)
  }
  const usage = () => {
    if (lab.docker?.compose && cmd === 'diff') throw new Error('用法示例  diff -u nginx/default.conf nginx/default.conf.new')
    if (lab.docker?.compose && cmd === 'cp') throw new Error('用法示例  cp nginx/default.conf.new nginx/default.conf')
    throw new Error('用法示例  ' + labCommands.find(([name]) => name === cmd)[2])
  }
  function requireStep(action) {
    if (lab.next !== action) throw new Error('请在对应任务中执行这项修改。模拟环境保持原状。')
  }
  if (cmd === 'tar' || cmd === 'sha256sum' || (cmd === 'curl' && lab.archive)) {
    return runArchive(cmd, args, lab.archive, resolve, requireStep)
  }
  if (cmd === 'journalctl' || (lab.systemd && ['systemctl', 'ss', 'curl'].includes(cmd))) {
    return runSystemd(cmd, args, lab.systemd, requireStep)
  }
  if (cmd === 'curl' ? lab.dns || lab.tls : networkCommands.some(([name]) => name === cmd)) {
    return runNetwork(cmd, args, lab, resolve, input, requireStep)
  }
  if (cmd === 'curl') {
    if (lab.delivery) return runDelivery(args, lab)
    if (args.length !== 2 || !['-I', '--head'].includes(args[0])) usage()
    return headers(args[1], lab)
  }
  if (cmd === 'docker') return runDocker(args, lab, resolve, requireStep)
  if (lab.tls && ['cp', 'diff'].includes(cmd)) throw new Error('本章证书已续期，无需替换站点配置。请核对磁盘和线上证书。')
  const target = lab.docker?.compose ? proxy : config
  if (cmd === 'diff') {
    if (args.length !== 3 || args[0] !== '-u') usage()
    if (resolve(args[1]) !== target || resolve(args[2]) !== target + '.new') usage()
    return { path: target, text: compare(readText(target, lab), readText(target + '.new', lab), target.split('/').pop()) }
  }
  if (cmd === 'cp') {
    if (args.length !== 2 || resolve(args[0]) !== target + '.new' || resolve(args[1]) !== target) usage()
    requireStep(lab.docker?.compose ? 'proxyCopy' : 'copy')
    return { path: target }
  }
  if (cmd === 'nginx') {
    if (lab.docker?.compose) throw new Error('Nginx 在 web 容器里，请使用 docker compose exec web nginx 执行。')
    if (args.length === 1 && args[0] === '-t') {
      return { action: 'test', edited: lab.edited,
        text: 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful' }
    }
    if (args.length !== 2 || args[0] !== '-s' || args[1] !== 'reload') usage()
    if (lab.tls && !lab.tested) throw new Error('请先核对证书，再用 nginx -t 检查配置。')
    if (!lab.edited || !lab.tested) throw new Error('本练习要求先复制新配置并用 nginx -t 检查，再重载。')
    requireStep('reload')
    return { action: 'reload', text: 'nginx: signal process started' }
  }
  if (cmd === 'chmod') {
    if (args.length !== 2 || resolve(args[1]) !== style) usage()
    if (!['g+r', '640', '0640'].includes(args[0])) {
      throw new Error('本题只给所属组增加读权限，保留所有者的读写权限，其他用户无权限。')
    }
    requireStep('grant')
    return { path: style, mode: '640' }
  }
  if (cmd === 'npm' ? lab.resource : resourceCommands.some(([name]) => name === cmd)) {
    return runResource(cmd, args, lab.resource, resolve, requireStep)
  }
  if (releaseCommands.some(([name]) => name === cmd)) return runRelease(cmd, args, lab, resolve)
  return runOperation(cmd, args, lab, resolve, requireStep)
}
