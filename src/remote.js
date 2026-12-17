import { change, choice, file, lesson, step, view } from './practice.js'

const ssh = 'SSH 是 Secure Shell。别名 preview 指向本章授权的教学主机。'
const config = 'hostname preview.test\nuser deploy\nport 2222'
const effective = view('ssh -G preview', ssh + '-G 打印匹配 Host 规则后的配置，不建立连接。', config)
const refused = { exitCode: 255, text: 'ssh: connect to host preview.test port 22: Connection refused' }
const host = view('ssh preview hostname', ssh + 'hostname 在远端输出主机名。', change(refused, 'preview-02'))
const remoteUser = view('ssh preview whoami', ssh + 'whoami 输出远端当前有效用户名。', change(refused, 'deploy'))
const origin = file('handover.txt', 'alias=preview host=preview.test port=2222 user=deploy\nexpected node=preview-02\nhost identity verified by administrator')
const newVersion = 'portal-v5'
const remoteFile = view('ssh preview cat /srv/incoming/version.txt', ssh + 'cat 在远端读取指定文件，注意区分本地路径和远程路径。',
  change({ exitCode: 1, text: 'cat: /srv/incoming/version.txt: No such file or directory' }, newVersion, 'send'))
const agent = view('ssh-add -l', 'ssh-add 管理 SSH 代理中的身份，-l 是 list（列出已加载身份的指纹）。练习隐藏具体指纹。',
  change({ exitCode: 1, text: 'The agent has no identities.' }, '256 [指纹已隐藏] preview-deploy (ED25519)'))
const login = view('ssh -o BatchMode=yes preview whoami', ssh + '-o 指定选项，BatchMode=yes 禁止交互询问。本章服务端只允许已登记的公钥身份。',
  change({ exitCode: 255, text: 'deploy@preview.test: Permission denied (publickey).' }, 'deploy'))
const rsync = 'rsync 可按 remote sync（远程同步）记忆。-a 是 archive（归档模式），-i 是 itemize changes（逐项列出变更）。'
const dry = rsync + '-n 是 dry run（预演），只显示计划，不传输。'
const target = 'preview:/srv/stage/'
const updates = '>f+++++++++ assets/orders.js\n>f.st...... index.html'
const plan = view('rsync -ani dist/ ' + target, dry, change(updates, '[无待传输项]', 'sync'),
  { local: true, aliases: ['rsync -ain dist/ ' + target, 'rsync -a -n -i dist/ ' + target] })
const sync = view('rsync -ai dist/ ' + target, rsync + '本步不带 -n，将内容同步到暂存目录。',
  updates, { action: 'sync', local: true })
const listing = view('ssh preview ls /srv/stage/assets', ssh + 'ls（list）在目标主机列出暂存目录里的资源。',
  change('app.js', 'app.js  orders.js', 'sync'))
const stageFiles = { 'dist/index.html': '<script src="/assets/app.js"></script>', 'dist/assets/app.js': 'import("./orders.js")',
  'dist/assets/orders.js': 'export const page = "orders"' }

