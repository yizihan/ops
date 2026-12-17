import { lessons, stages } from './lessons.js'
import { summaries } from './summaries.js'
import { directories, home } from './files.js'
import { execute } from './shell.js'
import { renderReference } from './reference.js'
import { labFor } from './lab.js'
import { lastResult } from './release.js'
import { pendingTask, renderTask } from './tasks.js'
import { icon, drawArt } from './visuals.js'

const $ = selector => document.querySelector(selector)
const input = $('#command')
const output = $('#output')
const terminal = $('.terminal')
const referencePanel = $('#reference-panel')
const dialog = $('dialog')
const key = 'opslab.v1'
const fresh = lesson => ({ cwd: lesson.start, step: 0, passed: false })
const sessions = lessons.map(() => ({ history: [], screen: document.createDocumentFragment() }))
let index = 0
let cursor = 0
let draft = ''
let host

function storageWarning() {
  $('#storage-message').textContent = '无法访问浏览器存储，当前进度仅在此页面保留。'
}

function restore() {
  let saved
  try {
    saved = JSON.parse(localStorage.getItem(key))
  } catch {
    storageWarning()
  }
  // 插章前的存档只记录了原二十章中的序号。
  const activeId = saved?.activeId ?? lessons.filter(lesson => !lesson.access)[saved?.index]?.id
  index = Math.max(0, lessons.findIndex(lesson => lesson.id === activeId))
  const restored = lessons.map(lesson => {
    const state = saved?.[lesson.id]
    if (!directories.has(state?.cwd) || !Number.isInteger(state.step) ||
        state.step < 0 || state.step > lesson.tasks.length) return fresh(lesson)
    if (lesson.evidence && state.step) {
      if (!Array.isArray(state.found) || new Set(state.found).size !== Math.min(state.step, lesson.evidence) ||
          state.found.some(i => !Number.isInteger(i) || i < 0 || i >= lesson.evidence)) return fresh(lesson)
    }
    return { ...state, passed: state.step === lesson.tasks.length && state.passed === true }
  })
  const firstNew = lessons.findIndex(lesson => !saved?.[lesson.id])
  if (firstNew > 0 && restored.every((state, i) => !saved[lessons[i].id] || state.passed)) index = firstNew
  return restored
}

const states = restore()

function save() {
  const data = { index, activeId: lessons[index].id }
  lessons.forEach((lesson, i) => { data[lesson.id] = states[i] })
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    storageWarning()
  }
}

document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon) })

function print(text, type = '') {
  const line = document.createElement('div')
  line.className = type
  line.textContent = text
  output.append(line)
  while (output.childElementCount > 300) output.firstChild.remove()
}

function focusInput() {
  input.focus({ preventScroll: true })
  $('.console').scrollTop = $('.console').scrollHeight
  const bottom = !referencePanel.hidden && window.matchMedia('(max-width: 760px)').matches
    ? referencePanel.getBoundingClientRect().top : window.innerHeight
  if (input.getBoundingClientRect().bottom > bottom) input.scrollIntoView({ block: 'center' })
}

function fill(text) {
  input.value = text
  focusInput()
  input.setSelectionRange(text.length, text.length)
}

function prompt() {
  const cwd = states[index].cwd
  $('#hosts').hidden = !lessons[index].access
  $('form .prompt strong').textContent = host ? (host === 'client' ? 'dev@client' : 'ops@server') : 'dev@opslab'
  for (const button of document.querySelectorAll('[data-host]')) {
    button.setAttribute('aria-pressed', String(button.dataset.host === host))
  }
  $('#path').textContent = cwd
  $('form .prompt b').textContent = cwd === home ? '~' : cwd
}

$('#hosts').onclick = event => {
  const button = event.target.closest('[data-host]')
  if (!button) return
  host = button.dataset.host
  prompt()
  focusInput()
}

