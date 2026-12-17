export const workshop = '/srv/workshop'

export function view(example, hint, output, options = {}) {
  return { example, hint, output, ...options }
}

export const change = (before, after, action = 'repair') => done => done.has(action) ? after : before

export function file(name, output) {
  return view('cat ' + name, 'cat 取自 concatenate（连接并输出）。本题读取现场记录 ' + name + '。', output, { file: name })
}

export function step(source, title, goal, marker, note) {
  return { source, title, goal, marker, note, example: source.example, hint: source.hint, action: source.action }
}

export function choice(title, goal, hint, choices, correct, note, action = 'repair') {
  return { title, goal, hint, choices, correct, note, action, check: r => r.choice === correct }
}

export function lesson({ tasks, summary, assets = {}, ...info }) {
  const start = workshop + '/' + info.id
  const sources = [...new Set(tasks.map(task => task.source).filter(Boolean))]
  const files = Object.fromEntries(sources.filter(s => s.file).map(s => [start + '/' + s.file, s.output]))
  for (const [path, value] of Object.entries(assets)) files[start + '/' + path] = value
  const views = sources.filter(s => !s.file)
  const permissions = Object.fromEntries(sources.filter(s => s.permission).map(s => [start + '/' + s.file, s.permission]))
  return {
    ...info, start, summary: summary.join('\n\n'), practice: { id: info.id, start, views, files, permissions },
    tasks: tasks.map(({ source, marker, ...task }) => {
      if (!source) return task
      return { ...task, check: r => {
        if (source.file) {
          if (r.cmd !== source.example.split(' ')[0] || r.pipeline?.length !== 1 || r.path !== start + '/' + source.file) return false
          if (source.count && r.count !== source.count) return false
        } else if (r.scenario !== info.id || r.view !== source.example) return false
        if (typeof marker === 'function') return marker(r)
        return Array.isArray(marker) ? marker.every(m => r.text.includes(m)) : r.text.includes(marker)
      } }
    })
  }
}

export function snapshot(value, done) {
  return typeof value === 'function' ? value(done) : value
}

// 参数已经由模拟 shell 分词。SQL 只归一化本课无字符串字面量的查询，保留目标库和表名。
function matches(tokens, expected) {
  if (tokens.length !== expected.length) return false
  return tokens.every((arg, i) => {
    if (tokens[0] === 'mysql' && expected[i - 1] === '-e') {
      const normalize = sql => sql.trim().replace(/;$/, '').trim().replace(/\s+/g, ' ').replace(/ *([,=]) */g, '$1')
        .replace(/\b(select|from|where|limit|order by|desc|explain|show|create|table|index|tables|count|max|database|sum)\b/gi,
          word => word.toUpperCase())
      return normalize(arg) === normalize(expected[i])
    }
    return arg === expected[i]
  })
}

export function runPractice(tokens, cwd, lab, piped, parse) {
  const { id, start, views, done } = lab.practice
  const source = views.find(v => [v.example, ...(v.aliases ?? [])].some(line => matches(tokens, parse(line)[0])))
  if (!source) throw new Error('请核对本章支持的命令、选项和目标，可输入 help 查看示例。')
  if (source.local && cwd !== start) throw new Error('请先用 cd ' + start + ' 回到本章目录。')
  if (source.action && (piped || source.action !== lab.next)) {
    throw new Error('请在对应步骤单独执行此操作，模拟环境保持原状。')
  }
  const output = snapshot(source.output, done)
  return { scenario: id, view: source.example, action: source.action,
    ...(typeof output === 'string' ? { text: output } : output) }
}
