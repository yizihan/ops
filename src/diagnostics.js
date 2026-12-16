import { bench, benchScripts } from './files.js'

const snapshot = (scenario, cmd, adjusted = false) => r =>
  r.scenario === scenario && r.cmd === cmd && r.adjusted === adjusted
const cpu = (cmd, adjusted) => snapshot('cpu', cmd, adjusted)
const memory = (cmd, adjusted) => snapshot('memory', cmd, adjusted)
const psHint = 'ps 可按 process status（进程状态）助记。PID 是 process ID（进程号），PPID 是 parent process ID（父进程号）。'
const listHint = psHint + '-eo 合并 -e（every，所有进程）和 -o（output，输出列）。comm 是 command（命令名）。--sort 后的负号表示降序。'
const pidHint = psHint + '-p 按 PID 选进程，-o 是 output（输出列），args 是 arguments（命令及参数）。'
const topHint = '-b 是 batch（批处理模式），-n 指定 number of iterations（迭代次数）。本题只取一帧。id 是 idle（空闲），wa 是等待输入输出的时间占比。'
const freeHint = '-m 对应 --mebi，按 MiB（mebibyte，二进制兆字节）显示。看 Mem 行最右侧的 available（可用内存估计值）。'
const vmHint = 'vmstat 是 virtual memory statistics（虚拟内存统计）。1 表示间隔一秒，3 表示共三份报告。si 是 swap in（换入），so 是 swap out（换出）。'
const hasFields = (r, names) => names.every(name => r.fields?.includes(name))

function compareRun(id) {
  const script = 'bench:' + id
  const bundling = id === 'cpu'
  return [
    {
      title: '核对项目的对照脚本',
      goal: '用 cat 阅读 package.json，比较 ' + (bundling ? 'bundle 和 bench:cpu 的并发数。' : 'images 和 bench:memory 的图片批次大小。'),
      hint: 'cat 取自 concatenate（连接）。bench 是 benchmark（基准测试）的简写。查看 scripts 中对应的两条 Node.js 命令。',
      example: 'cat package.json',
      check: r => r.cmd === 'cat' && r.path === bench + '/package.json' && r.text.includes(benchScripts[script]),
      note: bundling ? '对照脚本只把 workers 从 6 调成 2，保留相同的输入。目标是给同机的其他任务留出处理能力。'
        : 'batch-size 从 128 降到 16，一次只处理较少图片。总图片数不变，接下来比较处理期间的内存压力。'
    },
    {
      title: bundling ? '减少并行打包进程' : '缩小单批图片数量',
      goal: '在当前项目目录运行 npm 脚本 ' + script + '，切换到对照任务运行中的快照。',
      hint: 'npm 可用 Node package manager（Node 包管理器）助记。run 表示运行脚本，bench 是 benchmark（基准测试）。' + script + ' 是本项目自定义的名称。',
      example: 'npm run ' + script,
      action: 'benchmark',
      check: r => snapshot(id, 'npm')(r) && r.script === script,
      note: '模拟器已经切换到另一轮独立运行的采样时刻。之前的进程号不再适用，可以用相同的查看命令对比两轮结果。'
    }
  ]
}

