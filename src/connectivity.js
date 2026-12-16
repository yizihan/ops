import { policyDir } from './files.js'
import { endpoint } from './access.js'

const headHint = 'curl 可记作 Client for URLs。-I 对应 --head，只发 HTTP HEAD 请求。'
const timeoutHint = headHint + '--connect-timeout 3 把建连等待限制为 3 秒。TCP 是 Transmission Control Protocol（传输控制协议）。'
const firewall = 'firewall-cmd 是 firewalld 的管理工具，cmd 是 command（命令）。'
const ufw = 'UFW 是 Uncomplicated Firewall（简易防火墙）。'
const server = 'server'
const client = 'client'

function probe(outcome) {
  const success = outcome === 200
  const refused = outcome === 7
  return {
    host: client,
    title: success ? '从原客户端复测' : '复现浏览器访问失败',
    goal: '用 curl -I 请求 ' + endpoint + '，设 3 秒建连超时。' +
      (success ? '确认状态码和 X-Site 都符合预期。' : '记录错误信息。'),
    hint: timeoutHint + '显式保留端口 8080。只输入 IP 时，HTTP 默认访问 80。',
    example: 'curl -I --connect-timeout 3 ' + endpoint,
    check: r => r.cmd === 'curl' && r.host === client && !r.loopback && r.port === 8080 && r.timeout === 3 &&
      (success ? r.fixed && r.status === 200 && r.text.includes('X-Site: portal-preview') : r.exitCode === outcome),
    note: success ? '原客户端收到了预览站的 200。若浏览器仍失败，核对实际请求的协议、端口、代理与重定向。HTTPS 还要核对证书域名。'
      : refused ? '本次错误 7 伴随 Connection refused，连接被明确拒绝。监听地址不对或策略主动拒绝都可能造成这个现象。'
        : '本次错误 28 发生在建连阶段。超时本身不能判断哪一层丢了包，先确认服务器确实在目标地址监听。'
  }
}

function listen(bound, fixed = false) {
  return {
    host: server, title: fixed ? '复查网卡监听' : '检查服务监听范围',
    goal: '在服务器用 ss 看 TCP 监听端口、数字地址和进程，核对 8080 对应的本地地址。',
    hint: 'ss 可按 socket statistics（套接字统计）记忆。-l 是 listening（监听），-t 是 TCP，-n 是 numeric（数字地址），-p 是 processes（进程）。看 Local Address 一列。',
    example: 'ss -ltnp',
    check: r => r.cmd === 'ss' && r.host === server && r.bound === bound && r.fixed === fixed,
    note: bound ? '目标网卡 192.0.2.20 上已有 TCP 8080 监听。监听只说明进程准备接收连接，客户端能否到达还需单独验证。'
      : '这里只有 127.0.0.1:8080，属于本机回环地址。即使防火墙允许 8080，外部客户端也连不到这个监听地址。'
  }
}

function decision(goal, hint, choices, correct, note) {
  return {
    host: server, title: '选择修复方案', action: 'repair', goal, hint, choices, correct, note,
    check: result => result.choice === correct
  }
}

function zoneList(permanent, allowed) {
  return {
    host: server, title: permanent ? '对照永久配置' : '检查当前生效的策略',
    goal: '查看 public 区的' + (permanent ? '永久配置' : '运行时配置') + '，同时核对 target、services、ports 和 rich rules。',
    hint: firewall + '--zone 选择区域，--list-all 列出该区规则。' +
      (permanent ? '加 --permanent 读取持久配置。' : '不加 --permanent 才是当前运行时。UDP 是 User Datagram Protocol（用户数据报协议）。'),
    example: 'firewall-cmd ' + (permanent ? '--permanent ' : '') + '--zone=public --list-all',
    check: r => r.cmd === 'firewall-cmd' && r.view === 'public' && r.permanent === permanent && r.allowed === allowed,
    note: permanent ? '永久配置已有来源 198.51.100.18/32 的 TCP 8080 放行规则。/32 表示单个 IPv4 地址。当前运行时缺少这条规则。'
      : allowed ? '运行时富规则已允许 203.0.113.9/32 访问 TCP 8080。还需要核对服务器实际看到的来源。'
        : 'public 的默认目标为 DROP。http 服务对应 80，8080/udp 不能匹配网页的 TCP 请求，当前也没有对应的富规则。'
  }
}