export const remoteLessons = [
  lesson({
    id: 'ssh', name: 'SSH 身份', icon: 'lock', minutes: 25,
    title: '主机身份已核验，为什么自动登录仍失败',
    intro: '管理员已核实 preview 的主机身份，并登记了 deploy 的公钥。这台练习机的客户端只通过受管代理提供身份，任务不能弹出密码提示。',
    tasks: [
      step(origin, '阅读交接记录', '用 cat 查看 handover.txt，记下主机、端口与登录账户。', 'user=deploy', '主机身份已有独立核验记录。接下来检查客户端提供的登录身份。'),
      step(effective, '核对别名', '只输出 preview 的 SSH 配置，不连接。', ['preview.test', 'deploy', '2222'], '目标、端口和账户均符合交接记录。'),
      step(login, '复现非交互登录', '用 ssh 的 BatchMode=yes 在 preview 上查询 whoami。', 'publickey', '远端拒绝了公钥认证。先检查本机代理是否有可用身份。'),
      step(agent, '检查本机代理', '使用 ssh-add 仅列出代理身份指纹。', 'no identities', '代理可以访问，当前没有加载任何身份。'),
      choice('恢复已登记身份', '管理员确认目标公钥仍有效，如何恢复这台练习机的已授权身份？', '区分服务端主机身份与客户端登录身份。',
        ['按团队流程解锁已登记的受管身份并交给代理', '只改主机别名', '要求服务端改用另一个端口'], 0, '已回放授权用户解锁操作，练习不收集凭据。'),
      step(agent, '复查身份标签', '再次列出代理身份，核对 preview-deploy 标签。', 'preview-deploy', '代理已有一项教学身份。真实核对时还要通过可信记录比较指纹。'),
      step(login, '复测远程用户', '按原来的非交互方式再次执行 whoami。', 'deploy', '远程命令成功，返回预期账户 deploy。')
    ],
    question: '代理已经列出身份，能直接认定登录成功吗？',
    answers: ['能，标签正确就行', '还需由目标主机完成认证并核对远程身份', '能，只要端口正确'], correct: 1,
    explain: '主机身份、客户端可用身份和服务端对登录账户的授权分别需要验证。',
    summary: ['先根据已核验的交接记录检查 ssh -G 展开的目标和账户。', 'BatchMode=yes 复现非交互认证，ssh-add -l 查看代理是否有已加载身份。', '恢复已授权的受管身份后，沿原连接路径执行 whoami 验证远程用户。']
  }),
  lesson({
    id: 'sshconfig', name: 'SSH 配置', icon: 'route', minutes: 20,
    title: '专用别名为什么仍用默认端口',
    intro: '同事在 SSH 配置里写了专用端口 2222，客户端展开后却是 22。只检查本章两个匹配的 Host 段，修正后验收登录目标。',
    tasks: [
      step(origin, '确认预期目标', '用 cat 阅读 handover.txt，核对别名和目标节点。', 'preview-02', '要求以 deploy 连接 preview.test 的 2222 端口。'),
      step(file('client.conf', change('Host *\n    Port 22\nHost preview\n    HostName preview.test\n    User deploy\n    Port 2222',
        'Host preview\n    HostName preview.test\n    User deploy\n    Port 2222\nHost *\n    Port 22')),
        '查看生效顺序', '用 cat 查看当前客户端配置快照 client.conf，比较两个 Host 段。', 'Host *', '两个段都匹配 preview。Port 这样的单值选项通常使用先取得的值。'),
      ...configChecks(),
      step(host, '核实远端节点', '通过 preview 别名在远端执行 hostname。', 'preview-02', '主机标识与交接单相符。'),
      step(remoteUser, '核实远端账户', '通过相同别名执行 whoami。', 'deploy', '实际执行账户与预期一致。')
    ],
    question: '不连接主机，怎样检查某个别名最终使用的端口？',
    answers: ['只看文件最后一行', '执行本机 hostname', '用 ssh -G 展开该别名'], correct: 2,
    explain: '检查最终生效值后，再到已核验的目标主机验证节点与账户。',
    summary: ['对照交接单和本地配置，确认 preview 的主机名、账户与端口。', '对于 Port 这样的单值选项，通用段过早赋值会影响后面的专用段。将专用段放在前面。', 'ssh -G 核对最终配置，再以 hostname 和 whoami 检查目标主机与实际身份。']
  }),
  lesson({
    id: 'scp', name: '单文件传输', icon: 'deploy', minutes: 20,
    title: '把版本标记发送到远端暂存区',
    intro: '暂存机使用 2222 端口，目标文件应为 /srv/incoming/version.txt。传输前确认目标没有同名文件，上传后从远端读回。',
    tasks: [
      step(file('version.txt', newVersion), '记录源文件内容', '用 cat 查看本地 version.txt。', newVersion, '这个小文件应在目标端读到 portal-v5。'),
      step(effective, '匹配连接参数', '用 ssh 展开 preview 配置，核对主机、用户与端口。', 'port 2222', '本次复制使用显式地址，端口需单独指定。'),
      step(remoteFile, '检查目标位置', '通过 ssh preview 在远端用 cat 检查 /srv/incoming/version.txt。', 'No such file', '已知父目录存在且可写，目标文件尚未创建。'),
      choice('选择复制方向', 'scp 要从当前目录上传到远端，两个路径怎样排列？', '源在前，目标在后。带主机和冒号的是远端路径。',
        ['远端在前，本地在后', '本地在前，远端在后', '两个都写本地相对路径'], 1, '目标限定在 incoming 暂存目录。', 'answer'),
      step(view('scp -P 2222 version.txt deploy@preview.test:/srv/incoming/version.txt',
        'scp 来自 secure copy（安全复制），大写 -P 指定远端端口。远端路径写成 用户@主机:路径。',
        'version.txt  100%  10 bytes', { action: 'send', local: true }), '上传一个文件', '用 scp 显式指定 2222 端口、deploy 账户和完整目标文件名。', '100%', '模拟传输已完成。进度条只表示传输状态。'),
      step(remoteFile, '从目标端读回', '再次通过 preview 读取目标文件。', newVersion, '目标端读回了相同的版本标记。大文件还可以按可信摘要核对。')
    ],
    question: 'scp 显式指定非默认端口用哪个选项？',
    answers: ['-P', '-p', '-r'], correct: 0, explain: 'scp 使用大写 -P 指定端口。小写 -p 用于保留时间和模式等属性。',
    summary: ['用 cat 确认本地版本，用 ssh -G 核对远程目标。', 'scp -P 指定端口，源文件在前，远程目标在后。仅写入暂存目录。', '通过远程 cat 读回目标文件，确认路径与内容。上传完成不代表正式入口已切换。']
  }),
  lesson({
    id: 'rsync', name: '同步实战', icon: 'layers', minutes: 30, evidence: 4, assets: stageFiles,
    title: '同步成功，暂存站的订单脚本却没更新',
    intro: '暂存站直接读取 /srv/stage，旧同步任务把文件多放了一层。对比发布要求、目标目录以及两种源路径的预演结果，只同步本轮需要更新的内容。',
    tasks: [
      step(file('layout.txt', 'web root=/srv/stage/\nrequired=/srv/stage/assets/orders.js\nlast source=dist\npreserve extra files=yes'),
        '核对目标布局', '用 cat 读取 layout.txt，记录站点根目录和上一轮源路径。', 'last source=dist', '目标资源应直接位于 stage/assets 下。'),
      step(listing, '查远端实际目录', '通过 preview 在远端用 ls 查看 /srv/stage/assets。', 'app.js', '当前目标目录只有 app.js。'),
      step(view('rsync -ani dist ' + target, dry, '[无待传输项，已匹配 /srv/stage/dist/]', { local: true }),
        '预演带目录名的复制', '用 rsync 的归档、预演、逐项输出模式，将 dist 预演到 preview:/srv/stage/。', 'stage/dist/', '旧任务在 stage/dist 下已有一份副本，因此这种布局没有待传项。'),
      step(plan, '预演目录内容同步', '用相同模式改用 dist/ 作为源，目标不变。', 'assets/orders.js', '目标根下的 index.html 要更新，assets/orders.js 是新增项。'),
      choice('选择源路径', '要求保留远端额外文件，并把脚本放在站点实际读取的位置。', '比较源目录末尾斜杠带来的层级差异。',
        ['继续用 dist', '把目标改为 stage/dist/', '使用 dist/，保留原目标，不清理额外文件'], 2, '选择目录内容同步方案。预演没有传输文件。', 'answer'),
      step(sync, '执行本轮同步', '保留 -a 和 -i，去掉预演参数，将 dist/ 同步到 preview:/srv/stage/。', 'orders.js', '已回放暂存区同步，没有删除额外目录。'),
      step(listing, '验收资源位置', '再次列出目标主机的 /srv/stage/assets。', 'orders.js', '订单脚本已出现在预期层级。'),
      step(plan, '复查剩余差异', '用 dist/ 再执行一次逐项预演。', '无待传输项', '按本次同步比较规则没有待传项。额外目录保留，后续应另行确认清理范围。')
    ],
    question: 'rsync 的 -n 代表什么？', answers: ['只同步新文件', '预演而不写入', '删除多余文件'], correct: 1,
    explain: '先预演、检查相对路径，再移除 -n 执行并复查。没有待传项仍需结合业务入口验收。',
    summary: ['按站点根目录推导资源的目标位置，先从远端确认现状。', 'rsync -ani 只预演。源 dist 会带入目录名，dist/ 则复制其中的内容。', '核对计划后执行 -ai，复查目标目录并再次预演。额外文件是否清理应单独评估。']
  })
]

function configChecks() {
  const expanded = view(effective.example, effective.hint, change(config.replace('2222', '22'), config))
  return [
    step(expanded, '查看实际端口', '用 ssh -G 查看 preview 的有效配置。', r => r.text.endsWith('port 22'), 'Port 先被通用规则赋值为 22。'),
    choice('调整配置顺序', '怎样保留其他主机的 22 端口默认值？', '让专用规则先为 preview 的端口赋值。',
      ['把 Host preview 段移到 Host * 前面', '把所有主机改为 2222', '删除 preview 的 Port'], 0, '已模拟更新客户端配置，下次命令会重新读取。'),
    step(expanded, '离线复核端口', '再次打印 preview 的有效配置。', 'port 2222', '目标端口已经是交接单上的 2222。')
  ]
}
