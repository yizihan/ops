import { sockets } from './operations.js'

const unit = 'portal-preview.service'
const unitPath = '/etc/systemd/system/' + unit
const isPreview = name => name === 'portal-preview' || name === unit
export const previewUrl = 'http://127.0.0.1:5173/'
export const journalHint = 'journalctl 可按 journal control（日志管理）记忆。-u 是 unit（单元），-b 是 boot（启动周期），-n 是 lines（末尾条数）。'
export const controlHints = {
  status: 'status 查看单元状态和主进程信息',
  'is-enabled': 'is-enabled 查询单元的启用状态',
  'is-active': 'is-active 查询单元当前的运行状态',
  enable: 'enable 按单元的安装规则启用服务，本练习用于设置开机自启',
  start: 'start 立即启动服务',
  cat: 'cat 展示磁盘上的单元文件和补充配置',
  show: 'show 查看管理器中的属性，-p 对应 property（属性）',
  'daemon-reload': 'daemon-reload 让 systemd 管理器重新读取单元配置，无需指定服务名',
  restart: 'restart 停止后重新启动指定服务',
  'reset-failed': 'reset-failed 清除失败状态，重置启动限速和服务重启计数'
}

export const systemdCommands = [
  ...Object.entries(controlHints).map(([action, hint]) => [
    'systemctl', 'system control，' + hint, 'systemctl ' + action +
      (action === 'show' ? ' -p WorkingDirectory' : '') + (action === 'daemon-reload' ? '' : ' portal-preview')
  ]),
  ['journalctl', journalHint + '省略 -b 的参数表示本次启动。', 'journalctl -u portal-preview -b -n 5'],
  ['journalctl', journalHint + '-b -1 查看上一次启动。', 'journalctl -u portal-preview -b -1'],
  ['curl', '用 -I（--head）发出 HEAD 请求，核对预览站标识和版本', 'curl -I ' + previewUrl]
]

export function systemdState(id, done) {
  const stale = id === 'unit' && !done.has('restart')
  const running = id === 'unit' || done.has('start')
  const conflict = id === 'restart' && !done.has('repair')
  const failed = (id === 'bootlog' && !running) || (id === 'restart' && !done.has('reset-failed'))
  return {
    id, running, conflict,
    active: running ? 'active' : failed ? 'failed' : 'inactive',
    enabled: id !== 'autostart' || done.has('enable'),
    directory: '/srv/preview/' + (id === 'unit' && !done.has('daemon-reload') ? 'v1' : 'v2'),
    pid: running ? (stale ? 6100 : 6200) : null,
    version: stale ? 'v1' : 'v2'
  }
}

function unitText(id) {
  return ['# ' + unitPath, '[Unit]', 'Description=Portal Preview',
    ...(id === 'restart' ? ['StartLimitIntervalSec=60', 'StartLimitBurst=2'] : []),
    '', '[Service]', 'User=dev', 'WorkingDirectory=/srv/preview/v2',
    'ExecStart=/usr/bin/node server.js --config /etc/preview/site.json --port 5173',
    ...(id === 'restart' ? ['Restart=on-failure', 'RestartSec=1'] : []),
    '', '[Install]', 'WantedBy=multi-user.target'].join('\n')
}

function status(state) {
  const detail = state.running ? ' (running)\n  Main PID: ' + state.pid + ' (node)'
    : state.active === 'inactive' ? ' (dead)'
      : state.id === 'restart' ? ' (Result: start-limit-hit)' : ' (Result: exit-code)'
  return [unit + ' - Portal Preview', '    Loaded: loaded (' + unitPath + '; ' +
    (state.enabled ? 'enabled' : 'disabled') + ')', '    Active: ' + state.active + detail].join('\n')
}

function control(args, state, requireStep) {
  const [action, ...rest] = args
  const result = { action, unit }
  if (action === 'daemon-reload') {
    if (rest.length) throw new Error('systemctl daemon-reload 不带服务名。')
  } else if (action === 'show') {
    if (rest.length !== 3 || !isPreview(rest[2]) || !['-p', '--property'].includes(rest[0]) ||
        rest[1] !== 'WorkingDirectory') throw new Error('用法示例  systemctl show -p WorkingDirectory portal-preview')
    return { ...result, text: 'WorkingDirectory=' + state.directory }
  } else if (rest.length !== 1 || !isPreview(rest[0]) || !Object.hasOwn(controlHints, action)) {
    throw new Error('本阶段只模拟 portal-preview，请核对 systemctl 操作和服务名。')
  }
  if (action === 'cat') return { ...result, text: unitText(state.id) }
  if (action === 'status') return { ...result, text: status(state), exitCode: state.running ? 0 : 3 }
  if (action === 'is-active') return { ...result, text: state.active, exitCode: state.running ? 0 : 3 }
  if (action === 'is-enabled') return { ...result, text: state.enabled ? 'enabled' : 'disabled', exitCode: state.enabled ? 0 : 1 }
  requireStep(action)
  return { ...result, text: action === 'enable'
    ? 'Created symlink /etc/systemd/system/multi-user.target.wants/' + unit + ' → ' + unitPath + '.' : '' }
}

