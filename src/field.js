import { policyDir } from './files.js'
import { endpoint, target } from './access.js'

const ip = 'IP 是 Internet Protocol（网际协议）。'
const addr = ip + '-br 是 brief（简洁），addr 是 address（地址）。'
const route = ip + 'route get 查询实际选路。dev 是 device（设备），src 是 source（源地址），via 后是下一跳。'
const head = 'curl 可记作 Client for URLs。-I 对应 --head，发出 HTTP HEAD 请求，只读取响应头。'
const site = 'X-Site: portal-preview'
const external = 'http://203.0.113.80:18080/'
const named = 'http://preview.test:8080/'
const envHint = 'printenv 来自 print environment（打印环境变量）。依次看 HTTP、HTTPS 代理和 NO_PROXY 例外。curl 的 HTTP 代理变量用小写 http_proxy。'
const envLine = 'printenv http_proxy HTTPS_PROXY NO_PROXY'
const nss = 'getent 可按 get entries（查询条目）记忆。ahostsv4 是按 IPv4 查询地址的数据库名，STREAM 指流式套接字。'

function read(title, goal, hint, example, marker, note, host = 'client') {
  const cmd = example.split(' ')[0]
  return { host, title, goal, hint, example, note,
    check: r => r.host === host && r.cmd === cmd && r.text.includes(marker) &&
      (cmd !== 'printenv' || 'printenv ' + r.keys.join(' ') === example) &&
      (cmd !== 'firewall-cmd' || !r.permanent) }
}

function snapshot(file, title, goal, hint, marker, note, host = 'server') {
  const path = file.startsWith('/') ? file : policyDir + '/' + file
  return { host, title, goal, hint: 'cat 来自 concatenate（连接并输出）。' + hint, example: 'cat ' + file, note,
    check: r => r.cmd === 'cat' && r.path === path && r.text.includes(marker) }
}

function visit(title, url, marker, note, host = 'client') {
  const task = read(title, '用 curl -I 检查 ' + url + '，对照连接结果、状态和站点标识。', head,
    'curl -I ' + url, marker, note, host)
  return { ...task, check: r => task.check(r) && 'http://' + r.name + ':' + r.port + '/' === url }
}

function choose(title, goal, hint, choices, correct, note, repair = false) {
  return { title, goal, hint, choices, correct, note, action: repair ? 'repair' : 'answer',
    check: r => r.choice === correct }
}

const listen = () => read('核对服务器监听', '在服务器用 ss 显示监听中的 TCP 数字地址、端口和进程。',
  'ss 可按 socket statistics（套接字统计）记忆。-l 是 listening（监听），-t 是 TCP，-n 是 numeric（数字），-p 是 processes（进程）。',
  'ss -ltnp', '192.0.2.20:8080', 'Nginx 正在目标网卡监听 TCP 8080，继续核对到达该网卡的实际流量。', 'server')

const table = expected => read('阅读主路由表', '用 ip 列出主路由表，比较直连网段、默认路由和更具体的条目。',
  ip + 'route show 列出路由。default 对应 0.0.0.0/0，metric 是路由度量值。',
  'ip route show', expected, '先对照地址和前缀长度，再用 route get 看系统为指定目标选了哪条路。')

function lookup(dest, marker, note, title = '核对目标的下一跳') {
  const task = read(title, '用 ip route get 查看前往 ' + dest + ' 的出口和源地址。', route, 'ip route get ' + dest, marker, note)
  return { ...task, check: r => task.check(r) && r.dest === dest }
}

function ping(dest, marker, note) {
  return read('检查 ' + dest + ' 的回显', '用 ping 向 ' + dest + ' 发 2 次回显请求，记录收包数。',
    '-c 是 count（次数）。ICMP 是 Internet Control Message Protocol（网际控制报文协议），回显与网页连接使用的协议不同。',
    'ping -c 2 ' + dest, marker, note)
}