function selectChapter(next) {
  sessions[index].screen.append(...output.childNodes)
  index = next
  const lesson = lessons[index]
  host = lesson.access ? lesson.tasks[states[index].step]?.host ?? 'client' : undefined
  if (lesson.access && states[index].step < lesson.evidence) host = 'client'
  const session = sessions[index]
  cursor = session.history.length
  draft = input.value = ''
  output.append(session.screen)
  if (!session.started) {
    print('Welcome to OpsLab!', 'welcome')
    print('输入 help 查看命令，按 ↑ ↓ 切换历史。', 'muted')
    print('当前目录  ' + states[index].cwd, 'muted')
    if (lesson.evidence) print('自由排查 · ' + (lesson.access ? '手动切换客户端和服务器。' : '') +
      '可任意顺序收集 ' + lesson.evidence + ' 项证据，重复查询不会重复计分。', 'muted')
    else if (lesson.access) print('终端随任务切换主机，也可点上方按钮复查。两端共用练习目录，服务器已具备只读查询权限。', 'muted')
    session.started = true
  }
  $('#chapter').textContent = 'CHAPTER ' + String(index + 1).padStart(2, '0')
  $('#time').textContent = '约 ' + lesson.minutes + ' 分钟'
  $('h1').textContent = lesson.title
  $('#scenario').textContent = lesson.intro
  $('#chapter-summary').open = false
  $('#summary-text').textContent = summaries[lesson.id]
  $('#vocab').innerHTML = [...new Set(lesson.tasks.filter(t => t.example).flatMap(t => t.example.split(' | ').map(stage => stage.split(' ')[0])))]
    .map(cmd => '<button title="查看 ' + cmd + ' 用法">' + cmd + '</button>').join('')
  if (!referencePanel.hidden) updateReference()
  drawArt(lesson.icon)
  prompt()
  render()
  $('.console').scrollTop = $('.console').scrollHeight
  if (window.matchMedia('(min-width: 901px)').matches) input.focus({ preventScroll: true })
}

const number = i => String(i + 1).padStart(2, '0')
function chapterButtons(stage) {
  return lessons.slice(stage.start, stage.end).map((lesson, offset) => {
    const i = stage.start + offset
    return '<button data-index="' + i + '" aria-current="' + (index === i) + '">' +
      icon(states[i].passed ? 'check' : lesson.icon) + '<span>' + number(i) + '</span>' + lesson.name + '</button>'
  }).join('')
}

$('#catalog').onclick = () => {
  show('全部课程', stages.map(stage => {
    const count = states.slice(stage.start, stage.end).filter(s => s.passed).length
    return '<section class="group"><h3>' + stage.name + '<small>' + count + ' / ' + (stage.end - stage.start) +
      ' 章</small></h3>' + chapterButtons(stage) + '</section>'
  }).join(''))
  dialog.scrollTop = 0
  $('#content [aria-current=true]').focus()
}

function render() {
  const lesson = lessons[index]
  const state = states[index]
  const total = lessons.reduce((n, l) => n + l.tasks.length, 0)
  const done = states.reduce((n, s) => n + s.step, 0)
  $('progress').max = total
  $('progress').value = done
  $('#total').textContent = done + ' / ' + total
  const stage = stages.find(s => index >= s.start && index < s.end)
  $('#stage').textContent = stage.name
  $('nav').innerHTML = chapterButtons(stage)
  $('#chapter-select').innerHTML = stages.map(s => '<optgroup label="' + s.name + '">' +
    lessons.slice(s.start, s.end).map((l, j) => '<option value="' + (s.start + j) + '">' +
      number(s.start + j) + ' ' + l.name + (states[s.start + j].passed ? ' ✓' : '') + '</option>').join('') +
    '</optgroup>').join('')
  $('#chapter-select').value = String(index)
  $('#count').textContent = state.step + ' / ' + lesson.tasks.length
  $('#tasks').classList.toggle('compact', lesson.tasks.length > 4)
  const collecting = state.step < lesson.evidence
  $('.guide h2').textContent = collecting ? '收集证据 · 顺序不限' : '练习任务'
  $('#tasks').innerHTML = lesson.tasks.map((task, i) => {
    if (collecting && i < lesson.evidence) {
      return renderTask(task, i, state.step, state.found ?? [])
    }
    return renderTask(task, i, collecting ? -1 : state.step)
  }).join('')
  for (const button of document.querySelectorAll('[data-sample]')) {
    button.onclick = () => {
      const task = lesson.tasks[Number(button.dataset.sample)]
      if (task.host) { host = task.host; prompt() }
      fill(task.example)
    }
  }
  if ($('.choices')) $('.choices').onclick = event => {
    const button = event.target.closest('[data-choice]')
    if (!button) return
    const task = lesson.tasks[state.step]
    if (!task.check({ choice: Number(button.dataset.choice) })) {
      $('.choices p').textContent = (task.action === 'repair' ? '此方案未应用。' : '请再核对证据。') + task.hint
      return
    }
    print((task.action === 'repair' ? '模拟变更  ' : '已选择  ') + button.textContent, 'muted')
    advance(task)
    if (!$('.choices') && $('#quiz').hidden) focusInput()
  }
  $('#quiz').hidden = state.step < lesson.tasks.length
  $('.vocabulary').hidden = !$('#quiz').hidden
  if (!$('#quiz').hidden) renderQuiz()
  save()
}

