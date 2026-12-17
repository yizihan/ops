import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { lessons, stages } from '../src/lessons.js'
import { summaries } from '../src/summaries.js'
import { execute } from '../src/shell.js'
import { labFor } from '../src/lab.js'
import { pendingTask, renderTask } from '../src/tasks.js'
import { lastResult } from '../src/release.js'
import { home, logs, site } from '../src/files.js'

for (const lesson of lessons) {
  test(lesson.name + '的示例命令按顺序通关', () => {
    let cwd = lesson.start
    let previous
    const requests = []
    for (const [step, task] of lesson.tasks.entries()) {
      if (task.choices) {
        task.choices.forEach((_, choice) => assert.equal(task.check({ choice }), choice === task.correct))
        assert.equal(task.check(execute('help', cwd)), false)
        continue
      }
      const result = execute(task.example, cwd, labFor(lesson, step, previous, requests))
      if (result.request) requests.push(result.request)
      assert.equal(result.error, undefined)
      assert.ok(task.check(result), task.example)
      assert.equal(task.check(execute('help', cwd)), false)
      cwd = result.cwd
      previous = lastResult(result)
    }
  })
}

test('已通过的步骤可回看提示和讲解，仅当前步骤允许填入示例', () => {
  for (const { tasks } of lessons) {
    for (const [i, task] of tasks.entries()) {
      const completed = renderTask(task, i, tasks.length)
      for (const text of ['查看提示', task.goal, task.hint, task.example ?? task.choices[task.correct], task.note]) {
        assert.ok(completed.includes(text), task.title)
      }
      assert.doesNotMatch(completed, /<button/)
      assert.match(renderTask(task, i, i), task.choices ? /查看提示.*data-choice/ : /查看提示.*id="example"/)
      if (i > 0) assert.doesNotMatch(renderTask(task, i, i - 1), /<details|<button/)
    }
  }
})

test('练习提示、通关回看和命令帮助均按命令解释缩写', () => {
  const terms = {
    'getent group': ['get entries', 'group'], 'crontab -l': ['cron table', '-l', 'list'],
    'ssh -G': ['Secure Shell', '-G'], 'scp -P': ['secure copy', '-P'],
    'rsync -ani': ['remote sync', 'archive', 'dry run', 'itemize changes'],
    'rsync -ai': ['remote sync', 'archive', 'itemize changes'],
    'sudo -l': ['sudo', 'list'], getfacl: ['file access control list', 'mask'],
    setfacl: ['file access control list', 'modify', 'mask'],
    mysql: ['-e', 'execute'], mysqldump: ['--single-transaction', '--result-file', '--no-tablespaces'],
    sha256sum: ['SHA-256', 'Secure Hash Algorithm', '-c', 'check'],
    'tar -czf': ['tape archiver', '-c', 'create', '-z', 'gzip', '-f', 'file'],
    'tar -tzf': ['tape archiver', '-t', 'list', '-z', 'gzip', '-f', 'file'],
    'tar -xzf': ['tape archiver', '-x', 'extract', '-C', 'change directory', '-z', 'gzip', '-f', 'file'],
    journalctl: ['journal control', '-u', 'unit', '-b', 'boot', '-n', 'lines'],
    systemctl: ['system control'],
    printenv: ['print environment'], getent: ['get entries', 'ahostsv4'], ping: ['-c', 'count', 'ICMP'],
    ip: ['Internet Protocol'], 'firewall-cmd': ['command'], ufw: ['Uncomplicated Firewall'],
    iptables: ['list', 'numeric', 'verbose'], nft: ['nftables'],
    nproc: ['number of processing units'], top: ['-b', 'batch', '-n', 'number'],
    'free -h': ['human-readable', 'available'], 'free -m': ['mebi', 'MiB'],
    vmstat: ['virtual memory statistics', 'swap in', 'swap out'],
    'ps -eo': ['process status', 'every', 'output', 'comm', 'command', '--sort'],
    'ps -p': ['process status', 'PID', 'output', 'args', 'arguments'],
    awk: ['Aho', 'Weinberger', 'Kernighan'], head: ['-n', 'number'], wc: ['word count', 'lines'],
    dig: ['Domain Information Groper', 'Address'], date: ['-u', 'universal', 'UTC'],
    'openssl x509': ['-in', 'input', '-ext', 'extension', '-noout', 'no output', '-dates'],
    'openssl s_client': ['-connect', '-servername', 'SNI', '-no-interactive', 'x509'],
    pwd: ['print working directory'], cd: ['change directory'], ls: ['list'],
    cat: ['concatenate'], tail: ['-n', 'number'], grep: ['global / regular expression / print'],
    diff: ['-u', 'unified'], cp: ['copy'],
    'nginx -t': ['-t', 'test', '测试'], 'nginx -s': ['-s', 'signal', '信号', 'reload'],
    'ls -l': ['-l', 'long'], chmod: ['change mode', 'group', 'read'],
    ss: ['socket statistics', 'listening', 'TCP', 'numeric', 'processes'],
    'systemctl status': ['system control', 'status'], 'systemctl start': ['system control', 'start'],
    'df -h': ['disk free', 'human-readable'],
    'df -i': ['disk free', 'inodes'], du: ['disk usage', 'human-readable', 'depth'],
    npm: ['Node package manager', 'run'], bash: ['Bourne Again Shell'], readlink: ['read link'],
    'docker build': ['-t', 'tag'], 'docker image': ['ls', 'list'], 'docker ps': ['process status'],
    'docker run': ['-d', 'detach', '-p', 'publish', '--name'], 'docker rm': ['remove'],
    'docker compose config': ['configuration', '--services'], 'docker compose ps': ['process status'],
    'docker compose up': ['-d', 'detach'], 'docker compose logs': ['logs'],
    'docker compose exec web nginx -t': ['execute', '-t', 'test', '测试'],
    'docker compose exec web nginx -s': ['execute', '-s', 'signal', '信号', 'reload']
  }
  const curlTerms = {
    '--connect-timeout': ['建连'],
    '--resolve': ['指定', '地址'],
    '-I': ['--head', 'HEAD'], '-H': ['header'], '-s': ['silent'], '-i': ['include'], '-X': ['request'],
    '-o': ['output', '/dev/null'], '-D': ['dump-header'], '-w': ['write-out', 'size_download'],
    '--compressed': ['压缩', '解压']
  }
  for (const lesson of lessons) {
    const help = execute('help', lesson.start, labFor(lesson, 0)).text.split('\n')
    for (const [i, task] of lesson.tasks.entries()) {
      if (task.choices) continue
      const [cmd, option] = task.example.split(' ')
      const key = cmd === 'docker' && option === 'compose'
        ? task.example.split(' ').slice(0, task.example.startsWith('docker compose exec ') ? 6 : 3).join(' ')
        : cmd + ' ' + option
      const entry = lesson.practice?.views.some(v => v.example === task.example) ? help.find(line => line.startsWith(task.example + ' '))
        : cmd === 'curl' ? help.filter(line => line.startsWith('curl ')).join('\n')
        : help.find(line => line.startsWith(['nginx', 'df', 'systemctl', 'docker', 'openssl', 'ps', 'free', 'tar'].includes(cmd) ? key : cmd + ' '))
      const required = cmd === 'curl'
        ? task.example.split(' ').filter(arg => arg.startsWith('-') && arg !== '-').flatMap(arg => [arg, ...curlTerms[arg]])
          .concat(task.example.includes('If-None-Match') ? ['If-None-Match'] : [])
        : terms[key] ?? terms[cmd] ?? []
      for (const term of required) {
        assert.ok(entry?.includes(term), 'help: ' + term)
        for (const step of [i, i + 1]) {
          assert.ok(renderTask(task, i, step).includes(term), task.example + ' ' + term)
        }
      }
    }
  }
})

test('识别等价路径、目录参数和隐藏文件', () => {
  assert.equal(execute('cd ../..', home).cwd, '/')
  assert.equal(execute('cd ~', site).cwd, home)
  assert.ok(lessons[0].tasks[2].check(execute('ls -la ./assets/..', site + '/dist')))
  assert.match(execute('ls -a', home).text, /\.profile/)
  assert.doesNotMatch(execute('ls', home).text, /\.profile/)
})

