import test from 'node:test'
import assert from 'node:assert/strict'
import { lessons, stages } from '../src/lessons.js'
import { execute } from '../src/shell.js'
import { labFor } from '../src/lab.js'
import { pendingTask } from '../src/tasks.js'
import { directories, home } from '../src/files.js'

const course = lessons.filter(l => l.practice)
const get = id => course.find(l => l.id === id)
const run = (id, step, line, cwd) => {
  const lesson = get(id)
  return execute(line, cwd ?? lesson.start, labFor(lesson, step))
}

test('第 41–60 章按五个阶段追加，任务、目录、小测和现场文件齐全', () => {
  assert.deepEqual(lessons.slice(40, 60), course)
  assert.deepEqual(stages.slice(10, 15).map(s => s.start), [40, 44, 48, 52, 56])
  assert.deepEqual(course.filter(l => l.evidence).map(l => l.id), ['audit', 'serviceuser', 'rsync', 'throttle', 'dbrestore'])
  for (const l of course) {
    assert.ok(directories.has(l.start))
    assert.ok(l.question && l.answers[l.correct] && l.explain)
    assert.ok(l.tasks.length >= 6)
    assert.ok(execute('cd ' + l.start, home).error)
    assert.ok(run(l.id, 0, 'ls').text.length)
    const help = run(l.id, 0, 'help').text
    for (const v of l.practice.views) assert.ok(help.includes(v.example), v.example)
    assert.ok(run(l.id, 0, 'cat /srv/workshop/' + (l.id === 'cron' ? 'audit/inventory.txt' : 'cron/backup.cron')).error)
  }
})

for (const lesson of course.filter(l => l.evidence)) {
  test(lesson.name + '支持乱序取证、去重和刷新后继续', () => {
    const state = { step: 0, found: [] }
    for (const i of [3, 1, 2, 0]) {
      const query = lesson.tasks[i].example
      const result = run(lesson.id, state.step, query)
      assert.equal(pendingTask(lesson, state, result), i)
      state.step++
      state.found.push(i)
      assert.equal(pendingTask(lesson, structuredClone(state), run(lesson.id, state.step, query)), -1)
    }
  })
}

test('每个有副作用的步骤都禁止越步、重复执行、管道和附加参数', () => {
  for (const lesson of course) {
    for (const [i, t] of lesson.tasks.entries()) {
      if (!t.example || !t.action) continue
      const check = (step, line) => run(lesson.id, step, line)
      assert.ok(check(i - 1, t.example).error, t.example)
      assert.ok(check(i + 1, t.example).error, t.example)
      assert.ok(check(i, t.example + ' | cat').error, t.example)
      assert.ok(check(i, 'pwd | ' + t.example).error, t.example)
      assert.ok(check(i, t.example + ' extra').error, t.example)
      assert.ok(t.check(check(i, t.example)), t.example)
      if (lesson.practice.views.find(v => v.example === t.example).local) {
        assert.ok(run(lesson.id, i, t.example, home).error)
      }
    }
  }
})

test('任务表、计时器和真实备份时间分别受安装、启用和补跑影响', () => {
  assert.doesNotMatch(run('cron', 4, 'crontab -l').text, /backup/)
  assert.match(run('cron', 5, 'crontab -l').text, /cleanup\n0 2 .*backup/)
  assert.ok(run('cron', 4, 'crontab other.cron').error)
  assert.doesNotMatch(run('cronenv', 5, 'cat cron.log').text, /exit=0/)
  assert.match(run('cronenv', 6, 'cat cron.log').text, /exit=0/)
  const active = 'systemctl is-active shop-backup.timer'
  assert.equal(get('timer').tasks.at(-1).check(run('timer', 0, active)), false)
  assert.equal(run('timer', 4, active).text, 'active')
  assert.doesNotMatch(run('timer', 4, 'systemctl status shop-backup.service').text, /SUCCESS/)
  assert.match(run('timer', 6, 'systemctl status shop-backup.service').text, /SUCCESS/)
  assert.match(run('audit', 6, 'df -h /backup').text, /50%/)
  assert.match(run('audit', 6, 'cat inventory.txt').text, /12-14/)
  assert.match(run('audit', 7, 'cat inventory.txt').text, /12-17/)
  assert.match(run('audit', 0, 'df -h /backup').text, /100%/)
})

test('会话身份、委派命令、报表有效权限和服务读取时机相互独立', () => {
  assert.doesNotMatch(run('groups', 0, 'id').text, /release/)
  assert.match(run('groups', 0, 'id dev').text, /release/)
  assert.match(run('groups', 5, 'id').text, /release/)
  assert.ok(run('sudo', 3, 'sudo /usr/bin/systemctl restart orders-api').error)
  for (const cmd of ['cat report.csv', 'head -1 ./report.csv', 'grep release report.csv']) {
    assert.match(run('acl', 4, cmd).text, /Permission denied/)
    assert.match(run('acl', 5, cmd).text, /release,requests/)
  }
  assert.match(run('acl', 5, 'ls -l report.csv').text, /-rw-r-----\+/)
  assert.ok(!get('acl').tasks.at(-1).check(run('acl', 6, 'head -n 2 report.csv')))
  const health = 'curl -I http://portal.test/catalog'
  assert.equal(run('serviceuser', 6, health).status, 503)
  assert.equal(run('serviceuser', 7, health).status, 200)
  assert.doesNotMatch(run('serviceuser', 7, 'ps -p 3100 -o user,group,args').text, /node/)
})