function renderQuiz() {
  const lesson = lessons[index]
  const quiz = $('#quiz')
  if (states[index].passed) {
    const following = states.findIndex((s, i) => i > index && !s.passed)
    const next = following < 0 ? states.findIndex(s => !s.passed) : following
    quiz.innerHTML = '<h3>' + (next < 0 ? '全部章节已完成' : '本章已完成') + '</h3><p>' +
      lesson.explain + '</p><button class="primary">' +
      (next < 0 ? '再练本章' : '继续练习 · ' + lessons[next].name) + icon('arrow') + '</button>'
    $('#quiz button').onclick = () => next < 0 ? reset() : selectChapter(next)
    return
  }
  quiz.innerHTML = '<h3>' + lesson.question + '</h3>' +
    lesson.answers.map(a => '<button>' + a + '</button>').join('') + '<p role="status"></p>'
  quiz.querySelectorAll('button').forEach((button, i) => {
    button.onclick = () => {
      if (i !== lesson.correct) {
        $('#quiz p').textContent = '再看一下最后一条命令的输出，然后重试。'
        return
      }
      states[index].passed = true
      render()
    }
  })
}

function advance(task) {
  const state = states[index]
  const lesson = lessons[index]
  if (state.step < lesson.evidence) state.found = [...(state.found ?? []), lesson.tasks.indexOf(task)]
  const next = lesson.tasks[++state.step]
  print('✓ ' + task.title + '  ·  ' + task.note, 'success')
  if (state.step < lesson.evidence) {
    render()
    return
  }
  if (lessons[index].access) {
    host = next?.host ?? 'client'
    prompt()
  }
  render()
  if (!next || next.choices) {
    print(next ? '请回到任务面板完成选择。' : '练习完成，请回到任务面板回答小测。', 'welcome')
    if (terminal.classList.contains('expanded')) toggleTerminal()
    $(next ? '.choices' : '#quiz').scrollIntoView({ block: 'nearest' })
  } else if (terminal.classList.contains('expanded') || window.matchMedia('(max-width: 900px)').matches) {
    print('下一步  ' + next.goal, 'muted')
  }
}

function submit() {
  const line = input.value.trim()
  if (!line) return focusInput()
  const history = sessions[index].history
  history.push(line)
  if (history.length > 100) history.shift()
  cursor = history.length
  draft = input.value = ''
  const state = states[index]
  const lab = labFor(lessons[index], state.step, state.previous, state.requests, host)
  const result = execute(line, state.cwd, lab)
  if (result.request) state.requests = [...lab.docker.requests, result.request].slice(-20)
  if (['rm', 'composeDown'].includes(result.operation)) delete state.requests
  if (lab.writing) {
    state.previous = lastResult(result)
    if (result.error || result.cmd === 'clear') save()
  }
  if (result.cmd === 'clear') {
    output.replaceChildren()
    return focusInput()
  }
  const previous = $('form .prompt').cloneNode(true)
  previous.append(' ' + line)
  output.append(previous)
  if (result.error) {
    print(result.error, 'error')
  } else {
    state.cwd = result.cwd
    prompt()
    if (result.text) print(result.text)
    else if (result.cmd === 'grep') print('没有匹配的行。', 'muted')
    if (result.exitCode && result.cmd === 'bash') print('脚本以非零状态退出，后续操作未执行。', 'muted')
    const lesson = lessons[index]
    const task = lesson.tasks[state.step]
    const matched = pendingTask(lesson, state, result)
    if (matched >= 0) {
      advance(lesson.tasks[matched])
      if (lesson.tasks[state.step]?.choices || !$('#quiz').hidden) return
    } else {
      if (!(state.step < lesson.evidence) && task?.example && (result.cmd === task.example.split(' ')[0] || result.pipeline?.includes('awk'))) {
        print('还未完成这一步，请核对目标和输出。' + task.goal, 'muted')
      }
      save()
    }
  }
  focusInput()
}