function evidence(file, title, goal, hint, marker, note) {
  return {
    host: server, title, goal, hint: 'cat 来自 concatenate（连接）。' + hint,
    example: 'cat ' + file,
    check: r => r.cmd === 'cat' && r.path === policyDir + '/' + file && r.text.includes(marker),
    note
  }
}

export const accessLessons = [
  {
    id: 'listen', name: 'IP 访问', icon: 'route', minutes: 20, start: policyDir, access: true,
    title: '本机能开，浏览器却被拒绝',
    intro: '同事访问 http://192.0.2.20:8080/ 被拒绝。办公端到预览网卡的策略已获准。终端随任务切换客户端和服务器，也可以手动切换复查。',
    tasks: [
      probe(7),
      {
        host: client, title: '确认客户端从哪里发出请求',
        goal: '用 ip route get 查看客户端到 192.0.2.20 的出口、下一跳和源地址。',
        hint: 'IP 是 Internet Protocol（网际协议）。route get 查询选路，via 后是下一跳，dev 是 device（设备），src 是 source（源地址）。',
        example: 'ip route get 192.0.2.20',
        check: r => r.cmd === 'ip' && r.host === client && r.view === 'route',
        note: '客户端会从 198.51.100.18 发出请求。有本地路由不能证明整条路径畅通，经过地址转换后服务器看到的源地址也可能不同。'
      },
      {
        host: server, title: '核对目标服务器的地址',
        goal: '终端已切到服务器。用 ip 简洁列出网卡地址，确认 192.0.2.20 确实属于这台主机。',
        hint: 'IP 是 Internet Protocol。-br 是 brief（简洁），addr 是 address（地址）。lo 是 loopback（回环接口）。',
        example: 'ip -br addr',
        check: r => r.cmd === 'ip' && r.host === server && r.view === 'addr',
        note: '目标地址在 ens3 上，127.0.0.1 在 lo 上。接下来确认服务究竟监听了哪一个地址。'
      },
      listen(false),
      {
        host: server, title: '从服务器回环地址验证',
        goal: '在服务器用 curl -I 请求 http://127.0.0.1:8080/，看服务本身是否响应。',
        hint: headHint + '127.0.0.1 始终指向执行命令的这台机器。请核对终端上方的选中主机。',
        example: 'curl -I http://127.0.0.1:8080/',
        check: r => r.cmd === 'curl' && r.host === server && r.loopback && r.status === 200,
        note: '本机服务正常。只有回环地址能访问，问题出在服务的监听范围。'
      },
      decision('预览服务只需保留本机访问并服务指定网卡。选择范围最小的调整。', '对照 ss 的本地地址。这里只模拟已审批变更，实际操作应核对服务配置和访问范围。',
        ['仅调整客户端 DNS 缓存', '保留回环监听，增加 192.0.2.20:8080 监听', '只增加 8080/udp 的入站规则'], 1,
        '已模拟在指定网卡增加监听，原有访问策略和回环监听保持不变。'),
      listen(true, true), probe(200)
    ],
    question: '浏览器收到了目标站点的 HTTP 403。接下来优先查什么？',
    answers: ['再开一个 TCP 端口', '把域名改成 127.0.0.1', '核对返回响应的网关、站点访问控制和应用权限'],
    correct: 2,
    explain: '收到 HTTP 响应说明已经连接到某个 HTTP 服务。先确定响应来自哪里，再检查这一层的访问控制。'
  },
  {
    id: 'zones', name: '防火墙区域', icon: 'wall', minutes: 25, start: policyDir, access: true,
    title: '端口已登记，为什么仍超时',
    intro: '本章服务器使用 firewalld。审批允许办公机 198.51.100.18 访问 TCP 8080，管理员说规则已经写入。核对它是否正在正确的区域生效。',
    tasks: [
      probe(28), listen(true),
      {
        host: server, title: '确认 firewalld 运行状态',
        goal: '在服务器使用 firewall-cmd 检查守护进程的运行状态。',
        hint: firewall + '--state 查询状态，firewalld 末尾的 d 表示 daemon（守护进程）。',
        example: 'firewall-cmd --state',
        check: r => r.cmd === 'firewall-cmd' && r.view === 'state' && r.text === 'running',
        note: '服务正在运行。下一步需要定位流量进入的区域，不能只查默认区域。'
      },
      {
        host: server, title: '找到入口网卡的区域',
        goal: '用 firewall-cmd 列出活动区域，确认接收请求的 ens3 属于哪个区域。',
        hint: firewall + '--get-active-zones 表示获取活动区域。也留意是否有按来源绑定的区域。',
        example: 'firewall-cmd --get-active-zones',
        check: r => r.cmd === 'firewall-cmd' && r.view === 'zones' && r.text.includes('ens3'),
        note: '本例 ens3 属于 public，没有按来源分流到其他区域。按 public 继续检查。'
      },
      zoneList(false, false), zoneList(true, true),
      decision('审批仅限一台办公机。选出既符合审批又能让当前访问生效的方案。', '核对来源、TCP、目标端口以及运行时与永久配置的差异。',
        ['由管理员将已审批的单地址 TCP 富规则同步到运行时', '只重复写入永久配置', '把 public 的 TCP 8080 向所有来源放行'], 0,
        '已模拟同步单地址规则。可以重查运行时列表。--query-port 仅查询直接端口项，返回 no 也不能排除富规则或服务放行。'),
      probe(200)
    ],
    question: 'public 的 ports 中只有 8080/udp。能否据此判断浏览器的 TCP 8080 一定可达？',
    answers: ['端口数字相同就能访问', '不能，还要核对协议、来源和生效规则', '永久配置永远优先于运行时'],
    correct: 1,
    explain: '按流量实际进入的区域检查运行时，再对比永久配置。服务、端口、富规则都可能影响判断。'
  },
  {
    id: 'rules', name: '规则顺序', icon: 'rules', minutes: 25, start: policyDir, access: true,
    title: '有允许规则，为什么不命中',
    intro: '另一台 Ubuntu 预览机由 UFW 管理，使用 iptables-nft 后端。办公机 198.51.100.18 的允许规则已经存在，但浏览器仍超时。',
    tasks: [
      probe(28), listen(true),
      {
        host: server, title: '查看 UFW 默认策略',
        goal: '用 ufw 查看详细状态，核对 incoming 和 outgoing 的默认动作。',
        hint: ufw + 'status 看状态，verbose 表示详细输出。incoming 是入站，outgoing 是出站。',
        example: 'ufw status verbose',
        check: r => r.cmd === 'ufw' && r.view === 'verbose',
        note: '默认拒绝入站，显式规则里同时出现了网段拒绝和单地址允许。接下来按顺序检查。'
      },
      {
        host: server, title: '核对编号与来源范围',
        goal: '用 ufw 查看带编号的规则，找出 198.51.100.18 会匹配的两条记录。',
        hint: ufw + 'status numbered 显示编号。198.51.100.0/24 包含 198.51.100.18。',
        example: 'ufw status numbered',
        check: r => r.cmd === 'ufw' && r.view === 'numbered',
        note: '第 1 条拒绝整个办公网段，第 2 条才允许单机。更精确的来源不会自动获得更高的优先级。'
      },
      {
        host: server, title: '查看入站链的计数器',
        goal: '用 iptables 列出 ufw-user-input 链，带上数字地址、详细计数和行号。',
        hint: 'IP 是 Internet Protocol。-L 是 list（列出链），-n 是 numeric（数字显示），-v 是 verbose（详细），--line-numbers 显示规则行号。',
        example: 'iptables -L ufw-user-input -n -v --line-numbers',
        check: r => r.cmd === 'iptables' && r.view === 'counts',
        note: 'DROP 规则有命中，ACCEPT 为 0。计数器是累计快照，不能单凭总数断言这些包全部来自本次访问。'
      },
      {
        host: server, title: '对照 nftables 的同一条链',
        goal: '用 nft 查看 ip 协议族、filter 表的 ufw-user-input 链，核对源地址与目标端口。',
        hint: 'nft 是 nftables 的命令行工具。list chain 后依次写协议族、表名、链名。saddr 是 source address，dport 是 destination port。',
        example: 'nft list chain ip filter ufw-user-input',
        check: r => r.cmd === 'nft' && r.view === 'chain',
        note: '这里看到的是同一个后端的两种视图。该链先匹配到 drop，包就不会继续到后面的 accept。实际排查要先确认系统用的是哪种后端。'
      },
      decision('只授权 198.51.100.18 访问预览页，其余办公网段继续拒绝。如何处理？', '本机由 UFW 管理，避免在多套工具里重复维护同一套策略。',
        ['在末尾重复添加单机允许', '删除整个网段的限制', '通过 UFW 将单机 TCP 8080 例外排到网段拒绝之前'], 2,
        '模拟变更已生效。可用 ufw status numbered 复查顺序，再从原客户端验收。'),
      probe(200)
    ],
    question: '同一条链先匹配到终止动作 DROP，后面还有更精确的 ACCEPT，结果如何？',
    answers: ['本次包被丢弃，不再继续匹配该链后面的规则', '更精确的允许自动覆盖拒绝', '最后一条规则总是优先'],
    correct: 0,
    explain: '检查实际经过的链、匹配条件和终止动作。先识别规则由谁管理，再让对应管理工具维护策略。'
  },
  {
    id: 'cloud', name: '云端策略', icon: 'cloud', minutes: 25, start: policyDir, access: true,
    title: '入站放行后仍然超时',
    intro: '云上预览站前有办公网地址转换。安全组有状态，子网 ACL 无状态。用已导出的策略和流量记录，判断请求与回包分别在哪里被拦。',
    tasks: [
      probe(28), listen(true), zoneList(false, true),
      evidence('flow.log', '还原真实来源与回程', '查看 flow.log 中转换后的源地址、源端口和两个方向的结果。',
        'NAT 是 Network Address Translation（网络地址转换）。SYN 表示 synchronize（同步），ACK 表示 acknowledgment（确认）。SYN-ACK 是握手应答。IN、OUT 以服务器侧为参照。',
        '203.0.113.9:53124', '服务器看到 203.0.113.9:53124。请求目标是 8080，回包目标却是 53124。记录显示入站接受，出站被拒绝。'),
      evidence('security-group.txt', '核对实例绑定的安全组', '查看 security-group.txt，确认网卡目标、来源、协议、目标端口和状态跟踪方式。',
        'sg 是 security group（安全组）。stateful 表示有状态，已放行请求的响应由连接状态跟踪。',
        'sg-preview', '入口安全组允许转换后的地址访问 TCP 8080。本例已允许连接的响应由安全组自动放行，仍需检查子网边界。'),
      evidence('subnet-acl.txt', '核对子网双向端口策略', '查看 subnet-acl.txt，分别按入站、出站的目标端口匹配规则。',
        'ACL 是 Access Control List（访问控制列表）。本题 stateless 表示无状态，按编号从小到大匹配，两方向分别判断。',
        'stateless', '出站规则错把 8080 当成回包的目标端口。实际目标是办公出口的 53124，落到最后的拒绝规则。'),
      decision('本题办公出口固定为 203.0.113.9，已确认转换端口池为 49152–65535。选择合适的回程策略。', '依据本题出口的端口池匹配返回流量，范围还要覆盖下一次连接可能使用的端口。',
        ['只在安全组重复放行入站 8080', '子网 ACL 出站允许到 203.0.113.9/32 的 TCP 49152–65535，排在兜底拒绝之前', '只对本次的 53124 增加永久例外'], 1,
        '已回放批准的子网策略。可重新查看 subnet-acl.txt。flow.log 保留故障时的历史快照，复测需要重新发起请求。'),
      probe(200)
    ],
    question: '换一套网络时，该如何确定无状态 ACL 的回程目标端口？',
    answers: ['固定使用服务监听端口', '始终使用本题的范围', '先确认实际客户端或转换网关使用的源端口范围'],
    correct: 2,
    explain: '记录协议、源和目标地址、端口、时间与方向，核对实际绑定的安全组和子网策略。端口池与状态跟踪能力要按环境确认。'
  }
]
