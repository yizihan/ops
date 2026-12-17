import { home } from './files.js'
import { controlHints, journalHint, previewUrl } from './systemd.js'

function control(action, title, goal, marker, note, tip = '') {
  const example = 'systemctl ' + action + (action === 'show' ? ' -p WorkingDirectory' : '') +
    (action === 'daemon-reload' ? '' : ' portal-preview')
  return {
    action, title, goal, example, note,
    hint: 'systemctl 可按 system control（系统管理）记忆。' + controlHints[action] + '。' + tip,
    check: r => r.cmd === 'systemctl' && r.unit === 'portal-preview.service' &&
      r.action === action && (action.startsWith('is-') ? r.text === marker : r.text.includes(marker))
  }
}

function journal(title, goal, boot, count, marker, note) {
  return {
    title, goal, note,
    example: 'journalctl -u portal-preview -b' + (boot === -1 ? ' -1' : '') + (count ? ' -n ' + count : ''),
    hint: journalHint + '用 -b -1 看上次启动，用 -b 看本次。先按单元和启动周期筛选，再取末尾记录。',
    check: r => r.cmd === 'journalctl' && r.unit === 'portal-preview.service' && r.boot === boot &&
      r.count === count && r.text.includes(marker)
  }
}

function visit(title, version, note) {
  return {
    title, note, goal: '用 curl 请求 ' + previewUrl + ' 的响应头，核对站点和版本。',
    hint: 'curl 可记作 Client for URLs。大写 -I 对应 --head，用 HTTP HEAD 请求查看 X-Site 和 X-Release。',
    example: 'curl -I ' + previewUrl,
    check: r => r.cmd === 'curl' && r.status === 200 && r.version === version &&
      r.site === (version === 'demo' ? 'legacy-demo' : 'portal-preview')
  }
}

function choose(title, goal, hint, choices, correct, note, action = 'answer') {
  return { title, goal, hint, choices, correct, note, action, check: r => r.choice === correct }
}

const start = () => control('start', '启动预览服务', '用 systemctl 立即启动 portal-preview。', '',
  '已模拟执行启动操作。命令没有输出，接下来还要验证服务实际表现。')
const verify = () => visit('验收预览站', 'v2', '收到 200，X-Site 为 portal-preview，X-Release 为 v2。当前回环入口已返回预期版本。')
const latest = () => journal('复查最新日志', '用 journalctl 只看 portal-preview 本次开机的最后 2 条记录。', 0, 2,
  'node[6200]: portal-preview v2', '新进程 6200 已报告监听 5173。去掉 -n 2 仍能看到之前的失败记录，注意时间和进程号。')

function listen(pid, note) {
  return {
    title: pid === 2178 ? '查明监听进程' : '对照端口与主进程',
    goal: '用 ss 列出监听中的 TCP 数字地址、端口和进程，查找 127.0.0.1:5173。', note,
    hint: 'ss 可按 socket statistics（套接字统计）记忆。-l 是 listening（监听），-t 是 TCP，-n 是 numeric（数字），-p 是 processes（进程）。',
    example: 'ss -ltnp',
    check: r => r.cmd === 'ss' && r.text.split('\n').some(line =>
      line.includes('127.0.0.1:5173 ') && line.includes('pid=' + pid + ','))
  }
}

