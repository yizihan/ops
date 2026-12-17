import { build, bundle, bundleSize, checks, checkScript, config, confDir, context, current, deployScript, dockerfile, home, imageLines, logs, manifest, migration, portalError, project, proxy, root, site, snapshot, style, workspace } from './files.js'
import { binding, image } from './docker.js'
import { diskDates, liveDates } from './network.js'
import { logLessons } from './reports.js'
import { accessLessons } from './connectivity.js'
import { fieldLessons } from './field.js'
import { diagnosticLessons } from './diagnostics.js'
import { serviceLessons } from './service.js'
import { recoveryLessons } from './recovery.js'
import { workshopLessons } from './workshops.js'

const asset = 'app.b72d.js'
const access = logs + '/access.log'
const failed = '"GET /assets/' + asset + ' HTTP/1.1" 404'
const order = '/orders/42'
const css = '/assets/theme.css'
const response = (uri, status) => r => r.cmd === 'curl' && r.uri === uri && r.status === status
const curlHint = 'curl 可记作 Client for URLs（访问网址的客户端）。大写 -I 对应 --head，用 HTTP HEAD 请求只看响应头，不下载正文。'
const digHint = 'dig 是 Domain Information Groper（域名查询工具）。A 表示 Address（地址），用来查 IPv4。'
const answerHint = '+noall 先关闭各输出区，+answer 再显示回答区。TTL 是 time to live（生存时间），单位为秒。'
const dnsPage = version => r => r.cmd === 'curl' && r.scheme === 'http' && !r.override && r.status === 200 && r.version === version
const x509Hint = 'x509 读取 X.509 证书。-noout 是 no output（省略证书正文），-dates 显示起止时间。'
const liveHint = 's_client 测试 TLS 连接。-connect 指定地址，-servername 发送 SNI（Server Name Indication，服务器名称指示），-no-interactive 关闭交互。| 把输出传给下一条命令。' + x509Hint
const onlineCertificate = renewed => r => r.cmd === 'openssl' && r.operation === 'x509' && r.source === 'live' &&
  r.renewed === renewed && r.text.includes('notAfter=')
const grepHint = 'grep 源自 g/re/p（global / regular expression / print），意为搜索全文并打印匹配行。本练习按普通文本匹配。'
const socketHint = 'ss 可记作 socket statistics（套接字统计）。-l 是 listening（监听），-t 是 TCP（传输控制协议），-n 是 numeric（用数字显示地址和端口），-p 是 processes（显示进程）。'
const diskHint = 'df 可记作 disk free（磁盘余量）。-h 是 human-readable（易读单位），. 表示当前目录。'
const health = '/api/health'
const bashHint = 'Bash 是 Bourne Again Shell 的缩写。bash 后先写脚本名，再写传给脚本的参数。'
const writeLine = i => ({
  write: true,
  example: "echo '" + checks[i] + "' " + (i ? '>>' : '>') + ' check.sh',
  check: r => r.cmd === 'echo' && r.written === i + 1
})
const ranScript = (path, version, code) => r => r.cmd === 'bash' && r.path === path &&
  r.checked === 'releases/' + version && r.exitCode === code
const statusOf = (version, code) => r => r.cmd === 'echo' && r.lastCheck === 'releases/' + version && r.text === String(code)
const chunk = '/assets/orders.js'
const writeImageLine = i => ({
  write: true, action: 'writeDockerfile',
  example: "echo '" + imageLines[i] + "' " + (i ? '>>' : '>') + ' Dockerfile',
  check: r => r.cmd === 'echo' && r.path === dockerfile && r.written === i + 1
})
const dockerAction = name => r => r.cmd === 'docker' && r.operation === name
const local = 'http://127.0.0.1:8080'
const orderApi = '/api/orders/42'
const apiLog = (path, code) => r => dockerAction('composeLogs')(r) && r.service === 'api' &&
  r.text.includes('HEAD ' + path + ' ' + code)
const jsonResponse = (path, code) => r => r.container === true && response(path, code)(r) && r.text.includes('application/json')
const execHint = 'exec 是 execute（执行）的简写。web 指定命令在哪个服务的容器里运行。'
const apiHint = 'API 是 Application Programming Interface（应用程序编程接口）。'
const entryUrl = 'http://portal.test/index.html'
const scriptUrl = 'http://portal.test' + bundle
const conditionalHint = curlHint + '-H 是 header（请求头）。用单引号包住整个字段，保留 ETag（entity tag，实体标签）两边的双引号。'
const getHint = 'curl 可记作 Client for URLs。-s 是 silent（静默），-o 是 output（输出），/dev/null 丢弃正文。'
const dumpHint = getHint + '-D 是 dump-header（输出响应头），后面的 - 表示在终端显示。'
const measureHint = getHint + '-w 是 write-out（输出统计），%{size_download} 表示下载的正文字节数。'
const compressedHint = '--compressed 请求压缩传输并自动解压。'
const getHeaders = 'curl -s --compressed -D - -o /dev/null ' + scriptUrl
const measureScript = " -o /dev/null -w '%{size_download}' " + scriptUrl
const scriptGet = r => response(bundle, 200)(r) && r.method === 'GET'
const validateEntry = (tag, status) => r => response('/index.html', status)(r) && r.method === 'HEAD' &&
  r.validator === tag && r.text.includes('Cache-Control: no-cache') && r.text.includes('ETag: "v2"')

function updateNginx(title, change, note) {
  return [
    {
      title, goal: '用 diff -u 比较 portal.conf 和 portal.conf.new，找到 ' + change + ' 的改动。',
      hint: 'diff 取自 difference（差异），-u 是 unified（统一格式）。conf 表示 configuration（配置）。先写当前文件，再写候选文件。',
      example: 'diff -u portal.conf portal.conf.new',
      check: r => r.cmd === 'diff' && r.path === config && r.text.includes(change),
      note
    },
    {
      title: '应用候选配置',
      goal: '用 cp 把 portal.conf.new 复制到 portal.conf，保留候选文件。',
      hint: 'cp 是 copy（复制）。conf 表示 configuration（配置）。先写源文件，再写要覆盖的目标文件。',
      example: 'cp portal.conf.new portal.conf',
      action: 'copy',
      check: r => r.cmd === 'cp' && r.path === config,
      note: '磁盘上的配置已更新。用 cat portal.conf 可以核对文件内容，运行中的 Nginx 仍使用旧规则。'
    },
    {
      title: '检查 Nginx 配置',
      goal: '用 nginx 检查新配置能否通过语法测试。',
      hint: '-t 是 test（测试）。检查语法和引用文件，这一步不会重载服务。',
      example: 'nginx -t',
      action: 'test',
      check: r => r.cmd === 'nginx' && r.action === 'test' && r.edited,
      note: '语法检查通过。接下来让运行中的 Nginx 读取新配置。'
    },
    {
      title: '重载并准备复测',
      goal: '向 Nginx 主进程发送 reload 信号，让新规则生效。',
      hint: '-s 是 signal（信号），reload 表示重新加载配置。',
      example: 'nginx -s reload',
      action: 'reload',
      check: r => r.cmd === 'nginx' && r.action === 'reload',
      note: '重载已完成。用同一个地址复测，才能判断新规则是否达到了预期。'
    }
  ]
}

