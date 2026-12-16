import { aclFile, aclReturn, fieldFiles, files, policyDir } from './files.js'
import { fieldClient, fieldCommands, fieldRequest } from './paths.js'

export const target = '192.0.2.20'
export const client = '198.51.100.18'
export const gateway = '203.0.113.9'
export const endpoint = 'http://' + target + ':8080/'
export const accessCommands = [
  ['curl', '--connect-timeout 限制建连等待时间，单位为秒。-I 对应 --head，使用 HTTP HEAD 只看响应头', 'curl -I --connect-timeout 3 ' + endpoint],
  ['ip', 'IP 是 Internet Protocol（网际协议）。route get 查询到目标的选路，src（source）是本机源地址', 'ip route get ' + target],
  ['ip', '-br（brief）精简显示，addr（address）列出接口地址', 'ip -br addr'],
  ...fieldCommands,
  ['firewall-cmd', 'cmd 是 command（命令）。--state 看 firewalld 运行状态，--get-active-zones 查看活动区域', 'firewall-cmd --get-active-zones'],
  ['firewall-cmd', '--zone 指定区域，--list-all 列出配置。默认查运行时，加 --permanent 查永久配置', 'firewall-cmd --zone=public --list-all'],
  ['firewall-cmd', '--query-port 查询直接添加的端口项，不包含服务定义或富规则的放行', 'firewall-cmd --zone=public --query-port=8080/tcp'],
  ['ufw', 'Uncomplicated Firewall。status verbose 查看默认策略，status numbered 查看带编号的规则', 'ufw status numbered'],
  ['iptables', '-L（list）列出链，-n（numeric）用数字显示，-v（verbose）显示详细计数，--line-numbers 显示行号', 'iptables -L ufw-user-input -n -v --line-numbers'],
  ['nft', 'nft 是 nftables 的命令行工具。list chain 按协议族、表名、链名读取规则', 'nft list chain ip filter ufw-user-input']
]

export function accessState(lesson, step, done, host) {
  if (!lesson.access) return null
  return {
    id: lesson.id, field: lesson.access === 'field', fixed: done.has('repair'),
    host: host ?? lesson.tasks[step]?.host ?? 'client'
  }
}

export function policyText(path, state) {
  const entry = fieldFiles[path]
  if (entry) return state.fixed && entry.revised ? entry.revised : entry.text
  if (!path.startsWith(policyDir + '/')) return
  if (state.id !== 'cloud' || state.host !== 'server') throw new Error('策略导出文件仅在云端策略章节的服务器视角提供。')
  if (path === aclFile && state.fixed) {
    return files[path]
      .replace(/\n\* +DENY +ALL +any +any$/, '\n' + aclReturn + '$&')
  }
  return files[path]
}

function request(args, state) {
  let head, url, timeout
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '-I' || arg === '--head') head = true
    else if (arg === '--connect-timeout' && !timeout && /^[1-9]\d*$/.test(args[i + 1])) timeout = Number(args[++i])
    else if (!url && !arg.startsWith('-')) url = arg
    else throw new Error('请用 curl -I --connect-timeout 3 ' + endpoint)
  }
  if (head && state.field) {
    const address = /^(?:http:\/\/)?([a-z0-9.]+)(?::(80|8080|18080))?\/?$/.exec(url)
    if (!address) throw new Error('请核对本章的 HTTP 地址与端口。')
    return { ...fieldRequest(address[1], Number(address[2] || 80), state), timeout }
  }
  const match = /^(?:http:\/\/)?(192\.0\.2\.20|127\.0\.0\.1)(?::(80|8080))?\/?$/.exec(url)
  if (!head || !match) throw new Error('本场景仅模拟目标 IP 和回环地址的 HTTP 入口，请核对协议、地址、端口和 -I。')
  const loopback = match[1] === '127.0.0.1'
  const port = Number(match[2] || 80)
  const result = { loopback, port, timeout }
  if (port !== 8080 || (loopback && state.host === 'client') || (!loopback && state.id === 'listen' && !state.fixed)) {
    return { ...result, exitCode: 7, text: 'curl: (7) Failed to connect to ' + match[1] + ' port ' + port + ': Connection refused' }
  }
  if (state.host === 'client' && !state.fixed) {
    return { ...result, exitCode: 28, text: 'curl: (28) Connection timed out' + (timeout ? ' after ' + timeout + ' seconds' : '') }
  }
  return { ...result, status: 200, text: 'HTTP/1.1 200 OK\nServer: nginx\nContent-Type: text/html\nX-Site: portal-preview' }
}