const routing = lessons.find(l => l.id === 'routing')
const permissions = lessons.find(l => l.id === 'permissions')
const run = (lesson, step, line) => execute(line, lesson.start, labFor(lesson, step))

function inspect(id, step, host, line) {
  const lesson = lessons.find(l => l.id === id)
  return execute(line, lesson.start, labFor(lesson, step, undefined, undefined, host))
}

test('每个章节都有独立的速览总结', () => {
  assert.deepEqual(Object.keys(summaries).sort(), lessons.map(lesson => lesson.id).sort())
  for (const lesson of lessons) assert.equal(summaries[lesson.id].trim().split(/\n\s*\n/).length, 3, lesson.name)
})

test('分阶段目录覆盖所有章节，存档 ID 唯一，旧版二十章仍按原序排列', () => {
  assert.equal(new Set(lessons.map(l => l.id)).size, lessons.length)
  assert.ok(stages.every(stage => stage.start >= 0 && stage.start < stage.end))
  assert.deepEqual(stages.flatMap(s => lessons.slice(s.start, s.end)), lessons)
  assert.deepEqual(lessons.filter(l => !l.access).slice(0, 20).map(l => l.id),
    'files logs routing permissions services disk scripting deployment images containers compose proxy cache gzip dns tls stats latency cpu memory'.split(' '))
  assert.deepEqual(lessons.slice(32, 36).map(l => l.id), ['autostart', 'bootlog', 'unit', 'restart'])
  assert.deepEqual(lessons.slice(36, 40).map(l => l.id), ['checksum', 'backup', 'restore', 'recovery'])
})

test('同一目标按前缀选择出口，VPN 修复保留项目库，回显丢包仍可收到 HTTP 响应', () => {
  const subnet = line => inspect('subnet', 0, 'client', line)
  assert.doesNotMatch(subnet('ip route get 198.51.100.1').text, /via/)
  assert.match(subnet('ip route get 198.51.100.70').text, /via 198\.51\.100\.1/)
  const route = 'ip route get 192.0.2.20'
  assert.match(inspect('vpn', 4, 'client', route).text, /tun0 src 10\.8\.0\.6/)
  assert.match(inspect('vpn', 5, 'client', route).text, /eth0 src 198\.51\.100\.18/)
  assert.match(inspect('vpn', 5, 'client', 'ip route show').text, /10\.8\.0\.0\/16 dev tun0/)
  assert.equal(inspect('reach', 2, 'client', 'ping -c 2 192.0.2.20').exitCode, 1)
  assert.equal(inspect('reach', 2, 'client', 'curl -I http://192.0.2.20:8080/').status, 200)
  assert.ok(inspect('reach', 2, 'client', 'ping -c 2 192.0.2.21').error)
  assert.ok(subnet('ip route get 192.0.2.21').error)
})

test('代理和名称解析分别判定，排除错误主机、错误变量与旧站的 200', () => {
  const env = lessons.find(l => l.id === 'forward')
  const client = (step, line) => inspect('forward', step, 'client', line)
  assert.ok(!env.tasks[2].check(client(2, 'printenv HTTPS_PROXY http_proxy NO_PROXY')))
  assert.ok(client(2, 'printenv PATH').error)
  assert.ok(inspect('forward', 0, 'server', 'cat browser.txt').error)
  assert.equal(client(3, env.tasks[1].example).status, 403)
  assert.equal(client(4, env.tasks[1].example).status, 200)
  const dns = lessons.find(l => l.id === 'resolver')
  const old = run(dns, 0, dns.tasks[0].example)
  assert.equal(old.status, 200)
  assert.ok(!dns.tasks.at(-1).check(old))
  assert.ok(!dns.tasks.at(-1).check(run(dns, 7, 'curl -I http://192.0.2.20:8080/')))
  assert.equal(run(dns, 6, 'cat /etc/hosts').text, '127.0.0.1 localhost')
  assert.ok(inspect('resolver', 3, 'server', 'cat /etc/hosts').error)
  assert.ok(client(1, 'cat /etc/hosts').error)
})

test('故障记录只读，修复后须从外部入口复测端口映射', () => {
  const trace = step => inspect('handshake', step, 'server', 'cat tcp.log').text
  assert.match(trace(1), /SYN-ACK[\s\S]*req-72[\s\S]*504/)
  assert.equal(trace(1), trace(5))
  const mapping = lessons.find(l => l.id === 'mapping')
  const verify = mapping.tasks.at(-1)
  assert.equal(run(mapping, 0, verify.example).exitCode, 7)
  assert.ok(!verify.check(inspect('mapping', 6, 'server', verify.example)))
  assert.ok(!verify.check(run(mapping, 6, 'curl -I http://192.0.2.20:8080/')))
  assert.ok(!verify.check(run(mapping, 6, 'curl -I http://203.0.113.80:8080/')))
  assert.ok(verify.check(run(mapping, 6, verify.example)))
})

test('自由排查可乱序取证，重复查询不计分，故障判断和实际处置分开生效', () => {
  const lesson = lessons.find(l => l.id === 'incident')
  const state = { step: 0, found: [] }
  const rule = lesson.tasks[3].example
  const policy = step => inspect('incident', step, 'server', rule).text
  assert.equal(pendingTask(lesson, state, { choice: lesson.tasks[4].correct }), -1)
  assert.equal(pendingTask(lesson, state, inspect('incident', 0, 'server', rule + ' --permanent')), -1)
  for (const i of [2, 3, 0, 1]) {
    const task = lesson.tasks[i]
    const result = inspect('incident', state.step, task.host, task.example)
    assert.equal(pendingTask(lesson, state, result), i)
    state.found.push(i)
    state.step++
    assert.equal(pendingTask(lesson, state, result), -1)
  }
  assert.equal(pendingTask(lesson, state, { choice: lesson.tasks[4].correct }), 4)
  assert.match(policy(5), /198\.51\.100\.18\/32/)
  assert.match(policy(6), /203\.0\.113\.9\/32/)
  assert.equal(policy(0), policy(5))
  assert.equal(inspect('incident', 5, 'client', lesson.tasks[0].example).exitCode, 28)
  assert.equal(inspect('incident', 6, 'client', lesson.tasks[0].example).status, 200)
})

test('IP 排查必须在原客户端复现并复测同一目标，区分拒绝、超时和本机回环', () => {
  const request = 'curl -I --connect-timeout 3 http://192.0.2.20:8080/'
  for (const { id, tasks } of lessons.filter(l => l.access === true)) {
    assert.equal(inspect(id, 0, 'client', request).exitCode, id === 'listen' ? 7 : 28)
    assert.ok(!tasks[0].check(inspect(id, 0, 'client', request.replace(':8080', ''))))
    assert.ok(!tasks[0].check(inspect(id, 0, 'client', request.replace('timeout 3', 'timeout 1'))))
    assert.ok(inspect(id, 0, 'client', request.replace('192.0.2.20', '192.0.2.21')).error)
    assert.ok(!tasks.at(-1).check(inspect(id, 7, 'server', request)))
    assert.ok(tasks.at(-1).check(inspect(id, 7, 'client', request)))
  }
  const local = 'curl -I http://127.0.0.1:8080/'
  assert.equal(inspect('listen', 4, 'client', local).exitCode, 7)
  assert.equal(inspect('listen', 4, 'server', local).status, 200)
  assert.ok(inspect('listen', 3, 'client', 'ss -ltnp').error)
  assert.doesNotMatch(inspect('listen', 5, 'server', 'ss -ltnp').text, /192\.0\.2\.20:8080/)
  assert.match(inspect('listen', 6, 'server', 'ss -lt -np').text, /192\.0\.2\.20:8080/)
})

test('firewalld 区分直接端口、运行时富规则和永久配置，拒绝写操作', () => {
  const show = (step, args) => inspect('zones', step, 'server', 'firewall-cmd --zone=public ' + args)
  const before = show(6, '--list-all').text
  assert.match(before, /8080\/udp/)
  assert.doesNotMatch(before, /protocol="tcp"/)
  for (const result of [show(6, '--list-all --permanent'), show(7, '--list-all')]) {
    assert.match(result.text, /198\.51\.100\.18\/32.*8080.*protocol="tcp" accept/)
  }
  assert.equal(show(7, '--query-port=8080/tcp').text, 'no')
  assert.ok(show(6, '--add-port=8080/tcp').error)
  assert.ok(inspect('zones', 4, 'server', 'firewall-cmd --zone=work --list-all').error)
  assert.ok(run(routing, 0, 'firewall-cmd --state').error)
})

