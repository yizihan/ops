import { checks, checkScript, current, deployScript, dockerfile, files, imageLines, workspace } from './files.js'

export const releaseCommands = [
  ['echo', '输出文本。> 覆盖，>> 追加。写入仅限 Shell 脚本和镜像构建章节的示例行', "echo 'dir=$1' > check.sh"],
  ['echo', '把指定的镜像构建指令写入模拟文件，后续行用 >> 追加', "echo 'FROM nginx:alpine' > Dockerfile"],
  ['echo', 'Shell 脚本章节用 $? 读取上一条命令的退出状态。0 表示成功，非零表示失败', 'echo $?'],
  ['bash', 'Bourne Again Shell。运行检查脚本，后面的目录传给 $1。test -s 检查 size（大小）是否大于零', 'bash check.sh releases/v2'],
  ['bash', 'Bourne Again Shell。运行自动部署章节的发布脚本，先检查再切换版本', 'bash deploy.sh releases/v2'],
  ['readlink', 'read link，读取符号链接保存的目标路径', 'readlink current']
]

export function releaseState(lesson, step, previous) {
  const writing = lesson.id === 'scripting'
  const publishing = lesson.id === 'deployment'
  const completed = lesson.tasks.slice(0, step)
  const written = writing ? completed.filter(task => task.write).length : checks.length
  const version = completed.findLast(task => task.version)?.version ?? 'v1'
  return { writing, publishing, written, version, previous }
}

// 只保存回看退出状态所需的信息，不保存命令文本。
export function lastResult(result) {
  return {
    code: result.exitCode ?? (result.error || (result.cmd === 'grep' && !result.text) ? 1 : 0),
    checked: result.checked
  }
}

export function writeLessonLine(line, cwd, lab, resolve) {
  const building = lab.docker?.building
  if (!lab.writing && !building) throw new Error('仅 Shell 脚本和镜像构建章节支持按步骤写入示例行。')
  const lines = building ? imageLines : checks
  const target = building ? dockerfile : checkScript
  const written = building ? lab.docker.written : lab.written
  if (building && lab.next !== 'writeDockerfile') throw new Error('请在编写 Dockerfile 的步骤中写入。')
  const match = /^echo\s+'([^']*)'\s*(>>?)\s*([^\s<>]+)$/.exec(line)
  if (!match || resolve(match[3]) !== target) {
    throw new Error('用单引号包住要写入的整行，目标文件只能是 ' + target.split('/').pop() + '。')
  }
  const [, source, operator] = match
  if (written === lines.length) throw new Error('文件已写完。用 cat 查看，重置本章可重新编写。')
  if (operator !== (written ? '>>' : '>')) {
    throw new Error(written ? '请用 >> 追加，> 会覆盖前面已写好的内容。' : '第一行请用 > 写入文件。')
  }
  if (source.trim().replace(/\s+/g, ' ') !== lines[written]) {
    throw new Error('这行与当前步骤不符，请核对指令和参数。文件未改动。')
  }
  return { cmd: 'echo', cwd, text: '', path: target, written: written + 1 }
}

export function runRelease(cmd, args, lab, resolve) {
  if (cmd === 'echo') {
    if (!lab.writing || args.length !== 1 || args[0] !== '$?') throw new Error('本练习用 echo $? 查看上条命令的退出状态。')
    return { text: String(lab.previous?.code ?? 0), lastCheck: lab.previous?.checked }
  }
  if (cmd === 'readlink') {
    if (args.length !== 1 || resolve(args[0]) !== current) throw new Error('请用 readlink current 查看版本链接。')
    return { path: current, text: 'releases/' + lab.version }
  }
  if (!lab.writing && !lab.publishing) throw new Error('请在 Shell 脚本或自动部署章节运行课程脚本。')
  if (args.length !== 2) throw new Error('用法示例  bash check.sh releases/v2')
  const path = resolve(args[0])
  if (path !== checkScript && path !== deployScript) throw new Error('只支持练习中的 check.sh 和 deploy.sh。')
  if (lab.written !== checks.length) throw new Error('请先写完 check.sh 的三行检查逻辑。')
  const deploy = path === deployScript
  if (deploy && (!lab.publishing || resolve('.') !== workspace)) {
    throw new Error('请在自动部署章节的 ' + workspace + ' 目录运行发布脚本。')
  }
  const target = resolve(args[1])
  const release = target.slice(workspace.length + 1)
  if (!target.startsWith(workspace + '/') || !/^releases\/(broken|v1|v2)$/.test(release) ||
      (deploy && args[1] !== release)) {
    throw new Error('可用版本为 releases/broken、releases/v1 和 releases/v2。')
  }
  const valid = ['index.html', 'assets/app.js'].every(file => files[target + '/' + file]?.length > 0)
  const result = { path, checked: release, exitCode: valid ? 0 : 1 }
  if (!deploy || !valid) return result
  const version = release.split('/')[1]
  if (lab.next !== 'switch-' + version) throw new Error('当前步骤不允许切换到这个版本，线上入口未改变。')
  return { ...result, version, text: 'current -> ' + release }
}

export function releaseHeaders(uri, version) {
  const file = uri.startsWith('/assets/') ? uri : '/index.html'
  const found = Object.hasOwn(files, workspace + '/releases/' + version + file)
  const status = found ? 200 : 404
  const type = found && file.endsWith('.js') ? 'application/javascript' : 'text/html'
  return { uri, status, version, text: 'HTTP/1.1 ' + (found ? '200 OK' : '404 Not Found') +
    '\nServer: nginx\nX-Release: ' + version + '\nContent-Type: ' + type }
}
