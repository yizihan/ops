import { context, files, imageLines } from './files.js'
import { apiHeaders, composeCommands, composeState, runCompose } from './compose.js'

export const image = 'portal:1.0'
export const binding = '127.0.0.1:8080:80'
const containerId = '8c92b76d33af'
const imageId = '3f2a71cb680d'

export const dockerCommands = [
  ['docker', 'build 构建镜像。-t（tag）指定镜像名称与标签，. 选当前目录作为构建上下文', 'docker build -t portal:1.0 .'],
  ['docker', 'image ls（list）列出本地镜像，可按仓库名筛选', 'docker image ls portal'],
  ['docker', 'run 创建并启动容器。-d（detach）后台运行，--name 命名，-p（publish）发布端口', 'docker run -d --name portal -p 127.0.0.1:8080:80 portal:1.0'],
  ['docker', 'ps 可按 process status 助记，默认列出运行中的容器。-a（all）包含已停止的容器', 'docker ps -a'],
  ['docker', 'logs 查看容器日志。--tail 从末尾取指定行数', 'docker logs --tail 2 portal'],
  ['docker', 'stop 停止容器，保留容器记录', 'docker stop portal'],
  ['docker', 'rm（remove）移除已停止的容器，保留镜像', 'docker rm portal'],
  ...composeCommands
]

export function dockerState(lesson, step, done, requests) {
  if (['compose', 'proxy'].includes(lesson.id)) return composeState(lesson, done, requests)
  if (!['images', 'containers'].includes(lesson.id)) return null
  const building = lesson.id === 'images'
  const phase = done.has('removeContainer') ? 'removed'
    : done.has('stopContainer') ? 'stopped' : done.has('runContainer') ? 'running' : 'absent'
  return {
    building, phase,
    built: !building || done.has('buildImage'),
    written: building ? lesson.tasks.slice(0, step).filter(task => task.write).length : imageLines.length,
    requests: Array.isArray(requests) && phase !== 'removed' ? requests.slice(-20) : []
  }
}