test('SSH 身份与目标受场景限制，scp 和 rsync 区分传输方向及源目录层级', () => {
  const login = 'ssh -o BatchMode=yes preview whoami'
  assert.equal(run('ssh', 0, login).exitCode, 255)
  assert.equal(run('ssh', 5, login).text, 'deploy')
  assert.ok(run('ssh', 5, 'ssh other.test whoami').error)
  assert.equal(run('sshconfig', 0, 'ssh preview hostname').exitCode, 255)
  assert.equal(run('sshconfig', 4, 'ssh preview hostname').text, 'preview-02')
  assert.ok(run('scp', 4, 'scp -P 2222 deploy@preview.test:/srv/incoming/version.txt version.txt').error)
  assert.ok(run('scp', 4, 'scp -p 2222 version.txt deploy@preview.test:/srv/incoming/version.txt').error)
  assert.equal(run('scp', 5, 'ssh preview cat /srv/incoming/version.txt').text, 'portal-v5')
  const dry = 'rsync -ani dist/ preview:/srv/stage/'
  assert.match(run('rsync', 0, 'ls dist/assets').text, /orders.js/)
  assert.match(run('rsync', 0, dry).text, /orders.js/)
  assert.doesNotMatch(run('rsync', 0, dry.replace('dist/', 'dist')).text, /orders.js/)
  assert.doesNotMatch(run('rsync', 5, 'ssh preview ls /srv/stage/assets').text, /orders.js/)
  assert.ok(run('rsync', 5, 'rsync -ai --delete dist/ preview:/srv/stage/').error)
  assert.match(run('rsync', 6, dry).text, /无待传输项/)
})

test('网关磁盘配置与运行状态分离，验证原始预检、升级头与限流结果', () => {
  for (const id of ['balance', 'cors', 'websocket', 'throttle']) {
    const lesson = get(id)
    const before = lesson.tasks.findIndex(t => t.action === 'repair')
    const reload = lesson.tasks.findIndex(t => t.action === 'activate')
    const verify = lesson.tasks[reload + 1]
    assert.notEqual(run(id, before, 'nginx -T').text, run(id, before + 1, 'nginx -T').text)
    assert.ok(!verify.check(run(id, reload, verify.example)))
    assert.ok(verify.check(run(id, reload + 1, verify.example)))
    assert.ok(!verify.check(run(id, 0, verify.example)))
  }
  const request = get('cors').tasks[1].example
  assert.ok(run('cors', 6, request.replace('admin.test', 'unknown.test')).error)
  assert.ok(run('cors', 6, request.replace('OPTIONS', 'POST')).error)
  assert.equal(run('balance', 8, 'curl -I http://web-02:8080/health').exitCode, 7)
})

test('MySQL 限定目标和语句，慢日志与优化后的执行计划分别验收', () => {
  assert.equal(run('mysql', 0, "mysql -h localhost -P 3306 shop -e 'SELECT 1'").exitCode, 1)
  assert.equal(run('mysql', 0, 'mysql -h 127.0.0.1 -P 3306 shop -e "select 1;"').text, '1\n1')
  const plan = get('indexes').tasks[2].example
  assert.match(run('indexes', 0, plan).text, /ALL/)
  assert.match(run('indexes', 4, plan.replace(' = ', '=')).text, /idx_user_created/)
  assert.ok(run('indexes', 4, plan.replace('42', '43')).error)
  assert.ok(run('indexes', 4, plan.replace('LIMIT 10', 'LIMIT 10; SELECT 1')).error)
  assert.match(run('slowquery', 6, plan).text, /ALL/)
})

test('数据库恢复先导出再导入，目标验证不能用源表结果替代', () => {
  const executeAt = (step, cmd) => run('dbrestore', step, cmd)
  const tasks = get('dbrestore').tasks
  assert.doesNotMatch(executeAt(4, 'ls').text, /orders.sql/)
  assert.ok(executeAt(4, 'cat orders.sql').error)
  assert.match(executeAt(5, 'cat orders.sql').text, /INSERT INTO orders/)
  assert.equal(executeAt(7, tasks[8].example).exitCode, 1)
  assert.ok(executeAt(7, "mysql shop -e 'source orders.sql'").error)
  assert.ok(!tasks[8].check(executeAt(8, tasks[2].example)))
  assert.ok(tasks[8].check(executeAt(8, tasks[8].example)))
  assert.equal(executeAt(8, tasks[2].example).text, executeAt(0, tasks[2].example).text)
  assert.match(executeAt(8, tasks[3].example).text, /orders/)
  assert.equal(executeAt(0, tasks[3].example).text, 'Empty set')
})
