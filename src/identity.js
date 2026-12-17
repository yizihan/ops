import { change, choice, file, lesson, step, view } from './practice.js'

const idHint = 'id 是 identity（身份），uid 为用户编号，gid 为主组编号，groups 为所属组列表。'
const groups = view('id', idHint + '不带用户名查看当前进程身份。',
  change('uid=1000(dev) gid=1000(dev) groups=1000(dev)', 'uid=1000(dev) gid=1000(dev) groups=1000(dev),1020(release)'))
const account = view('id dev', idHint + '指定用户名时从账户数据库查询。', 'uid=1000(dev) gid=1000(dev) groups=1000(dev),1020(release)')
const sudoHint = 'sudo 按授权以其他身份执行指定操作，-l 是 list（列出允许的操作）。'
const rights = view('sudo -l', sudoHint, 'User dev may run the following commands:\n    (root) /usr/bin/systemctl restart shop-preview.service')
const status = view('systemctl status shop-preview.service', 'systemctl 来自 system control，status 查看服务及主进程。',
  change('Active: active (running)\nMain PID: 3100 (node)', 'Active: active (running)\nMain PID: 3200 (node)', 'restartPreview'))
const restart = view('sudo /usr/bin/systemctl restart shop-preview.service',
  'sudo 使用已授予的权限执行一条命令。systemctl restart 重新启动指定服务，按清单写完整路径和参数。',
  '[已模拟重启 shop-preview.service]', { action: 'restartPreview' })
const acl = view('getfacl report.csv', 'getfacl 是 get file access control list，读取文件访问控制列表。mask 限定命名用户和组类条目的有效权限。',
  change('# file: report.csv\n# owner: ops\n# group: ops\nuser::rw-\nuser:dev:r--   #effective:---\ngroup::---\nmask::---\nother::---',
    '# file: report.csv\n# owner: ops\n# group: ops\nuser::rw-\nuser:dev:r--\ngroup::---\nmask::r--\nother::---', 'mask'), { local: true })
const read = view('head -n 1 report.csv', 'head 取文件开头，-n 即 number（行数）。',
  'release,requests,errors\nv4,125,0', { file: 'report.csv', count: 1, permission: done => ({
    readable: done.has('mask'), metadata: (done.has('mask') ? '-rw-r-----+' : '-rw-------+') + ' 1 ops ops'
  }) })
const process = view('ps -p 3100 -o user,group,args',
  'ps 是 process status（进程状态）。-p 按 PID 选进程，-o 是 output（输出列），args 来自 arguments（命令及参数）。',
  change('USER    GROUP    COMMAND\npreview preview  node preview.js', { exitCode: 1, text: 'USER    GROUP    COMMAND' }, 'restartPreview'))
const serviceUser = view('systemctl show -p User -p Group shop-preview.service',
  'systemctl 来自 system control，show 查看管理器属性，每个 -p（property）选择一个属性。', 'User=preview\nGroup=preview')
const serviceLog = view('journalctl -u shop-preview.service -b -n 2',
  'journalctl 来自 journal control，-u 是 unit（单元），-b 是 boot（启动周期），-n 是 lines（行数）。',
  change('node[3100]: open /srv/site/catalog.json: EACCES\nnode[3100]: catalog unavailable',
    'node[3200]: catalog loaded\nnode[3200]: ready', 'restartPreview'))
const health = view('curl -I http://portal.test/catalog', 'curl 的 -I 对应 --head，用 HTTP HEAD 查看状态和响应头。',
  change({ status: 503, text: 'HTTP/1.1 503 Service Unavailable' }, { status: 200, text: 'HTTP/1.1 200 OK\nX-Catalog: loaded' }, 'restartPreview'),
  { aliases: ['curl --head http://portal.test/catalog'] })

