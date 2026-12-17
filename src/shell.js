import { bundle, bundleSize, current as link, directories, fieldFiles, files, home, pack, policyDir, staticRoot, style } from './files.js'
import { labCommands, readText, runLab } from './lab.js'
import { writeLessonLine } from './release.js'
import { processText, textCommands } from './text.js'
import { archiveVisible, recovery } from './archive.js'
import { runPractice, workshop } from './practice.js'

const common = [
  ['pwd', 'print working directory，显示当前工作目录的绝对路径', 'pwd'],
  ['cd', 'change directory，切换目录。.. 表示上一级，~ 表示主目录', 'cd /var/www/shop'],
  ['ls', 'list，列出目录内容。-la 合并了 -l（long，长格式）和 -a（all，含隐藏项）', 'ls -la dist'],
  ['cat', 'concatenate，连接并输出文件内容', 'cat dist/index.html'],
  ['head', '查看文件开头。-n（number，数量）指定显示多少行', 'head -n 3 access.log'],
  ['tail', '查看文件末尾。-n（number，数量）指定显示多少行', 'tail -n 5 access.log'],
  ['grep', '源自 global / regular expression / print，筛选匹配行。-i（ignore case）忽略大小写，-n（line number）显示行号，-F（fixed strings）按固定文本匹配', "grep ' 404 ' access.log"],
  ['|', 'pipe，管道。把前一条命令的输出传给后一条命令', 'cat access.log | grep 404'],
  ['wc', 'word count，统计文本。-l（lines）只统计行数', 'wc -l performance.log'],
  ...textCommands,
  ['clear', '清空终端显示，保留练习进度', 'clear'],
  ['help', '列出支持的命令和用法', 'help']
]

export const commands = [...common, ...labCommands]

export function commandsFor({ practice }) {
  if (!practice) return commands
  return [...common, ...practice.views.map(({ example, hint }) => [example.split(' ')[0], hint, example])]
}

function fail(message) {
  throw new Error(message)
}

function parse(line) {
  const stages = [[]]
  let word = null
  let quote = ''
  function flush() {
    if (word !== null) stages.at(-1).push(word)
    word = null
  }
  for (const char of line) {
    if (quote) {
      if (char === quote) quote = ''
      else word += char
    } else if (char === '"' || char === "'") {
      quote = char
      word ??= ''
    } else if (/\s/.test(char) || char === '|') {
      flush()
      if (char === '|') stages.push([])
    } else {
      if (';&<>'.includes(char)) fail('模拟终端仅支持单条命令或 | 管道。')
      word = (word ?? '') + char
    }
  }
  flush()
  if (quote) fail('引号未闭合，请补齐后重试。')
  if (stages.some(args => !args.length)) fail('请输入命令，管道两侧都需要命令。')
  return stages
}

function visible(path, lab) {
  if (path === workshop) return !!lab.practice
  if (path.startsWith(workshop + '/')) {
    if (!lab.practice || !(path === lab.practice.start || path.startsWith(lab.practice.start + '/'))) return false
    return directories.has(path) || readText(path, lab) !== null
  }
  if (path === recovery || path.startsWith(recovery + '/')) return archiveVisible(path, lab.archive)
  const entry = fieldFiles[path]
  if (entry) return lab.access?.id === entry.id && lab.access.host === entry.host
  if (path === pack && lab.cleaned) return false
  if (path.startsWith(policyDir + '/')) return lab.access?.id === 'cloud' && lab.access.host === 'server'
  return true
}

function resolve(cwd, name, lab) {
  if (!name) fail('路径不能为空。')
  const path = name.replace(/^~(?=\/|$)/, home)
  const parts = path.startsWith('/') ? [] : cwd.split('/').filter(Boolean)
  for (const part of path.split('/')) {
    if ('/' + parts.join('/') === link) {
      parts.pop()
      parts.push(...readText(link, lab).split('/'))
    }
    const parent = '/' + parts.join('/')
    if (!directories.has(parent)) fail(parent + ': Not a directory')
    if (!part || part === '.') continue
    if (part === '..') parts.pop()
    else parts.push(part)
    const current = '/' + parts.join('/')
    if ((!directories.has(current) && !Object.hasOwn(files, current)) || !visible(current, lab)) {
      fail(current + ': No such file or directory')
    }
  }
  return '/' + parts.join('/')
}

