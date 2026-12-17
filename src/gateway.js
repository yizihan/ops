import { change, choice, file, lesson, step, view } from './practice.js'

const nginx = view('nginx -t', 'nginx -t 是 test（测试），检查磁盘配置和引用文件。', 'nginx: syntax is ok\nnginx: configuration file test is successful', { action: 'validate' })
const reload = view('nginx -s reload', 'nginx -s 是 signal（信号），reload 请求主进程重新加载配置。',
  'nginx: signal process started', { action: 'activate' })
const apply = () => [
  step(nginx, '检查候选配置', '用 Nginx 的测试模式检查磁盘配置。', 'test is successful', '语法检查已通过，当前请求仍按旧配置处理。'),
  step(reload, '重载并等待切换', '向 Nginx 主进程发送 reload 信号。', 'signal process started', '已模拟新工作进程接管请求。接下来根据现场数据验收。')
]
const config = (before, after) => view('nginx -T', 'nginx 大写 -T 会测试并打印配置。本题只展示与故障有关的磁盘配置片段。',
  change(before, after))
const active = (before, after) => change(before, before + '\n' + after, 'activate')
const upstream = config('upstream shop { server web-01:8080; server web-02:8080; }',
  'upstream shop { server web-01:8080; server web-02:8080 down; }')
const traffic = file('upstream.log', active('09:00 req-21 web-01:8080 200\n09:00 req-22 web-02:8080 502\n09:01 req-23 web-02:8080 502',
  '09:10 req-24 web-01:8080 200\n09:10 req-25 web-01:8080 200'))
const headHint = 'curl 的 -I（--head）发出 HTTP HEAD 请求。'
const badNode = view('curl -I http://web-02:8080/health', headHint + '这里从网关检查已登记的上游服务。',
  { exitCode: 7, text: 'curl: (7) Failed to connect to web-02 port 8080: Connection refused' })
const origin = 'https://admin.test'
const preflight = view("curl -i -X OPTIONS -H 'Origin: https://admin.test' -H 'Access-Control-Request-Method: GET' -H 'Access-Control-Request-Headers: X-Request-ID' https://api.test/orders",
  'curl 小写 -i（include）包含响应头，-X（request）指定 OPTIONS，-H（header）添加请求头。模拟浏览器声明来源、方法和自定义头。',
  change({ status: 204, text: 'HTTP/1.1 204 No Content\nAccess-Control-Allow-Origin: ' + origin + '\nAccess-Control-Allow-Methods: GET' },
    { status: 204, text: 'HTTP/1.1 204 No Content\nAccess-Control-Allow-Origin: ' + origin + '\nAccess-Control-Allow-Methods: GET\nAccess-Control-Allow-Headers: X-Request-ID' }, 'activate'))
const cors = config('location /orders { # OPTIONS\n  add_header Access-Control-Allow-Methods GET;\n  # ...\n}',
  'location /orders { # OPTIONS\n  add_header Access-Control-Allow-Methods GET;\n  add_header Access-Control-Allow-Headers X-Request-ID;\n  # ...\n}')
const ws = config('location /events { proxy_pass http://events; proxy_http_version 1.1; }',
  'location /events {\n  proxy_pass http://events;\n  proxy_http_version 1.1;\n  proxy_set_header Upgrade $http_upgrade;\n  proxy_set_header Connection "upgrade";\n}')
const browser = file('browser.log', active('10:00 GET /events HTTP/1.1   Upgrade=websocket   status=400',
  '10:10 GET /events HTTP/1.1   status=101 Switching Protocols\n10:11 event=order.updated received'))
const app = file('events.log', active('10:00 GET /events Upgrade=missing Connection=close status=400',
  '10:10 GET /events Upgrade=websocket Connection=upgrade status=101'))