export const identityLessons = [
  lesson({
    id: 'groups', name: '用户与组', icon: 'lock', minutes: 20,
    title: '已经加入发布组，为什么旧终端仍无权写入',
    intro: '管理员刚把 dev 加入 release 组。发布目录没有额外 ACL，父目录可通行。对比账户记录与当前会话，找出差异。',
    tasks: [
      step(file('directory.txt', 'drwxrwx--- 2 ops release 4096 Dec 17 08:00 /srv/releases'), '判断目录权限', '用 cat 阅读 directory.txt，确认发布目录属主、属组与模式。', 'ops release', '组有读、写和进入目录的权限，其他用户没有权限。'),
      step(groups, '读取当前会话身份', '不指定用户，用 id 查看当前进程所属组。', 'groups=1000(dev)', '这个会话只带有 dev 组。'),
      step(account, '核对账户记录', '指定 dev，用 id 查询系统中的组成员信息。', '1020(release)', '系统已经登记 release 组，但旧会话的进程凭据尚未更新。'),
      step(view('getent group release', 'getent 即 get entries（获取条目），group 查询组数据库。', 'release:x:1020:dev'),
        '核对组编号', '用 getent 查询 release 的组条目。', '1020:dev', 'release 的组编号是 1020，dev 已列为附加成员。'),
      choice('刷新身份', '怎样让发布终端取得新组身份，同时保持目录权限不变？', '新登录会话会重新取得用户组列表。',
        ['让所有用户都可写', '按正常流程重新登录 dev', '重复提交入组请求'], 1, '已模拟重新登录，保留原有目录权限。'),
      step(groups, '验收当前身份', '再次不带用户名执行 id。', '1020(release)', '当前会话已经取得目标组，后续从此终端启动的普通子进程会继承它。')
    ],
    question: '服务早于入组变更启动，为什么新终端有权限，服务可能仍无权限？',
    answers: ['服务会立即同步所有组', '目录名称不允许包含复数', '旧进程可能仍使用启动时的组列表'], correct: 2,
    explain: '区分账户记录和进程凭据，确认服务真实身份后再安排受控重启。',
    summary: ['读目录的属主、属组和权限位，确认写入要求。', 'id dev 查询账户记录，id 反映当前进程身份。用 getent group 对照组编号。', '重新登录后再检查当前组列表。对长期运行的服务还需单独确认进程身份。']
  }),
  lesson({
    id: 'sudo', name: '限定授权', icon: 'tasks', minutes: 20,
    title: '值班账户只能重启一个预览服务',
    intro: '变更窗口内，需要让 shop-preview 读取已更新的应用资源。dev 只有一项委派权限，操作前先核对变更单与授权。',
    tasks: [
      step(file('change.txt', 'approved: restart shop-preview.service\nexpected: X-Release v4\nwindow: open'), '读取变更范围', '用 cat 查看 change.txt，确认服务全名和验收版本。', 'v4', '仅批准重启预览服务，目标版本 v4。'),
      step(rights, '检查委派权限', '用 sudo 列出当前账户获准运行的命令。', 'restart shop-preview.service', '清单只允许一条指定参数的重启命令。只读状态查询可用普通身份完成。'),
      step(status, '记录旧进程', '用 systemctl 查看 shop-preview.service 当前状态。', '3100', '旧主进程为 3100，服务正在运行。'),
      step(restart, '执行获准的重启', '按 sudo 清单的完整路径和参数重启目标服务。', '已模拟', '操作已返回，接着核对进程和实际版本。'),
      step(status, '确认主进程更换', '用同一条状态命令比较主进程号。', '3200', '主进程已更换。进程号变化无法单独证明发布版本。'),
      step(view('curl -I http://preview.test/', 'curl 用 -I（--head）发送 HTTP HEAD，读取版本标记。',
        change('HTTP/1.1 200 OK\nX-Release: v3', 'HTTP/1.1 200 OK\nX-Release: v4', 'restartPreview')),
        '验收实际版本', '用 curl 检查 http://preview.test/ 的响应头。', 'X-Release: v4', '入口返回了变更单指定的 v4。')
    ],
    question: '清单只允许重启 shop-preview.service，另一个服务也需要重启时怎么做？',
    answers: ['核对变更范围并走相应授权流程', '直接替换服务名执行', '假定同一主机的服务都被允许'], correct: 0,
    explain: '核对运行身份、命令路径、参数和业务范围，完成后留存状态与验收证据。',
    summary: ['先读变更单，再用 sudo -l 核对允许的目标和参数。', '普通状态查询直接执行。预览服务的重启按已授权的完整命令进行。', '对照主进程号和 X-Release，确认用户入口实际返回目标版本。']
  }),
  lesson({
    id: 'acl', name: '文件 ACL', icon: 'file', minutes: 25,
    title: '明明给了读权限，为什么报表仍打不开',
    intro: '报表所有者 ops 已给 dev 单独的读条目。目录可通行，但 dev 读不到表头。先检查整张访问控制列表，再按审批调整有效权限。',
    tasks: [
      step(file('approval.txt', 'report.csv    owner=ops    reader=dev    allowed=read only\noperator=ops'), '核对读者和权限', '用 cat 读取 approval.txt。', 'reader=dev', '读者为 dev，允许的范围仅限读取这份报表。'),
      step(read, '复现读取失败', '用 head 只读取 report.csv 第一行。', 'Permission denied', '文件读取被拒绝。接下来找出限制读权限的条目。'),
      step(acl, '查询有效权限', '用 getfacl 查看 report.csv 的所有条目和 effective 标记。', 'effective:---', 'dev 条目为 r--，但与 mask::--- 取交集后没有有效权限。'),
      choice('评估掩码变化', '管理员准备把这份文件的掩码改为只读。根据当前 ACL，哪些条目会增加有效权限？', '检查所有命名条目和所属组。这里 group::---，没有其他命名条目。',
        ['所有用户', '仅文件所有者', '只有命名用户 dev'], 2, '已核实影响范围，下一步由文件所有者按审批执行。', 'answer'),
      step(view('setfacl -m m::r-- report.csv', 'setfacl 设置 file access control list。-m 是 modify（修改），m:: 指 mask（掩码）。',
        '[文件所有者 ops 已执行模拟变更]', { action: 'mask', local: true }), '调整本文件掩码', '在文件所有者代办的模拟步骤中，用 setfacl 将 report.csv 掩码调为只读。', 'ops', '只修改这份文件的掩码，接下来回到 dev 的读取视角。'),
      step(acl, '复查 ACL', '再次检查 report.csv 的组、掩码和其他用户条目。', ['mask::r--', 'other::---'], 'dev 的有效权限现在为只读。'),
      step(read, '验收报表表头', '以原用户再次读取第一行。', 'release,requests,errors', 'dev 能读取表头，未获得写权限。')
    ],
    question: '下一份文件也有命名用户和组，能照搬同样的掩码修改吗？',
    answers: ['可以，掩码只影响一个人', '先检查所有受掩码限制的条目和授权范围', '可以，掩码只影响其他用户'], correct: 1,
    explain: '掩码同时限制命名用户、所属组和命名组。调整前应检查全部受影响条目。',
    summary: ['getfacl 展示命名用户、组条目与 mask。dev 虽有 r-- 条目，有效权限仍可能为空。', '先评估修改掩码会影响哪些用户和组，由具备权限的所有者按审批修改。', '重新读取 ACL，再由原用户读取表头，核对所需权限和未授权范围。']
  }),
  lesson({
    id: 'serviceuser', name: '服务身份实战', icon: 'server', minutes: 30, evidence: 4,
    title: '开发账户能读配置，目录接口却返回 503',
    intro: '当前由获批的服务管理员演练。预览进程 3100 加载商品目录失败，父目录可通行。收集四项证据，定位应用读取文件时使用的身份。',
    tasks: [
      step(process, '核对实际进程', '用 ps 指定 3100，查看 user、group、args。', 'preview preview', '进程以 preview 身份运行。'),
      step(serviceUser, '核对单元身份', '用 systemctl show 依次查看 shop-preview.service 的 User 与 Group。', 'User=preview', '服务声明的身份与进程一致。'),
      step(serviceLog, '定位读取错误', '用 journalctl 查本次开机 shop-preview.service 最后两条日志。', 'EACCES', '进程读取 catalog.json 时权限不足。'),
      step(file('catalog.acl', change('owner: dev\ngroup: dev\nuser::rw-\ngroup::---\nother::---', 'owner: dev\nuser:preview:r--\nmask::r--\ngroup::---\nother::---')),
        '查看文件授权快照', '用 cat 查看 catalog.acl，核对所有者和授权对象。', 'owner: dev', '故障时文件仅 dev 可读写，preview 没有读权限。'),
      step(health, '记录故障响应', '用 curl 核对 http://portal.test/catalog 的响应头。', '503', '用户入口仍不可用。程序仅在启动时加载这份文件。'),
      choice('确定最小变更', '已批准服务读取 catalog.json 并重启该服务。怎样处理？', '按进程真实身份，仅开放所需文件。',
        ['为 preview 增加该文件只读 ACL，并核对有效权限', '让预览服务使用开发账户运行', '让每个账户都可修改商品目录'], 0, '已回放文件所有者授权操作。旧进程仍保留启动时的加载失败状态。'),
      step(restart, '重启目标进程', '按预置授权用 sudo 执行 /usr/bin/systemctl restart shop-preview.service。', '已模拟', '服务重新读取目录配置。'),
      step(serviceLog, '查新进程记录', '再查该服务本次开机的最后两条日志。', 'catalog loaded', '新进程 3200 已加载目录。'),
      step(health, '复查原接口', '再次请求商品目录入口的响应头。', 'X-Catalog: loaded', '原入口已恢复，身份和文件范围没有扩大到其他账户。')
    ],
    question: '开发者执行 cat 成功能证明后台服务一定能读吗？',
    answers: ['可以，文件路径相同就行', '可以，只要服务正在运行', '不能，还需核对服务身份和实际访问条件'], correct: 2,
    explain: '从进程身份、文件授权和服务日志建立对应关系，修复后以原请求验收。',
    summary: ['用 ps 查看进程身份，systemctl show 对照单元配置。', 'journalctl 报 EACCES，文件授权快照显示 preview 缺少读取权限。', '授予服务身份对单个文件的只读权限，按加载时机重启，复查新进程日志和原接口。']
  })
]