function list(path, flags, lab) {
  const prefix = path === '/' ? '/' : path + '/'
  const all = flags.includes('a')
  const long = flags.includes('l')
  const items = directories.has(path)
    ? [...directories, ...Object.keys(files)].filter(item => {
        const name = item.slice(prefix.length)
        return visible(item, lab) && item.startsWith(prefix) && name && !name.includes('/') && (all || !name.startsWith('.'))
      }).sort()
    : [path]
  if (all && directories.has(path)) items.unshift(prefix + '.', prefix + '..')
  return items.map(item => {
    const name = item.split('/').pop()
    const dir = directories.has(item) || name === '.' || name === '..'
    if (!long) return name + (dir ? '/' : '')
    if (item === link) {
      const target = readText(link, lab)
      return 'lrwxrwxrwx 1 dev dev ' + target.length + ' Dec 14 09:01 ' + name + ' -> ' + target
    }
    const size = dir ? 4096 : item === pack ? 6 * 1024 ** 3 : item === staticRoot + bundle ? bundleSize
      : new TextEncoder().encode(readText(item, lab)).length + 1
    const permission = lab.practice?.permissions[item]?.(lab.practice.done)
    const metadata = permission ? permission.metadata : item === style
      ? (lab.readable === false ? '-rw-------' : '-rw-r-----') + ' 1 dev www-data'
      : (dir ? 'drwxr-xr-x 2' : '-rw-r--r-- 1') + ' dev dev'
    return metadata + ' ' +
      String(size).padStart(5) + ' Dec 14 09:01 ' + name
  }).join(long ? '\n' : '  ')
}

