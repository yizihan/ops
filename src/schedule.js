import { change, choice, file, lesson, step, view } from './practice.js'

const list = 'crontab 管理 cron table（计划任务表），-l 是 list（列出当前用户的任务）。'
const unit = 'systemctl 来自 system control（系统管理）。'
const journal = 'journalctl 可按 journal control（日志管理）记忆。-u 是 unit（单元），-b 是 boot（启动周期），-n 是 lines（末尾条数）。'
const clock = view('date -u', 'date 显示时间，-u 是 universal（协调世界时 UTC）。', 'Thu Dec 17 02:15:00 UTC 2026')
const old = '30 4 * * * /opt/shop/cleanup'
const daily = '0 2 * * * /opt/shop/backup'
const table = view('crontab -l', list, change(old, old + '\n' + daily, 'install'))
const candidate = file('backup.cron', old + '\n' + daily)
const install = view('crontab backup.cron', 'crontab 后接文件名会用这份文件替换当前用户的整张任务表。先检查既有条目。',
  '模拟任务表已安装', { action: 'install', local: true })
const env = view('crontab -l', list, change('PATH=/usr/bin:/bin\n0 2 * * * backup-shop',
  'PATH=/usr/bin:/bin\n0 2 * * * /opt/shop/bin/backup-shop'))
const envLog = file('cron.log', change('02:00 /bin/sh: backup-shop: not found\n02:00 exit=127',
  '02:00 /bin/sh: backup-shop: not found\n02:00 exit=127\n02:16 replay backup-shop exit=0 archive=shop-0216.tar.gz', 'replay'))
const replay = view('env -i PATH=/usr/bin:/bin /opt/shop/bin/backup-shop',
  'env 指 environment（环境）。-i 是 ignore environment，从空环境开始，只提供给出的 PATH。这里回放独立测试任务。',
  'backup-shop: wrote shop-0216.tar.gz', { action: 'replay' })
const timers = view('systemctl list-timers --all shop-backup.timer', unit + 'list-timers 列出计时器，--all 包含未运行项。',
  change('NEXT  LAST  UNIT               ACTIVATES\n-     -     shop-backup.timer  shop-backup.service',
    'NEXT                       LAST  UNIT               ACTIVATES\nFri 2026-12-18 02:00 UTC   -     shop-backup.timer  shop-backup.service', 'arm'))
const timerState = view('systemctl is-active shop-backup.timer', unit + 'is-active 单独查询当前状态。', change('inactive', 'active', 'arm'))
const service = view('systemctl status shop-backup.service', unit + 'status 查看服务状态，oneshot 表示一次性任务。',
  change('shop-backup.service\nActive: inactive (dead)', 'shop-backup.service\nActive: inactive (dead)\nProcess: 310 ExecStart=/opt/shop/backup (code=exited, status=0/SUCCESS)', 'run'))
const auditTime = step(clock, '确定巡检时间', '用 date 查看 UTC 时间，作为计算备份年龄的基准。', 'Dec 17', '当前为 12 月 17 日 02:15 UTC，今天的执行窗口已经过去。')
const auditLog = view('journalctl -u shop-backup.service -b -n 4', journal, change(
  '02:00 Started shop-backup\n02:00 write failed: No space left on device\n02:00 notify OK\n02:00 Finished shop-backup',
  '02:00 notify OK\n02:00 Finished shop-backup\n02:18 archive verified\n02:18 Finished shop-backup', 'run'))
const auditData = file('inventory.txt', change('UTC 2026-12-14 02:03   latest.tar.gz   validated',
  'UTC 2026-12-17 02:18   latest.tar.gz   validated', 'run'))
const space = view('df -h /backup', 'df 是 disk free（磁盘余量），-h 是 human-readable（易读单位），按挂载点检查。',
  change('Filesystem  Size Used Avail Use% Mounted on\n/dev/vdb1    20G  20G    0 100% /backup',
    'Filesystem  Size Used Avail Use% Mounted on\n/dev/vdb1    40G  20G  20G  50% /backup'))
const run = view('systemctl start shop-backup.service', unit + 'start 手动触发一次服务，不改变定时计划。',
  '[模拟执行完毕]', { action: 'run' })