export function containerHeaders(url, docker) {
  const match = /^(?:http:\/\/)?(?:127\.0\.0\.1|localhost):8080(\/[^?#]*)?(?:[?#].*)?$/.exec(url)
  if (!match) return null
  if (docker.phase !== 'running') {
    const check = docker.compose ? 'docker compose ps' : 'docker ps -a'
    throw new Error('curl: (7) 无法连接模拟端口 8080，请用 ' + check + ' 核对容器状态。')
  }
  const uri = match[1] || '/'
  if (docker.compose && uri.startsWith('/api/')) return apiHeaders(uri, docker.loaded)
  const file = uri.startsWith('/assets/') ? uri : '/index.html'
  const found = Object.hasOwn(files, context + '/dist' + file)
  const status = found ? 200 : 404
  const type = found && file.endsWith('.js') ? 'application/javascript' : 'text/html'
  // 只保留课程路径，查询参数及其他自定义输入不写入进度。
  const route = ['/', '/orders/42', '/assets/app.js', '/assets/missing.js'].includes(uri) ? uri : '[其他路径]'
  const entry = '"HEAD ' + route + ' HTTP/1.1" ' + status
  return {
    uri, status, container: true, request: docker.compose ? { web: entry } : entry,
    text: 'HTTP/1.1 ' + (found ? '200 OK' : '404 Not Found') + '\nServer: nginx\nContent-Type: ' + type
  }
}

function validateRun(args) {
  const options = {}
  while (args.length > 1) {
    const flag = args.shift()
    if (flag === '-d' || flag === '--detach') options.detached = true
    else if (flag === '--name') options.name = args.shift()
    else if (flag === '-p' || flag === '--publish') options.port = args.shift()
    else throw new Error('请把 -d、--name 和 -p 选项放在镜像名之前。')
  }
  if (!options.detached || options.name !== 'portal') throw new Error('请用 -d 后台运行，并用 --name portal 指定容器名。')
  if (options.port !== binding) throw new Error('本题只绑定本机。按 IP、宿主机端口、容器端口的顺序填写 127.0.0.1:8080:80。')
  if (args[0] !== image) throw new Error('请使用已构建的镜像 ' + image + '。')
}

export function runDocker(args, lab, resolve, requireStep) {
  const docker = lab.docker
  if (!docker) throw new Error('请在镜像构建、容器部署、服务编排或反向代理章节使用 Docker 命令。')
  const [command, ...params] = args
  if (docker.compose) {
    if (command !== 'compose') throw new Error('本章按项目管理服务，请使用 docker compose 子命令。')
    return runCompose(params, docker, resolve, requireStep)
  }
  const { phase, built, requests } = docker
  if (command === 'build') {
    if (params.length !== 3 || !['-t', '--tag'].includes(params[0]) || params[1] !== image) {
      throw new Error('用 -t 指定 portal:1.0，末尾加上构建上下文目录。')
    }
    if (resolve(params[2]) !== context) throw new Error('构建上下文应为包含 Dockerfile、site.conf 和 dist 的项目目录。')
    if (docker.written !== imageLines.length) throw new Error('请先写完 Dockerfile 中的 FROM 和两条 COPY。')
    requireStep('buildImage')
    const steps = imageLines.map((line, i) => '[' + (i + 1) + '/3] ' + line).join('\n')
    return { operation: 'build', text: steps + '\nSuccessfully built ' + imageId + '\nSuccessfully tagged ' + image }
  }
  if (command === 'images' || (command === 'image' && params.shift() === 'ls')) {
    if (params.length > 1 || params[0]?.startsWith('-')) throw new Error('用法示例  docker image ls portal')
    const visible = built && (!params.length || ['portal', image].includes(params[0]))
    return { operation: 'images', visible, text: 'REPOSITORY   TAG   IMAGE ID' +
      (visible ? '\nportal       1.0   ' + imageId : '') }
  }
  if (command === 'run') {
    if (!built) throw new Error('请先构建镜像。')
    if (phase === 'running' || phase === 'stopped') throw new Error('容器名 portal 已使用。用 docker ps -a 查看已有容器。')
    validateRun(params)
    requireStep('runContainer')
    return { operation: 'run', text: containerId }
  }
  if (command === 'ps' || (command === 'container' && params.shift() === 'ls')) {
    if (params.length > 1 || (params.length && !['-a', '--all'].includes(params[0]))) throw new Error('用法示例  docker ps -a')
    const all = params.length === 1
    const rows = ['CONTAINER ID   IMAGE        STATUS      PORTS                     NAMES']
    if (phase === 'running') rows.push(containerId + '   portal:1.0   Up          127.0.0.1:8080->80/tcp    portal')
    if (all && phase === 'stopped') rows.push(containerId + '   portal:1.0   Exited (0)                            portal')
    return { operation: 'ps', all, phase, text: rows.join('\n') }
  }
  if (!['logs', 'stop', 'rm'].includes(command)) throw new Error('请输入本章支持的 Docker 子命令，可在命令速查中查看。')
  if (!['portal', containerId].includes(params.pop()) || !['running', 'stopped'].includes(phase)) {
    throw new Error('找不到指定容器。请用 docker ps -a 确认名称和状态。')
  }
  if (command === 'logs') {
    let count = requests.length
    if (params.length) {
      if (params.length !== 2 || !['--tail', '-n'].includes(params[0]) || !/^\d+$/.test(params[1])) {
        throw new Error('用法示例  docker logs --tail 2 portal')
      }
      count = Number(params[1])
    }
    return { operation: 'logs', text: count ? requests.slice(-count).join('\n') : '' }
  }
  if (params.length) throw new Error('本练习只支持 docker ' + command + ' portal。')
  if (command === 'rm' && phase === 'running') throw new Error('容器还在运行，请先按步骤停止它。')
  requireStep(command === 'stop' ? 'stopContainer' : 'removeContainer')
  return { operation: command, text: 'portal' }
}