test('UFW 与两种后端视图保持相同顺序和计数，变更前后均可核对', () => {
  const show = (step, line) => inspect('rules', step, 'server', line).text
  const counters = 'iptables -L ufw-user-input -nv --line-numbers'
  const chain = 'nft list chain ip filter ufw-user-input'
  assert.match(show(6, 'ufw status numbered'), /DENY IN.*198\.51\.100\.0\/24\n.*ALLOW IN/)
  assert.match(show(7, 'ufw status numbered'), /ALLOW IN.*198\.51\.100\.18\n.*DENY IN/)
  assert.match(show(6, counters), /DROP.*\n2 +0 +0 +ACCEPT/)
  assert.match(show(7, counters), /1 +1 +60 +ACCEPT.*\n.*DROP/)
  assert.match(show(6, chain), /drop\n.*packets 0 bytes 0 accept/)
  assert.match(show(7, chain), /packets 1 bytes 60 accept\n.*drop/)
  assert.ok(inspect('rules', 4, 'server', 'firewall-cmd --state').error)
  assert.ok(inspect('rules', 5, 'server', chain.replace('ufw-user-input', 'other')).error)
})

test('云端策略仅在对应服务器可见，回程修复不会篡改流量快照或安全组', () => {
  const show = (step, file) => inspect('cloud', step, 'server', 'cat ' + file).text
  assert.equal(inspect('cloud', 0, 'client', 'ls -l').text, '')
  assert.match(inspect('cloud', 3, 'server', 'ls -l').text, /flow\.log/)
  assert.ok(inspect('cloud', 3, 'client', 'cat flow.log').error)
  assert.ok(inspect('zones', 3, 'server', 'cat flow.log').error)
  assert.match(show(3, 'flow.log'), /OUT.*8080 -> 203\.0\.113\.9:53124.*SYN-ACK REJECT/)
  for (const file of ['flow.log', 'security-group.txt']) assert.equal(show(7, file), show(3, file))
  assert.doesNotMatch(show(6, 'subnet-acl.txt'), /49152-65535/)
  assert.match(show(7, 'subnet-acl.txt'), /OUT.*\n.*8080\n110 +ALLOW +TCP +203\.0\.113\.9\/32 +49152-65535\n\* +DENY/)
})

test('配置复制、检查与重载分开生效，静态资源保留 404', () => {
  const route = (step, line) => run(routing, step, line)
  const order = 'curl -I portal.test/orders/42'
  assert.ok(route(0, 'cp portal.conf.new portal.conf').error)
  assert.ok(route(2, 'cp portal.conf portal.conf.new').error)
  assert.ok(route(3, 'nginx -s reload').error)
  assert.match(route(2, 'cat portal.conf').text, /\$uri\/ =404/)
  assert.match(route(3, 'cat portal.conf').text, /\$uri\/ \/index.html/)
  assert.equal(route(3, 'diff -u portal.conf portal.conf.new').text, '')
  for (const step of [0, 3, 4]) assert.equal(route(step, order).status, 404)
  assert.equal(route(5, order).status, 200)
  assert.equal(route(5, 'curl -I portal.test/assets/missing.js').status, 404)
  assert.equal(routing.tasks[5].check(route(5, 'curl -I portal.test/')), false)
  assert.equal(route(0, order).status, 404)
})

test('权限修改只影响本章的模拟样式表，支持符号与数字模式', () => {
  const css = 'curl --head http://portal.test/assets/theme.css'
  const check = (step, line) => run(permissions, step, line)
  assert.equal(check(0, css).status, 403)
  assert.match(check(0, 'cat theme.css').text, /body/)
  assert.match(check(0, 'ls -la').text, /-rw-------/)
  assert.ok(check(0, 'chmod 640 theme.css').error)
  assert.ok(check(4, 'chmod 777 theme.css').error)
  assert.ok(check(4, 'chmod 640 ../index.html').error)
  assert.ok(permissions.tasks[4].check(check(4, 'chmod 640 ./theme.css')))
  assert.match(check(5, 'ls -l').text, /-rw-r-----/)
  assert.match(check(5, css).text, /200 OK[\s\S]+text\/css/)
  assert.equal(check(0, css).status, 403)
  assert.equal(run(routing, 0, css).status, 200)
})

test('模拟请求限制域名，拒绝管道中的修改和无关结果', () => {
  for (const target of ['portal.test.invalid', 'portal.test@localhost', '127.0.0.1']) {
    assert.ok(run(routing, 0, 'curl -I ' + target).error)
  }
  assert.ok(run(routing, 2, 'cp portal.conf.new portal.conf | cat').error)
  assert.ok(!routing.tasks[0].check(run(routing, 0, 'curl -I portal.test/missing')))
  assert.ok(!permissions.tasks[3].check(run(permissions, 3, 'ls theme.css')))
})

test('管道保留来源并能统计匹配行', () => {
  const pipe = 'cat access.log | grep -n " 404 "'
  assert.ok(lessons[1].tasks[1].check(execute(pipe, logs)))
  assert.equal(execute(pipe + ' | wc -l', logs).text, '2')
  assert.equal(execute('tail -n 0 access.log', logs).text, '')
  assert.equal(execute('grep 503 access.log', logs).text, '')
})

test('订单服务启动前后，接口、端口和服务进程号一致', () => {
  const lesson = lessons.find(l => l.id === 'services')
  const check = (step, line) => run(lesson, step, line)
  const url = 'curl -I portal.test/api/health'
  assert.equal(check(0, url).status, 502)
  assert.equal(check(0, 'curl -I portal.test/').status, 200)
  assert.ok(!lesson.tasks[1].check(check(1, 'grep theme.css portal.error.log')))
  assert.ok(lesson.tasks[2].check(check(2, 'ss -nt -lp')))
  assert.equal(check(2, 'ss -ltnp | grep 3100').text, '')
  assert.match(check(3, 'systemctl status orders-api.service').text, /inactive/)
  assert.ok(check(3, 'systemctl start orders-api').error)
  assert.ok(check(4, 'systemctl start unknown').error)
  assert.ok(check(4, 'systemctl start orders-api | cat').error)
  assert.ok(lesson.tasks[4].check(check(4, 'systemctl start orders-api.service')))
  const pid = check(5, 'systemctl status orders-api').text.match(/Main PID: (\d+)/)[1]
  assert.ok(check(5, 'ss -ltnp | grep 3100').text.includes('pid=' + pid))
  assert.equal(check(6, url).status, 200)
  assert.ok(!lesson.tasks[6].check(check(6, 'curl -I portal.test/')))
  assert.equal(check(0, url).status, 502)
})

test('预览服务的启用状态和运行状态分别变化，错误单元与越步写操作被拒绝', () => {
  const lesson = lessons.find(l => l.id === 'autostart')
  const check = (step, line) => run(lesson, step, line)
  assert.equal(check(0, 'systemctl is-enabled portal-preview.service').text, 'disabled')
  assert.equal(check(4, 'systemctl is-enabled portal-preview').text, 'enabled')
  const inactive = check(4, 'systemctl is-active portal-preview')
  assert.equal(inactive.text, 'inactive')
  assert.equal(lesson.tasks[6].check(inactive), false)
  assert.doesNotMatch(check(4, 'ss -ltnp').text, /5173/)
  assert.equal(check(4, 'curl -I 127.0.0.1:5173').exitCode, 7)
  assert.match(check(6, 'ss -ltnp').text, /5173.*pid=6200/)
  assert.equal(check(6, 'curl --head 127.0.0.1:5173').version, 'v2')
  assert.ok(check(3, 'systemctl enable portal-preview | cat').error)
  assert.ok(check(3, 'systemctl start portal-preview').error)
  assert.ok(check(5, 'systemctl start orders-api').error)
  assert.ok(check(5, 'systemctl start portal-preview extra').error)
  assert.ok(check(6, 'curl -I 127.0.0.1:3100').error)
  assert.equal(check(0, 'systemctl is-active portal-preview').text, 'inactive')
})