const retry = (url = endpoint) => visit('回到原客户端验收', url, site, '原入口返回 200 和预览站标识。实际验收还要打开页面，检查脚本和接口。')
const office = 'via 198.51.100.1 dev eth0'
const lessons = [
  {
    id: 'subnet', name: '子网与网关', icon: 'network', minutes: 20,
    title: '前三段相同，就能直连吗？',
    intro: '办公机要访问同事的预览机 198.51.100.70。比较两台主机的地址范围，判断请求会直接发给对方，还是交给网关。',
    tasks: [
      read('查看办公机前缀', '在客户端用 ip 简洁显示网卡地址，记下 eth0 后的斜线数字。', addr,
        'ip -br addr', '198.51.100.18/26', 'IPv4 共 32 位，/26 留 6 位给主机，掩码为 255.255.255.192。每段有 64 个地址。'),
      table('198.51.100.0/26'),
      choose('划分地址范围', '198.51.100.18/26 所在子网的完整范围是哪一段？', '在最后一个字节从 0 起，每 64 个地址分一段，包含网络地址和广播地址。',
        ['.0 到 .255', '.0 到 .63', '.1 到 .64'], 1, '本段是 .0 到 .63，常规主机范围为 .1 到 .62。.70 落在下一段。'),
      lookup('198.51.100.1', '198.51.100.1 dev eth0', '网关本身在直连网段内，输出不需要另一个 via。', '检查网关是否直连'),
      lookup('198.51.100.70', office, '访问 .70 要经过 .1。本地选路只说明如何发送，不能保证对端一定可达。'),
      lookup(target, office, '目标没有匹配更具体的路由，采用默认网关。', '验证跨网段选路')
    ],
    question: '另一台主机使用 198.51.100.18/26，哪个地址在它的直连子网内？',
    answers: ['198.51.100.65', '198.51.100.70', '198.51.100.49'], correct: 2,
    explain: '使用地址和前缀一起判断。/26 将最后一个字节分为 0–63、64–127、128–191、192–255 四段。'
  },
  {
    id: 'reach', name: '连通性', icon: 'activity', minutes: 25,
    title: 'ping 不通，预览站就挂了吗？',
    intro: '同事用 ping 检查预览服务器，看到 100% 丢包。请用同一台办公机判断 TCP 8080 上的预览服务是否也有故障。',
    tasks: [
      lookup(target, office, '从 eth0 发出，先验证下一跳。', '确认客户端出口'),
      ping('198.51.100.1', '2 received', '两次回显都成功，说明本次测试能收到网关回复。'),
      ping(target, '100% packet loss', '目标没有回复回显。可能是路径或策略差异，继续测试实际的网页入口。'),
      listen(),
      visit('验证预览站响应', endpoint, site, '同一目标的网页入口返回 200。记录两种测试结果，避免将回显丢包当成网站中断。'),
      choose('给出值班结论', '根据本次测试，应该如何反馈？', '只陈述已有证据，保留测试协议、端口和观察时间。',
        ['目标主机离线', '所有业务都可用', '回显未收到回复，TCP 8080 的预览页已响应'], 2, '已核实目标入口。仍可跟进回显策略，其他接口需要单独验证。')
    ],
    question: '如果网关可以 ping 通，哪一项仍需验证？',
    answers: ['业务端口是否返回预期内容', '本次网关有没有回显', '本次是否发出了 ICMP 请求'], correct: 0,
    explain: '回显、TCP 建连和 HTTP 响应是不同层面的证据。优先复现用户实际访问的入口。'
  },
  {
    id: 'vpn', name: 'VPN 选路', icon: 'route', minutes: 25,
    title: '连上 VPN，只有预览站超时',
    intro: '办公网预览段 192.0.2.0/24 应走 eth0。接入 VPN 后项目库仍可用，预览站却超时。请保留项目库的隧道路由。',
    tasks: [
      visit('复现访问超时', endpoint, 'timed out', '确认访问的协议和端口正确，接着比较两张网卡。'),
      read('识别办公网和隧道', '用 ip 精简显示地址，检查 eth0 和 tun0。', addr + 'VPN 是 Virtual Private Network（虚拟专用网络），tun0 为本题隧道接口。',
        'ip -br addr', '10.8.0.6/32', '客户端有两个可用出口，仅凭网卡状态无法确定访问目标用哪个。'),
      table('192.0.2.20/32 dev tun0'),
      lookup(target, 'dev tun0', '在本题的同一张表里，/32 比 /24 更具体，即使 metric 更大也优先。', '确认目标实际走向'),
      choose('保留项目库访问', '网络管理员确认该单机路由已过期，怎样恢复原路径？', '项目库使用 10.8.0.0/16，预览站应适用现有的 /24 路由。',
        ['由管理员撤回过期的预览站 /32 路由', '只降低默认路由的 metric', '删除所有 VPN 路由'], 0,
        '已模拟撤回这一条过期路由，项目库仍走隧道。', true),
      lookup(target, office, '现在从办公地址 198.51.100.18 经 eth0 发出。', '复查出口变化'),
      retry()
    ],
    question: '在本题的同一张路由表内，匹配目标的 /24 和 /32 哪条更具体？',
    answers: ['按网卡名称排序', '/32', '/24'], correct: 1,
    explain: '先比较匹配前缀。实际环境还可能有策略路由和多张表，需结合具体目标的选路输出。'
  },
  {
    id: 'forward', name: '代理差异', icon: 'proxy', minutes: 20,
    title: '浏览器能开，命令行却返回 403',
    intro: '浏览器和构建终端都在办公机上。按公司策略，预览 IP 应直连，外部依赖仍走代理。找出两个客户端的路径差异。',
    tasks: [
      snapshot('browser.txt', '核对浏览器记录', '查看 browser.txt 里的请求、代理决策和站点标识。', 'DIRECT 表示直连。',
        'DIRECT', '浏览器直连原地址，得到预期预览站。', 'client'),
      visit('重放命令行请求', endpoint, 'Via: 1.1 proxy.test', '403 带有代理标识和策略说明，先检查终端的代理选择。'),
      read('按顺序检查代理变量', '用 printenv 依次查看 http_proxy、HTTPS_PROXY、NO_PROXY。', envHint,
        envLine, 'http://proxy.test:3128' + '\nhttp://proxy.test:3128\nlocalhost,127.0.0.1', '当前例外只有 localhost 和回环地址，目标 IP 仍交给了代理。'),
      choose('同步已批准的例外', '如何只让预览入口使用指定直连路径？', '保留现有例外和其他站点的代理配置。',
        ['清空所有代理', '仅把 192.0.2.20 追加到 NO_PROXY', '修改服务器文件权限'], 1, '已在模拟终端追加审批范围内的预览地址。', true),
      read('复查直连列表', '用 printenv 单独读取 NO_PROXY，核对原有条目。', envHint, 'printenv NO_PROXY',
        'localhost,127.0.0.1,192.0.2.20', '原有条目保留，目标地址已加入。'),
      retry()
    ],
    question: '浏览器和 curl 对同一地址给出不同结果，应该先比对什么？',
    answers: ['各自实际使用的代理和直连规则', '服务器磁盘容量', '浏览器字体设置'], correct: 0,
    explain: '不同客户端读取代理配置的方式可能不同。核对各自的路径和响应来源，避免误改站点。'
  },
  {
    id: 'resolver', name: 'Hosts 解析', icon: 'dns', minutes: 20,
    title: 'DNS 已更新，终端还在访问旧站',
    intro: 'preview.test 已迁移到 192.0.2.20。办公机使用 Linux 系统解析器，旧站暂时仍在线。请确认请求究竟命中了哪台机器。',
    tasks: [
      visit('辨认当前站点', named, 'X-Site: preview-old', '旧站也能返回 200。先对比 DNS 和系统返回的地址。'),
      read('查询 DNS 记录', '用 dig 查询 preview.test 的 A 记录，只显示简答。', 'dig 是 Domain Information Groper，A 是 Address（地址），+short 简化输出。',
        'dig preview.test A +short', target, 'DNS 回答是新地址，继续检查系统提供给应用的结果。'),
      read('查询系统解析结果', '用 getent 查询 preview.test 的 IPv4 地址。', nss,
        'getent ahostsv4 preview.test', '192.0.2.10 STREAM', '系统返回旧地址。检查本机的名称服务顺序。'),
      snapshot('/etc/nsswitch.conf', '确认名称服务顺序', '读取 /etc/nsswitch.conf 的 hosts 行。', 'NSS 是 Name Service Switch（名称服务切换），conf 是 configuration（配置）。',
        'hosts: files dns', '这里先查本地文件，命中时直接返回。', 'client'),
      snapshot('/etc/hosts', '找出旧地址来源', '读取 /etc/hosts，核对 preview.test 的映射。', '每条记录从地址开始，后面跟主机名。',
        '192.0.2.10 preview.test', '旧映射优先于 DNS，单纯等待 DNS 缓存到期无法解决。', 'client'),
      choose('恢复按 DNS 解析', '迁移已经完成，旧的测试映射不再需要。', '只清理该域名的临时覆盖，保留其他本地名称。',
        ['重复更新 DNS', '只清浏览器缓存', '移除 preview.test 的旧 hosts 映射'], 2, '本地临时映射已移除，保留 localhost。', true),
      read('重新查询系统地址', '再次用 getent 查询 preview.test 的 IPv4 地址。', nss,
        'getent ahostsv4 preview.test', '192.0.2.20 STREAM', '系统解析已与 DNS 一致。'),
      retry(named)
    ],
    question: 'dig 已返回新地址，哪种检查能直接验证本题中系统解析器的结果？',
    answers: ['再查一次 DNS', 'getent ahostsv4 preview.test', '查看服务器监听端口'], correct: 1,
    explain: '本题应用使用系统解析器。有独立 DNS 缓存或自定义解析方式的客户端还需单独确认。'
  },
  {
    id: 'handshake', name: 'TCP 记录', icon: 'activity', minutes: 30,
    title: '等了 30 秒，超时发生在哪一段？',
    intro: '预览入口偶发 504。服务器已有一次失败请求的 TCP 摘要和上游日志。用请求编号把两份历史记录关联起来。',
    tasks: [
      visit('记下请求编号', endpoint, 'X-Request-ID: req-72', '网关返回 504，编号为 req-72。先确认到网关的连接过程。'),
      snapshot('tcp.log', '阅读握手记录', '查看 tcp.log，对照两端地址、端口、方向和时间。',
        'TCP 是 Transmission Control Protocol。SYN 是 synchronize（同步），ACK 是 acknowledgment（确认）。',
        'SYN-ACK', '同一连接先有 SYN、反向 SYN-ACK、再有 ACK，随后收到了 HEAD 请求。握手只花了约 8 毫秒。'),
      choose('定位等待阶段', '从记录看，约 30 秒的间隔出现在何处？', '比较第三个包、HEAD 与 HTTP 504 的时间。这里展示的是历史摘要。',
        ['发出 HEAD 到收到 504 之间', 'SYN 到 SYN-ACK 之间', '最后一个 ACK 之前'], 0, '请求已到网关。需要继续确认上游发生了什么。'),
      snapshot('upstream.log', '关联上游日志', '读取 upstream.log，找到相同请求编号和对应实例的健康状态。', 'upstream 指网关转发请求的上游服务。req 来自 request（请求）。',
        'req-72 web-01', 'web-01 等待响应头超时且健康检查失败，web-02 健康。'),
      choose('恢复预览流量', '已确认 web-02 容量充足，有审批可暂时调整实例。怎么降低影响？', '依据请求编号和健康状态，仅隔离已确认异常的节点。',
        ['调整办公网默认路由', '只增加所有请求的等待时间', '临时摘除 web-01，由 web-02 接收请求并跟进异常实例'], 2,
        '已回放流量切换。两份历史记录保持原样，新的请求才能验证当前状态。', true),
      retry()
    ],
    question: '只看到重复 SYN，没有握手应答，能直接判断是哪台防火墙丢包吗？',
    answers: ['能，必然是服务器', '不能，还要核对观察位置、双向路径和策略记录', '能，必然是客户端'], correct: 1,
    explain: '一处观测只能说明该处看到了什么。对齐方向、时间和请求编号后再定位。'
  },
  {
    id: 'mapping', name: '端口映射', icon: 'cloud', minutes: 25,
    title: '内网能访问，外部入口却被拒绝',
    intro: '同事通过 203.0.113.80:18080 访问预览站。边界网关会转换目标地址和端口。找出入口与后端的对应关系。',
    tasks: [
      visit('复现外部访问失败', external, 'Connection refused', '本次连接被拒绝，检查映射后的真实目标。'),
      snapshot('mapping.txt', '读取网关映射快照', '在服务器读取 mapping.txt，写下箭头两端的地址与端口。',
        'NAT 是 Network Address Translation（网络地址转换）。DNAT 中的 D 是 Destination（目标）。',
        '192.0.2.20:8081', '网关当前将外部 18080 转发到内部 8081。'),
      listen(),
      visit('验证内网入口', endpoint, site, '服务器访问网卡地址的 8080 正常，映射指向的 8081 没有监听。', 'server'),
      choose('对齐映射目标', '保留对外公布的端口，只修复映射中的错误。', '比较网关目标与 ss 显示的本地地址。',
        ['将外部 18080 映射到 192.0.2.20:8080', '只修改浏览器缓存', '把外部入口改成 8081，后端不变'], 0,
        '已回放变更，外部入口与来源限制不变。', true),
      snapshot('mapping.txt', '复查转发目标', '再次查看 mapping.txt，核对外部端口和内部端口。', 'DNAT 表示目标地址转换。',
        '192.0.2.20:8080', '外部 18080 现在对应实际监听的 8080。'),
      retry(external)
    ],
    question: '验收入口映射变更时哪项最有说服力？',
    answers: ['仅检查内网回环地址', '只看端口映射配置', '从原客户端请求原外部入口并核对站点'], correct: 2,
    explain: '客户端访问的是对外入口。内部监听与边界映射都需要核对，最终用原访问路径验收。'
  },
  {
    id: 'incident', name: '访问故障实战', icon: 'wall', minutes: 30, evidence: 4,
    title: '10:20 之后，预览站突然打不开了',
    intro: '办公机直连 http://192.0.2.20:8080/ 超时。服务器由 firewalld 管理。手动切换主机，按任意顺序收集四项证据，再提交原因、处理并验收。',
    tasks: [
      visit('客户端访问结果', endpoint, 'timed out', '客户端确实出现连接超时。'),
      listen(),
      snapshot('ingress.log', '故障前后的入口记录', '在服务器读取归档的 ingress.log，对比变更前后进入 ens3 的来源。',
        'SRC 是 source（来源），DST 是 destination（目标），DPT 是 destination port（目标端口），NAT 表示网络地址转换。',
        'SRC=203.0.113.9', '10:20 启用办公出口转换。此后服务器看到新来源，记录显示 DROP。'),
      read('服务器运行时策略', '在服务器用 firewall-cmd 查看 ens3 所在 public 区的全部运行时规则。',
        'cmd 是 command（命令）。--zone 指定区域，--list-all 列出配置。不加 --permanent，查看当前生效的策略。',
        'firewall-cmd --zone=public --list-all', '198.51.100.18/32', '策略只允许原办公地址访问 TCP 8080。', 'server'),
      choose('提交故障原因', '综合四份证据，哪一项能够解释这次中断？', '对照故障时间、真实来源、协议与当前允许范围。',
        ['Nginx 只监听回环地址', '出口转换改变了来源，服务器仍只允许旧地址', '浏览器访问了错误端口'], 1,
        '已定位到来源与规则不匹配。现有规则中的 UDP 端口项无法解决这个问题。'),
      choose('选择处置方案', '审批确认 203.0.113.9 是这台办公机的独占新出口，旧地址已停用。如何恢复？', '仅更新获准的来源，保持业务协议与端口不变。',
        ['增加 UDP 端口项', '仅重启预览服务', '将 TCP 8080 富规则来源更新为 203.0.113.9/32，同步运行时和永久配置'], 2,
        '已模拟更新。原入口日志是历史快照，可切换到服务器再查当前策略。', true),
      retry()
    ],
    question: '向值班同事提交复盘，应保留哪组关键证据？',
    answers: ['故障时间、转换前后来源、规则差异和原入口复测结果', '只有修复后的截图', '只记录 ping 的结果'], correct: 0,
    explain: '10:20 的出口转换改变了实际源地址。将策略限定到获准的新出口并复测，保留时间线和回退依据。'
  }
]

export const fieldLessons = lessons.map(lesson => ({ ...lesson, start: policyDir, access: 'field' }))
