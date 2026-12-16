import { icon } from './visuals.js'

export function pendingTask(lesson, state, result) {
  if (state.step < lesson.evidence) {
    return lesson.tasks.findIndex((task, i) =>
      i < lesson.evidence && !state.found?.includes(i) && task.check(result))
  }
  return lesson.tasks[state.step]?.check(result) ? state.step : -1
}

export function renderTask(task, index, step, collecting = false) {
  const done = collecting ? collecting.includes(index) : index < step
  const active = collecting ? !done : index === step
  const label = '查看提示' + icon('down')
  const role = task.host ? '<strong>' + (task.host === 'client' ? '客户端' : '服务器') + ' · </strong>' : ''
  const goal = '<p>' + role + task.goal + '</p>'
  let content = '<h3>' + task.title + '</h3>'
  if (done) {
    content = '<details><summary><h3>' + task.title + '<span>' + label + '</span></h3></summary>' +
      goal + '<p>' + task.hint + '</p>' +
      '<code>' + (task.choices ? task.choices[task.correct] : task.example) + '</code><p>' + task.note + '</p></details>'
  } else if (collecting) {
    content += '<details><summary>' + icon('bulb') + label + '</summary>' + goal + '<p>' + task.hint + '</p>' +
      '<button class="sample" data-sample="' + index + '"><code>' + task.example + '</code>填入</button></details>'
  } else if (active) {
    content += goal + '<details><summary>' + icon('bulb') + label + '</summary><p>' + task.hint + '</p>'
    if (task.choices) {
      content += '</details><div class="choices">' + task.choices.map((choice, i) =>
        '<button data-choice="' + i + '">' + choice + '</button>').join('') + '<p role="status"></p></div>'
    } else {
      content += '<button id="example" class="sample" data-sample="' + index + '"><code>' + task.example + '</code>填入</button></details>'
    }
  }
  return '<div class="step ' + (active ? 'active' : done ? 'done' : '') + '">' +
    '<span class="number">' + (done ? icon('check') : index + 1) + '</span>' +
    '<div>' + content + '</div></div>'
}