test('启动日志先区分单元和启动周期再截取末尾，修复不抹去历史错误', () => {
  const lesson = lessons.find(l => l.id === 'bootlog')
  const check = (step, flags) => run(lesson, step, 'journalctl ' + flags)
  const current = check(2, '-b -u portal-preview.service')
  assert.ok(lesson.tasks[2].check(current))
  assert.doesNotMatch(current.text, /Dec 16/)
  assert.doesNotMatch(check(2, '-u portal-preview -b -1').text, /ENOENT/)
  assert.ok(!lesson.tasks[2].check(check(2, '-u portal-preview')))
  assert.doesNotMatch(check(2, '-u portal-preview -b -n 2').text, /ENOENT/)
  assert.equal(run(lesson, 5, 'systemctl is-active portal-preview').text, 'failed')
  assert.match(check(6, '-u portal-preview -b').text, /ENOENT.*node\[6200\]/s)
  assert.ok(lesson.tasks[6].check(check(6, '--lines 2 --boot 0 --unit portal-preview')))
  for (const flags of ['-b', '-u orders-api', '-u portal-preview -n 0', '-u portal-preview -b -2',
    '-u portal-preview -b -b', '-u portal-preview -n 2 extra']) assert.ok(check(2, flags).error)
  assert.ok(execute('journalctl -u portal-preview', home).error)
})

test('重读单元只改变管理器属性，重启后进程和响应才切换', () => {
  const lesson = lessons.find(l => l.id === 'unit')
  const check = (step, line) => run(lesson, step, line)
  const property = 'systemctl show -p WorkingDirectory portal-preview'
  const url = 'curl -I http://127.0.0.1:5173/'
  assert.match(check(0, 'systemctl cat portal-preview').text, /WorkingDirectory=.*v2/)
  assert.match(check(0, property).text, /v1$/)
  assert.ok(check(3, 'systemctl daemon-reload portal-preview').error)
  assert.ok(check(3, 'systemctl daemon-reload | cat').error)
  assert.ok(check(3, 'systemctl restart portal-preview').error)
  assert.match(check(4, property).text, /v2$/)
  assert.match(check(4, 'systemctl status portal-preview').text, /Main PID: 6100/)
  assert.ok(!lesson.tasks.at(-1).check(check(4, url)))
  assert.ok(check(6, 'systemctl restart portal-preview | cat').error)
  assert.match(check(7, 'systemctl status portal-preview').text, /Main PID: 6200/)
  assert.equal(check(7, url).version, 'v2')
  assert.match(check(0, property).text, /v1$/)
})

test('重启故障可乱序取证，旧站的 200、释放端口和清除失败状态都不能代替恢复', () => {
  const lesson = lessons.find(l => l.id === 'restart')
  const check = (step, line) => run(lesson, step, line)
  const state = { step: 0, found: [] }
  for (const i of [3, 1, 0, 2]) {
    const result = check(state.step, lesson.tasks[i].example)
    assert.equal(pendingTask(lesson, state, result), i)
    state.found.push(i)
    state.step++
    assert.equal(pendingTask(lesson, state, result), -1)
  }
  const url = lesson.tasks[3].example
  const active = 'systemctl is-active portal-preview'
  assert.equal(check(0, url).status, 200)
  assert.ok(!lesson.tasks.at(-1).check(check(0, url)))
  assert.match(check(5, 'ss -ltnp').text, /5173.*2178/)
  assert.doesNotMatch(check(6, 'ss -ltnp').text, /5173/)
  assert.equal(check(6, active).text, 'failed')
  assert.ok(check(6, 'systemctl reset-failed portal-preview | cat').error)
  assert.equal(check(7, active).text, 'inactive')
  assert.equal(check(7, url).exitCode, 7)
  assert.equal(check(9, active).text, 'active')
  assert.ok(lesson.tasks.at(-1).check(check(9, url)))
})

test('发布校验使用与样例内容一致的 SHA-256，重新同步只改变损坏的文件', () => {
  const lesson = lessons.find(l => l.id === 'checksum')
  const check = (step, line) => run(lesson, step, line)
  const manifest = check(0, 'cat SHA256SUMS').text
  assert.equal(check(6, 'cat SHA256SUMS').text, manifest)
  for (const line of manifest.split('\n')) {
    const [expected, name] = line.split('  ')
    for (const step of [0, 6]) {
      const actual = createHash('sha256').update(check(step, 'cat ' + name).text + '\n').digest('hex')
      assert.equal(check(step, 'sha256sum ./' + name).hash, actual)
      assert.equal(actual === expected, step === 6 || name !== 'dist/assets/orders.js')
    }
  }
  assert.equal(check(0, 'sha256sum --check SHA256SUMS').exitCode, 1)
  assert.equal(check(6, 'sha256sum -c SHA256SUMS').exitCode, 0)
  assert.ok(check(0, 'sha256sum -c dist/index.html').error)
  assert.ok(check(0, 'sha256sum -c SHA256SUMS extra').error)
  assert.ok(check(0, 'sha256sum /home/dev/.profile').error)
  assert.ok(execute('ls /srv/recovery', home).error)
  assert.ok(execute('sha256sum -c SHA256SUMS', home).error)
})

test('归档只允许指定步骤和目标，列出成员与管道筛选不会解包', () => {
  const lesson = lessons.find(l => l.id === 'backup')
  const check = (step, line) => run(lesson, step, line)
  const file = 'backups/portal-0900.tar.gz'
  const create = 'tar -czf ' + file + ' dist'
  assert.ok(check(0, create).error)
  assert.ok(check(4, 'tar -tzf ' + file).error)
  assert.ok(check(4, 'tar -czf dist/copy.tar.gz dist').error)
  assert.ok(check(4, 'tar -czf ' + file + ' dist/assets').error)
  assert.ok(check(4, create + ' | cat').error)
  assert.ok(check(4, 'cat SHA256SUMS | ' + create).error)
  assert.ok(lesson.tasks[4].check(check(4, 'tar -zcf ./' + file + ' dist/')))
  assert.ok(check(5, create).error)
  assert.match(check(5, 'tar -ztf ./' + file).text, /dist\/\.release/)
  assert.ok(check(5, 'tar -tzf ' + file + ' extra').error)
  assert.ok(check(5, 'tar -tzf SHA256SUMS').error)
  assert.ok(!lesson.tasks[7].check(check(7, 'cat SHA256SUMS | grep orders.js')))
  assert.ok(!lesson.tasks[7].check(check(7, 'tar -tzf ' + file + ' | grep app.js')))
  assert.equal(check(7, 'ls restore').text, '')
  assert.equal(check(0, 'ls backups').text, '')
})

test('隔离恢复限制归档和目标，校验清单相对于当前目录查找文件', () => {
  const lesson = lessons.find(l => l.id === 'restore')
  const check = (step, line, cwd = lesson.start) => execute(line, cwd, labFor(lesson, step))
  const extract = 'tar -xzf backups/portal-0900.tar.gz'
  const copy = lesson.start + '/restore'
  assert.ok(check(0, extract + ' -C restore').error)
  assert.ok(check(3, 'cd restore/dist').error)
  assert.ok(check(3, 'cat restore/dist/.release').error)
  for (const suffix of ['', ' -C dist', ' -C restore/..', ' -C restore extra', ' -C restore | cat']) {
    assert.ok(check(3, extract + suffix).error)
  }
  assert.ok(lesson.tasks[3].check(check(3, extract + ' -C ./restore/')))
  assert.equal(check(4, 'cat restore/dist/.release').text, 'v2')
  assert.ok(check(4, 'cat dist/assets/orders.js').error)
  const original = check(6, 'sha256sum -c SHA256SUMS')
  assert.match(original.text, /orders\.js: FAILED open or read/)
  assert.ok(!lesson.tasks[6].check(original))
  assert.ok(lesson.tasks[6].check(check(6, 'sha256sum --check ../SHA256SUMS', copy)))
  assert.ok(check(6, 'sha256sum -c ../../SHA256SUMS', copy + '/dist').error)
  assert.ok(!lesson.tasks[5].check(check(5, 'cat dist/.release')))
  assert.equal(check(9, 'curl -I http://portal.test/assets/orders.js').status, 404)
  assert.ok(check(0, 'ls restore/dist').error)
})