function zone(args, state) {
  if (args.length === 1 && args[0] === '--state') return { view: 'state', text: 'running' }
  if (args.length === 1 && args[0] === '--get-active-zones') return { view: 'zones', text: 'public\n  interfaces: ens3' }
  const permanent = args.includes('--permanent')
  const query = args.includes('--query-port=8080/tcp')
  if (!args.includes('--zone=public') || !(query || args.includes('--list-all')) ||
      args.length !== (permanent ? 3 : 2) || new Set(args).size !== args.length) {
    throw new Error('请选择 public 区域。本练习只支持读取规则，示例为 firewall-cmd --zone=public --list-all。')
  }
  if (query) return { view: 'port', permanent, exitCode: 1, text: 'no' }
  const source = state.id === 'cloud' || (state.id === 'incident' && state.fixed) ? gateway : client
  const allowed = state.id !== 'zones' || permanent || state.fixed
  const rule = 'rule family="ipv4" source address="' + source + '/32" port port="8080" protocol="tcp" accept'
  return { view: 'public', permanent, allowed, text: [
    permanent ? 'public' : 'public (active)', '  target: DROP', '  interfaces: ens3',
    '  services: ssh http', '  ports: 8080/udp', '  rich rules:' + (allowed ? '\n    ' + rule : '')
  ].join('\n') }
}

function ordered(cmd, args, fixed) {
  let view
  if (cmd === 'ufw' && args[0] === 'status' && args.length === 2 && ['numbered', 'verbose'].includes(args[1])) view = args[1]
  if (cmd === 'nft' && args.join(' ') === 'list chain ip filter ufw-user-input') view = 'chain'
  if (cmd === 'iptables') {
    const chain = args.indexOf('-L')
    const flags = args.filter((arg, i) => i !== chain && i !== chain + 1 && arg !== '--line-numbers')
    if (chain >= 0 && args[chain + 1] === 'ufw-user-input' && args.includes('--line-numbers') &&
        flags.every(f => /^-[nv]+$/.test(f)) && flags.join('').includes('n') && flags.join('').includes('v')) view = 'counts'
  }
  if (!view) throw new Error('本章只支持速查中的只读命令。请核对链名、选项和参数。')
  const allow = { source: client, verdict: 'ACCEPT', count: fixed ? 1 : 0 }
  const deny = { source: '198.51.100.0/24', verdict: 'DROP', count: 12 }
  const rules = fixed ? [allow, deny] : [deny, allow]
  let rows
  if (cmd === 'ufw') {
    rows = ['Status: active', view === 'verbose' ? 'Default: deny (incoming), allow (outgoing), disabled (routed)' : '',
      '     To         Action      From', ...rules.map((rule, i) =>
        (view === 'numbered' ? '[ ' + (i + 1) + '] ' : '     ') + '8080/tcp   ' +
        (rule === allow ? 'ALLOW IN    ' : 'DENY IN     ') + rule.source)]
  } else if (cmd === 'iptables') {
    rows = ['Chain ufw-user-input (1 references)', 'num pkts bytes target prot opt in out source destination',
      ...rules.map((r, i) => [i + 1, r.count, r.count * 60, r.verdict, 'tcp -- * *', r.source, '0.0.0.0/0 tcp dpt:8080'].join('  '))]
  } else {
    rows = ['table ip filter {', '  chain ufw-user-input {', ...rules.map(r =>
      '    ip saddr ' + r.source + ' tcp dport 8080 counter packets ' + r.count + ' bytes ' + r.count * 60 + ' ' + r.verdict.toLowerCase()),
    '  }', '}']
  }
  return { view, text: rows.join('\n') }
}

export function runAccess(cmd, args, state) {
  if (!state) throw new Error('请在 IP 访问排查章节使用这些模拟命令。')
  const { host, id, fixed } = state
  const result = { host, incident: id, fixed }
  if (cmd === 'curl') return { ...result, ...request(args, state) }
  if (state.field && host === 'client') return { ...result, ...fieldClient(cmd, args, state) }
  if (cmd === 'ip' && host === 'client' && args.join(' ') === 'route get ' + target) {
    return { ...result, view: 'route', text: target + ' via 198.51.100.1 dev eth0 src ' + client }
  }
  if (host !== 'server') throw new Error('当前是客户端。请在终端上方切换到服务器查看监听和策略。')
  if (cmd === 'ip' && ['-br addr', '-brief address', '-br address', '-brief addr'].includes(args.join(' '))) {
    return { ...result, view: 'addr', text: 'lo    UNKNOWN  127.0.0.1/8\nens3  UP       ' + target + '/24' }
  }
  if (cmd === 'ss' && args.every(a => /^-[ltnp]+$/.test(a)) && [...'ltnp'].every(flag => args.join('').includes(flag))) {
    const bound = fixed || id !== 'listen'
    return { ...result, bound, text: ['State   Local Address:Port   Peer Address:Port   Process',
      'LISTEN  127.0.0.1:8080       0.0.0.0:*           nginx',
      ...(bound ? ['LISTEN  192.0.2.20:8080      0.0.0.0:*           nginx'] : [])].join('\n') }
  }
  if (cmd === 'firewall-cmd' && ['zones', 'cloud', 'incident'].includes(id)) return { ...result, ...zone(args, state) }
  if (['ufw', 'nft', 'iptables'].includes(cmd) && id === 'rules') return { ...result, ...ordered(cmd, args, fixed) }
  throw new Error('本场景只支持对应系统的只读检查，请查看本章命令和提示。')
}
