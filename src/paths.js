export const fieldCommands = [
  ['ip', 'route show 查看主路由表，via 是下一跳，dev（device）是出口设备', 'ip route show'],
  ['ping', '-c 是 count（次数），发送指定数量的 ICMP 回显请求', 'ping -c 2 192.0.2.20'],
  ['printenv', 'print environment，打印指定环境变量。只展示练习用的代理变量', 'printenv http_proxy HTTPS_PROXY NO_PROXY'],
  ['getent', 'get entries，按系统名称服务规则查询。ahostsv4 查询 IPv4 地址', 'getent ahostsv4 preview.test'],
  ['dig', 'Domain Information Groper，直接查询 DNS 的 A（Address）记录，+short 仅看简答', 'dig preview.test A +short'],
  ['curl', '用 -I（--head）比较代理、域名或映射入口的 HEAD 响应', 'curl -I http://preview.test:8080/']
]

const gateway = '198.51.100.1'
const server = '192.0.2.20'
const source = '198.51.100.18'

export function fieldRequest(name, port, state) {
  const { id, fixed, host } = state
  const local = host === 'server'
  const named = name === 'preview.test' && id === 'resolver'
  const mapped = name === '203.0.113.80' && id === 'mapping'
  if (!named && !mapped && name !== server && name !== '127.0.0.1') {
    throw new Error('请核对本章模拟入口的地址。')
  }
  const result = { name, port }
  if (port !== (mapped ? 18080 : 8080) || (name === '127.0.0.1' && !local) || (mapped && !fixed)) {
    return { ...result, exitCode: 7, text: 'curl: (7) Failed to connect to ' + name + ' port ' + port + ': Connection refused' }
  }
  if (!local && !fixed) {
    if (id === 'vpn' || id === 'incident' || id === 'mapping') {
      return { ...result, exitCode: 28, text: 'curl: (28) Connection timed out' }
    }
    if (id === 'forward') return { ...result, status: 403, text: 'HTTP/1.1 403 Forbidden\nVia: 1.1 proxy.test\nX-Policy: internal-destination' }
    if (named) return { ...result, status: 200, text: 'HTTP/1.1 200 OK\nX-Site: preview-old' }
    if (id === 'handshake') return { ...result, status: 504, text: 'HTTP/1.1 504 Gateway Timeout\nX-Request-ID: req-72' }
  }
  return { ...result, status: 200, text: 'HTTP/1.1 200 OK\nX-Site: portal-preview' }
}

export function fieldClient(cmd, args, { id, fixed }) {
  const line = args.join(' ')
  const tunnel = id === 'vpn' && !fixed
  const prefix = id === 'subnet' ? 26 : 24
  const direct = ' dev eth0 src ' + source
  if (args.some(arg => arg.includes(' '))) throw new Error('请用空格分隔各个参数。')
  if (cmd === 'ip') {
    if (['-br addr', '-brief address', '-br address', '-brief addr'].includes(line)) {
      return { view: 'addr', text: 'lo    UNKNOWN  127.0.0.1/8\neth0  UP       ' + source + '/' + prefix +
        (id === 'vpn' ? '\ntun0  UNKNOWN  10.8.0.6/32' : '') }
    }
    if (line === 'route show' || line === 'route') {
      return { view: 'table', text: [
        'default via ' + gateway + ' dev eth0 metric 100',
        '198.51.100.0/' + prefix + direct,
        ...(id === 'vpn' ? ['192.0.2.0/24 via ' + gateway + ' dev eth0 metric 10',
          '10.8.0.0/16 dev tun0 metric 50'] : []),
        ...(tunnel ? [server + '/32 dev tun0 metric 500'] : [])
      ].join('\n') }
    }
    const dest = args[2]
    if (line === 'route get ' + dest && [gateway, server, '198.51.100.70'].includes(dest)) {
      const via = dest === server || (dest === '198.51.100.70' && prefix === 26)
      return { view: 'route', dest, text: dest + (tunnel && dest === server
        ? ' dev tun0 src 10.8.0.6' : (via ? ' via ' + gateway : '') + direct) }
    }
  }
  if (cmd === 'ping' && args.length === 3 && args[0] === '-c' && args[1] === '2' &&
      [server, gateway].includes(args[2]) && id === 'reach') {
    const dest = args[2]
    const ok = dest === gateway
    return { view: 'echo', dest, exitCode: ok ? 0 : 1, text: 'PING ' + dest + '\n' +
      (ok ? [1, 2].map(i => '64 bytes from ' + dest + ': icmp_seq=' + i + ' ttl=64 time=0.5 ms\n').join('') : '') +
      '2 packets transmitted, ' + (ok ? '2 received, 0%' : '0 received, 100%') + ' packet loss' }
  }
  if (cmd === 'printenv' && id === 'forward') {
    const vars = { http_proxy: 'http://proxy.test:3128', HTTPS_PROXY: 'http://proxy.test:3128',
      NO_PROXY: 'localhost,127.0.0.1' + (fixed ? ',' + server : '') }
    if (args.length && args.every(key => Object.hasOwn(vars, key))) {
      return { view: 'env', keys: args, text: args.map(key => vars[key]).join('\n') }
    }
  }
  if (id === 'resolver') {
    if (cmd === 'dig' && line === 'preview.test A +short') return { view: 'dns', text: server }
    if (cmd === 'getent' && line === 'ahostsv4 preview.test') {
      const ip = fixed ? server : '192.0.2.10'
      return { view: 'system', text: ip + ' STREAM preview.test\n' + ip + ' DGRAM\n' + ip + ' RAW' }
    }
  }
  throw new Error('请核对本章客户端支持的命令、参数和目标，服务器查询需先切换主机。')
}