test('恢复实战区分两个恢复点，隔离验收和正式切换分别生效', () => {
  const lesson = lessons.find(l => l.id === 'recovery')
  const check = (step, line) => run(lesson, step, line)
  const state = { step: 0, found: [] }
  for (const i of [2, 3, 0, 1]) {
    const result = check(state.step, lesson.tasks[i].example)
    assert.equal(pendingTask(lesson, state, result), i)
    state.found.push(i)
    state.step++
    assert.equal(pendingTask(lesson, state, result), -1)
  }
  assert.ok(check(5, 'tar -xzf backups/portal-0930.tar.gz -C restore').error)
  const live = 'curl -I http://portal.test/assets/orders.js'
  const preview = 'curl -I http://restore.test/assets/orders.js'
  assert.equal(check(5, preview).status, 404)
  assert.equal(check(6, preview).status, 200)
  assert.equal(check(9, live).status, 404)
  assert.ok(!lesson.tasks[10].check(check(10, preview)))
  assert.ok(!lesson.tasks[10].check(check(10, 'curl -I portal.test/orders/42')))
  assert.ok(lesson.tasks[10].check(check(10, live)))
  assert.ok(check(10, 'curl -I http://other.test/assets/orders.js').error)
  assert.ok(check(10, 'cat dist/assets/orders.js').error)
  assert.equal(check(0, live).status, 404)
})

test('构建机区分挂载点、容量和 inode，清理只作用于项目缓存', () => {
  const lesson = lessons.find(l => l.id === 'disk')
  const check = (step, line) => run(lesson, step, line)
  assert.ok(!lesson.tasks[0].check(check(0, 'df -h /')))
  assert.ok(!lesson.tasks[1].check(check(1, 'df -h .')))
  assert.match(check(0, 'df -h .').text, /100%/)
  assert.match(check(1, 'df -i .').text, /917504/)
  assert.ok(lesson.tasks[2].check(check(2, 'du -hd1 /srv/build/portal')))
  assert.ok(!lesson.tasks[2].check(check(2, 'du -sh .')))
  assert.match(check(2, 'du -sh .cache').text, /6.0G/)
  assert.match(check(3, 'npm run build').error, /ENOSPC/)
  assert.ok(check(3, 'npm run clean:cache').error)
  assert.ok(check(4, 'npm run clean:cache | cat').error)
  assert.ok(check(4, 'npm run unknown').error)
  assert.ok(execute('npm run clean:cache', home, labFor(lesson, 4)).error)
  assert.equal(check(5, 'ls .cache').text, '')
  assert.ok(check(5, 'cat .cache/webpack.pack').error)
  assert.match(check(5, 'du -sh .cache').text, /4.0K/)
  assert.match(check(5, 'df -h .').text, /6G\s+63%/)
  assert.equal(check(5, 'ls src').text, check(0, 'ls src').text)
  assert.match(check(6, 'npm run build').text, /compiled successfully/)
  assert.match(check(0, 'ls .cache').text, /webpack.pack/)
})

test('结果缺失或来源不符不能过关', () => {
  assert.ok(!lessons[1].tasks[0].check(execute('tail access.log', logs)))
  assert.ok(!lessons[1].tasks[1].check(execute('tail -3 access.log | grep 404', logs)))
  assert.ok(!lessons[1].tasks[2].check(execute('grep app.b72d.js access.log', logs)))
  assert.ok(!lessons[0].tasks[3].check(execute('grep absent dist/index.html | cat', site)))
})

test('输入错误不会越出模拟目录或改变工作目录', () => {
  for (const line of ['cd missing/..', 'cd notes.txt', 'cat /', 'ls /Windows', 'pwd; ls',
    'cat notes.txt > a', 'ls |', 'grep "unfinished', 'ls -x', 'cd notes.txt/..', 'node -v']) {
    const result = execute(line, home)
    assert.ok(result.error, line)
    assert.equal(result.cwd, home)
  }
})

const scripting = lessons.find(lesson => lesson.id === 'scripting')
const deployment = lessons.find(lesson => lesson.id === 'deployment')

test('逐行写入仅限练习脚本，错误重定向不会覆盖已写内容', () => {
  const check = (step, line) => run(scripting, step, line)
  assert.equal(check(0, 'cat check.sh').text, '')
  assert.ok(check(0, "echo 'dir=$1' > deploy.sh").error)
  assert.ok(check(0, "echo 'dir=$1' >> check.sh").error)
  assert.ok(check(1, "echo 'dir=$1' > check.sh").error)
  assert.ok(check(1, "echo 'test -s bad' >> check.sh").error)
  assert.ok(check(1, 'bash check.sh releases/v2').error)
  assert.equal(check(1, 'cat check.sh').text, 'dir=$1')
  assert.equal(check(2, 'cat check.sh').text.split('\n').length, 2)
  assert.equal(check(3, 'cat check.sh').text, run(deployment, 0, 'cat check.sh').text)
  assert.ok(check(3, 'bash deploy.sh releases/v2').error)
  assert.ok(check(3, 'bash ./check.sh releases/v2 | cat').error)
  assert.ok(check(3, 'bash /etc/nginx/nginx.conf releases/v2').error)
})

test('退出状态必须来自刚才检查的版本，中间插入其他命令不能过关', () => {
  const report = (step, result) => execute('echo $?', scripting.start, labFor(scripting, step, lastResult(result)))
  const broken = run(scripting, 4, 'bash ./check.sh ./releases/broken')
  const valid = run(scripting, 6, 'bash check.sh releases/v2')
  const ls = run(scripting, 7, 'ls')
  assert.equal(report(5, broken).text, '1')
  assert.equal(report(7, valid).text, '0')
  assert.equal(report(7, ls).text, '0')
  assert.ok(!scripting.tasks[7].check(report(7, ls)))
  assert.ok(!scripting.tasks[7].check(report(7, run(scripting, 7, 'bash check.sh releases/v1'))))
  assert.ok(!scripting.tasks[5].check(report(5, run(scripting, 5, 'cat missing'))))
})

test('发布失败保留旧入口，成功切换后能复现缺失资源，回滚恢复同一请求', () => {
  const check = (step, line) => run(deployment, step, line)
  const view = step => check(step, 'readlink current').text
  const orders = 'curl -I portal.test/assets/orders.js'
  assert.equal(view(0), 'releases/v1')
  assert.equal(check(2, 'bash deploy.sh releases/broken').exitCode, 1)
  assert.equal(view(3), 'releases/v1')
  assert.ok(check(2, 'bash deploy.sh releases/v2').error)
  assert.ok(check(3, 'bash deploy.sh releases/v1').error)
  assert.equal(view(4), 'releases/v2')
  assert.match(check(4, 'ls -l current').text, /current -> releases\/v2/)
  assert.match(check(4, 'cat current/index.html').text, /Portal v2/)
  assert.match(check(4, 'cat /etc/nginx/conf.d/portal.conf').text, /root \/srv\/release\/portal\/current;/)
  assert.equal(check(4, 'curl -I portal.test/').status, 200)
  assert.equal(check(4, 'curl -I portal.test/orders/42').status, 200)
  assert.equal(check(5, orders).status, 404)
  assert.ok(!deployment.tasks[5].check(check(5, 'curl -I portal.test/assets/missing.js')))
  assert.ok(check(6, 'bash deploy.sh releases/v1 | cat').error)
  assert.equal(view(7), 'releases/v1')
  assert.match(check(7, orders).text, /200 OK[\s\S]*X-Release: v1[\s\S]*application\/javascript/)
  assert.match(check(7, 'cat current/assets/orders.js').text, /orders/)
  assert.equal(view(0), 'releases/v1')
})

const images = lessons.find(l => l.id === 'images')
const containers = lessons.find(l => l.id === 'containers')

test('构建前检查写入顺序、上下文和标签，构建不等于运行', () => {
  const check = (step, line) => run(images, step, line)
  assert.ok(!images.tasks[0].check(check(0, 'ls')))
  assert.equal(check(0, 'cat Dockerfile').text, '')
  assert.ok(check(0, "echo 'FROM nginx:alpine' > Dockerfile").error)
  assert.ok(check(3, "echo 'FROM nginx:alpine' > site.conf").error)
  assert.ok(check(4, "echo 'COPY site.conf /etc/nginx/conf.d/default.conf' > Dockerfile").error)
  assert.equal(check(4, 'cat Dockerfile').text, 'FROM nginx:alpine')
  assert.ok(check(5, 'docker build -t portal:1.0 .').error)
  assert.ok(check(6, 'docker build -t portal:1.0 dist').error)
  assert.ok(check(6, 'docker build -t portal:latest .').error)
  assert.ok(check(6, 'docker build -t portal:1.0 . | cat').error)
  assert.ok(images.tasks[6].check(check(6, 'docker build --tag portal:1.0 ./')))
  assert.equal(check(6, 'docker images').visible, false)
  assert.ok(images.tasks[7].check(check(7, 'docker images')))
  assert.ok(!images.tasks[7].check(check(7, 'docker image ls other')))
  assert.doesNotMatch(check(7, 'docker ps -a').text, /portal/)
})