function run([cmd, ...args], cwd, input, lab, piped) {
  const result = { cmd, cwd, text: '' }
  const pathFor = path => resolve(cwd, path, lab)
  const usage = () => fail('用法示例  ' + commands.find(([name]) => name === cmd)[2])
  const flags = (allowed) => {
    let value = ''
    while (args[0]?.startsWith('-')) {
      const option = args.shift().slice(1)
      if (!option || [...option].some(ch => !allowed.includes(ch))) usage()
      value += option
    }
    return value
  }
  if (lab.practice && !common.some(([name]) => name === cmd)) {
    return { ...result, ...runPractice([cmd, ...args], cwd, lab, piped, parse) }
  }
  if (labCommands.some(([name]) => name === cmd)) {
    return { ...result, ...runLab(cmd, args, lab, pathFor, input) }
  } else if (cmd === 'pwd' || cmd === 'clear' || cmd === 'help') {
    if (args.length) usage()
    if (cmd === 'pwd') result.text = cwd
    if (cmd === 'help') result.text = commandsFor(lab).map(([, desc, example]) => example.padEnd(29) + '  ' + desc).join('\n')
  } else if (cmd === 'cd' || cmd === 'ls') {
    const options = cmd === 'ls' ? flags('la') : ''
    if (args.length > 1) usage()
    result.path = pathFor(args[0] ?? (cmd === 'cd' ? home : '.'))
    if (cmd === 'cd') {
      if (result.path === link) result.path = pathFor(args[0] + '/')
      if (!directories.has(result.path)) fail(result.path + ': Not a directory')
      result.cwd = result.path
    } else {
      result.options = options
      result.text = list(result.path, options, lab)
    }
  } else if (['cat', 'head', 'tail', 'grep', 'wc', 'awk', 'sort', 'uniq'].includes(cmd)) {
    let count = 10
    if (cmd === 'head' || cmd === 'tail') {
      if (args[0] === '-n') {
        args.shift()
        if (!/^\d+$/.test(args[0])) usage()
        count = Number(args.shift())
      } else if (/^-\d+$/.test(args[0])) count = Number(args.shift().slice(1))
      else if (args[0]?.startsWith('-')) usage()
    }
    const options = cmd === 'grep' ? flags('inF') : cmd === 'sort' ? flags('nr') : cmd === 'uniq' ? flags('c') : ''
    if (cmd === 'head' || cmd === 'tail') result.count = count
    const expression = cmd === 'awk' ? args.shift() : null
    if (cmd === 'awk' && !expression) usage()
    const pattern = cmd === 'grep' ? args.shift() : null
    if (cmd === 'grep' && pattern === undefined) usage()
    if (cmd === 'wc' && args.shift() !== '-l') usage()
    if (args.length > 1 || (!args.length && !input)) usage()
    let text
    if (args.length) {
      result.path = pathFor(args[0])
      if (result.path === link) fail(result.path + ': Is a directory')
      if (directories.has(result.path)) fail(result.path + ': Is a directory')
      const permission = lab.practice?.permissions[result.path]?.(lab.practice.done)
      if (permission && !permission.readable) {
        return { ...result, exitCode: 1, pipeline: [cmd], text: cmd + ': ' + args[0] + ': Permission denied' }
      }
      text = readText(result.path, lab)
    } else {
      result.path = input.path
      text = input.text
    }
    const lines = text ? text.split('\n') : []
    const stage = options && cmd !== 'grep' ? cmd + ' -' + [...new Set(options)].sort().join('') : cmd
    result.pipeline = args.length ? [stage] : [...(input.pipeline ?? []), stage]
    if (['awk', 'sort', 'uniq'].includes(cmd)) result.text = processText(cmd, lines, options, expression)
    if (cmd === 'cat') result.text = text
    if (cmd === 'head') result.text = lines.slice(0, count).join('\n')
    if (cmd === 'tail') result.text = count ? lines.slice(-count).join('\n') : ''
    if (cmd === 'wc') result.text = String(lines.length) + (args.length ? ' ' + args[0] : '')
    if (cmd === 'grep') {
      const fold = s => options.includes('i') ? s.toLowerCase() : s
      result.pattern = pattern
      result.text = lines.flatMap((line, i) => fold(line).includes(fold(pattern))
        ? [(options.includes('n') ? (i + 1) + ':' : '') + line] : []).join('\n')
    }
  } else {
    fail(cmd + ': command not found · 输入 help 查看本练习支持的命令。')
  }
  return result
}

// 仅在内存中执行白名单命令，管道保留数据来源，供练习判题。
export function execute(line, cwd, lab = {}) {
  try {
    if (/^echo\s/.test(line) && line.includes('>')) {
      return writeLessonLine(line, cwd, lab, path => resolve(cwd, path, lab))
    }
    if (/^echo\s/.test(line) && !/^echo\s+\$\?$/.test(line)) {
      fail('查看退出状态请直接输入 echo $?，不要给 $? 加单引号。')
    }
    const stages = parse(line)
    if (stages.length > 1 && stages.some(([cmd, action, subcommand]) =>
      ['cd', 'clear', 'cp', 'nginx', 'chmod', 'npm', 'bash', 'echo', 'sleep'].includes(cmd) ||
      (cmd === 'tar' && !['-tzf', '-ztf'].includes(action)) ||
      (cmd === 'docker' && action === 'compose' && ['up', 'down', 'exec'].includes(subcommand)) ||
      (cmd === 'docker' && ['build', 'run', 'stop', 'rm'].includes(action)) ||
      (cmd === 'systemctl' && ['start', 'enable', 'restart', 'daemon-reload', 'reset-failed'].includes(action)))) {
      fail('管道中不能切换目录、清屏或修改模拟环境。')
    }
    return stages.reduce((input, stage) => {
      const result = run(stage, cwd, input, lab, stages.length > 1)
      if (input?.request && !result.request) result.request = input.request
      return result
    }, null)
  } catch (error) {
    return { cwd, error: error.message }
  }
}