export const diagnosticLessons = [
  {
    id: 'cpu', name: 'CPU 负载', icon: 'cpu', minutes: 25, start: bench,
    title: '构建机为什么卡顿',
    intro: '打包期间，同机的预览服务也开始卡顿。先看主机负载，找出占用 CPU 的进程，再用相同输入比较降低并发后的表现。',
    tasks: [
      {
        title: '确认可用处理单元',
        goal: '用 nproc 查看当前进程可用的处理单元数，给后续的负载判断找一个参照。',
        hint: 'nproc 可按 number of processing units（处理单元数）记忆。CPU 是 central processing unit（中央处理器）。本题没有额外的容器配额限制。',
        example: 'nproc',
        check: r => cpu('nproc')(r) && r.text === '4',
        note: '本机有 4 个可用逻辑处理单元。真实环境中，进程可用的数量可能与宿主机的总数不同。'
      },
      {
        title: '观察负载趋势',
        goal: '用 uptime 查看运行时间和三个平均负载值，判断最近的负载趋势。',
        hint: 'uptime 表示系统已运行的时间。load average 后依次是过去 1、5、15 分钟的平均负载。',
        example: 'uptime',
        check: r => cpu('uptime')(r) && r.text.includes('6.21, 4.80, 3.10'),
        note: '最近一分钟的 6.21 高于 4，且高于较长时间窗口的平均值。负载也计入不可中断睡眠中的任务，还要看 CPU 空闲比例。'
      },
      {
        title: '查看 CPU 空闲比例',
        goal: '用 top 以批处理模式输出一帧，观察 id、wa 和排在前面的进程。',
        hint: topHint,
        example: 'top -b -n 1',
        check: r => cpu('top')(r) && r.text.includes('1.0 id'),
        note: '空闲仅 1%，wa 为 0%，多条 node 进程同时靠前。结合负载，这份快照更符合计算资源紧张的表现。'
      },
      {
        title: '按 CPU 占比找出进程组',
        goal: '用 ps 列出所有进程，显示 pid、ppid、pcpu、comm，并按 pcpu 降序排列。找出打包进程共同的父进程号。',
        hint: listHint + 'pcpu 表示 CPU 时间占比。列名之间用逗号连接，不留空格。',
        example: 'ps -eo pid,ppid,pcpu,comm --sort=-pcpu',
        check: r => cpu('ps')(r) && !r.pid && r.sort === '-pcpu' && r.first === 4201 &&
          hasFields(r, ['pid', 'ppid', 'pcpu', 'comm']),
        note: '6 个高占用的 node 进程都由 4200 启动。ps 的 CPU 占比是进程生命周期内的平均值，与 top 的采样口径可能不同。'
      },
      {
        title: '追到父进程的启动命令',
        goal: '用 ps 单独查询进程 4200，输出 pid、ppid 和 args，找出并发参数。',
        hint: pidHint + '把 4200 放在 -p 后面，观察 --workers 的值。',
        example: 'ps -p 4200 -o pid,ppid,args',
        check: r => cpu('ps')(r) && r.pid === 4200 && hasFields(r, ['pid', 'ppid', 'args']) && r.text.includes('--workers=6'),
        note: '父进程启动了 6 个打包工作进程，超过本机 4 个处理单元。接下来用更低的并发做一次对照。'
      },
      ...compareRun('cpu'),
      {
        title: '对比空闲时间与进程数',
        goal: '重复 top 的单帧采样，核对工作进程数量和 CPU 空闲比例。',
        hint: topHint + '区分工作进程与启动它们的父进程，比较两轮的 id。',
        example: 'top -b -n 1',
        check: r => cpu('top', true)(r) && r.text.includes('50.0 id'),
        note: '工作进程从 6 个减少到 2 个，CPU 空闲从 1% 升至 50%。单个工作进程占比变高，与整机空闲增加并不矛盾。'
      },
      {
        title: '复查平均负载',
        goal: '再用 uptime 查看这轮的平均负载，留意短期值和长期值的差别。',
        hint: 'uptime 同时显示运行时间和 load average。按 1、5、15 分钟的顺序读数。',
        example: 'uptime',
        check: r => cpu('uptime', true)(r) && r.text.includes('2.12, 3.81, 3.04'),
        note: '一分钟负载回落到 2.12。两个快照显示资源余量增加，若要判断调优效果，还应对照打包总时长和预览服务延迟。'
      }
    ],
    question: '另一台机器的一分钟平均负载为 8，能直接判定 CPU 已经满载吗？',
    answers: ['能，负载超过 1 就是满载', '能，负载 8 等于 800% 使用率', '还需看可用处理单元、CPU 空闲和等待情况'],
    correct: 2,
    explain: '平均负载包含可运行和不可中断睡眠中的任务。结合资源容量与采样数据，再定位具体进程。'
  },
  {
    id: 'memory', name: '内存压力', icon: 'memory', minutes: 25, start: bench,
    title: '图片构建为何突然变慢',
    intro: '另一轮构建正在批量处理图片，进度越来越慢。检查可用内存与换页活动，定位占用较大的进程，再比较小批次运行的表现。',
    tasks: [
      {
        title: '概览物理内存和交换空间',
        goal: '用 free 自动选择易读单位，比较 Mem 行的 free 和 available，再查看 Swap 行。',
        hint: '-h 是 human-readable（易读单位）。Mem 是 memory（内存），Swap 是交换空间。free 只统计完全空闲的内存，available 还考虑了可回收的部分。',
        example: 'free -h',
        check: r => memory('free')(r) && r.human && r.text.includes('128Mi'),
        note: '4 GiB 内存中完全空闲的只有 64 MiB。部分缓存可以回收，判断还能容纳多少新工作时要一起看 available。'
      },
      {
        title: '记录可用内存基准',
        goal: '用 free 统一按 MiB 显示，记录 available 和已使用的交换空间。',
        hint: freeHint,
        example: 'free -m',
        check: r => memory('free')(r) && !r.human && r.text.includes('768'),
        note: '可用内存约 128 MiB，已用交换空间 768 MiB。交换空间已有占用，并不能说明此刻还在频繁换页。'
      },
      {
        title: '检查是否持续换页',
        goal: '用 vmstat 每隔 1 秒采样，共输出 3 份报告。重点查看后两行的 si 和 so。',
        hint: vmHint + '第一行的换入换出速率是开机以来的平均值。模拟器会立即给出三行。',
        example: 'vmstat 1 3',
        check: r => memory('vmstat')(r) && r.text.includes('2048') && r.text.includes('1536'),
        note: '后两行同时有换入和换出，结合低 available，值得继续查常驻内存较大的进程。'
      },
      {
        title: '按常驻内存排序',
        goal: '用 ps 列出所有进程，输出 pid、ppid、rss、comm，并按 rss 从大到小排列。',
        hint: listHint + 'RSS 是 resident set size（常驻集大小），这里按 KiB 显示。',
        example: 'ps -eo pid,ppid,rss,comm --sort=-rss',
        check: r => memory('ps')(r) && !r.pid && r.sort === '-rss' && r.first === 5301 &&
          hasFields(r, ['pid', 'ppid', 'rss', 'comm']),
        note: '进程 5301 的 RSS 为 2867200 KiB，约 2800 MiB。RSS 包含共享页面，直接相加可能重复计算。'
      },
      {
        title: '核实图片处理参数',
        goal: '用 ps 单独查询 5301，输出 pid、ppid 和 args，确认每批处理多少张图片。',
        hint: pidHint + '通过 args 里的 --batch-size 查本项目的批次大小。',
        example: 'ps -p 5301 -o pid,ppid,args',
        check: r => memory('ps')(r) && r.pid === 5301 && hasFields(r, ['pid', 'ppid', 'args']) && r.text.includes('--batch-size=128'),
        note: '这是一次处理 128 张图片的任务。先尝试减少同时驻留内存的图片数量，观察压力是否缓解。'
      },
      ...compareRun('memory'),
      {
        title: '复测可用内存',
        goal: '用和之前一样的 MiB 单位复测 free，比较 available 的变化。',
        hint: freeHint + '完全空闲内存仍可能很少，注意 buff/cache 一列。',
        example: 'free -m',
        check: r => memory('free', true)(r) && !r.human && r.text.includes('2304'),
        note: '可用内存从 128 MiB 增加到 2304 MiB，完全空闲的内存只有 128 MiB。交换空间仍占用了 256 MiB，接着观察当前换页速率。'
      },
      {
        title: '确认当前换页活动',
        goal: '再次用 vmstat 每秒采样一次，共 3 份报告，确认后两行的 si 和 so。',
        hint: vmHint + '关注后两行，区分当前活动与历史平均值。',
        example: 'vmstat 1 3',
        check: r => memory('vmstat', true)(r) && r.text.split('\n').length === 4 &&
          r.text.split('\n').slice(2).every(line => /\s0\s+0$/.test(line)),
        note: '两个采样间隔内没有换入或换出。结合可用内存回升，说明这轮采样期间压力缓解。还可以重复 ps 排序检查新进程的常驻内存。'
      }
    ],
    question: '可用内存已有 2304 MiB，交换空间仍占用 256 MiB，最近两次 si 和 so 都为 0。该怎么判断？',
    answers: ['采样期间没有观察到换页，继续结合可用内存和任务耗时判断', '只要 Swap 有占用就说明内存耗尽', 'free 列小就一定要清空缓存'],
    correct: 0,
    explain: '已占用的交换空间和当前换页速率是不同指标。用多个采样间隔和可比的工作负载验证优化结果。'
  }
]