export const scheduleLessons = [
  lesson({
    id: 'cron', name: '计划任务', icon: 'clock', minutes: 20,
    title: '每天凌晨两点自动备份商城',
    intro: '练习主机使用 UTC。给当前用户新增每日备份，保留已有的清理任务。管理员准备了候选表 backup.cron，先读后装。',
    tasks: [
      step(clock, '核对主机时间', '用 date 显示 UTC 时间，确认今天的备份窗口是否已过。', '02:15', '本机和任务都用 UTC。当前已经过了 02:00。'),
      step(table, '读取原任务表', '列出当前用户的 crontab，识别既有任务。', 'cleanup', '前两列依次为分钟和小时，清理任务在每天 04:30 运行。'),
      step(candidate, '检查候选任务表', '用 cat 查看 backup.cron，逐行核对五个时间字段。', [daily, old], '时间字段依次是分、时、日、月、星期。后三个星号在这里表示每天。'),
      choice('判断执行时刻', '哪项新增计划满足每天 02:00 的要求？', '注意第一个字段是分钟。',
        ['2 0 * * *', '0 2 * * *', '0 */2 * * *'], 1, '第一项是零点两分，第三项每隔两小时触发。候选表已经保留原任务。', 'answer'),
      step(install, '安装已核对的任务表', '将 backup.cron 安装为当前用户的任务表。', '已安装', '模拟安装完成。安装整张表时，未写入的旧任务会丢失。'),
      step(table, '复查全部条目', '再次列出任务表，核对备份与清理两项。', [old, daily], '两条计划都在。本题普通 cron 不会补跑今天错过的 02:00，下一次预定触发在明天。')
    ],
    question: '如果候选表只写了新增的备份行，直接安装会怎样？',
    answers: ['原清理条目会被替换掉', '自动追加为第二条', '立即执行一次新任务'], correct: 0,
    explain: '安装前先读现有表并合并，安装后重新列出核对。再观察下一次触发及产物。',
    summary: ['用 date -u 核对 UTC 时间，结合调度器时区理解执行窗口。用户任务表前两列是分钟和小时。', 'crontab -l 读取整张表。候选表保留 04:30 清理任务，新增 0 2 * * * 每日备份。', 'crontab 后接文件会替换原表。复查条目后还要等下一次触发，用日志和产物判断是否成功。']
  }),
  lesson({
    id: 'cronenv', name: '执行环境', icon: 'terminal', minutes: 25,
    title: '终端里能运行，定时任务却找不到命令',
    intro: '同一用户手动备份正常，cron 记录了 127。对照交互终端和任务环境，修正入口后在精简环境中复现。',
    tasks: [
      step(envLog, '读取失败记录', '用 cat 读取 cron.log，找出最早的错误。', 'exit=127', 'shell 在执行 backup-shop 时报告命令找不到。'),
      step(env, '核对定时任务的搜索路径', '列出 crontab，检查 PATH 和启动命令。', '* backup-shop', '任务只搜索 /usr/bin 和 /bin，运行时使用了短命令名。'),
      step(view('command -v backup-shop', 'command -v 在当前 shell 中查询命令会解析成什么。', '/opt/shop/bin/backup-shop'),
        '查找手动执行的程序', '用 command 查询交互终端中 backup-shop 的位置。', '/opt/shop/bin/', '交互环境找到的目录没有出现在任务的 PATH 中。'),
      choice('修复执行路径', '已确认该程序可执行，内部工具均在系统路径中，应该修改哪里？', '保留原调度时间，避免依赖交互配置。',
        ['把执行时间提前一小时', '增加重复任务', '将任务入口改为 /opt/shop/bin/backup-shop'], 2, '已模拟更新任务入口，保留精简 PATH。'),
      step(env, '检查修正后的入口', '再次列出任务表，确认绝对路径已保存。', '* /opt/shop/bin/', '现在定位主程序不再依赖交互终端的搜索路径。'),
      step(replay, '在精简环境回放', '用 env 清空继承环境，仅设置 PATH=/usr/bin:/bin 并运行完整路径。', 'wrote', '演练生成了独立备份。真实调度还可能涉及工作目录和权限差异。'),
      step(envLog, '关联新记录', '再用 cat 阅读 cron.log，确认最新退出状态和文件名。', 'exit=0', '02:16 的回放已成功。历史错误仍保留，还需观察下次定时执行。')
    ],
    question: '手动运行成功，定时任务报 command not found，优先核对什么？',
    answers: ['备份压缩率', '任务的 PATH 与程序绝对路径', '服务器时区'], correct: 1,
    explain: '执行用户相同也可能有不同的环境。先按照日志定位失败阶段，再按任务条件复测。',
    summary: ['cron.log 记录 exit=127，说明本次 shell 找不到指定命令。用 crontab -l 检查显式 PATH。', 'command -v 显示交互终端里的程序位置。本例将备份入口改为绝对路径，保留精简搜索路径。', 'env -i 可重建精简环境。复查退出状态和文件名，并在下一次实际调度时再次验收。']
  }),
  lesson({
    id: 'timer', name: '系统计时器', icon: 'timing', minutes: 25,
    title: '让 systemd 按日触发一次性备份',
    intro: '另一台主机已安装配套的 timer 和 oneshot 服务，尚未启用。配置要求每天 02:00 UTC 触发，并在维护关机错过计划后补跑。',
    tasks: [
      step(file('timer.txt', '[Timer]\nOnCalendar=*-*-* 02:00:00 UTC\nPersistent=true\nUnit=shop-backup.service\n[Install]\nWantedBy=timers.target'),
        '读计时器配置快照', '用 cat 打开 timer.txt，核对日历、补跑设置和触发对象。', 'Persistent=true', '日历计时器在重新激活时可补触发停用期间错过的执行，不会逐次重放所有错过的日期。'),
      step(timers, '检查下次触发时间', '用 systemctl 列出 shop-backup.timer，包括未活动项。', '-     -', 'NEXT 和 LAST 都为空，先检查计时器本身。'),
      step(timerState, '读取当前状态', '查询 shop-backup.timer 是否处于活动状态。', 'inactive', '计时器当前没有等待触发。'),
      step(view('systemctl enable --now shop-backup.timer', unit + 'enable 设置启用关系，--now 同时启动计时器。',
        'Created symlink timers.target.wants/shop-backup.timer', { action: 'arm' }), '启用并启动计时器', '设置 shop-backup.timer 随系统启用，同时立即开始计时。', 'Created symlink', '首次启用后进入等待状态。后续定时触发的是配套 service。'),
      step(timers, '核对 NEXT 和 ACTIVATES', '重新列出这个计时器，核对下一次执行及触发对象。', ['2026-12-18', 'shop-backup.service'], '下一次触发计划在 12 月 18 日 02:00 UTC。'),
      step(run, '单独试运行服务', '手动启动一次 shop-backup.service 验证实际执行。', '完毕', '本题是一次性服务，任务结束后进程会退出。'),
      step(service, '检查一次性服务的退出结果', '查看 shop-backup.service 的状态与退出码。', '0/SUCCESS', '进程成功退出，inactive (dead) 符合这份未设置 RemainAfterExit 的一次性服务。'),
      step(timerState, '复查计时器', '单独确认 shop-backup.timer 仍在运行。', r => r.text === 'active', '计时器仍在等待下一次日历事件。')
    ],
    question: '任务执行完，service 已退出，timer 为 active，怎样判断本轮结果？',
    answers: ['service 退出就是失败', 'timer 为 active 就肯定有新备份', '检查服务退出码、日志和本轮产物'], correct: 2,
    explain: '调度状态和执行结果各有用途。一次性服务完成后可以回到非活动状态。',
    summary: ['OnCalendar 描述日历计划，Persistent=true 允许计时器重新激活时补触发错过的日历任务。', '用 systemctl enable --now 启用并启动 timer，再用 list-timers 核对 NEXT 和 ACTIVATES。', '单独启动 service 可试运行任务。结合退出码与产物判断结果，并复查 timer 仍在等待。']
  }),
  lesson({
    id: 'audit', name: '巡检实战', icon: 'activity', minutes: 30, evidence: 4,
    title: '每天都显示完成，备份却落后三天',
    intro: '备份脚本先写文件再发送通知，监控仅记录最后一条命令的状态。任意顺序检查 UTC 时间、最新清单、日志和挂载点，再恢复备份。',
    tasks: [
      auditTime,
      step(auditData, '查最新可用副本', '用 cat 阅读 inventory.txt，记录最后验证时间。', '12-14', '最新可用包仍是 14 日的，超过了每日备份要求。'),
      step(auditLog, '查本次服务日志', '用 journalctl 查看 shop-backup.service 本次启动周期的最后 4 条记录。', 'No space', '写入失败，但通知发送成功，服务最后仍报告完成。'),
      step(space, '检查实际挂载点', '用 df 按易读单位查询 /backup。', '100%', '目标卷可用空间为零。'),
      choice('选择恢复方案', '变更单允许扩容和修复脚本退出状态，要求保留所有已验证副本。', '同时考虑写入条件与失败上报。',
        ['只检查通知通道', '扩容目标卷，写入或校验失败时返回非零状态', '把巡检阈值放宽到七天'], 1, '已模拟扩容和脚本修正。现在先复查空间，再补跑。'),
      step(space, '复查可用空间', '再次检查 /backup 的挂载容量。', '50%', '已有 20G 可用，本次备份预计需要 2G。'),
      step(run, '补跑一次任务', '手动启动 shop-backup.service。', '完毕', '本次回放时间推进到 02:18 UTC。'),
      step(auditLog, '检查补跑日志', '再次查本次启动周期内该服务最后 4 条日志。', 'archive verified', '最新一次已记录归档校验通过。'),
      step(auditData, '验收备份时间', '读取更新后的 inventory.txt，核对日期和验证标记。', '12-17', '最新已验证副本更新到了 17 日，后续应同时监控任务结果和副本年龄。')
    ],
    question: '最能发现“任务显示成功但没有新副本”的告警依据是什么？',
    answers: ['最近已验证备份的年龄', '通知发送量', '计时器数量'], correct: 0,
    explain: '独立监控产物时间，结合定期恢复演练，可以发现状态上报遗漏的问题。',
    summary: ['对齐 UTC 时间和最新可用副本时间，发现三天没有新备份。', 'journalctl 显示写入失败却发送了成功通知。df -h /backup 证实目标卷已满。', '扩容后修正失败上报，补跑任务并核对新副本的时间与校验记录。']
  })
]