$('form').onsubmit = e => { e.preventDefault(); submit() }
$('#enter').onclick = submit
$('#chapter-select').onchange = e => selectChapter(Number(e.target.value))
$('.console').onclick = () => { if (!window.getSelection().toString()) focusInput() }
$('nav').onclick = $('#content').onclick = e => {
  const button = e.target.closest('[data-index]')
  if (!button) return
  if (dialog.open) dialog.close()
  selectChapter(Number(button.dataset.index))
}
$('#clear').onclick = () => { output.replaceChildren(); focusInput() }

function toggleTerminal() {
  const expanded = terminal.classList.toggle('expanded')
  const label = expanded ? '还原终端' : '放大终端'
  $('#expand').title = label
  $('#expand').setAttribute('aria-label', label)
  $('#expand').innerHTML = icon(expanded ? 'shrink' : 'expand')
  focusInput()
}

$('#expand').onclick = toggleTerminal
document.addEventListener('keydown', e => {
  if (dialog.open || e.isComposing) return
  if (e.key === 'Escape') {
    if (terminal.classList.contains('expanded')) toggleTerminal()
    else if (!referencePanel.hidden) setReference(false)
  }
  if (e.target !== input) return
  if (e.ctrlKey && e.key.toLowerCase() === 'l') {
    e.preventDefault()
    $('#clear').click()
  }
  if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
    e.preventDefault()
    const history = sessions[index].history
    if (cursor === history.length) draft = input.value
    cursor = Math.max(0, Math.min(history.length, cursor + (e.key === 'ArrowUp' ? -1 : 1)))
    fill(history[cursor] ?? draft)
  }
})

function show(title, html) {
  $('#dialog-title').textContent = title
  $('#content').innerHTML = html
  dialog.showModal()
}
$('#close').onclick = () => dialog.close()
dialog.onclick = e => { if (e.target === dialog) dialog.close() }
$('#shortcuts').onclick = () => show('快捷键',
  '<p><code>Enter</code> 执行当前命令</p><p><code>↑ ↓</code> 切换历史命令</p>' +
  '<p><code>Ctrl + L</code> 清屏并保留进度</p><p><code>Esc</code> 关闭弹窗、还原终端或收起命令速查</p>')

function updateReference(filter) {
  const content = $('#reference-content')
  $('#reference-all').hidden = !filter
  content.innerHTML = renderReference(lessons[index], filter)
  content.scrollTop = 0
}

function setReference(open, filter) {
  const screen = $('.console')
  // 终端变窄后输出会重新换行，只有原本在底部时才跟随输入行。
  const atEnd = screen.scrollHeight - screen.scrollTop - screen.clientHeight < 2
  referencePanel.hidden = !open
  $('#reference').setAttribute('aria-expanded', String(open))
  if (open) updateReference(filter)
  if (window.matchMedia('(min-width: 901px)').matches) {
    if (atEnd) focusInput()
    else input.focus({ preventScroll: true })
  } else if (atEnd) {
    screen.scrollTop = screen.scrollHeight
    if (open && (filter || input.value)) input.scrollIntoView({ block: 'center' })
  }
}

$('#reference').onclick = () => setReference(referencePanel.hidden)
$('#reference-close').onclick = () => setReference(false)
$('#reference-all').onclick = () => setReference(true)
$('#vocab').onclick = e => { if (e.target.matches('button')) setReference(true, e.target.textContent) }

function reset() {
  show('重置本章？', '<p>本章的模拟环境会恢复初始状态，任务进度、命令历史和输出将被清空。其他章节不受影响。</p>' +
    '<button class="primary">确认重置</button>')
  $('#content button').onclick = () => {
    dialog.close()
    states[index] = fresh(lessons[index])
    sessions[index].history = []
    sessions[index].started = false
    output.replaceChildren()
    selectChapter(index)
  }
}
$('#reset').onclick = reset
selectChapter(index)
