import { commandsFor } from './shell.js'

export function renderReference(lesson, filter) {
  const guide = lesson.access && !filter ?
    '<h3>浏览器打不开目标 IP</h3>' +
    '<p>先记录实际请求的协议、地址、端口和时间。比对浏览器与客户端 curl 的结果，留意代理、VPN 和重定向。</p>' +
    '<div class="ref"><strong>连接被拒绝</strong>核对服务端口和 ss 的监听地址。仅监听 127.0.0.1 时，办公机无法连接。策略主动拒绝也可能出现同样的提示。</div>' +
    '<div class="ref"><strong>连接超时</strong>从客户端选路和出口策略查起，再看主机防火墙、安全组、子网 ACL 和回程。按实际源地址与端口核对日志。</div>' +
    '<div class="ref"><strong>收到 403 / 404</strong>先确认响应来自代理、网关还是应用，再查站点权限和路径。HTTPS 证书报错时核对访问域名与证书。</div>' : ''
  return guide + '<p>示例路径取决于当前目录。grep 按普通文本匹配。请按本章提示选择访问地址和操作主机。所有操作均为模拟。</p>' +
    commandsFor(lesson).filter(([name]) => !filter || name === filter).map(([name, desc, example]) =>
      '<div class="ref"><strong>' + name + '</strong>' + desc + '<code>' + example + '</code></div>'
    ).join('')
}