test('容器端口、镜像名和状态决定可执行的操作', () => {
  const check = (step, line) => run(containers, step, line)
  const start = 'docker run --publish 127.0.0.1:8080:80 --name portal --detach portal:1.0'
  const url = 'curl -I http://127.0.0.1:8080/orders/42'
  assert.ok(check(0, url).error)
  assert.ok(check(0, start.replace('8080:80', '80:8080')).error)
  assert.ok(check(0, start.replace('portal:1.0', 'portal:latest')).error)
  assert.ok(containers.tasks[0].check(check(0, start)))
  assert.ok(check(1, start).error)
  assert.ok(check(1, 'docker stop portal').error)
  assert.ok(check(1, 'docker rm portal').error)
  assert.ok(check(2, 'curl -I http://portal.test/orders/42').error)
  assert.ok(check(2, url.replace('8080', '80')).error)
  assert.equal(check(2, url).status, 200)
  assert.ok(check(5, 'docker stop portal | cat').error)
  assert.ok(check(6, url).error)
  assert.doesNotMatch(check(6, 'docker ps').text, /portal/)
  assert.match(check(6, 'docker container ls --all').text, /Exited/)
  assert.ok(check(7, 'docker rm other').error)
  assert.doesNotMatch(check(8, 'docker ps -a').text, /portal/)
  assert.ok(check(8, 'docker image ls portal').visible)
  assert.ok(check(8, 'docker logs portal').error)
})

test('容器日志来自实际模拟请求，区分路由和缺失资源，忽略查询参数', () => {
  const requests = []
  const logs = line => execute(line, containers.start, labFor(containers, 4, undefined, requests))
  const task = containers.tasks[4]
  assert.equal(logs('docker logs portal').text, '')
  for (const path of ['/orders/42', '/assets/app.js']) {
    const response = run(containers, 3, 'curl -I localhost:8080' + path + '?preview=yes')
    assert.equal(response.status, 200)
    assert.doesNotMatch(response.request, /preview/)
    requests.push(response.request)
  }
  assert.ok(task.check(logs('docker logs --tail 2 portal')))
  const missing = run(containers, 4, 'curl -I localhost:8080/assets/missing.js')
  assert.equal(missing.status, 404)
  requests.push(missing.request)
  assert.ok(!task.check(logs('docker logs --tail 2 portal')))
  assert.ok(task.check(logs('docker logs portal')))
  assert.match(logs('docker logs -n 1 portal').text, /missing.js.*404/)
  assert.ok(logs('docker logs --tail xyz portal').error)
})

const compose = lessons.find(l => l.id === 'compose')
const proxy = lessons.find(l => l.id === 'proxy')
const local = 'curl -I http://127.0.0.1:8080'
const orderApi = local + '/api/orders/42'

test('Compose 区分项目配置、运行状态和已回收环境', () => {
  const check = (step, line) => run(compose, step, line)
  assert.ok(execute('docker compose ps', home, labFor(compose, 0)).error)
  assert.equal(execute('docker compose config --services', compose.start + '/nginx', labFor(compose, 0)).text, 'api\nweb')
  assert.ok(check(0, 'docker compose up -d').error)
  assert.ok(check(2, 'docker compose up -d web').error)
  assert.ok(check(2, 'docker compose up -d | cat').error)
  assert.ok(compose.tasks[2].check(check(2, 'docker compose up --detach')))
  assert.ok(check(3, 'docker compose down').error)
  assert.ok(check(7, 'docker compose down | cat').error)
  assert.ok(check(7, 'docker compose down -v').error)
  for (const step of [0, 8]) {
    assert.ok(!compose.tasks[3].check(check(step, 'docker compose ps')))
    assert.match(check(step, local + '/').error, /无法连接/)
    assert.equal(check(step, 'docker compose config --services').text, 'api\nweb')
  }
})

test('网页和接口共用入口，只有经过代理的请求能在 api 日志查到', () => {
  const requests = []
  const check = line => execute(line, compose.start, labFor(compose, 6, null, requests))
  assert.ok(check('curl -I http://api:3100/api/health').error)
  assert.ok(check('curl -I http://localhost:3100/api/health').error)
  const page = check(local + '/orders/42')
  assert.ok(!compose.tasks[5].check(page))
  requests.push(page.request)
  assert.equal(check('docker compose logs api').text, '')
  assert.match(check('docker compose logs web').text, /orders\/42/)
  requests.push(check(local + '/api/health?demo=yes | grep 200').request)
  assert.doesNotMatch(JSON.stringify(requests), /demo/)
  assert.ok(!compose.tasks[6].check(check('docker compose logs web')))
  assert.ok(compose.tasks[6].check(check('docker compose logs -n 1 api')))
  assert.ok(check('docker compose logs orders-api').error)
  assert.ok(check('docker compose logs --tail invalid api').error)
  assert.equal(check('docker compose logs --tail 0 api').text, '')
})

test('挂载文件和运行中的代理分开生效，必须在 web 检查后重载', () => {
  const check = (step, line) => run(proxy, step, line)
  const testConfig = 'docker compose exec web nginx -t'
  const reload = 'docker compose exec web nginx -s reload'
  assert.match(check(3, 'cp nginx/default.conf nginx/default.conf.new').error, /cp nginx\/default.conf.new nginx\/default.conf/)
  assert.match(check(2, 'diff -u').error, /diff -u nginx\/default.conf nginx\/default.conf.new/)
  assert.ok(!proxy.tasks[4].check(check(3, testConfig)))
  assert.ok(check(4, 'nginx -t').error)
  assert.ok(check(4, 'docker compose exec api nginx -t').error)
  assert.ok(check(4, reload).error)
  assert.ok(check(5, reload + ' | cat').error)
  assert.match(check(3, 'cat nginx/default.conf').text, /api:3100\/;/)
  for (const step of [4, 5]) {
    assert.match(check(step, 'cat nginx/default.conf').text, /api:3100;/)
    assert.equal(check(step, orderApi).status, 404)
  }
  assert.equal(check(6, orderApi).status, 200)
  assert.ok(!proxy.tasks[6].check(check(6, local + '/api/health')))
  assert.ok(!proxy.tasks[6].check(check(6, local + '/orders/42')))
  assert.equal(check(6, local + '/assets/missing.js').status, 404)
})

test('服务日志保留重载前后的真实转发路径，限制记录数量并隐藏额外输入', () => {
  const requests = [run(proxy, 0, orderApi).request]
  const check = line => execute(line, proxy.start, labFor(proxy, 7, null, requests))
  assert.match(check('docker compose logs web').text, /HEAD \/api\/orders\/42 404/)
  assert.ok(proxy.tasks[1].check(check('docker compose logs api')))
  assert.ok(!proxy.tasks[7].check(check('docker compose logs api')))
  requests.push(check(orderApi).request)
  assert.ok(proxy.tasks[7].check(check('docker compose logs --tail 1 api')))
  assert.ok(!proxy.tasks[7].check(check('docker compose logs web')))
  assert.ok(proxy.tasks[1].check(check('docker compose logs api')))
  for (let i = 0; i < 20; i++) requests.push(check(local + '/api/custom?demo=yes').request)
  const history = check('docker compose logs api')
  assert.equal(history.text.split('\n').length, 20)
  assert.doesNotMatch(history.text, /custom|demo|orders/)
  assert.ok(!proxy.tasks[7].check(history))
})

const cache = lessons.find(l => l.id === 'cache')
const gzip = lessons.find(l => l.id === 'gzip')
const entry = 'http://portal.test/index.html'
const script = 'http://portal.test/assets/app.6f2c.js'

