import { project } from './files.js'

export const composeCommands = [
  ['docker', 'compose config（configuration，配置）解析项目，--services 只列服务名', 'docker compose config --services'],
  ['docker', 'compose up 创建并启动服务，-d（detach）让它们在后台运行', 'docker compose up -d'],
  ['docker', 'compose ps 可按 process status 助记，查看项目内的容器状态和端口', 'docker compose ps'],
  ['docker', 'compose logs 查看指定服务的日志，--tail 或 -n（number）取最后若干行', 'docker compose logs api'],
  ['docker', 'compose exec（execute，执行）在 web 容器内用 -t（test，测试）检查配置', 'docker compose exec web nginx -t'],
  ['docker', 'compose exec（execute，执行）在 web 内用 -s（signal，信号）发送 reload 重载配置', 'docker compose exec web nginx -s reload'],
  ['docker', 'compose down 停止并移除本项目的容器和默认网络', 'docker compose down']
]

export function composeState(lesson, done, requests) {
  const repair = lesson.id === 'proxy'
  const removed = done.has('composeDown')
  return {
    compose: true,
    phase: removed ? 'removed' : repair || done.has('composeUp') ? 'running' : 'absent',
    edited: !repair || done.has('proxyCopy'),
    tested: done.has('proxyTest'),
    loaded: !repair || done.has('proxyReload'),
    requests: !removed && Array.isArray(requests) ? requests.slice(-20) : []
  }
}

export function apiHeaders(uri, loaded) {
  // 仅模拟本题的前缀 location /api/，错误配置将匹配部分替换为 /。
  const upstream = loaded ? uri : uri.slice('/api'.length)
  const found = ['/api/health', '/api/orders/42'].includes(upstream)
  const status = found ? 200 : 404
  const known = ['/api/health', '/api/orders/42'].includes(uri)
  const log = path => 'HEAD ' + (known ? path : '[其他路径]') + ' ' + status
  return {
    uri, status, container: true,
    request: { web: log(uri), api: log(upstream) },
    text: 'HTTP/1.1 ' + (found ? '200 OK' : '404 Not Found') + '\nServer: nginx\nContent-Type: application/json'
  }
}

export function runCompose([command, ...args], docker, resolve, requireStep) {
  const cwd = resolve('.')
  if (cwd !== project && !cwd.startsWith(project + '/')) {
    throw new Error('找不到 compose.yaml，请先 cd ' + project + '。')
  }
  const running = docker.phase === 'running'
  if (command === 'config' && args.length === 1 && args[0] === '--services') {
    return { operation: 'composeServices', text: 'api\nweb' }
  }
  if (command === 'up') {
    if (args.length !== 1 || !['-d', '--detach'].includes(args[0])) throw new Error('请用 docker compose up -d 在后台启动两个服务。')
    requireStep('composeUp')
    return { operation: 'composeUp', text: 'Network portal_default Created\nContainer portal-api-1 Started\nContainer portal-web-1 Started' }
  }
  if (command === 'ps' && !args.length) {
    const rows = ['NAME           SERVICE   STATUS   PORTS']
    if (running) rows.push('portal-api-1   api       Up       3100/tcp', 'portal-web-1   web       Up       127.0.0.1:8080->80/tcp')
    return { operation: 'composePs', running, text: rows.join('\n') }
  }
  if (!running) throw new Error('当前项目没有运行中的容器。用 docker compose ps 核对状态。')
  if (command === 'logs') {
    const service = args.pop()
    if (!['web', 'api'].includes(service)) throw new Error('请指定服务名 web 或 api，例如 docker compose logs api。')
    const rows = docker.requests.filter(row => row[service]).map(row => service + '-1  | ' + row[service])
    if (args.length) {
      if (args.length !== 2 || !['--tail', '-n'].includes(args[0]) || !/^\d+$/.test(args[1])) {
        throw new Error('用法示例  docker compose logs --tail 2 api')
      }
      rows.splice(0, Math.max(0, rows.length - Number(args[1])))
    }
    return { operation: 'composeLogs', service, text: rows.join('\n') }
  }
  if (command === 'exec') {
    if (args[0] !== 'web' || args[1] !== 'nginx') throw new Error('本练习只在 web 容器中执行 nginx 命令。')
    if (args.length === 3 && args[2] === '-t') {
      return { operation: 'proxyTest', edited: docker.edited, text: 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful' }
    }
    if (args.length === 4 && args[2] === '-s' && args[3] === 'reload') {
      if (!docker.tested) throw new Error('请先复制候选配置，再在 web 容器中用 nginx -t 检查。')
      requireStep('proxyReload')
      return { operation: 'proxyReload', text: 'nginx: signal process started' }
    }
    throw new Error('本练习支持 nginx -t 和 nginx -s reload。')
  }
  if (command === 'down' && !args.length) {
    requireStep('composeDown')
    return { operation: 'composeDown', text: 'Container portal-web-1 Removed\nContainer portal-api-1 Removed\nNetwork portal_default Removed' }
  }
  throw new Error('请在命令速查中查看本章支持的 docker compose 用法。')
}