const lessons = [
  {
    id: 'autostart', name: '开机自启', icon: 'server', minutes: 20,
    title: '服务器重启后，预览站没有起来',
    intro: '昨天手动启动的 portal-preview 在主机重启后消失了。值班要求恢复当前访问，并让服务随系统进入多用户模式时启动。',
    tasks: [
      control('status', '查看单元状态', '用 systemctl 查看 portal-preview 的 Loaded 和 Active 两行。', 'inactive (dead)',
        '单元文件已经加载，Loaded 行标为 disabled。Active 行显示进程当前未运行。'),
      control('cat', '找到自启目标', '用 systemctl 读取 portal-preview 的单元文件，找出安装目标。', 'WantedBy=multi-user.target',
        '本例的 [Install] 指定 multi-user.target，启用时会创建对应的依赖链接。',
        '看 [Install] 下的 WantedBy。'),
      control('is-enabled', '单独查询启用状态', '用 systemctl 单独查询 portal-preview 是否已启用。', 'disabled',
        'disabled 表示本例还没有建立自启链接。之前手动启动成功仅能证明当时能运行。'),
      control('enable', '设置开机自启', '用 systemctl 启用 portal-preview，先不启动进程。', 'Created symlink',
        '链接已经创建。观察下一步的运行状态，区分安装规则与当前进程。'),
      control('is-active', '检查启用后的进程', '用 systemctl 单独查询 portal-preview 当前是否在运行。', 'inactive',
        '单独执行 enable 后仍为 inactive。本次开机还需启动服务。'),
      start(),
      control('is-active', '复核运行状态', '再次单独查询 portal-preview 当前的运行状态。', 'active',
        '现在服务处于 active。再单独确认重启时需要的启用状态。'),
      control('is-enabled', '复核自启设置', '再次单独查询 portal-preview 是否已启用。', 'enabled',
        '本单元为 enabled。这里验证了自启配置，尚未模拟下一次开机。'),
      verify()
    ],
    question: '同事只执行了 systemctl start portal-preview，随后看到 active。还缺哪项证据？',
    answers: ['再看一次 active', '用 is-enabled 核对本单元的自启设置', '只需确认脚本存在'], correct: 1,
    explain: 'start 负责本次启动。对于本题带 WantedBy 的服务，启用状态能帮助核对开机时的依赖关系。'
  },
  {
    id: 'bootlog', name: '启动日志', icon: 'file', minutes: 25,
    title: '昨晚能启动，今天为什么失败了',
    intro: '预览服务已经启用，今天开机却启动失败。主机保留了两次开机的日志。对照启动周期，找出应用退出前报告的错误。',
    tasks: [
      control('status', '识别退出类型', '查看 portal-preview 服务状态，核对是否已启用以及失败结果。', 'Result: exit-code',
        '单元已启用，但启动后进程异常退出。exit-code 只指出失败类型，继续查应用输出。'),
      journal('找上一次成功记录', '用 journalctl 查看 portal-preview 上一次开机的全部日志。', -1, undefined,
        'node[5100]', '上一次开机时 v1 曾监听 5173，晚间正常停止。这些记录不能说明今天的启动情况。'),
      journal('回看本次启动', '用 journalctl 查看 portal-preview 本次开机的全部日志，找到进程退出前的报错。', 0, undefined,
        'ENOENT', 'node[6010] 报 ENOENT，打开 /etc/preview/site.json 时找不到路径。最后的 FAILURE 只是后续结果。'),
      control('cat', '追踪配置路径', '用 systemctl 阅读 portal-preview 单元文件，核对启动命令要求的配置位置。', '--config /etc/preview/site.json',
        'ExecStart 参数和报错路径一致。发布记录确认 v2 漏装了这一份配置，目录已存在。',
        'ExecStart 是启动命令，--config 是这个预览程序的配置参数。'),
      choose('补齐发布内容', '已确认有审核通过的 v2 配置包。哪种方案能解决当前错误？', '对照缺失文件与启动参数，保留现有单元。',
        ['再次设置开机自启', '只重新读取单元文件', '从同版本发布包补齐 site.json 并核对服务用户可读'], 2,
        '已模拟恢复配置并确认 dev 可读。服务仍处于失败状态，需要重新启动。', 'repair'),
      start(),
      latest(),
      verify()
    ],
    question: '本次开机只看最后两行，看到进程退出和单元失败，下一步怎么查？',
    answers: ['扩大这个单元在本次开机的日志范围，找退出前的错误', '把上次开机的成功记录当成恢复证据', '重复启用服务'], correct: 0,
    explain: '按启动周期隔离历史记录，再沿时间线向前找应用报错。限制末尾条数可能恰好截掉关键线索。'
  },
  {
    id: 'unit', name: '配置生效', icon: 'layers', minutes: 25,
    title: '单元文件已改，为什么还在跑旧版',
    intro: '发布脚本已把 portal-preview 单元文件的工作目录从 v1 改为 v2，站点却仍显示旧内容。变更窗口允许重启该服务。分别核对磁盘、systemd 管理器和运行进程。',
    tasks: [
      visit('确认当前版本', 'v1', '站点标识正确，版本仍为 v1。请求直接到本机服务，接着查它的启动目录。'),
      control('cat', '读磁盘上的单元文件', '用 systemctl 读取 portal-preview 的单元文件，查找工作目录。', 'WorkingDirectory=/srv/preview/v2',
        '磁盘配置指向 v2。启动命令使用相对路径 server.js，工作目录会决定加载哪个版本。'),
      control('show', '读管理器中的属性', '用 systemctl show 只输出 portal-preview 的 WorkingDirectory 属性。', 'WorkingDirectory=/srv/preview/v1',
        '管理器仍记录 v1。磁盘变更尚未被读入，直接重启仍可能沿用旧目录。'),
      control('daemon-reload', '让管理器重读单元', '用 systemctl 让 systemd 重新读取单元文件。', '',
        '管理器已重新加载单元定义和依赖关系。先检查属性，再观察正在服务的进程。'),
      control('show', '核对新工作目录', '重复上面的属性查询，确认管理器准备使用的目录。', 'WorkingDirectory=/srv/preview/v2',
        '管理器下次启动服务会使用 v2。当前进程是否切换，还要从服务入口检查。'),
      visit('检查重读后的响应', 'v1', '此时仍返回 v1。重读单元定义不会替换运行中的 Node.js 进程。'),
      control('restart', '在窗口内重启服务', '用 systemctl 重启 portal-preview，让新进程采用新目录。', '',
        '已模拟停旧进程并启动新进程。实际重启可能产生短暂中断。'),
      control('status', '确认新进程', '用 systemctl 查看 portal-preview 当前状态和主进程号。', 'Main PID: 6200',
        '服务已运行，新进程号为 6200。还要核对返回的版本。'),
      verify()
    ],
    question: '单元定义已更新，show 读到新目录，运行进程还在返回旧版。怎样让进程采用新目录？',
    answers: ['重复执行 daemon-reload', '重新 enable', '在允许的窗口重启服务并复测版本'], correct: 2,
    explain: 'cat 反映磁盘内容，show 反映管理器属性。工作目录在进程启动时设置，最终用实际响应验收。'
  },
  {
    id: 'restart', name: '重启故障实战', icon: 'activity', minutes: 30, evidence: 4,
    title: '服务反复重启，端口却返回 200',
    intro: 'portal-preview 反复启动后停止重试，监控探测 127.0.0.1:5173 却一直收到 200。按任意顺序收集四项证据，解释矛盾，恢复指定站点。',
    tasks: [
      control('status', '单元的最终状态', '用 systemctl 查看 portal-preview 当前的失败结果。', 'start-limit-hit',
        '已触发启动频率限制。查明触发限制之前的应用错误。'),
      journal('失败与重试时间线', '用 journalctl 提取 portal-preview 本次开机最后 8 条日志。', 0, 8,
        'EADDRINUSE', '两次启动都报告 EADDRINUSE，随后停止重试。可用 systemctl cat portal-preview 核对重试策略。'),
      listen(2178, '进程 2178 正在监听目标端口。比较它与失败日志中的进程号。'),
      visit('入口返回的身份', 'demo', '虽然状态码是 200，X-Site 却是 legacy-demo。'),
      choose('解释故障', '哪种解释同时符合四项证据？', '检查端口占用者、应用报错和响应身份。',
        ['启动限速让旧站自动切到了新站', '旧演示进程占用端口，预览进程绑定失败并触发启动限速', '预览站已正常运行，只是自启未启用'], 1,
        '200 来自另一个站点。先核实占用者归属，再恢复预览进程。'),
      choose('处理端口占用', '负责人确认 2178 是已下线的临时演示实例，批准按下线流程停止它。怎样处理？', '保留预览站约定的端口，避免影响其他进程。',
        ['按变更单停止已核实的旧实例并确认端口释放', '只清除失败标记', '增加自动重试次数'], 0,
        '已模拟停止旧实例并确认端口释放。启动限速窗口尚未结束。', 'repair'),
      control('reset-failed', '重置该单元的失败计数', '用 systemctl 清除 portal-preview 的失败状态和启动限速计数。', '',
        '失败状态与计数已重置。日志仍保留，服务还未启动。'),
      control('is-active', '检查重置结果', '单独查询 portal-preview 的当前运行状态。', 'inactive',
        '状态从 failed 变成 inactive。端口空闲，接下来可以启动。'),
      start(),
      latest(),
      listen(6200, '5173 的监听进程为 6200，与最新服务日志一致。'),
      verify()
    ],
    question: '怎样改进这次误报正常的 HTTP 探测？',
    answers: ['仅要求端口能连接', '核对响应状态和预期站点标识，并监测单元失败与重启', '只提高重试次数'], correct: 1,
    explain: '同一端口可能由其他进程响应。将站点身份、服务状态与重试记录结合，才能识别本次故障。'
  }
]

export const serviceLessons = lessons.map(lesson => ({ ...lesson, start: home, systemd: true }))
