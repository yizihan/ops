import { certificate } from './files.js'

const oldIp = '192.0.2.10'
const newIp = '192.0.2.20'
const authority = '192.0.2.53'
export const liveDates = 'openssl s_client -connect portal.test:443 -servername portal.test -no-interactive | openssl x509 -noout -dates'
export const diskDates = 'openssl x509 -in ' + certificate + ' -noout -dates -ext subjectAltName'

export const networkCommands = [
  ['dig', 'Domain Information Groper，查询 DNS（Domain Name System，域名系统）。A（Address）记录对应 IPv4。+noall 先隐藏各区，+answer 只打开回答区，TTL 是 time to live（生存时间）', 'dig portal.test A +noall +answer'],
  ['dig', '@ 指定查询服务器，+short 精简输出，只看本题的地址', 'dig @192.0.2.53 portal.test A +short'],
  ['curl', '--resolve 为本次请求指定主机名、端口与地址，保留原域名', 'curl -I --resolve portal.test:80:192.0.2.20 http://portal.test/'],
  ['sleep', '等待指定时间，默认单位为秒。本题立即推进模拟时钟', 'sleep 120'],
  ['date', '-u（universal）以 UTC（协调世界时）显示模拟时间', 'date -u'],
  ['openssl', 'x509 查看 X.509 证书。-in（input）指定输入，-noout（no output）省略证书正文，-dates 显示起止时间，-ext（extension）查看扩展', diskDates],
  ['openssl', 's_client 测试 TLS 连接，-connect 指定主机和端口，-servername 发送 SNI（Server Name Indication），-no-interactive 关闭交互。| 将证书传给 x509', liveDates]
]

function lookup(args, refreshed) {
  let server, host, record
  let display = 'full'
  for (const arg of args) {
    if (arg === '@' + authority && !server) server = authority
    else if (/^portal\.test\.?$/i.test(arg) && !host) host = 'portal.test'
    else if (arg.toUpperCase() === 'A' && !record) record = 'A'
    else if (arg === '+short') display = 'short'
    else if (arg === '+noall') display = 'none'
    else if (arg === '+answer') display = 'answer'
    else throw new Error('本题只查询 portal.test 的 A 记录，可用 @192.0.2.53 指定权威服务器。')
  }
  if (!host) throw new Error('请指定练习域名 portal.test。')
  const ip = server || refreshed ? newIp : oldIp
  const ttl = server || refreshed ? 300 : 120
  const answer = host + '.   ' + ttl + '   IN   A   ' + ip
  const text = {
    none: '', short: ip, answer,
    full: ';; ANSWER SECTION:\n' + answer + '\n\n;; SERVER: ' + (server || '192.0.2.1') + '#53'
  }[display]
  return { server, ip, ttl, display, text }
}

function inspectCertificate([subcommand, ...args], lab, resolve, input) {
  if (subcommand === 's_client') {
    const flags = new Set()
    for (let i = 0; i < args.length; i++) {
      const arg = args[i]
      if (flags.has(arg)) throw new Error('请勿重复指定连接选项。')
      flags.add(arg)
      if (arg === '-no-interactive') continue
      if (arg === '-connect' && args[++i] === 'portal.test:443') continue
      if (arg === '-servername' && args[++i] === 'portal.test') continue
      throw new Error('本题只模拟 portal.test:443，请使用 -servername portal.test 指定站点。')
    }
    if (flags.size !== 3) throw new Error('需要 -connect、-servername 和 -no-interactive 三个选项。')
    return { operation: 'handshake', renewed: lab.loaded,
      text: 'CONNECTED\n[模拟站点证书]\nVerify return code: ' + (lab.loaded ? '0 (ok)' : '10 (certificate has expired)') }
  }
  if (subcommand !== 'x509') throw new Error('本题支持 openssl s_client 和 openssl x509。')
  let path, dates, names, noout
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '-in' && !path && args[i + 1]) path = resolve(args[++i])
    else if (arg === '-noout') noout = true
    else if (arg === '-dates') dates = true
    else if (arg === '-ext' && args[++i] === 'subjectAltName') names = true
    else throw new Error('请核对 x509 的 -in、-noout、-dates 或 -ext subjectAltName 选项。')
  }
  if (!noout || !(dates || names)) throw new Error('请加 -noout 并用 -dates 或 -ext subjectAltName 选择要查看的字段。')
  if (path && path !== certificate) throw new Error('本题只提供站点证书 ' + certificate + '。')
  if (!path && input?.operation !== 'handshake') throw new Error('请用 -in 读取磁盘证书，或用管道接收 s_client 返回的证书。')
  const renewed = path ? true : input.renewed
  const lines = []
  if (dates) lines.push(renewed
    ? 'notBefore=Dec 10 00:00:00 2026 GMT\nnotAfter=Mar 10 00:00:00 2027 GMT'
    : 'notBefore=Sep 13 00:00:00 2026 GMT\nnotAfter=Dec 12 00:00:00 2026 GMT')
  if (names) lines.push('X509v3 Subject Alternative Name:\n    DNS:portal.test')
  return { operation: 'x509', source: path ? 'disk' : 'live', path, renewed, text: lines.join('\n') }
}

function request(args, lab) {
  let url, override, head
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '-I' || arg === '--head') head = true
    else if (arg === '--resolve' && lab.dns && !override) {
      const value = args[++i]
      if (!['portal.test:80:' + oldIp, 'portal.test:80:' + newIp].includes(value)) {
        throw new Error('请按 portal.test:80:地址 填写迁移单中的站点地址。')
      }
      override = value.split(':')[2]
    } else if (arg === '-k' || arg === '--insecure') throw new Error('本练习需要验证证书，请保留默认的证书校验。')
    else if (arg.startsWith('-') || url) throw new Error('请用 curl -I 检查一个站点地址。')
    else url = arg
  }
  const scheme = lab.tls ? 'https' : 'http'
  const site = scheme + '://portal.test'
  if (!head || ![site, site + '/'].includes(url)) throw new Error('本章仅模拟 curl -I ' + site + '/')
  if (lab.tls && !lab.loaded) {
    return { scheme, exitCode: 60, text: 'curl: (60) SSL certificate problem: certificate has expired' }
  }
  const ip = override || (lab.tls || lab.refreshed ? newIp : oldIp)
  const version = ip === newIp ? 'v2' : 'v1'
  return { scheme, ip, override, version, status: 200, uri: '/',
    text: 'HTTP/1.1 200 OK\nServer: nginx\nContent-Type: text/html\nX-Release: ' + version }
}

export function runNetwork(cmd, args, lab, resolve, input, requireStep) {
  if (cmd === 'curl') return request(args, lab)
  if (cmd === 'dig' && lab.dns) return lookup(args, lab.refreshed)
  if (cmd === 'sleep' && lab.dns) {
    if (args.length !== 1 || !['120', '120s', '2m'].includes(args[0])) throw new Error('本场景请一次推进剩余的 120 秒。')
    requireStep('expireDns')
    return { operation: 'expireDns', text: '[模拟时钟已推进 120 秒]' }
  }
  if (cmd === 'date' && lab.tls) {
    if (args.length !== 1 || !['-u', '--utc', '--universal'].includes(args[0])) throw new Error('请使用 date -u 查看 UTC 时间。')
    return { text: 'Mon Dec 14 08:00:00 UTC 2026' }
  }
  if (cmd === 'openssl' && lab.tls) return inspectCertificate(args, lab, resolve, input)
  throw new Error('本命令仅在对应的域名解析或证书练习中可用。')
}
