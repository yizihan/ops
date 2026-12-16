import { bench, benchScripts } from './files.js'

export const resourceCommands = [
  ['nproc', 'number of processing units，显示当前进程可用的处理单元数', 'nproc'],
  ['uptime', '查看运行时长和最近 1、5、15 分钟的平均负载', 'uptime'],
  ['top', '-b（batch）批处理模式，-n（number，迭代次数）指定输出帧数。这里只显示一帧', 'top -b -n 1'],
  ['ps', 'process status。-e（every）选所有进程，-o（output）选列。pid 为进程号，ppid 为父进程号，pcpu 为 CPU 占比，comm 是 command（命令名）。--sort=-pcpu 按占比降序', 'ps -eo pid,ppid,pcpu,comm --sort=-pcpu'],
  ['ps', 'process status。-p（PID）指定进程，-o（output）选择列，args（arguments）包含命令参数', 'ps -p 4200 -o pid,ppid,args'],
  ['ps', 'process status。rss（resident set size，常驻集大小）按 KiB 显示。--sort=-rss 按常驻集降序', 'ps -eo pid,ppid,rss,comm --sort=-rss'],
  ['free', '-h（human-readable）自动选择易读单位，available 是估计可用内存', 'free -h'],
  ['free', '-m（mebi）按 MiB（mebibyte）显示，便于比较前后数值', 'free -m'],
  ['vmstat', 'virtual memory statistics。间隔 1 秒，共 3 份报告。si（swap in）换入，so（swap out）换出', 'vmstat 1 3'],
  ['npm', 'Node package manager，run 运行项目脚本。bench 是 benchmark（基准测试）的简写，回放限制并发的打包任务', 'npm run bench:cpu'],
  ['npm', 'Node package manager，run 运行项目脚本。bench 是 benchmark（基准测试）的简写，回放缩小批次的图片处理任务', 'npm run bench:memory']
]

export function resourceState(id, adjusted) {
  if (!['cpu', 'memory'].includes(id)) return null
  const cpu = id === 'cpu'
  const workers = adjusted ? 2 : 6
  const processes = [
    { pid: 1, ppid: 0, pcpu: 0.1, rss: 12288, comm: 'systemd', args: '/sbin/init' },
    { pid: 702, ppid: 1, pcpu: 1.2, rss: 49152, comm: 'nginx', args: 'nginx: worker process' }
  ]
  if (cpu) {
    const parent = adjusted ? 4400 : 4200
    processes.push({ pid: parent, ppid: 1, pcpu: 2.5, rss: 98304, comm: 'node',
      args: 'node tools/bundle.js --workers=' + workers })
    for (let i = 0; i < workers; i++) {
      processes.push({ pid: parent + i + 1, ppid: parent, pcpu: (adjusted ? 94 : 66) - i,
        rss: 245760 + i * 1024, comm: 'node', args: 'node tools/bundle.js --worker=' + (i + 1) })
    }
  } else {
    processes.push({ pid: adjusted ? 5401 : 5301, ppid: 1, pcpu: 48.2,
      rss: adjusted ? 614400 : 2867200, comm: 'node',
      args: 'node tools/images.js --batch-size=' + (adjusted ? 16 : 128) })
  }
  const pressure = !cpu && !adjusted
  return {
    id, adjusted, processes, pressure,
    load: cpu ? (adjusted ? '2.12, 3.81, 3.04' : '6.21, 4.80, 3.10') : '1.42, 1.21, 1.05',
    idle: cpu ? (adjusted ? '50.0' : '1.0') : '75.0',
    available: pressure ? 128 : 2304,
    free: pressure ? 64 : 128,
    swap: pressure ? 768 : 256
  }
}

function uptime(state) {
  return (state.adjusted ? '10:10:00 up 2 days,  1:10' : '10:00:00 up 2 days,  1:00') +
    ',  1 user,  load average: ' + state.load
}

function top(args, state) {
  if (!['-b -n 1', '-b -n1', '-bn1', '-bn 1', '-n 1 -b', '-n1 -b'].includes(args.join(' '))) {
    throw new Error('本练习用 top -b -n 1 输出一帧，避免进入交互模式。')
  }
  const user = (100 - Number(state.idle) - 3).toFixed(1)
  const rows = [...state.processes].sort((a, b) => b.pcpu - a.pcpu)
  return { text: ['top - ' + uptime(state),
    '%Cpu(s): ' + user + ' us, 3.0 sy, ' + state.idle + ' id, 0.0 wa',
    '  PID   PPID     RES   %CPU  COMMAND',
    ...rows.map(p => String(p.pid).padStart(5) + String(p.ppid).padStart(7) +
      String(p.rss).padStart(8) + p.pcpu.toFixed(1).padStart(7) + '  ' + p.comm)
  ].join('\n') }
}