export const lessons = [
  {
    id: 'files', name: '文件与目录', icon: 'folder', minutes: 10, start: home,
    title: '找到前端构建产物',
    intro: '商城刚刚上线。登录服务器，找到部署目录，确认首页加载的是哪个 JavaScript 文件。',
    tasks: [
      {
        title: '确认当前位置',
        goal: '先用 pwd 查看当前工作目录的绝对路径，确认登录后你在哪个目录。',
        hint: 'pwd 是 print working directory 的缩写，意思是显示当前工作目录。直接输入 pwd 并回车。',
        example: 'pwd',
        check: r => r.cmd === 'pwd',
        note: '以 / 开头的是绝对路径。提示符中的 ~ 代表主目录 /home/dev。'
      },
      {
        title: '进入项目目录',
        goal: '商城项目放在 /var/www/shop。用 cd 切换到这个目录。',
        hint: 'cd 是 change directory 的缩写，意思是切换目录。空格后写目标路径，绝对路径从根目录 / 开始。',
        example: 'cd /var/www/shop',
        check: r => r.cmd === 'cd' && r.cwd === site,
        note: 'cd 成功时通常没有输出。再次执行 pwd 可以确认当前位置。'
      },
      {
        title: '查看 dist 目录',
        goal: '用 ls 列出 dist 里的构建产物，找出 HTML 入口和静态资源目录。',
        hint: 'ls 是 list 的简写，列出目录内容。dist 是 distribution（发布产物）的常用简写。用 ls dist 查看子目录，也可以进入 dist 后执行 ls。',
        example: 'ls dist',
        check: r => r.cmd === 'ls' && r.path === site + '/dist',
        note: 'index.html 是页面入口，assets/ 通常存放打包后的 JS 和 CSS。'
      },
      {
        title: '读取首页入口文件',
        goal: '用 cat 读取 dist/index.html，留意 script 标签的 src 属性。',
        hint: 'cat 取自 concatenate（连接）。它会依次输出文件内容，这里只给一个文件，就能读到完整的 HTML。',
        example: 'cat /var/www/shop/dist/index.html',
        check: r => r.cmd === 'cat' && r.path === site + '/dist/index.html' && r.text.includes(asset),
        note: '浏览器将请求 /assets/app.b72d.js。HTML 能打开，还要确认这个文件能否加载。'
      }
    ],
    question: '浏览器接下来会请求哪个脚本？',
    answers: ['/dist/index.html', '/assets/app.b72d.js', '/var/www/shop/dist/assets'],
    correct: 1,
    explain: 'script 的 src 是浏览器请求的 URL 路径。这里的站点根目录对应服务器上的 dist。'
  },
  {
    id: 'logs', name: '日志排查', icon: 'file', minutes: 15, start: logs,
    title: '排查上线后的白屏',
    intro: '商城首页返回 200，用户却只看到白屏。你已进入 Nginx 日志目录，试着找出出错的请求。',
    tasks: [
      {
        title: '查看最近的访问记录',
        goal: '用 tail 读取 access.log 最后 5 行，对比 HTML、JS 和 CSS 的响应状态。',
        hint: 'tail 意为尾部，默认显示最后 10 行。-n 可用 number（数量）来记，-n 5 指定看最后 5 行。请求引号后面的数字是 HTTP 状态码。',
        example: 'tail -n 5 access.log',
        check: r => r.cmd === 'tail' && r.path === access && r.text.split('\n').length === 5 && r.text.includes(failed),
        note: '首页请求成功，脚本请求却返回了 404。页面和它引用的资源需要分别检查。'
      },
      {
        title: '筛选所有 404 请求',
        goal: '用 grep 从完整的 access.log 里筛出所有 404 记录，看看哪个资源反复出错。',
        hint: grepHint + '引号能保留 404 两侧的空格。也可用 |（pipe，管道）把 cat 的输出交给 grep。',
        example: "grep ' 404 ' access.log",
        check: r => r.cmd === 'grep' && r.path === access && r.text.split('\n').length === 2 &&
          r.text.split('\n').every(line => line.includes(failed)),
        note: '两个时刻的请求都指向 app.b72d.js。接下来查错误日志，确认服务器尝试读取的路径。'
      },
      {
        title: '查找 Nginx 报错',
        goal: '用 grep 在 error.log 中搜索 app.b72d.js，找出 Nginx 实际读取的磁盘路径。',
        hint: grepHint + '用脚本名把访问日志和错误日志关联起来。',
        example: 'grep app.b72d.js error.log',
        check: r => r.cmd === 'grep' && r.path === logs + '/error.log' && r.pattern.includes(asset) && r.text.includes('No such file'),
        note: 'No such file or directory 表示目标路径不存在。下一步核对服务器上实际发布的文件名。'
      },
      {
        title: '核对线上脚本版本',
        goal: '用 ls 列出 /var/www/shop/dist/assets 中的文件，对比实际脚本名和请求的文件名。',
        hint: 'ls 是 list 的简写，列出目录内容。当前在日志目录，直接将资源目录的绝对路径传给 ls。',
        example: 'ls /var/www/shop/dist/assets',
        check: r => r.cmd === 'ls' && r.path === site + '/dist/assets',
        note: '磁盘上只有旧的 app.a13c.js，首页引用的是 app.b72d.js。两者的构建版本不一致。'
      }
    ],
    question: '根据日志和文件列表，应该优先怎么修复？',
    answers: ['清空访问日志', '只重启 Nginx', '重新发布同一批构建的 HTML 和静态资源'],
    correct: 2,
    explain: '缺失的脚本导致应用无法挂载。发布时先确保新版静态资源可用，再切换入口，并为缓存了旧页面的用户保留旧资源。'
  },
  {
    id: 'routing', name: 'Nginx 配置', icon: 'server', minutes: 20, start: confDir,
    title: '修复路由刷新 404',
    intro: '从商城后台点进订单页一切正常，按刷新却报 404。你有一份候选配置，先检查改动，再让它生效。',
    tasks: [
      {
        title: '复现订单页 404',
        goal: '用 curl -I 查看 http://portal.test/orders/42 的响应头，模拟直接访问订单页。',
        hint: curlHint + '第一行给出状态码，Content-Type 表示响应类型。',
        example: 'curl -I http://portal.test/orders/42',
        check: response(order, 404),
        note: '站内跳转由前端路由处理。刷新时浏览器会向 Nginx 请求 /orders/42，磁盘上没有这个文件。'
      },
      {
        title: '对比两份站点配置',
        goal: '用 diff -u 对比当前的 portal.conf 和候选的 portal.conf.new，查看 try_files 的变化。',
        hint: 'diff 取自 difference（差异）。-u 代表 unified（统一格式），把两份文件的差异放在一起显示。旧文件写在前面，减号标出删除的行，加号标出新增的行。',
        example: 'diff -u portal.conf portal.conf.new',
        check: r => r.cmd === 'diff' && r.path === config && r.text.includes('$uri/ /index.html'),
        note: '找不到文件或目录时，主路由将回退到 /index.html。/assets/ 有独立规则，缺失资源仍返回 404。'
      },
      {
        title: '替换站点配置',
        goal: '用 cp 将 portal.conf.new 复制为 portal.conf。本练习只改模拟配置，重置可恢复原版。',
        hint: 'cp 是 copy（复制）的简写。先写源文件，再写目标文件。本例只加载以 .conf 结尾的配置，所以要把 .new 文件复制到正式文件名。',
        example: 'cp portal.conf.new portal.conf',
        action: 'copy',
        check: r => r.cmd === 'cp' && r.path === config,
        note: '磁盘配置已更新。现在可以用 cat 看新内容，也可以重试刚才的 curl，运行中的服务还在用旧配置。'
      },
      {
        title: '检查配置语法',
        goal: '运行 Nginx 的配置检查，确认新配置通过测试。',
        hint: '-t 代表 test（测试），让 Nginx 检查配置语法并尝试打开配置引用的文件。看到 test is successful 表示检查通过，此时尚未重载。',
        example: 'nginx -t',
        action: 'test',
        check: r => r.cmd === 'nginx' && r.action === 'test' && r.edited,
        note: '语法检查通过。它无法验证订单页是否返回正确内容，重载后还要复测。'
      },
      {
        title: '重载 Nginx',
        goal: '用 nginx -s 发送 reload 信号，让服务加载新配置。',
        hint: '-s 代表 signal（信号），用于向 Nginx 主进程发送信号。后面的 reload 意为重新加载，让主进程读取新配置并平滑切换工作进程。',
        example: 'nginx -s reload',
        action: 'reload',
        check: r => r.cmd === 'nginx' && r.action === 'reload',
        note: '模拟服务已加载新配置。真实环境中，信号发出后还要确认重载成功。'
      },
      {
        title: '复测同一个订单页',
        goal: '再次用 curl -I 检查 /orders/42，确认现在返回 200 和 text/html。',
        hint: curlHint + '按 ↑ 找回第一步的命令，再对比 /assets/missing.js 的响应。',
        example: 'curl -I http://portal.test/orders/42',
        check: response(order, 200),
        note: '刷新时服务器返回应用入口，前端路由可以接管当前 URL。响应头只能确认状态和类型，页面渲染仍需在浏览器核对。'
      }
    ],
    question: '如果把缺失的 JS 也回退到 index.html，会发生什么？',
    answers: ['请求可能返回 200，但浏览器拿到 HTML，脚本仍会加载失败', '浏览器会从 HTML 自动还原缺失的 JS', 'Nginx 会重新构建静态文件'],
    correct: 0,
    explain: '前端路由需要入口 HTML，静态资源需要对应的文件。试试 curl -I http://portal.test/assets/missing.js，确认缺失资源仍返回 404。'
  },
  {
    id: 'permissions', name: '文件权限', icon: 'lock', minutes: 15, start: root + '/assets',
    title: '修复样式文件 403',
    intro: '订单页能打开了，但样式丢失。你用 dev 登录后能读到 CSS，为什么 Nginx 却无法提供它？',
    tasks: [
      {
        title: '确认样式请求失败',
        goal: '用 curl -I 查看 http://portal.test/assets/theme.css 的响应头。',
        hint: curlHint + '对比 cat theme.css 的结果，看看当前用户能否读取样式表。',
        example: 'curl -I http://portal.test/assets/theme.css',
        check: response(css, 403),
        note: '403 表示请求被拒绝。原因可能在访问规则，也可能在文件系统，需要日志佐证。'
      },
      {
        title: '在错误日志中找证据',
        goal: '用 grep 在 /var/log/nginx/portal.error.log 里找出 theme.css 对应的报错。',
        hint: grepHint + '按文件名筛选，排除其他文件的报错。',
        example: 'grep theme.css /var/log/nginx/portal.error.log',
        check: r => r.cmd === 'grep' && r.path === portalError && r.text.includes(style) &&
          r.text.includes('Permission denied') && !r.text.includes('old.css'),
        note: 'open() 返回 Permission denied。此处已确认父目录允许通行，下一步核对工作进程身份和文件权限。'
      },
      {
        title: '确认工作进程用户',
        goal: '用 grep 从 /etc/nginx/nginx.conf 找到 user 指令，确认 Nginx 工作进程的身份。',
        hint: grepHint + '用 user 作为关键词。样例中 www-data 用户的主组也叫 www-data。',
        example: 'grep user /etc/nginx/nginx.conf',
        check: r => r.cmd === 'grep' && r.path === '/etc/nginx/nginx.conf' && r.text.includes('user www-data;'),
        note: '处理请求的是 www-data，终端用户是 dev。两者读取同一文件时可能得到不同结果。'
      },
      {
        title: '读懂权限位和所属组',
        goal: '用 ls -l 查看 theme.css 的权限、所有者和所属组。当前目录是站点的 assets。',
        hint: 'ls 是 list（列出）的简写，-l 代表 long（长格式）。首字符是文件类型，后面三组权限依次属于所有者、所属组和其他用户。r 是 read（读），w 是 write（写），x 是 execute（执行）。',
        example: 'ls -l theme.css',
        check: r => r.cmd === 'ls' && [style, root + '/assets'].includes(r.path) &&
          r.text.includes('-rw------- 1 dev www-data') && r.text.includes('theme.css'),
        note: '当前模式是 600。dev 可读写，www-data 组没有读权限，其他用户也没有权限。'
      },
      {
        title: '只给所属组补读权限',
        goal: '用 chmod 给 theme.css 所属组增加读权限，保留所有者读写权限，其他用户仍无权限。',
        hint: 'chmod 是 change mode（修改权限模式）的缩写。g 代表 group（所属组），+ 表示增加，r 代表 read（读）。合起来 g+r 就是给所属组增加读权限。数字模式中读为 4、写为 2、执行为 1。',
        example: 'chmod g+r theme.css',
        action: 'grant',
        check: r => r.cmd === 'chmod' && r.path === style && r.mode === '640',
        note: '再运行 ls -l 可以看到 -rw-r-----。这里修改了文件权限，无需重载 Nginx。'
      },
      {
        title: '验证 CSS 恢复访问',
        goal: '再次用 curl -I 请求同一个 theme.css，确认返回 200 和 text/css。',
        hint: curlHint + '通过站点验证 Nginx 的读取权限，单独执行 cat 只能验证 dev 的权限。',
        example: 'curl -I http://portal.test/assets/theme.css',
        check: response(css, 200),
        note: '工作进程现在可通过所属组读取样式表。HTTP 响应类型也与资源匹配。'
      }
    ],
    question: '为什么原先 dev 能读到 CSS，站点却返回 403？',
    answers: ['浏览器禁止加载外部样式表', 'dev 是所有者，工作进程依赖的所属组当时没有读权限', 'CSS 文件必须具有执行权限'],
    correct: 1,
    explain: '这次只补了组读权限。实际排查时还要确认每一级父目录的通行权限，以及服务配置中的访问限制。'
  },
  {
    id: 'services', name: '进程与端口', icon: 'activity', minutes: 20, start: logs,
    title: '排查订单接口 502',
    intro: '商城后台能打开，订单列表却一直加载失败。沿着 Nginx 的转发路径，检查负责订单的 Node.js 服务。',
    tasks: [
      {
        title: '复现接口故障',
        goal: '用 curl -I 查看 http://portal.test/api/health 的响应头。这是订单服务的健康检查地址。',
        hint: curlHint + '对比首页和这个接口的状态码，注意 Server 字段。',
        example: 'curl -I http://portal.test/api/health',
        check: response(health, 502),
        note: 'Nginx 返回 502 Bad Gateway。静态首页可用，说明要继续排查网关与上游服务之间的连接。'
      },
      {
        title: '找到上游地址',
        goal: '在 /var/log/nginx 目录里用 grep 从 portal.error.log 筛出 /api/health 的错误记录，找到 upstream 后面的地址。',
        hint: grepHint + 'upstream 指 Nginx 转发请求的目标，地址末尾的冒号后是端口号。',
        example: 'grep /api/health portal.error.log',
        check: r => r.cmd === 'grep' && r.path === portalError && r.text.includes('Connection refused') &&
          r.text.includes('127.0.0.1:3100/api/health') && !r.text.includes('\n'),
        note: 'Nginx 连接 127.0.0.1:3100 时被拒绝。127.0.0.1 指本机回环地址，接下来查这个端口有没有进程监听。'
      },
      {
        title: '核对监听端口',
        goal: '用 ss 列出监听中的 TCP 端口，显示数字地址和进程信息。检查 Local Address:Port 一列。',
        hint: socketHint + '四个短选项可合写。此处已模拟查看进程信息所需的权限。',
        example: 'ss -ltnp',
        check: r => r.cmd === 'ss' && !r.running && r.text.includes(':5173') && !r.text.includes(':3100'),
        note: '80 是 Nginx，5173 上有另一个 Node 进程。上游需要的 3100 没有监听，不能只看进程名。'
      },
      {
        title: '确认订单服务状态',
        goal: '这台练习机用 systemd 管理订单服务。用 systemctl 查询 orders-api 的状态，重点看 Active 一行。',
        hint: 'systemctl 可记作 system control（系统控制），ctl 是 control 的简写。status 表示查看状态，后面写服务名，可省略 .service。',
        example: 'systemctl status orders-api',
        check: r => r.cmd === 'systemctl' && r.action === 'status' && !r.running,
        note: 'inactive (dead) 表示当前未运行。enabled 表示已配置启用，两者可以同时出现。这里已确认该服务应当运行。'
      },
      {
        title: '启动订单服务',
        goal: '用 systemctl 启动已停止的 orders-api。练习账户已获启动这个模拟服务的权限。',
        hint: 'systemctl 中的 ctl 是 control（控制），可按 system control 来记。把 status 换成 start（启动），服务名保持不变。',
        example: 'systemctl start orders-api',
        action: 'startApi',
        check: r => r.cmd === 'systemctl' && r.action === 'start',
        note: '启动命令成功时通常没有输出。可以先再查一次 status，记下 Main PID（process ID，进程号）。'
      },
      {
        title: '确认进程接管端口',
        goal: '再次用 ss 查看监听列表，确认 3100 上出现了 Node 进程，并与订单服务的进程号对照。',
        hint: socketHint + '按 ↑ 找回命令。pid 是 process ID（进程号）。',
        example: 'ss -ltnp',
        check: r => r.cmd === 'ss' && r.running && r.text.includes('127.0.0.1:3100'),
        note: '3100 已由进程 8432 监听，与 orders-api 的 Main PID 一致。端口可连接后还要检查完整的 HTTP 请求。'
      },
      {
        title: '通过网关复测',
        goal: '用 curl -I 重新请求 /api/health，确认 Nginx 代理后的响应状态和内容类型。',
        hint: curlHint + '复用第一步的完整地址，确保请求经过同一个网关。',
        example: 'curl -I http://portal.test/api/health',
        check: response(health, 200),
        note: '接口已从 502 恢复为 200，类型为 application/json。这能验证健康检查链路，真实订单数据仍需单独核对。'
      }
    ],
    question: '第一次看到 5173 上有 Node 进程，为什么还要继续排查？',
    answers: ['Node 服务只能监听 80', '启动一个 Node 进程就会接管所有请求', 'Nginx 转发到 3100，其他端口的进程不能证明这个上游可用'],
    correct: 2,
    explain: '排查网关错误时，先从日志确认目标地址，再对照监听端口、进程和服务状态。修复后沿原请求路径复测。'
  },
  ...accessLessons,
  ...fieldLessons,
  {
    id: 'disk', name: '磁盘空间', icon: 'disk', minutes: 20, start: build,
    title: '解决构建空间不足',
    intro: '构建机在写入产物时报 ENOSPC。你已进入 /srv/build/portal，先定位空间消耗，再恢复这次构建。',
    tasks: [
      {
        title: '检查构建目录所在分区',
        goal: '用 df 和易读单位查看当前目录所在文件系统的容量。关注 Avail、Use% 和最后一列挂载点。',
        hint: diskHint + 'ENOSPC 对应 No space left on device（设备空间不足）。可以先运行 npm run build 复现。',
        example: 'df -h .',
        check: r => r.cmd === 'df' && r.project && !r.inodes && !r.cleaned,
        note: '/srv/build 单独挂载，16G 已用完。即使根目录 / 还有空间，也不能直接供这个分区使用。'
      },
      {
        title: '排除索引节点耗尽',
        goal: '用 df 查询同一个文件系统的 inode 余量。观察 IFree 和 IUse% 两列。',
        hint: 'df 可记作 disk free（磁盘余量）。-i 对应 inodes（索引节点），用于查看文件系统还能分配多少个索引节点。',
        example: 'df -i .',
        check: r => r.cmd === 'df' && r.project && r.inodes,
        note: '索引节点只用了 13%，这次耗尽的是数据空间。大量小文件也可能耗尽 inode，此时还有剩余字节也可能无法创建新文件。'
      },
      {
        title: '找出占用最大的子目录',
        goal: '用 du 按易读单位统计项目目录，限制到第一层子目录。对比 .cache、node_modules 和 dist 的大小。',
        hint: 'du 是 disk usage（磁盘占用）。-h 是 human-readable（易读单位），-d 是 depth（深度），-d 1 展示一层子目录和总计。传入 . 也会统计隐藏目录。',
        example: 'du -h -d 1 .',
        check: r => r.cmd === 'du' && r.path === build && !r.summary && r.text.includes('/.cache'),
        note: '.cache 占了 6G，是项目中最大的子目录。最后一行是项目总计，已经包含上面的子目录。'
      },
      {
        title: '核对清理脚本的范围',
        goal: '用 cat 读取 package.json，确认 clean:cache 具体清理什么，以及 build 执行什么。',
        hint: 'cat 取自 concatenate（连接），这里用来输出整个文件。查看 scripts 下的命令，确认清理范围不包括源码、依赖和发布产物。',
        example: 'cat package.json',
        check: r => r.cmd === 'cat' && r.path === build + '/package.json' &&
          r.text.includes('rimraf .cache/webpack.pack') && r.text.includes('webpack --mode production'),
        note: '清理脚本只针对可重建的 .cache/webpack.pack。本场景已确认没有并发构建在使用它。脚本名由项目自行定义。'
      },
      {
        title: '清理指定的构建缓存',
        goal: '在项目根目录用 npm 运行刚才核对过的 clean:cache 脚本。',
        hint: 'npm 是 Node.js 的包管理工具，可用 Node package manager 助记。run 是运行，后面跟 package.json 的脚本名。clean:cache 是本项目的自定义名称。',
        example: 'npm run clean:cache',
        action: 'clearCache',
        check: r => r.cmd === 'npm' && r.script === 'clean:cache',
        note: '模拟缓存已清理。可以用 du -sh .cache 看该目录的合计占用，-s 是 summarize（汇总），-h 是 human-readable（易读单位）。'
      },
      {
        title: '复查可用容量',
        goal: '再次用 df 查看构建文件系统的可用容量，确认清理确实释放了空间。',
        hint: diskHint + '对比同一个挂载点的 Avail（available，可用）列。',
        example: 'df -h .',
        check: r => r.cmd === 'df' && r.project && !r.inodes && r.cleaned,
        note: '/srv/build 可用空间从 0 增加到 6G。空间已释放，还需要重试最初失败的构建。'
      },
      {
        title: '重新构建前端项目',
        goal: '用 npm 运行 build 脚本，确认这次构建成功。',
        hint: 'npm 是 Node.js 的包管理工具，可用 Node package manager 助记。run build 表示运行项目的构建脚本，成功时会看到 compiled successfully。',
        example: 'npm run build',
        check: r => r.cmd === 'npm' && r.script === 'build' && r.text.includes('compiled successfully'),
        note: '构建恢复了。缓存可能再次增长，后续可以给构建机设置缓存上限和定期清理策略。'
      }
    ],
    question: '下次出现 ENOSPC，df -h 显示还有 8G 可用，但 df -i 显示 IFree 为 0。优先查什么？',
    answers: ['检查是否有大量小文件耗尽了索引节点', '只查占用字节最多的单个文件', '重载 Nginx 配置'],
    correct: 0,
    explain: '容量和索引节点是两个独立限制。先确认目标挂载点，再判断紧缺的是字节还是 inode，最后核对可清理的内容。'
  },
  {
    id: 'scripting', name: 'Shell 脚本', icon: 'terminal', minutes: 20, start: workspace,
    title: '编写发布前检查脚本',
    intro: '构建已经结束。写一个三行 Bash 脚本，检查首页和主脚本，再用两份构建产物验证它能否拦住漏发。',
    tasks: [
      {
        title: '接收构建目录参数',
        goal: '用 echo 把第一行 dir=$1 写到 check.sh。用单引号保留 $1，用 > 写入文件。',
        hint: 'echo 表示输出，dir 是 directory（目录）的简写。$1 是运行脚本时收到的第一个参数。赋值的等号两边不加空格。> 会覆盖目标文件。',
        ...writeLine(0),
        note: '运行 bash check.sh releases/v2 时，脚本里的 dir 就是 releases/v2。单引号让 $1 留到脚本运行时再展开。'
      },
      {
        title: '检查首页是否非空',
        goal: '用 echo 和 >> 追加一行。用 test -s 检查 "$dir/index.html"，失败时通过 || 执行 exit 1。',
        hint: '>> 表示追加。test 的 -s 可用 size（大小）来记，文件存在且大小大于零才成功。|| 表示左边失败才执行右边。整行用单引号包住，路径保留双引号。',
        ...writeLine(1),
        note: '路径外的双引号可以避免变量展开后被空格拆开。exit 1 会结束当前脚本，并向调用方报告失败。'
      },
      {
        title: '检查主脚本是否非空',
        goal: '沿用上一行的逻辑，追加对 "$dir/assets/app.js" 的检查。缺失时也要退出并返回 1。',
        hint: '按 ↑ 调出上一条命令，只改文件名。-s 表示检查 size（大小），>> 继续追加。dir 是 directory（目录）。',
        ...writeLine(2),
        note: '脚本现在先检查入口，再检查主脚本。两次检查都通过时，最后一个 test 的成功状态会成为脚本的退出状态。'
      },
      {
        title: '核对脚本内容',
        goal: '用 cat 读出 check.sh，核对参数、两条文件路径和失败分支。',
        hint: 'cat 取自 concatenate（连接），在这里用来查看完整文件。应当看到三行，第一行的 $1 仍然保留。',
        example: 'cat check.sh',
        check: r => r.cmd === 'cat' && r.path === checkScript && r.text === checks.join('\n'),
        note: '脚本只检查两个指定文件。下面先故意传入一份缺少主脚本的构建产物，观察失败路径。'
      },
      {
        title: '用残缺版本测试',
        goal: '用 bash 运行 check.sh，把 releases/broken 作为第一个参数。这里预期检查失败。',
        hint: bashHint + '可以先用 ls releases/broken 看看有哪些文件。执行检查后，先别输入其他命令。',
        example: 'bash check.sh releases/broken',
        check: ranScript(checkScript, 'broken', 1),
        note: '这次失败符合预期。index.html 存在，但 assets/app.js 缺失。下一步立即读取退出状态。'
      },
      {
        title: '读取失败状态',
        goal: '用 echo 输出上条检查命令的退出状态。如果中间执行过别的命令，先重跑 bash check.sh releases/broken。',
        hint: '$? 保存上条命令的退出状态。0 表示成功，非零表示失败。这里不要用单引号包住 $?，否则只会打印字面文本。',
        example: 'echo $?',
        check: statusOf('broken', 1),
        note: '读到了 1。自动发布脚本可以利用这个状态中止发布。echo 本身也会更新退出状态。'
      },
      {
        title: '改用候选版本测试',
        goal: '再次用 bash 运行同一份检查脚本，这次传入 releases/v2。',
        hint: bashHint + '保持脚本不变，只替换传给 $1 的目录。成功时脚本没有文字输出。',
        example: 'bash check.sh releases/v2',
        check: ranScript(checkScript, 'v2', 0),
        note: '候选版本包含非空的 index.html 和 assets/app.js。现在核对调用方实际收到的状态。'
      },
      {
        title: '确认成功状态',
        goal: '用 echo 输出退出状态，确认本次检查成功。若已执行其他命令，先重跑 bash check.sh releases/v2。',
        hint: 'echo $? 读取紧邻的上一条命令的结果。只有来自本次候选版本检查的 0 才能通过这一步。',
        example: 'echo $?',
        check: statusOf('v2', 0),
        note: '0 表示脚本里的两项检查通过。它还没有检查按需加载的资源，也没有验证用户能否打开订单页。'
      }
    ],
    question: '检查脚本执行后又运行了 ls，此时 echo $? 反映哪条命令？',
    answers: ['最早运行的检查脚本', '刚刚执行的 ls', '所有历史命令的累计结果'],
    correct: 1,
    explain: '要使用检查结果，应在下一条命令里立即读取它，或者直接让发布流程根据脚本的成功与失败决定是否继续。'
  },
  {
    id: 'deployment', name: '自动部署', icon: 'deploy', minutes: 25, start: workspace,
    title: '自动发布与版本回滚',
    intro: '商城的静态站点通过 current 链接选择版本。演练一次发布，复测订单页依赖的资源，并在发现异常时回滚。',
    tasks: [
      {
        title: '记录当前版本',
        goal: '用 readlink 查看 current 指向的版本目录。',
        hint: 'readlink 即 read link（读取链接）。current 是一个符号链接，指向正在提供静态文件的版本目录。',
        example: 'readlink current',
        check: r => r.cmd === 'readlink' && r.path === current && r.text === 'releases/v1',
        note: '线上是 releases/v1。旧版本目录保留不动，需要回退时可以重新指向它。'
      },
      {
        title: '读懂自动发布脚本',
        goal: '用 cat 阅读 deploy.sh，找到发布前检查和替换 current 的先后顺序。',
        hint: 'cat 取自 concatenate（连接）。本例中 set -e（errexit）遇到检查失败就退出，-u（nounset）把未设置的变量视为错误。case 限定可选版本。',
        example: 'cat deploy.sh',
        check: r => r.cmd === 'cat' && r.path === deployScript && r.text.includes('bash check.sh') && r.text.includes('mv -T'),
        note: 'ln（link）用 -s（symbolic）创建临时符号链接，mv（move）在同一目录替换 current。GNU 的 -T（no-target-directory）让命令直接处理目标名，避免把链接当目录。'
      },
      {
        title: '验证失败会阻止发布',
        goal: '用 bash 运行 deploy.sh，尝试发布 releases/broken，观察检查失败后是否停下。',
        hint: bashHint + '脚本会先调用 Shell 脚本章节的 check.sh。本章已提供完整脚本，可直接练习。',
        example: 'bash deploy.sh releases/broken',
        check: ranScript(deployScript, 'broken', 1),
        note: '主脚本缺失，检查返回 1，切换操作没有执行。可以用 readlink current 再次确认 v1 仍在服务。'
      },
      {
        title: '发布候选版本',
        goal: '用同一个 deploy.sh 发布 releases/v2，观察 current 的新指向。',
        hint: bashHint + '把版本目录作为 $1 传入。这个练习只会切换模拟站点的链接。',
        example: 'bash deploy.sh releases/v2',
        action: 'switch-v2', version: 'v2',
        check: ranScript(deployScript, 'v2', 0),
        note: '入口已经切到 v2。接下来通过站点复测，确认用户请求的资源也来自新版本。'
      },
      {
        title: '核对首页响应',
        goal: '用 curl -I 检查 http://portal.test/，核对状态码和 X-Release 响应头。',
        hint: curlHint + 'X-Release 是本练习站点提供的自定义响应头，标明实际响应的版本。',
        example: 'curl -I http://portal.test/',
        check: r => response('/', 200)(r) && r.version === 'v2',
        note: '首页返回 200，版本为 v2。订单页通过动态 import 加载另一份文件，打开首页并不会加载它。'
      },
      {
        title: '复测订单页资源',
        goal: '用户反馈订单页打不开。用 curl -I 检查 http://portal.test/assets/orders.js。',
        hint: curlHint + '也可以用 cat current/assets/app.js 查看动态导入的路径。',
        example: 'curl -I http://portal.test/assets/orders.js',
        check: r => response(chunk, 404)(r) && r.version === 'v2',
        note: 'v2 缺少 orders.js。发布前检查只覆盖了首页和主脚本，因此放过了这个缺陷。现在先恢复可用版本。'
      },
      {
        title: '回滚到稳定版本',
        goal: '根据第一步记录，用 bash 运行发布脚本，把 current 切回 releases/v1。',
        hint: bashHint + '回滚复用发布流程，旧版本也必须通过检查。无需重新构建。',
        example: 'bash deploy.sh releases/v1',
        action: 'switch-v1', version: 'v1',
        check: ranScript(deployScript, 'v1', 0),
        note: 'current 已切回 v1。回滚是否有效，要看刚才失败的同一个请求。'
      },
      {
        title: '确认故障资源恢复',
        goal: '再次用 curl -I 请求 /assets/orders.js，核对状态码、文件类型和返回版本。',
        hint: curlHint + '按 ↑ 找回之前的资源请求。预期得到 200、JavaScript 类型和 X-Release: v1。',
        example: 'curl -I http://portal.test/assets/orders.js',
        check: r => response(chunk, 200)(r) && r.version === 'v1' && r.text.includes('application/javascript'),
        note: '同一资源已经恢复为 200，类型与版本也符合预期。真实发布还应在浏览器验证订单页面和交互。'
      }
    ],
    question: '怎样在下一次发布前更早发现这次漏发？',
    answers: ['只要构建命令成功就切换版本', '只验证首页返回 200', '按构建清单核对静态资源，再验证关键路由的按需加载'],
    correct: 2,
    explain: '首页正常不能代表全部功能正常。可以把构建清单校验和关键页面冒烟测试加入发布流程，保留上一个可用版本以便回滚。'
  },
  {
    id: 'images', name: '镜像构建', icon: 'layers', minutes: 20, start: context,
    title: '构建前端 Docker 镜像',
    intro: '商城后台已经打包到 dist。用三行 Dockerfile 把静态文件和站点配置一起放进 Nginx 镜像。',
    tasks: [
      {
        title: '盘点构建目录',
        goal: '用 ls 列出当前目录的全部内容，包括隐藏文件。找到 dist、site.conf 和 Dockerfile。',
        hint: 'ls 是 list（列出）的简写，-a 代表 all（全部）。以点开头的 .dockerignore 默认不会显示。',
        example: 'ls -a',
        check: r => r.cmd === 'ls' && r.path === context && r.text.includes('.dockerignore'),
        note: '当前目录将作为构建上下文，也就是这次构建能拿到的本地文件范围。Dockerfile 目前为空。'
      },
      {
        title: '检查忽略规则',
        goal: '用 cat 阅读 .dockerignore，确认构建需要的 dist 和 site.conf 没有被排除。',
        hint: 'cat 取自 concatenate（连接）。.dockerignore 中的路径和模式用来排除不需要传给构建器的文件。',
        example: 'cat .dockerignore',
        check: r => r.cmd === 'cat' && r.path === context + '/.dockerignore' && r.text.includes('node_modules'),
        note: '本次使用现成的 dist，不需要源码、依赖或构建日志。被排除的文件也无法通过 COPY 从这个上下文复制。'
      },
      {
        title: '确认站点根目录',
        goal: '用 cat 查看 site.conf，记下 listen 的端口和 root 指向的目录。',
        hint: 'cat 取自 concatenate（连接）。listen 表示监听，root 是站点根目录。留意 /assets/ 和 / 的 try_files 有何不同。',
        example: 'cat site.conf',
        check: r => r.cmd === 'cat' && r.path === context + '/site.conf' && r.text.includes('root /usr/share/nginx/html;'),
        note: '容器内的 Nginx 监听 80，根目录为 /usr/share/nginx/html。前端路由回退到首页，缺失的静态资源返回 404。'
      },
      {
        title: '指定基础镜像',
        goal: '用 echo 和 > 写入第一行 FROM nginx:alpine，把已有的 Nginx 镜像作为起点。',
        hint: 'FROM 指定基础镜像。nginx 是镜像名，alpine 是标签，表示这个版本基于 Alpine Linux。用单引号包住整行内容。',
        ...writeImageLine(0),
        note: '镜像提供 Nginx 及其启动方式。这个项目已经在外部完成前端构建，运行时不需要再安装 Node.js。'
      },
      {
        title: '复制站点配置',
        goal: '用 echo 和 >> 追加 COPY 指令，把 site.conf 复制到镜像中的 /etc/nginx/conf.d/default.conf。',
        hint: 'COPY 表示复制，先写上下文里的源文件，再写镜像内的目标路径。conf 是 configuration（配置）的简写。>> 保留第一行并追加内容。',
        ...writeImageLine(1),
        note: '镜像构建时会用这份配置替换默认站点配置，让容器内的 Nginx 处理前端路由。'
      },
      {
        title: '复制构建产物',
        goal: '再追加一条 COPY，把 dist/ 的内容复制到 /usr/share/nginx/html/。',
        hint: 'dist 可按 distribution（发布产物）记忆。COPY 复制目录中的内容，目标目录末尾保留 /。写完可用 cat Dockerfile 复核。',
        ...writeImageLine(2),
        note: 'dist/index.html 会落在站点根目录下，浏览器访问 /assets/app.js 时也能找到对应文件。'
      },
      {
        title: '构建并标记镜像',
        goal: '用 docker build 构建镜像，指定名称和标签 portal:1.0，使用当前目录作为构建上下文。',
        hint: 'build 表示构建，-t 是 tag（标签），写作名称:标签。末尾的 . 指当前目录，决定了 Dockerfile 和 COPY 源文件从哪里读取。',
        example: 'docker build -t ' + image + ' .',
        action: 'buildImage',
        check: dockerAction('build'),
        note: '三步构建已完成。得到的是可以反复创建容器的镜像，此时还没有启动站点。'
      },
      {
        title: '核对镜像和标签',
        goal: '用 docker image ls 查看本地镜像，确认 portal 仓库下出现了 1.0 标签。',
        hint: 'ls 是 list（列出）的简写，image 表示镜像。加上 portal 就能按仓库名筛选。IMAGE ID 是镜像标识符（identifier）。',
        example: 'docker image ls portal',
        check: r => dockerAction('images')(r) && r.visible,
        note: 'portal:1.0 已在本地镜像列表中。试试 docker ps，观察为什么现在还没有容器。'
      }
    ],
    question: '如果把 dist 加进 .dockerignore，再从这个目录构建会怎样？',
    answers: ['COPY 无法从构建上下文找到 dist，构建会失败', 'Docker 会自动运行 npm run build', '只能通过更换宿主机端口修复'],
    correct: 0,
    explain: '构建上下文决定可用的输入文件，Dockerfile 决定如何使用它们。下一章会使用已经构建好的镜像创建容器。'
  },
  {
    id: 'containers', name: '容器部署', icon: 'box', minutes: 25, start: context,
    title: '部署并验收前端容器',
    intro: '将 portal:1.0 部署到模拟主机的 8080 端口。验证订单页和主脚本，核对访问日志，最后回收测试容器。',
    tasks: [
      {
        title: '启动容器并映射端口',
        goal: '用 docker run 在后台启动 portal:1.0，容器命名为 portal。将本机 127.0.0.1 的 8080 端口映射到容器的 80 端口。',
        hint: '-d 是 detach（后台运行），--name 指定容器名，-p 是 publish（发布端口）。按“宿主机地址:宿主机端口:容器端口”填写，最后放镜像名。',
        example: 'docker run -d --name portal -p ' + binding + ' ' + image,
        action: 'runContainer',
        check: dockerAction('run'),
        note: '容器已启动，返回的是模拟容器标识。127.0.0.1 将发布地址限定为本机，容器内部的 Nginx 仍然监听 80。'
      },
      {
        title: '核对运行状态',
        goal: '用 docker ps 查看运行中的容器，对照 IMAGE、STATUS 和 PORTS 三列。',
        hint: 'ps 可按 process status（进程状态）助记。Docker 在这里列出容器，默认只显示运行中的容器。Up 表示正在运行。',
        example: 'docker ps',
        check: r => dockerAction('ps')(r) && r.phase === 'running' && r.text.includes('8080->80/tcp'),
        note: '端口映射从宿主机的 8080 指向容器的 80。容器正在运行，还需要从浏览器使用的地址验证内容。'
      },
      {
        title: '验证订单页刷新',
        goal: '用 curl -I 从宿主机访问 http://127.0.0.1:8080/orders/42，确认前端路由能返回页面。',
        hint: curlHint + '本章只在模拟终端内访问这个地址。请求应使用映射后的宿主机端口。',
        example: 'curl -I http://127.0.0.1:8080/orders/42',
        check: r => r.container === true && response(order, 200)(r) && r.text.includes('text/html'),
        note: '订单路由返回 200 和 text/html。接下来验证 Nginx 是否也能提供页面引用的主脚本。'
      },
      {
        title: '验证主脚本类型',
        goal: '用 curl -I 请求 http://127.0.0.1:8080/assets/app.js，核对状态码和 Content-Type。',
        hint: curlHint + 'JS 是 JavaScript 的缩写。除了看 200，还要确认响应类型没有误回退到 HTML。',
        example: 'curl -I http://127.0.0.1:8080/assets/app.js',
        check: r => r.container === true && response('/assets/app.js', 200)(r) && r.text.includes('application/javascript'),
        note: '主脚本返回了 JavaScript 类型。还可以请求 /assets/missing.js，确认缺失文件会返回 404。'
      },
      {
        title: '从日志核对访问记录',
        goal: '用 docker logs 查看 portal 的访问日志，找到订单页和主脚本的两条成功记录。',
        hint: 'logs 表示日志。docker logs portal 查看保留的全部记录，docker logs --tail 2 portal 只看最后两行。模拟器保留最近 20 条记录，找不到时可重新请求订单页和主脚本。',
        example: 'docker logs portal',
        check: r => dockerAction('logs')(r) && r.text.includes('HEAD /orders/42 HTTP/1.1" 200') &&
          r.text.includes('HEAD /assets/app.js HTTP/1.1" 200'),
        note: '日志里的 HEAD 对应刚才的 curl -I。两个请求都到达了这个容器，返回码与客户端观察到的一致。'
      },
      {
        title: '停止测试容器',
        goal: '验收结束，用 docker stop 停止名为 portal 的容器。',
        hint: 'stop 表示停止。参数是容器名 portal，不带镜像标签 :1.0。',
        example: 'docker stop portal',
        action: 'stopContainer',
        check: dockerAction('stop'),
        note: '模拟端口已经停止响应。试试之前的 curl 命令，再观察 docker ps 的默认输出。'
      },
      {
        title: '找到已停止的容器',
        goal: '列出包括已停止容器在内的全部容器，确认 portal 处于 Exited 状态。',
        hint: 'ps 可按 process status（进程状态）助记，-a 是 all（全部），让已停止的容器也出现在列表里。',
        example: 'docker ps -a',
        check: r => dockerAction('ps')(r) && r.all && r.phase === 'stopped',
        note: 'Exited (0) 表示该容器的主进程正常退出。容器记录仍在，镜像也还在。'
      },
      {
        title: '移除容器，保留镜像',
        goal: '用 docker rm 移除已经停止的 portal 测试容器，保留 portal:1.0 镜像。',
        hint: 'rm 是 remove（移除）的简写。这一步只操作指定容器，使用容器名 portal。',
        example: 'docker rm portal',
        action: 'removeContainer',
        check: dockerAction('rm'),
        note: '用 docker ps -a 和 docker image ls portal 对比，可以看到容器已移除，镜像仍可用于下一次部署。'
      }
    ],
    question: '另一台机器要用同一份镜像，把宿主机入口换成 9090，Nginx 仍监听 80。应该如何映射？',
    answers: ['-p 127.0.0.1:80:9090', '-p 127.0.0.1:9090:80', '必须把镜像标签改为 9090'],
    correct: 1,
    explain: '宿主机端口由创建容器时的发布参数决定。只要容器内部监听的端口没变，同一份镜像就能配合不同的宿主机端口使用。'
  },
  {
    id: 'compose', name: '服务编排', icon: 'network', minutes: 20, start: project,
    title: '用 Compose 联调前后端',
    intro: '商城后台要接入订单服务。只开放一个网页入口，启动 web 和 api，再用页面、接口和日志验证请求走到了哪里。',
    tasks: [
      {
        title: '读懂两项服务',
        goal: '用 cat 阅读 compose.yaml，找出 web 和 api 的镜像、端口，以及 Nginx 配置从哪里加载。',
        hint: 'cat 取自 concatenate（连接）。YAML（YAML Ain’t Markup Language）用缩进表示层级。ports 发布端口，volumes 在这里挂载目录，ro 是 read-only（只读）。',
        example: 'cat compose.yaml',
        check: r => r.cmd === 'cat' && r.path === manifest && r.text.includes('8080:80') && r.text.includes('orders-api'),
        note: 'web 将本机 8080 映射到容器的 80。api 监听 3100，expose 没有向宿主机发布端口。同一默认网络内的 web 可以通过 api:3100 访问它。'
      },
      {
        title: '核对服务名',
        goal: '用 docker compose config 只列出配置中的服务名，核对后续命令该用哪些名字。',
        hint: 'config 是 configuration（配置）的简写。--services 每行输出一个服务名。Compose 会从当前目录或上级目录查找项目配置。',
        example: 'docker compose config --services',
        check: r => dockerAction('composeServices')(r) && r.text === 'api\nweb',
        note: 'api 是服务名，orders-api:1.0 是镜像名。即使容器还没创建，也能从配置中读到服务名。'
      },
      {
        title: '后台启动项目',
        goal: '用 docker compose up 在后台启动整个项目，观察默认网络与两个容器的创建结果。',
        hint: 'up 会创建并启动服务。-d 是 detach（脱离前台），执行后终端可以继续输入命令。不指定单个服务，就启动整个项目。',
        example: 'docker compose up -d',
        action: 'composeUp',
        check: dockerAction('composeUp'),
        note: '两个容器都加入了 portal_default。这里的 depends_on 只安排启动顺序，接口能否响应还要单独验证。'
      },
      {
        title: '找到浏览器入口',
        goal: '用 docker compose ps 核对两个容器的运行状态。哪一行有从宿主机指向容器的端口映射？',
        hint: 'ps 可按 process status（进程状态）助记。看 STATUS 和 PORTS 两列，区分单独的 3100/tcp 和带箭头的映射。',
        example: 'docker compose ps',
        check: r => dockerAction('composePs')(r) && r.running && r.text.includes('8080->80/tcp') && r.text.includes('3100/tcp'),
        note: '浏览器从 127.0.0.1:8080 进入 web。容器内的 127.0.0.1 指向容器自己，web 要通过服务名 api 寻找后端。'
      },
      {
        title: '验证订单页面',
        goal: '用 curl -I 请求本机 8080 端口的 /orders/42，检查页面的状态码和内容类型。',
        hint: curlHint + '订单页是前端路由，期望看到 200 和 text/html。',
        example: 'curl -I ' + local + order,
        check: r => r.container === true && response(order, 200)(r) && r.text.includes('text/html'),
        note: 'Nginx 能返回前端入口文件。接下来使用相同的地址和端口，换一个路径检查后端。'
      },
      {
        title: '通过网页入口检查接口',
        goal: '用 curl -I 访问同一入口的 /api/health，确认响应类型是 application/json。',
        hint: curlHint + apiHint + '这里只有 web 发布了端口，仍然使用 8080。',
        example: 'curl -I ' + local + health,
        check: jsonResponse(health, 200),
        note: '接口返回 200 和 JSON 类型。若拿到 200 和 text/html，可能是前端路由回退接管了请求。'
      },
      {
        title: '从后端日志确认转发',
        goal: '用 docker compose logs 单独查看 api 服务，确认它收到了 /api/health 请求。',
        hint: apiHint + 'logs 表示日志，后面写服务名 api。也可以对照 docker compose logs web，看看 /orders/42 是在哪一层处理的。若记录已被挤出，重新请求健康接口。',
        example: 'docker compose logs api',
        check: apiLog(health, 200),
        note: '后端记录了 HEAD /api/health 200。前端路由只出现在 web 日志中，接口请求则经过 web 和 api 两层。'
      },
      {
        title: '回收联调环境',
        goal: '用 docker compose down 移除项目容器和默认网络，保留镜像和宿主机上的配置。',
        hint: 'down 停止并移除本项目的容器和默认网络。本题直接执行即可，无需额外选项。',
        example: 'docker compose down',
        action: 'composeDown',
        check: dockerAction('composeDown'),
        note: '再运行 docker compose ps 和 docker compose config --services，比较正在运行的容器和配置里声明的服务。'
      }
    ],
    question: '在这个项目里，web 容器内的 Nginx 应该用哪个地址访问订单服务？',
    answers: ['127.0.0.1:3100', '127.0.0.1:8080', 'api:3100'],
    correct: 2,
    explain: '同一 Compose 网络中的服务通过服务名和容器端口通信。浏览器只访问 web 发布的入口，由 Nginx 转发接口请求。'
  },
  {
    id: 'proxy', name: '反向代理', icon: 'proxy', minutes: 25, start: project,
    title: '排查订单接口 404',
    intro: 'web 和 api 已在运行。订单页能打开，详情接口却报 404。后端约定的路径是 /api/orders/42，检查转发时路径发生了什么变化。',
    tasks: [
      {
        title: '复现接口错误',
        goal: '用 curl -I 请求 127.0.0.1:8080 的 /api/orders/42，记录状态码和内容类型。',
        hint: curlHint + apiHint + '注意保留 /api 前缀。',
        example: 'curl -I ' + local + orderApi,
        check: jsonResponse(orderApi, 404),
        note: '返回了 404 和 application/json。先查看后端收到的路径，确认这次请求是否到达了订单服务。'
      },
      {
        title: '追踪后端收到的路径',
        goal: '用 docker compose logs 查看 api 服务的失败记录，将路径与刚才请求的地址对比。',
        hint: apiHint + 'logs 表示日志。用服务名 api 查看后端记录，也可用 docker compose logs web 核对入口收到的原始路径。若记录已被挤出，重做上一步的请求。',
        example: 'docker compose logs api',
        check: apiLog(order, 404),
        note: '入口收到 /api/orders/42，后端却收到 /orders/42。请求到达了 api，但 /api 前缀在转发时丢失了。'
      },
      {
        title: '找出影响路径的斜杠',
        goal: '用 diff -u 比较 nginx/default.conf 和 nginx/default.conf.new，观察 proxy_pass 的末尾。',
        hint: 'diff 取自 difference（差异），-u 是 unified（统一格式），conf 是 configuration（配置）的简写。先写当前文件，再写候选文件。减号行是原配置，加号行是候选配置。',
        example: 'diff -u nginx/default.conf nginx/default.conf.new',
        check: r => r.cmd === 'diff' && r.path === proxy && r.text.includes('api:3100/;') && r.text.includes('api:3100;'),
        note: '在这个 location /api/ 中，proxy_pass 地址末尾的 / 会把匹配的 /api/ 替换成 /。去掉这个斜杠后，原请求路径会完整转发。'
      },
      {
        title: '更新挂载目录里的配置',
        goal: '用 cp 将 nginx/default.conf.new 复制到 nginx/default.conf，保留候选文件。',
        hint: 'cp 是 copy（复制）的简写，conf 表示 configuration（配置）。先写源文件，再写目标文件。挂载对容器只读，当前终端在模拟宿主机上，可以修改源目录。',
        example: 'cp nginx/default.conf.new nginx/default.conf',
        action: 'proxyCopy',
        check: r => r.cmd === 'cp' && r.path === proxy,
        note: '用 cat nginx/default.conf 可以看到新内容。此时重新访问接口仍会返回 404，运行中的 Nginx 还在用旧规则。'
      },
      {
        title: '在 web 内测试配置',
        goal: '用 docker compose exec 在 web 容器内运行 nginx -t，确认新配置能被加载。',
        hint: execHint + '-t 是 test（测试），检查配置语法和引用的文件。',
        example: 'docker compose exec web nginx -t',
        action: 'proxyTest',
        check: r => dockerAction('proxyTest')(r) && r.edited,
        note: '两种斜杠写法都符合语法。检查通过只说明配置可以加载，路径是否符合接口约定还需要复测。'
      },
      {
        title: '让新规则生效',
        goal: '在 web 容器里给 Nginx 主进程发送 reload 信号，重新加载配置。',
        hint: execHint + '-s 是 signal（信号），reload 表示重载配置。',
        example: 'docker compose exec web nginx -s reload',
        action: 'proxyReload',
        check: dockerAction('proxyReload'),
        note: '本次只重载了 web 内的 Nginx。api 容器继续运行，之前的失败记录仍然保留。'
      },
      {
        title: '复测同一个接口',
        goal: '用 curl -I 再次请求 /api/orders/42，确认这次返回 200 和 application/json。',
        hint: curlHint + '复用第一步的完整地址，避免误把订单页面或健康检查的 200 当成修复成功。',
        example: 'curl -I ' + local + orderApi,
        check: jsonResponse(orderApi, 200),
        note: '客户端已经拿到成功响应。最后检查 api 日志，核对后端实际收到的路径。'
      },
      {
        title: '核对修复后的路径',
        goal: '用 docker compose logs 查看 api 最近的日志，找到保留 /api 前缀的成功记录。',
        hint: apiHint + 'logs 表示日志。--tail 2 只取末尾两行。如果中途做过其他请求，可省略 --tail 2 或重新请求订单接口。',
        example: 'docker compose logs --tail 2 api',
        check: apiLog(orderApi, 200),
        note: '后端现在收到了 /api/orders/42。还可以再请求 /orders/42，确认前端路由仍然返回 HTML。'
      }
    ],
    question: '在本章的 location /api/ 中，后端需要收到 /api/products。应该选择哪条代理指令？',
    answers: ['proxy_pass http://api:3100;', 'proxy_pass http://api:3100/;', 'proxy_pass http://127.0.0.1:8080;'],
    correct: 0,
    explain: '这里不在代理地址后指定路径，就能保留请求的 /api/ 前缀。遇到接口 404，可以先比较浏览器请求与后端日志中的路径，再决定是否需要改代理配置。'
  },
  {
    id: 'cache', name: '浏览器缓存', icon: 'cache', minutes: 25, start: confDir,
    title: '发布后为何仍是旧页面',
    intro: '商城已发布 v2，老用户打开首页仍然看到 v1。对照浏览器缓存快照与服务器响应，给入口页面和带哈希的脚本分别设置缓存策略。',
    tasks: [
      {
        title: '查看旧页面的缓存快照',
        goal: '用 cat 打开主目录下的 browser-cache.txt，比较已缓存时间与允许直接复用的时长。',
        hint: 'cat 取自 concatenate（连接）。~ 代表用户主目录。max-age 以秒为单位，ETag 是 entity tag（实体标签），用于标识资源版本。',
        example: 'cat ~/browser-cache.txt',
        check: r => r.cmd === 'cat' && r.path === snapshot && r.text.includes('ETag: "v1"') && r.text.includes('max-age=86400'),
        note: '这份 v1 缓存只存了 600 秒，远小于 86400 秒。普通访问可能直接复用旧首页，连请求都不会发到服务器。'
      },
      {
        title: '核对源站入口版本',
        goal: '用 curl -I 请求 http://portal.test/index.html，比较 ETag 和 Cache-Control。',
        hint: curlHint + '这里的 curl 没有浏览器里的旧缓存，会直接询问模拟源站。',
        example: 'curl -I ' + entryUrl,
        check: r => response('/index.html', 200)(r) && r.method === 'HEAD' && r.text.includes('max-age=86400') && r.text.includes('ETag: "v2"'),
        note: '服务器已经提供 v2，却仍让浏览器直接复用入口一天。每次发布都沿用 index.html 这个地址，旧入口可能继续引用旧脚本。'
      },
      ...updateNginx('区分入口和脚本的缓存', 'Cache-Control',
        '入口改为 no-cache，允许存储，但复用前要向服务器验证。修改响应头无法主动清除已经保存、仍在有效期内的旧响应。'),
      {
        title: '携带旧标签验证入口',
        goal: '给 /index.html 的 HEAD 请求加上 If-None-Match，携带旧标签 "v1"，检查返回的新标签和缓存策略。',
        hint: conditionalHint + 'If-None-Match 会让服务器比较客户端持有的版本与当前版本。',
        example: `curl -I -H 'If-None-Match: "v1"' ` + entryUrl,
        check: validateEntry('"v1"', 200),
        note: '旧标签与当前版本不同，响应为 200，带有 "v2" 和 no-cache。浏览器用 GET 发起同样的验证时会收到新正文。'
      },
      {
        title: '携带当前标签再次验证',
        goal: '保持请求地址不变，把 If-None-Match 换成 "v2"，观察 304 响应。',
        hint: conditionalHint + '把上一条命令中的 v1 改为 v2。304 Not Modified 表示资源没有变化。',
        example: `curl -I -H 'If-None-Match: "v2"' ` + entryUrl,
        check: validateEntry('"v2"', 304),
        note: '这次验证成功，浏览器可以复用本地正文。no-cache 允许保存，no-store 则要求缓存不要存储这份响应。'
      },
      {
        title: '确认脚本仍能长期缓存',
        goal: '用 curl -I 请求 /assets/app.6f2c.js，确认返回 JavaScript，且有效期为一年并带 immutable。',
        hint: curlHint + 'JS 是 JavaScript。可先用 cat /srv/static/portal/index.html 核对文件名。immutable 表示在有效期内内容不会改变。',
        example: 'curl -I ' + scriptUrl,
        check: r => response(bundle, 200)(r) && r.method === 'HEAD' && r.text.includes('application/javascript') && r.text.includes('max-age=31536000, immutable'),
        note: '脚本内容改变时，构建工具会生成带新哈希的地址。长期缓存的前提是同一地址下的内容保持不变。'
      }
    ],
    question: '源站刚把入口改为 no-cache，用户之前缓存的 v1 还有 20 小时才过期。普通访问会怎样？',
    answers: ['新响应头会立即清空所有旧缓存', '浏览器仍可能直接复用 v1', '服务器会主动推送一条 304'],
    correct: 1,
    explain: '只有请求到达服务器，客户端才有机会获得新策略。排查时先看开发者工具中请求是否发出，再看版本标签和缓存头。'
  },
  {
    id: 'gzip', name: '传输压缩', icon: 'gzip', minutes: 25, start: confDir,
    title: '减少主脚本的下载量',
    intro: '新访客没有本地缓存，首次打开商城仍要下载完整脚本。为 Nginx 启用动态 gzip，用同一份脚本比较传输字节数。数据为教学样例。',
    tasks: [
      {
        title: '测量未压缩的脚本',
        goal: '用 curl 下载 http://portal.test/assets/app.6f2c.js，丢弃正文，仅输出 size_download 作为基准。',
        hint: measureHint + '默认使用 GET。JS 是 JavaScript 的缩写。',
        example: 'curl -s' + measureScript,
        check: r => scriptGet(r) && !r.acceptsGzip && r.measure && r.bytes === bundleSize,
        note: '未压缩的正文为 240000 字节。后面保持文件和统计口径不变，只改变压缩条件。'
      },
      {
        title: '请求压缩并检查响应头',
        goal: '用 curl 的 --compressed 请求同一脚本，把 GET 响应头输出到终端。检查有没有 Content-Encoding。',
        hint: dumpHint + compressedHint + '这里用 GET 获取正文，避免 HEAD 跳过动态压缩。',
        example: getHeaders,
        check: r => scriptGet(r) && r.acceptsGzip && !r.compressed && r.text.includes('Content-Length: ' + bundleSize),
        note: '客户端已声明支持压缩，响应仍然是原始长度，没有 Content-Encoding。检查 Nginx 的压缩开关和脚本类型。'
      },
      ...updateNginx('定位压缩开关', 'gzip',
        'gzip 从 off 改为 on。gzip_types 已列出 application/javascript，gzip_vary on 让缓存按客户端接受的编码区分响应。'),
      {
        title: '确认动态压缩生效',
        goal: '重复之前带 --compressed 的 GET 请求，检查 Content-Encoding 和 Vary 两个响应头。',
        hint: dumpHint + compressedHint + '查看 gzip 和 Accept-Encoding 是否同时出现。',
        example: getHeaders,
        check: r => scriptGet(r) && r.compressed && r.text.includes('Content-Encoding: gzip') && r.text.includes('Vary: Accept-Encoding'),
        note: '这次使用 gzip 传输。动态压缩时响应头可能没有 Content-Length，下一步直接统计下载量。'
      },
      {
        title: '测量压缩后的下载量',
        goal: '保留 --compressed，改用 -w 输出 size_download，和最初的 240000 字节比较。',
        hint: measureHint + compressedHint + '这里统计网络收到的正文大小，不包含响应头。',
        example: 'curl -s --compressed' + measureScript,
        check: r => scriptGet(r) && r.compressed && r.measure && r.bytes === 72000,
        note: '本例传输了 72000 字节，比原来少 168000 字节，节省 70%。浏览器解压后仍需解析完整脚本。'
      },
      {
        title: '复测未请求压缩的客户端',
        goal: '去掉 --compressed，再用 GET 输出脚本的响应头。确认仍能收到原始内容，检查 Vary。',
        hint: dumpHint + '不要添加 Accept-Encoding。检查原始长度是否恢复，以及 Content-Encoding 是否消失。',
        example: 'curl -s -D - -o /dev/null ' + scriptUrl,
        check: r => scriptGet(r) && !r.acceptsGzip && r.text.includes('Vary: Accept-Encoding') &&
          r.text.includes('Content-Length: ' + bundleSize) && !r.text.includes('Content-Encoding:'),
        note: '未请求压缩时，仍然返回原始脚本。Vary: Accept-Encoding 提醒缓存按请求头区分可复用的版本。'
      }
    ],
    question: '同一脚本压缩传输后，下载量减少了 70%。哪一个判断成立？',
    answers: ['浏览器只需执行原来 30% 的代码', '所有后续访问都不会发请求', '传输的正文变小了，解压后的脚本内容不变'],
    correct: 2,
    explain: '缓存决定是否需要重新传输，压缩决定传输时的正文大小。要减少脚本的解析和执行开销，还需要检查构建产物和加载时机。'
  },
  {
    id: 'dns', name: '域名解析', icon: 'dns', minutes: 25, start: home,
    title: '域名为何还指向旧站',
    intro: '商城迁到新服务器后，部分用户仍看到 v1。核对迁移记录，比较两处 DNS 回答，验证新站能否按域名正常访问。',
    tasks: [
      {
        title: '核对迁移记录',
        goal: '用 cat 阅读 migration.txt，找出旧站、新站和权威 DNS 服务器的地址。',
        hint: 'cat 来自 concatenate（连接）。DNS 是 Domain Name System（域名系统）。权威服务器提供该域名的记录，日常查询通常由递归解析器代办。',
        example: 'cat migration.txt',
        check: r => r.cmd === 'cat' && r.path === migration && r.text.includes('192.0.2.20'),
        note: '旧站 192.0.2.10 提供 v1，新站 192.0.2.20 提供 v2。迁移记录显示，管理员在 180 秒前更新了权威记录。'
      },
      {
        title: '复现旧站响应',
        goal: '用 curl -I 请求 http://portal.test/，查看站点自定义的 X-Release 版本头。',
        hint: curlHint + '此时让系统按默认方式解析域名，记录 200 后面的版本信息。',
        example: 'curl -I http://portal.test/',
        check: dnsPage('v1'),
        note: '返回 200 只能说明站点有响应。X-Release 显示 v1，接下来查客户端实际拿到了哪个地址。'
      },
      {
        title: '查看默认解析器的回答',
        goal: '用 dig 查询 portal.test 的 A 记录，保留回答区里的地址和剩余 TTL。',
        hint: digHint + answerHint + '不指定 @服务器 时使用默认解析器。',
        example: 'dig portal.test A +noall +answer',
        check: r => r.cmd === 'dig' && !r.server && r.ip === '192.0.2.10' && r.text.includes('120'),
        note: '回答中的 120 表示这个解析器还可以缓存旧地址 120 秒。只看这一处结果，还无法确定权威记录是否已更新。'
      },
      {
        title: '对照权威服务器',
        goal: '用 dig 向迁移记录里的 192.0.2.53 查询同一条 A 记录，查看地址和 TTL。',
        hint: digHint + '@ 后紧跟服务器地址。' + answerHint,
        example: 'dig @192.0.2.53 portal.test A +noall +answer',
        check: r => r.cmd === 'dig' && r.server === '192.0.2.53' && r.ip === '192.0.2.20' && r.text.includes('300'),
        note: '权威服务器已经回答新地址，默认解析器仍在使用旧记录。不同解析器填充缓存的时间不同，用户可能在不同时间切到新站。'
      },
      {
        title: '指定新地址验证站点',
        goal: '用 curl -I 和 --resolve 把本次请求指向 192.0.2.20，网址仍用 http://portal.test/。',
        hint: curlHint + '--resolve 按“域名:端口:地址”指定这一次连接的目标。HTTP 默认端口是 80，保留域名可让 Nginx 选中正确的虚拟主机。',
        example: 'curl -I --resolve portal.test:80:192.0.2.20 http://portal.test/',
        check: r => r.cmd === 'curl' && r.override === '192.0.2.20' && r.status === 200 && r.version === 'v2',
        note: '用原域名访问新地址时拿到了 v2。新站已经可以接收这个域名的请求，接下来验证这次指定是否影响其他请求。'
      },
      {
        title: '撤掉临时地址再请求',
        goal: '去掉 --resolve，用普通 curl -I 再次请求商城首页，对比版本头。',
        hint: curlHint + '只保留原网址，不要把网址中的域名换成数字地址。',
        example: 'curl -I http://portal.test/',
        check: dnsPage('v1'),
        note: '默认请求仍然拿到 v1。--resolve 只对刚才那次 curl 调用有效，没有修改 DNS 缓存。'
      },
      {
        title: '推进剩余缓存时间',
        goal: '用 sleep 推进默认解析器剩余的 120 秒。模拟时钟会立即跳到到期时刻。',
        hint: 'sleep 表示暂停，数字默认以秒计。真实终端会等待对应时长。本章时间只在这一步推进。',
        example: 'sleep 120',
        action: 'expireDns',
        check: r => r.cmd === 'sleep' && r.operation === 'expireDns',
        note: '这条缓存已到期。本题假设下次查询能正常取得新记录。其他用户的缓存何时到期，仍取决于各自的解析器。'
      },
      {
        title: '确认默认解析已更新',
        goal: '用 dig 的 +short 选项向默认解析器查询 portal.test 的 A 记录，只显示地址。',
        hint: digHint + '+short 表示精简输出。这次不指定权威服务器，检查默认解析器的结果。',
        example: 'dig portal.test A +short',
        check: r => r.cmd === 'dig' && !r.server && r.display === 'short' && r.text === '192.0.2.20',
        note: '默认解析器现在也返回新地址。最后从普通用户的访问入口复测。'
      },
      {
        title: '验收正常访问',
        goal: '不指定地址，用 curl -I 请求 http://portal.test/，确认 X-Release 变成 v2。',
        hint: curlHint + '用最初出现问题时的同一条命令复测，避免临时地址干扰判断。',
        example: 'curl -I http://portal.test/',
        check: dnsPage('v2'),
        note: '这台模拟客户端现在通过默认解析就能访问 v2。迁移时保留旧站一段时间，可以减少缓存切换期间的访问中断。'
      }
    ],
    question: '权威记录已经更新，默认解析器还缓存着旧地址。要单独验证新站能否处理原域名，应该怎么做？',
    answers: ['用 curl --resolve 临时指定新地址并保留原域名', '只清除浏览器里的脚本缓存', '反复重载旧站的 Nginx'],
    correct: 0,
    explain: '先查默认解析和权威记录，再用保留域名的请求验证目标站点。这样能区分请求去了哪里，以及新站本身能否正常响应。'
  },
  {
    id: 'tls', name: '证书排查', icon: 'tls', minutes: 25, start: confDir,
    title: '证书续期后仍报过期',
    intro: '商城的证书续期任务已完成，浏览器仍提示证书过期。站点只有一台 Nginx，先比较磁盘文件和实际连接收到的证书，再决定如何恢复。',
    tasks: [
      {
        title: '复现 HTTPS 校验失败',
        goal: '用 curl -I 请求 https://portal.test/，保留证书校验，查看报错原因。',
        hint: curlHint + 'HTTPS 是 Hypertext Transfer Protocol Secure。建立安全连接时先验证证书，失败时可能拿不到 HTTP 响应头。',
        example: 'curl -I https://portal.test/',
        check: r => r.cmd === 'curl' && r.scheme === 'https' && r.exitCode === 60 && r.text.includes('expired'),
        note: '60 是 curl 的证书验证失败退出码。本次提示 certificate has expired，尚未收到 HTTP 状态码。'
      },
      {
        title: '确认排查时间',
        goal: '用 date 查看模拟机器的 UTC 时间，作为判断证书有效期的基准。',
        hint: '-u 是 universal（世界时），UTC 是 Coordinated Universal Time（协调世界时）。证书日期中的 GMT 在这里与 UTC 的时钟读数相同。',
        example: 'date -u',
        check: r => r.cmd === 'date' && r.text.includes('Dec 14 08:00:00 UTC 2026'),
        note: '本次故障快照固定在 2026 年 12 月 14 日 08:00 UTC。真实排查时也要确认客户端时钟是否准确。'
      },
      {
        title: '定位站点证书文件',
        goal: '用 cat 查看 portal.conf，核对 server_name 与 ssl_certificate 指向的文件。',
        hint: 'cat 取自 concatenate（连接），conf 表示 configuration（配置）。SSL 是 Secure Sockets Layer，Nginx 的指令沿用这个名称。只需查看公开证书路径。',
        example: 'cat portal.conf',
        check: r => r.cmd === 'cat' && r.path === config && r.text.includes('ssl_certificate /etc/nginx/tls/portal.pem'),
        note: '配置指向 /etc/nginx/tls/portal.pem。先检查这个文件，再检查连接时服务器发来的证书。'
      },
      {
        title: '检查磁盘证书',
        goal: '用 openssl x509 查看 portal.pem 的起止日期和 subjectAltName 域名扩展。',
        hint: x509Hint + '-in 是 input（输入文件），-ext 是 extension（扩展）。subjectAltName 是 Subject Alternative Name（主题备用名称），用它核对域名。',
        example: diskDates,
        check: r => r.cmd === 'openssl' && r.source === 'disk' && r.text.includes('notAfter=Mar 10') && r.text.includes('DNS:portal.test'),
        note: '文件覆盖 portal.test，到 2027 年 3 月 10 日才到期。磁盘上已有新证书，仍要确认运行中的服务使用了哪一份。'
      },
      {
        title: '读取线上证书日期',
        goal: '用 openssl s_client 连接 portal.test:443，指定站点名，通过管道让 openssl x509 显示有效期。',
        hint: liveHint,
        example: liveDates,
        check: onlineCertificate(false),
        note: '线上证书在 2026 年 12 月 12 日就过期了，比磁盘证书早。TLS 是 Transport Layer Security（传输层安全协议）。这次连接用于查看证书，最终仍要验证 HTTPS。'
      },
      {
        title: '重载前检查配置',
        goal: '用 nginx 测试配置和引用的文件，确认可以加载续期后的证书。',
        hint: '-t 是 test（测试）。这一步不重载服务，也不能代替客户端的证书验证。',
        example: 'nginx -t',
        action: 'test',
        check: r => r.cmd === 'nginx' && r.action === 'test',
        note: '配置检查通过。现在再查看线上证书仍会看到旧日期，下一步才让服务重新读取文件。'
      },
      {
        title: '让 Nginx 重新读取证书',
        goal: '向 Nginx 主进程发送 reload 信号，重新加载配置和证书。',
        hint: '-s 是 signal（信号），reload 表示重载。配置中的证书路径没有改变，文件内容已经更新。',
        example: 'nginx -s reload',
        action: 'reload',
        check: r => r.cmd === 'nginx' && r.action === 'reload',
        note: '重载信号已发出。接下来建立一次新连接，确认服务器实际发出的证书已经改变。'
      },
      {
        title: '复查线上到期时间',
        goal: '重复之前的 openssl 连接和管道命令，确认线上到期日已经与磁盘一致。',
        hint: liveHint,
        example: liveDates,
        check: onlineCertificate(true),
        note: '新连接拿到的证书到 2027 年 3 月 10 日才到期。日期吻合后，还要从客户端验证域名和信任链。'
      },
      {
        title: '验收 HTTPS 访问',
        goal: '使用第一步的 curl 命令再次访问 https://portal.test/，保持默认校验，确认返回 200。',
        hint: curlHint + '保留 https 协议和原域名。改用 HTTP 或跳过验证都无法证明问题已修复。',
        example: 'curl -I https://portal.test/',
        check: r => r.cmd === 'curl' && r.scheme === 'https' && r.status === 200,
        note: 'HTTPS 校验通过并收到 200。续期流程可以加入配置检查、重载和线上验证，及时发现“文件已更新，服务仍在用旧证书”的情况。'
      }
    ],
    question: '续期任务显示成功，怎样确认用户实际连接到的站点已经恢复？',
    answers: ['只检查磁盘上证书的文件名', '查看线上证书，再用默认校验访问原 HTTPS 地址', '只要 nginx -t 成功就算恢复'],
    correct: 1,
    explain: '磁盘文件、运行中的服务和客户端验证分别提供不同证据。有多个入口时，还需要确认实际负责 HTTPS 的网关或负载均衡器也已更新。'
  },
  ...logLessons,
  ...diagnosticLessons,
  ...serviceLessons,
  ...recoveryLessons,
  ...workshopLessons
]

const groups = [
  ['files', 'Linux 与站点基础'], ['listen', 'IP 访问与防火墙'],
  ['subnet', '网络排查进阶'], ['incident', '综合实战'],
  ['disk', '服务器与自动部署'], ['images', '容器与反向代理'],
  ['cache', '浏览器与站点交付'], ['stats', '日志与性能分析'],
  ['autostart', '服务管理与排障'], ['checksum', '备份与恢复'],
  ['cron', '定时任务与巡检'], ['groups', '用户与权限管理'], ['ssh', 'SSH 与远程运维'],
  ['balance', 'Nginx 进阶'], ['mysql', 'MySQL 运维']
]

export const stages = groups.map(([id, name], i) => {
  const start = lessons.findIndex(l => l.id === id)
  const end = i + 1 < groups.length ? lessons.findIndex(l => l.id === groups[i + 1][0]) : lessons.length
  return { name, start, end }
})