test('入口缓存策略只在重载后改变，已保存的浏览器快照保持不变', () => {
  const check = (step, line) => run(cache, step, line)
  assert.match(check(2, 'diff -u portal.conf portal.conf.new').text, /max-age=86400[\s\S]*no-cache/)
  assert.match(check(3, 'cat portal.conf').text, /max-age=86400/)
  assert.match(check(4, 'cat portal.conf').text, /no-cache/)
  assert.ok(check(4, 'nginx -s reload').error)
  for (const step of [3, 4, 5]) assert.match(check(step, 'curl -I ' + entry).text, /max-age=86400/)
  assert.match(check(6, 'curl -I ' + entry).text, /no-cache/)
  assert.equal(check(8, 'cat ~/browser-cache.txt').text, check(0, 'cat ~/browser-cache.txt').text)
  assert.match(check(8, 'curl -I ' + script).text, /immutable/)
  assert.equal(check(8, 'curl -I portal.test/assets/missing.js').status, 404)
})

test('条件请求区分旧标签、当前标签、错误路径及缺失引号', () => {
  const check = line => run(cache, 7, line)
  const old = `curl --header 'if-none-match: "v1"' --head `
  const current = `curl -I -H 'If-None-Match: "v2"' `
  assert.ok(!cache.tasks[6].check(check('curl -I ' + entry)))
  assert.ok(!cache.tasks[6].check(check(old.replace('v1', 'v0') + entry)))
  assert.ok(cache.tasks[6].check(check(old + entry + '?test=1')))
  assert.ok(!cache.tasks[7].check(check(current + 'portal.test/orders/42')))
  assert.ok(cache.tasks[7].check(check(current + entry)))
  assert.equal(check(current + script).status, 200)
  assert.equal(check(current + entry).bytes, 0)
  assert.equal(check(`curl -I -H 'If-None-Match: W/"6f2c"' ` + script).status, 304)
  assert.ok(check(current.replaceAll('"', '') + entry).error)
  assert.ok(check(current + 'http://other.test/index.html').error)
})

test('动态 gzip 需要重载、GET 和客户端支持，不能用 HEAD 或无关资源通关', () => {
  const get = 'curl -s -o /dev/null -D - --compressed '
  for (const step of [0, 4, 5]) {
    const result = run(gzip, step, get + script)
    assert.ok(gzip.tasks[1].check(result))
    assert.doesNotMatch(result.text, /Content-Encoding/)
  }
  const check = line => run(gzip, 6, line)
  assert.ok(!gzip.tasks[1].check(run(gzip, 1, get.replace('--compressed', '') + script)))
  assert.ok(!gzip.tasks[6].check(check('curl -I --compressed ' + script)))
  assert.ok(!gzip.tasks[6].check(check(get + entry)))
  assert.ok(gzip.tasks[6].check(check(get.replace('--compressed', "-H 'Accept-Encoding: gzip'") + script)))
  assert.doesNotMatch(check(get + script).text, /Content-Length/)
  assert.ok(!gzip.tasks[8].check(check(get + script)))
  assert.ok(gzip.tasks[8].check(check(get.replace('--compressed', '') + script)))
})

test('下载量只计算传输正文，拒绝写文件、额外地址及不支持的选项', () => {
  const check = line => run(gzip, 7, line)
  const measure = "curl --silent --output /dev/null --write-out '%{size_download}' "
  assert.equal(check(measure + script).text, '240000')
  assert.equal(check(measure + '--compressed ' + script).text, '72000')
  assert.equal(check(measure + '-I ' + script).text, '0')
  assert.equal(check(measure + '-I portal.test/assets/missing.js').text, '0')
  assert.equal(check(measure + "-H 'If-None-Match: \"v2\"' " + entry).text, '0')
  assert.ok(!gzip.tasks[7].check(check('curl -s -o /dev/null -D - --compressed ' + script)))
  assert.ok(!gzip.tasks[7].check(check(measure + script)))
  assert.ok(check(measure.replace('/dev/null', 'portal.conf') + script).error)
  assert.ok(check(measure + script + ' ' + entry).error)
  assert.ok(check(measure + '--unknown ' + script).error)
  assert.ok(run(routing, 0, measure + script).error)
})

const dns = lessons.find(l => l.id === 'dns')
const tls = lessons.find(l => l.id === 'tls')
const lookup = 'dig portal.test A +noall +answer'
const temporary = 'curl --resolve portal.test:80:192.0.2.20 --head http://portal.test'
const https = 'curl -I https://portal.test/'
const live = tls.tasks[4].example
const disk = tls.tasks[3].example

test('默认解析和权威记录分别判定，临时地址不会刷新默认缓存', () => {
  const check = line => run(dns, 4, line)
  const cached = check(lookup)
  assert.equal(cached.ttl, 120)
  assert.equal(cached.ip, '192.0.2.10')
  assert.ok(!dns.tasks[2].check(check('dig portal.test +short')))
  const authority = check('dig @192.0.2.53 PORTAL.TEST. A')
  assert.equal(authority.ttl, 300)
  assert.ok(dns.tasks[3].check(authority))
  assert.ok(!dns.tasks[2].check(authority))
  assert.ok(!dns.tasks[3].check(cached))
  assert.ok(dns.tasks[4].check(check(temporary)))
  assert.ok(!dns.tasks[4].check(check(temporary.replace('.20', '.10'))))
  assert.ok(!dns.tasks[5].check(check(temporary.replace('.20', '.10'))))
  assert.ok(dns.tasks[5].check(check('curl -I http://portal.test/')))
  assert.ok(check('dig @192.0.2.10 portal.test A').error)
  assert.ok(check('dig other.test A').error)
  assert.ok(check(temporary.replace(':80:', ':443:')).error)
  assert.ok(check(temporary.replace('.20', '.99')).error)
})

test('模拟等待只允许在对应步骤推进，过期后用默认解析和普通请求验收', () => {
  assert.ok(run(dns, 5, 'sleep 120').error)
  assert.ok(run(dns, 6, 'sleep 1').error)
  assert.ok(run(dns, 6, 'sleep 120 | cat').error)
  assert.ok(dns.tasks[6].check(run(dns, 6, 'sleep 2m')))
  assert.equal(run(dns, 7, lookup).ip, '192.0.2.20')
  assert.ok(!dns.tasks[7].check(run(dns, 7, 'dig @192.0.2.53 portal.test A +short')))
  assert.ok(dns.tasks[7].check(run(dns, 7, 'dig +short portal.test')))
  assert.ok(!dns.tasks[8].check(run(dns, 8, temporary)))
  assert.ok(dns.tasks[8].check(run(dns, 8, 'curl --head http://portal.test')))
  assert.ok(run(routing, 0, lookup).error)
})

test('磁盘续期与运行中证书相互独立，配置检查不会提前更新线上证书', () => {
  const expired = run(tls, 0, https)
  assert.equal(expired.exitCode, 60)
  assert.equal(expired.status, undefined)
  assert.ok(run(tls, 4, 'nginx -s reload').error)
  for (const step of [0, 5, 6]) {
    assert.match(run(tls, step, disk).text, /Mar 10 00:00:00 2027/)
    assert.match(run(tls, step, live).text, /Dec 12 00:00:00 2026/)
    assert.equal(run(tls, step, https).exitCode, 60)
  }
  assert.ok(!tls.tasks[3].check(run(tls, 3, disk.replace(' -ext subjectAltName', ''))))
  assert.ok(!tls.tasks[7].check(run(tls, 7, disk)))
  assert.ok(!tls.tasks[7].check(run(tls, 7, live.split('|')[0] + '| ' + disk)))
  assert.ok(tls.tasks[7].check(run(tls, 7, live)))
  assert.equal(run(tls, 8, https).status, 200)
  assert.ok(run(tls, 8, https.replace('https:', 'http:')).error)
  assert.ok(run(tls, 8, https.replace('-I', '-I -k')).error)
})

test('证书查询拒绝其他站点、无关输入和任意文件', () => {
  const check = line => run(tls, 4, line)
  assert.ok(check(live.replace('portal.test:443', 'other.test:443')).error)
  assert.ok(check(live.replace('-servername portal.test', '-servername other.test')).error)
  assert.ok(check(live.replace('-no-interactive', '')).error)
  assert.ok(check('cat portal.conf | openssl x509 -noout -dates').error)
  assert.ok(check('openssl x509 -noout -dates -in portal.conf').error)
  assert.ok(check('cp portal.conf.new portal.conf').error)
  assert.ok(run(dns, 0, live).error)
})