const headings = { pid: 'PID', ppid: 'PPID', pcpu: '%CPU', rss: 'RSS', comm: 'COMMAND', args: 'COMMAND' }

function processList(args, state) {
  const usage = () => { throw new Error('请用 ps -eo pid,ppid,pcpu,comm --sort=-pcpu 或 ps -p 进程号 -o pid,ppid,args。') }
  let all, pid, fields, sort
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '-e' || arg === '-eo') all = true
    if (arg === '-e') continue
    if (arg === '-p' && !pid && /^[1-9]\d*$/.test(args[i + 1])) pid = Number(args[++i])
    else if ((arg === '-o' || arg === '-eo') && !fields && args[i + 1]) fields = args[++i].split(',')
    else if (arg === '--sort' && !sort) sort = args[++i] || 'invalid'
    else if (arg.startsWith('--sort=') && !sort) sort = arg.slice(7)
    else usage()
  }
  if (!!all === !!pid || !fields || fields.some(f => !Object.hasOwn(headings, f)) ||
      (sort !== undefined && !/^-?(pcpu|rss)$/.test(sort))) usage()
  const rows = state.processes.filter(p => all || p.pid === pid)
  if (!rows.length) throw new Error('本次快照中没有这个进程号，请重新查看 ps 列表。')
  if (sort) {
    const key = sort.replace(/^-/, '')
    const direction = sort.startsWith('-') ? -1 : 1
    rows.sort((a, b) => (a[key] - b[key]) * direction)
  }
  const lines = [fields.map(f => headings[f]), ...rows.map(p => fields.map(f =>
    f === 'pcpu' ? p[f].toFixed(1) : String(p[f])))]
  const widths = fields.map((_, i) => Math.max(...lines.map(row => row[i].length)))
  const text = lines.map(row => row.map((value, i) => i === row.length - 1 ? value : value.padStart(widths[i])).join('  ')).join('\n')
  return { pid, sort, fields, first: rows[0].pid, text }
}

function memory(args, state) {
  const human = ['-h', '--human'].includes(args[0])
  if (args.length !== 1 || (!human && !['-m', '--mebi'].includes(args[0]))) {
    throw new Error('本章用 free -h 或 free -m 查看内存。')
  }
  const { available, free, swap } = state
  const line = values => values.map(n => {
    const label = !human ? String(n) : n >= 1024 ? (n / 1024).toFixed(1) + 'Gi' : n + 'Mi'
    return label.padStart(8)
  }).join('')
  return { human, text: [
    '        total    used    free  shared  buff/cache  available',
    'Mem: ' + line([4096, 4096 - available, free, 32]) + '    ' + line([available - free]) + '   ' + line([available]),
    'Swap:' + line([1024, swap, 1024 - swap])
  ].join('\n') }
}

function vmstat(args, state) {
  if (args.length !== 2 || args[0] !== '1' || args[1] !== '3') throw new Error('请用 vmstat 1 3 查看三份模拟报告。')
  const samples = state.pressure ? [[1, 2], [512, 2048], [768, 1536]] : [[1, 2], [0, 0], [0, 0]]
  return { text: ['    swpd     free    si    so', ...samples.map(([si, so]) =>
    [state.swap * 1024, state.free * 1024, si, so].map((v, i) => String(v).padStart(i < 2 ? 8 : 5)).join(' ')
  )].join('\n') }
}

export function runResource(cmd, args, state, resolve, requireStep) {
  if (!state) throw new Error('请在 CPU 负载或内存压力章节使用主机快照命令。')
  const data = { scenario: state.id, adjusted: state.adjusted }
  if (cmd === 'npm') {
    if (resolve('.') !== bench) throw new Error('请先用 cd ' + bench + ' 回到基准测试目录。')
    const script = 'bench:' + state.id
    if (args.length !== 2 || args[0] !== 'run' || args[1] !== script) throw new Error('本章只回放 npm run ' + script + '。')
    requireStep('benchmark')
    return { ...data, script, text: '> ' + script + '\n> ' + benchScripts[script] + '\n[已切换到对照运行期间的模拟快照]' }
  }
  if (cmd === 'ps') return { ...data, ...processList(args, state) }
  if (cmd === 'top') return { ...data, ...top(args, state) }
  if (cmd === 'free') return { ...data, ...memory(args, state) }
  if (cmd === 'vmstat') return { ...data, ...vmstat(args, state) }
  if (args.length) throw new Error('本练习直接输入 ' + cmd + ' 即可。')
  return { ...data, text: cmd === 'uptime' ? uptime(state) : '4' }
}