function records(state, boot) {
  if (boot === -1) return ['Dec 16 09:00:01 node[5100]: portal-preview v1 listening on 127.0.0.1:5173',
    'Dec 16 20:00:00 systemd[1]: Stopped Portal Preview.']
  const lines = []
  if (state.id === 'bootlog') {
    lines.push('09:00:00 systemd[1]: Started Portal Preview.',
      '09:00:01 node[6010]: ENOENT: no such file or directory, open /etc/preview/site.json',
      '09:00:01 systemd[1]: portal-preview.service: Main process exited, code=exited, status=1/FAILURE',
      "09:00:01 systemd[1]: portal-preview.service: Failed with result 'exit-code'.")
  }
  if (state.id === 'unit') {
    lines.push('09:00:01 node[6100]: portal-preview v1 listening on 127.0.0.1:5173')
    if (state.running && state.version === 'v2') lines.push('09:00:19 systemd[1]: Stopped Portal Preview.')
  }
  if (state.id === 'restart') {
    lines.push('09:00:01 node[6001]: listen EADDRINUSE: address already in use 127.0.0.1:5173',
      '09:00:01 systemd[1]: portal-preview.service: Main process exited, status=1/FAILURE',
      '09:00:02 systemd[1]: Scheduled restart job, restart counter is at 1.',
      '09:00:02 node[6002]: listen EADDRINUSE: address already in use 127.0.0.1:5173',
      '09:00:02 systemd[1]: portal-preview.service: Main process exited, status=1/FAILURE',
      '09:00:03 systemd[1]: Scheduled restart job, restart counter is at 2.',
      '09:00:03 systemd[1]: portal-preview.service: Start request repeated too quickly.',
      "09:00:03 systemd[1]: portal-preview.service: Failed with result 'start-limit-hit'.")
  }
  if (state.running && state.version === 'v2') {
    lines.push('09:00:20 systemd[1]: Started Portal Preview.',
      '09:00:21 node[6200]: portal-preview v2 listening on 127.0.0.1:5173')
  }
  return lines.map(line => 'Dec 17 ' + line)
}

function journal(args, state) {
  let name, boot, count
  const usage = () => { throw new Error('请用 journalctl -u portal-preview -b，可加 -n 条数或用 -b -1 查看上次启动。') }
  for (let i = 0; i < args.length; i++) {
    const flag = args[i]
    if (['-u', '--unit'].includes(flag) && !name && isPreview(args[i + 1])) name = args[++i]
    else if (['-b', '--boot'].includes(flag) && boot === undefined) {
      boot = ['-1', '0'].includes(args[i + 1]) ? Number(args[++i]) : 0
    } else if (['-n', '--lines'].includes(flag) && !count && /^[1-9]\d{0,2}$/.test(args[i + 1])) {
      count = Number(args[++i])
    } else usage()
  }
  if (!name) usage()
  const lines = boot === undefined ? [...records(state, -1), ...records(state, 0)] : records(state, boot)
  return { unit, boot, count, text: lines.slice(count ? -count : 0).join('\n') || '-- No entries --' }
}

export function runSystemd(cmd, args, state, requireStep) {
  if (!state) throw new Error('请在服务管理与排障阶段查询预览服务日志。')
  if (cmd === 'systemctl') return control(args, state, requireStep)
  if (cmd === 'journalctl') return journal(args, state)
  if (cmd === 'ss') return sockets(args, true, state.conflict ? 2178 : state.pid)
  if (args.length !== 2 || !['-I', '--head'].includes(args[0]) || !/^(?:http:\/\/)?127\.0\.0\.1:5173\/?$/.test(args[1])) {
    throw new Error('本阶段只模拟 curl -I ' + previewUrl)
  }
  if (!state.running && !state.conflict) {
    return { exitCode: 7, text: 'curl: (7) Failed to connect to 127.0.0.1 port 5173: Connection refused' }
  }
  const site = state.conflict ? 'legacy-demo' : 'portal-preview'
  const version = state.conflict ? 'demo' : state.version
  return { site, version, status: 200, text: 'HTTP/1.1 200 OK\nX-Site: ' + site + '\nX-Release: ' + version }
}