const stats = lessons.find(l => l.id === 'stats')
const latency = lessons.find(l => l.id === 'latency')
const analyze = line => execute(line, logs)

test('管道中间命令的缩写在速查和步骤提示中都能查到', () => {
  const help = analyze('help').text
  for (const task of [...stats.tasks, ...latency.tasks]) {
    for (const [option, terms] of [
      ['uniq -c', ['unique', '-c', 'count']],
      ['sort -nr', ['-n', 'numeric', '-r', 'reverse']],
      ['head -n', ['-n', 'number']]
    ]) {
      if (task.example.includes(option)) {
        for (const term of terms) {
          assert.ok(task.hint.includes(term), option + ' ' + term)
          assert.ok(help.split('\n').some(row => row.includes(option) && row.includes(term)))
        }
      }
    }
  }
})

test('awk 按实际输入提取列，支持条件、整行、管道和等价路径', () => {
  const raw = analyze('head -n 2 performance.log').text
  assert.equal(analyze("head -n 2 performance.log | awk '{print $0}'").text, raw)
  assert.equal(analyze("awk '$4==502 {print $3,$7}' performance.log").text, '/api/products req-10')
  assert.equal(analyze("awk '$4==503 {print $3}' performance.log | wc -l").text, '0')
  assert.ok(stats.tasks[3].check(analyze("cat ./performance.log | awk '{ print $4 }'")))
  assert.ok(!stats.tasks[3].check(analyze("awk '{print $3}' performance.log")))
  assert.ok(!stats.tasks[3].check(analyze("awk '{print $4}' after.log")))
  assert.ok(!stats.tasks[3].check(analyze("awk '{print $4}' performance.log | awk '{print $4}' after.log")))
  assert.ok(!stats.tasks[2].check(analyze("awk '{print $4}' performance.log | wc -l")))
})

test('uniq 只计相邻项，频次管道核对顺序和操作，支持拆分及交换排序选项', () => {
  const fields = "awk '{print $4}' performance.log"
  assert.equal(analyze(fields + ' | uniq -c').text.split('\n').filter(s => s.endsWith(' 404')).length, 4)
  assert.equal(analyze(fields + ' | sort | uniq').text, '200\n404\n502')
  const counts = fields + ' | sort | uniq -c'
  assert.ok(stats.tasks[5].check(analyze(counts)))
  assert.ok(!stats.tasks[5].check(analyze(fields + ' | uniq -c')))
  assert.ok(!stats.tasks[6].check(analyze(counts)))
  assert.ok(stats.tasks[6].check(analyze(counts + ' | sort -r -n')))
  assert.ok(stats.tasks[6].check(analyze(counts + ' | sort -rn')))
  assert.ok(!stats.tasks[8].check(analyze(stats.tasks[8].example.replace('performance.log', 'after.log'))))
})

test('慢请求包含阈值，按数值排序；区分原始样本、应用日志与复测样本', () => {
  const slow = latency.tasks[1].example
  assert.ok(!latency.tasks[1].check(analyze(slow.replace('>=', '>'))))
  assert.match(analyze(slow + ' | sort -r | head -n 1').text, /^3\.200 /)
  assert.match(analyze(slow + ' | sort -nr | head -n 1').text, /^10\.500 /)
  assert.ok(!latency.tasks[3].check(analyze(slow + ' | head -n 3 | sort -nr')))
  assert.ok(latency.tasks[6].check(analyze('grep -F req-08 ./orders.log')))
  assert.ok(!latency.tasks[6].check(analyze('grep req-08 performance.log')))
  assert.ok(!latency.tasks[7].check(analyze(latency.tasks[5].example)))
  assert.equal(analyze(latency.tasks[8].example).text, '3.200 /assets/banner.webp -')
})

test('文本命令拒绝不支持的程序、未知选项和多余文件', () => {
  for (const line of ["awk '{print $4' performance.log", "awk '$5 = 1 {print $3}' performance.log",
    "awk 'BEGIN {print 1}' performance.log", 'sort -x performance.log', 'uniq -b performance.log',
    'sort performance.log after.log', 'uniq -c', "awk '{print $4}'"]) {
    assert.ok(analyze(line).error, line)
  }
})

const cpu = lessons.find(l => l.id === 'cpu')
const memory = lessons.find(l => l.id === 'memory')

test('负载与处理器数分开判定，top 与 ps 指向同一批工作进程', () => {
  const check = line => run(cpu, 3, line)
  assert.equal(check('nproc').text, '4')
  assert.match(check('uptime').text, /6\.21, 4\.80, 3\.10/)
  assert.ok(check('top').error)
  assert.ok(check('top -b -n 2').error)
  assert.ok(cpu.tasks[2].check(check('top -bn1')))
  assert.equal(check('top -b -n1 | grep node | wc -l').text, '7')
  assert.ok(cpu.tasks[3].check(check('ps -e -o comm,pcpu,ppid,pid --sort -pcpu')))
  assert.ok(!cpu.tasks[3].check(check('ps -eo pid,pcpu,comm --sort=-pcpu')))
  assert.ok(!cpu.tasks[3].check(check('ps -eo pid,ppid,pcpu,comm --sort=pcpu')))
  assert.ok(!cpu.tasks[3].check(check('ps -eo pid,ppid,pcpu,comm --sort=-rss')))
  assert.ok(!cpu.tasks[4].check(check('ps -p 4201 -o pid,ppid,args')))
  assert.ok(check('ps -p 4200 -o pid,unknown').error)
  assert.ok(check('ps -e -p 4200 -o pid').error)
  assert.ok(check('ps -eo pid,comm --sort=-unknown').error)
})

test('基准测试受章节、目录、步骤和管道限制，旧任务不改变其他章节', () => {
  for (const lesson of [cpu, memory]) {
    const script = lesson.tasks[6].example
    assert.ok(run(lesson, 5, script).error)
    assert.ok(run(lesson, 7, script).error)
    assert.ok(execute(script, home, labFor(lesson, 6)).error)
    assert.ok(run(lesson, 6, script + ' | cat').error)
    assert.ok(run(lesson, 6, 'npm run clean:cache').error)
    assert.ok(run(lesson, 6, (lesson === cpu ? memory : cpu).tasks[6].example).error)
  }
  assert.ok(run(routing, 0, 'free -m').error)
  assert.ok(run(routing, 0, 'ps -eo pid,comm').error)
  assert.ok(run(cpu, 7, 'ps -p 4200 -o args').error)
  assert.match(run(cpu, 7, 'ps -p 4400 -o args').text, /--workers=2/)
  assert.equal(run(cpu, 7, 'top -b -n 1 | grep node | wc -l').text, '3')
  assert.ok(!cpu.tasks[7].check(run(cpu, 0, 'top -b -n 1')))
  assert.ok(!cpu.tasks[8].check(run(memory, 8, 'uptime')))
  assert.match(run(cpu, 0, 'ps -p 4200 -o args').text, /--workers=6/)
})

test('内存排查区分可用内存、常驻集和实时换页，复测保留非零交换占用', () => {
  const check = (step, line) => run(memory, step, line)
  assert.ok(memory.tasks[0].check(check(0, 'free --human')))
  assert.ok(!memory.tasks[1].check(check(1, 'free -h')))
  assert.match(check(1, 'free --mebi').text, /4096\s+3968\s+64.*128/)
  assert.ok(check(2, 'vmstat 1 1').error)
  assert.ok(!memory.tasks[3].check(check(3, 'ps -eo pid,ppid,rss,comm --sort=-pcpu')))
  assert.match(check(3, 'ps -eo pid,rss,comm --sort=-rss').text, /5301\s+2867200\s+node/)
  assert.ok(check(7, 'ps -p 5301 -o args').error)
  assert.match(check(7, 'ps -p 5401 -o pid,rss,args').text, /614400.*--batch-size=16/)
  assert.match(check(7, 'free -m').text, /2304\nSwap:\s+1024\s+256/)
  assert.ok(!memory.tasks[8].check(check(2, 'vmstat 1 3')))
  assert.ok(memory.tasks[8].check(check(8, 'vmstat 1 3')))
  assert.ok(!memory.tasks[8].check(run(cpu, 8, 'vmstat 1 3')))
})