const zone = 'limit_req_zone $binary_remote_addr zone=orders:10m rate=3r/s;'
const limit = config(zone + '\nlocation /orders { limit_req zone=orders; limit_req_status 429; }',
  zone + '\nlocation /orders { limit_req zone=orders burst=2 nodelay; limit_req_status 429; }')
const bursts = file('burst.log', active('11:00:00.000 client=A 200 PASSED\n11:00:00.000 client=A 429 REJECTED\n11:00:00.000 client=A 429 REJECTED\n11:00:00.000 client=A 429 REJECTED',
  '11:05:00.000 client=A 200 PASSED\n11:05:00.000 client=A 200 PASSED\n11:05:00.000 client=A 200 PASSED\n11:05:00.000 client=A 429 REJECTED'))

export const gatewayLessons = [
  lesson({
    id: 'balance', name: '负载均衡', icon: 'network', minutes: 25,
    title: '同一个入口，为什么有时正常有时 502',
    intro: '商城网关后有两个节点。当前关闭失败重试，每条记录只有一次上游尝试。用已有日志定位异常节点，在获批窗口临时摘除并核对新流量。',
    tasks: [
      step(traffic, '按请求号关联节点', '用 cat 阅读 upstream.log，比较节点和状态码。', ['req-22', '502'], '两次 502 都关联 web-02，先从网关分别验证两个健康入口。'),
      step(upstream, '查看上游池', '用 nginx 大写 -T 查看 upstream 成员。', 'server web-02:8080;', '两个节点当前都参与分配，服务端口均为 8080。'),
      step(view('curl -I http://web-01:8080/health', headHint, 'HTTP/1.1 200 OK\nX-Node: web-01'), '检查节点一', '用 curl 查看 http://web-01:8080/health 的响应头。', '200 OK', '节点一可响应，监控也确认它有余量承接本轮流量。'),
      step(badNode, '检查节点二', '同样检查 http://web-02:8080/health。', 'Connection refused', '节点二连接被拒绝，与网关失败样本一致。'),
      choice('选择临时止损方式', '已批准暂时只让健康实例接流量，要求保留故障节点配置。', 'upstream 服务器参数 down 可以暂时标记节点不可用。',
        ['给节点二双倍权重', '仅将 web-02 标为 down', '让所有请求都重试同一节点'], 1, '已模拟写入候选配置。容量和单点风险需要持续观察。'),
      ...apply(),
      step(traffic, '检查新请求去向', '再次读取 upstream.log，按时间分开旧请求和新请求。', ['req-24 web-01:8080 200', 'req-25 web-01:8080 200'], '新探测都到了节点一。临时摘除恢复了入口，节点二仍需单独修复。')
    ],
    question: '入口恢复后，怎样判断被摘除的节点可以重新接入？',
    answers: ['直接去掉 down', '只看入口当前的 200', '单独验收该节点健康和业务响应，再逐步恢复并观察'], correct: 2,
    explain: '恢复整体入口和修复单个实例需要不同的证据。重新接入前先验证异常节点。',
    summary: ['将 502 与上游地址、请求号关联，直接比较两个已登记节点的健康响应。', '确认健康节点容量足够，暂时把故障节点标为 down，检查并重载配置。', '用新的请求样本核对去向和状态，保留原错误记录并继续跟进故障节点。']
  }),
  lesson({
    id: 'cors', name: '跨域预检', icon: 'proxy', minutes: 25,
    title: 'OPTIONS 已经返回 204，浏览器仍拦截请求',
    intro: '管理端从 https://admin.test 跨域读取订单，GET 新增了 X-Request-ID。这里不携带凭据。核对浏览器需要的许可，再分别检查预检和实际请求。',
    tasks: [
      step(file('browser.txt', 'Origin: https://admin.test\nGET https://api.test/orders\nRequest header: X-Request-ID\nBlocked at preflight'),
        '还原浏览器请求', '用 cat 阅读 browser.txt，记录来源、方法和自定义请求头。', 'X-Request-ID', '浏览器在发送业务请求前检查跨域许可。Origin 要核对协议、域名和端口。'),
      step(preflight, '复现预检', '用 curl 对 https://api.test/orders 发 OPTIONS，声明来源、GET 和 X-Request-ID，显示响应头。', r => r.status === 204 && !r.text.includes('Allow-Headers'), '状态码为 204，来源和方法已允许，响应中缺少对自定义头的许可。'),
      step(cors, '查看预检配置', '用 nginx -T 查看 /orders 的 OPTIONS 相关片段。', 'Allow-Methods GET', '片段里只配置了方法许可。'),
      choice('选择允许范围', '保留现有来源和方法限制，只满足这次新增的请求头要求。', 'Access-Control-Allow-Headers 指示预检允许的请求头。',
        ['仅在预检中补充允许 X-Request-ID', '只把 204 改成 200', '修改响应正文的 JSON 格式'], 0, '已写入预检头配置，保留现有精确来源。'),
      ...apply(),
      step(preflight, '复测同一预检', '重复原 OPTIONS 请求，核对来源、方法和请求头许可。', ['Allow-Origin: https://admin.test', 'Allow-Methods: GET', 'Allow-Headers: X-Request-ID'], '这次许可与原请求相符。curl 不会替浏览器执行跨域拦截。'),
      step(view("curl -i -H 'Origin: https://admin.test' -H 'X-Request-ID: req-42' https://api.test/orders",
        'curl -i（include）包含响应头，-H（header）添加请求头，省略 -X 时本例使用 GET。',
        'HTTP/1.1 200 OK\nAccess-Control-Allow-Origin: https://admin.test\nContent-Type: application/json\n\n[]'),
        '核对实际 GET', '用 curl 发送带原 Origin 和 X-Request-ID 为 req-42 的 GET，查看响应头与正文。', ['200 OK', 'Allow-Origin: https://admin.test'], '实际响应也携带了匹配的来源许可。真实验收还要在浏览器确认页面能读取数据。')
    ],
    question: '为什么只看到预检返回 204 仍不够？',
    answers: ['必须返回 HTML', '还需核对请求所需的跨域许可和实际响应', '必须关闭预检'], correct: 1,
    explain: '按浏览器真实请求逐项匹配跨域许可，分别观察预检和实际响应。',
    summary: ['从浏览器记录提取 Origin、方法和自定义请求头，用 OPTIONS 重现预检。', '本例 204 响应缺少允许 X-Request-ID 的头。按实际需要补齐并重载。', '对照预检许可与实际 GET 响应。curl 可查看头部，浏览器端仍需验证脚本能读取响应。']
  }),
  lesson({
    id: 'websocket', name: '实时推送', icon: 'activity', minutes: 25,
    title: '订单列表正常，实时提醒却一直断开',
    intro: '专用 /events 入口使用 HTTP/1.1 WebSocket 握手。浏览器探针会在每次重载后重新连接并等待一条测试事件。比较网关两端的记录。',
    tasks: [
      step(browser, '看客户端握手', '用 cat 阅读 browser.log，找到协议升级请求和状态码。', 'status=400', '客户端发出了 Upgrade=websocket，握手返回 400。'),
      step(app, '核对后端收到的头', '读取 events.log，对照相同时间的请求。', 'Upgrade=missing', '后端没有收到 Upgrade，Connection 为 close。'),
      step(ws, '检查专用代理段', '用 nginx -T 核对 /events 的代理协议与请求头。', 'proxy_http_version 1.1', '上游已经使用 HTTP/1.1。逐跳头要在反向代理中显式处理。'),
      choice('补齐升级请求头', '该路径仅接收 WebSocket 握手，如何把升级意图传给后端？', '比较 Upgrade 和 Connection 两个字段。',
        ['只延长超时', '修改静态资源缓存时间', '传递 Upgrade $http_upgrade，并将 Connection 设置为 upgrade'], 2, '变更只作用于专用 /events 路径。'),
      ...apply(),
      step(app, '检查新握手', '再次读取 events.log，核对 10:10 的两个头和返回码。', 'Connection=upgrade status=101', '后端已接受协议切换，接着查客户端有没有收到消息。'),
      step(browser, '确认业务事件到达', '再读 browser.log，确认协议切换后出现订单测试事件。', ['101 Switching Protocols', 'order.updated received'], '客户端完成握手并收到了事件。长连接是否稳定还要观察空闲超时与断线重连。')
    ],
    question: '握手返回 101 后，还需检查什么？',
    answers: ['业务消息是否按预期送达', '首页图标是否存在', '静态文件是否压缩'], correct: 0,
    explain: '101 说明协议切换成功。业务验收还要验证消息链路。',
    summary: ['核对浏览器和后端同一时刻的握手记录，定位逐跳请求头在哪段缺失。', '专用 WebSocket 路径显式转发升级头，确认上游使用 HTTP/1.1。', '先验证 101，再核对客户端实际收到测试事件。']
  }),
  lesson({
    id: 'throttle', name: '限流实战', icon: 'timing', minutes: 30, evidence: 4,
    title: '一次打开四个卡片，为什么有三个返回 429',
    intro: '预设探针会从同一地址同时请求四张卡片，重载后自动复测。要求在空闲后允许前三个立即通过，第四个拒绝，长期速率保持每秒 3 个。',
    tasks: [
      step(bursts, '读取突发样本', '用 cat 查看 burst.log 中同一毫秒的四个结果。', '11:00:00.000 client=A 429', '第一个放行，随后三个被网关限流。'),
      step(limit, '核对限流维度', '用 nginx -T 查限流键、速率、状态码和突发参数。', 'limit_req zone=orders;', '按客户端地址计数，速率 3r/s，没有额外突发容量。'),
      step(file('error.log', '11:00 limiting requests, excess: 1.000 by zone "orders", client: A'), '关联错误记录', '用 cat 查看 error.log 中命中的区域。', 'zone "orders"', '拒绝由 orders 区产生。'),
      step(file('backend.log', '11:00 requests=1  status=200  latency_ms=12\napproved immediate concurrency=3'), '检查后端容量', '读取 backend.log，核对实际到达量和已批准的瞬时并发。', 'requests=1', '只有一条请求到达后端，容量评估允许瞬间接收三个。'),
      choice('选择突发余量', '空闲后先通过一个正常请求，还需要立刻容纳多少个超额请求？', 'burst 表示额外容量，nodelay 让容量内的突发请求立即处理。',
        ['只调大长期速率', '保留 3r/s，设置 burst=2 nodelay', '设置 burst=3 nodelay'], 1, '候选配置保留原速率和 429，仅增加两个额外位置。'),
      ...apply(),
      step(bursts, '按同一条件复测', '再读 burst.log，按 11:05 的四条记录统计放行与拒绝。', r => r.text.split('\n').filter(s => s.startsWith('11:05') && s.endsWith('PASSED')).length === 3 && r.text.endsWith('429 REJECTED'),
        '空闲后的新一轮瞬时请求有三个通过、一个被拒绝。容量需要时间恢复，持续负载仍受原速率约束。')
    ],
    question: '开启 nodelay 是否意味着长期速率限制失效？',
    answers: ['是，后续请求都立即通过', '是，只限制第一个请求', '否，超额请求仍占用突发容量并按速率释放'], correct: 2,
    explain: '用相同时间条件比较突发行为，再观察持续流量及后端负载。',
    summary: ['用同一毫秒的请求、网关错误和后端计数定位 429 的来源。', '保留 3r/s，按批准的即时容量设置 burst=2 nodelay。', '空闲后回放四个同时请求，预期三个通过一个拒绝。后续持续观察速率与后端承载。']
  })
]
