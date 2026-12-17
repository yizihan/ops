import { createHint, extractHint, fullBackup, listHint, orderFile, partialBackup, recovery, shaHint } from './archive.js'

const script = '/assets/orders.js'
const restore = recovery + '/restore'
const archivePath = recovery + '/' + fullBackup

function read(title, file, goal, marker, note, cwd = recovery) {
  return {
    title, goal, note, example: 'cat ' + file,
    hint: 'cat 来自 concatenate（连接并输出）。本步读取当前目录下的 ' + file + '。',
    check: r => r.cmd === 'cat' && r.path === cwd + '/' + file && r.pipeline?.length === 1 && r.text.includes(marker)
  }
}

const manifest = () => read('核对可信清单', 'SHA256SUMS',
  '用 cat 阅读发布系统单独保存的 v2 校验清单，找出订单页需要的脚本。',
  orderFile, '每行给出一个摘要和相对路径。清单包含版本标记、入口 HTML、主脚本和按需加载的订单脚本。')

function verify(title, cwd, error, note) {
  const isolated = cwd === restore
  const file = isolated ? '../SHA256SUMS' : 'SHA256SUMS'
  return {
    title, note, example: 'sha256sum -c ' + file,
    goal: '在 ' + cwd + ' 下用 sha256sum 按 ' + file + ' 逐项校验 dist，检查每一行的结果。',
    hint: shaHint + '清单里的 dist 路径从执行命令的目录开始解析。' +
      (isolated ? '清单位于上一级，文件名要加 ../。' : '注意区分 FAILED 和 FAILED open or read。'),
    check: r => r.cmd === 'sha256sum' && r.cwd === cwd && r.path === recovery + '/SHA256SUMS' &&
      (error ? r.exitCode === 1 && r.failed?.length === 1 && r.text.endsWith(orderFile + ': ' + error)
        : r.exitCode === 0 && r.failed?.length === 0)
  }
}

function inspect(title, file, note) {
  const complete = file === fullBackup
  return {
    title, note, goal: '用 tar 列出 ' + file + ' 的全部成员，核对顶层目录与订单脚本。',
    example: 'tar -tzf ' + file, hint: listHint + '留意 dist/assets/ 下面的文件名。',
    check: r => r.cmd === 'tar' && r.action === 'list' && r.path === recovery + '/' + file &&
      r.text.includes('dist/assets/app.js') && r.text.includes(orderFile) === complete
  }
}

function empty(dir) {
  return {
    title: '检查' + (dir === 'restore' ? '隔离目录' : '备份目录'),
    goal: '用 ls 长格式列出 ' + dir + '，包括隐藏项，确认目录为空。',
    hint: 'ls 取自 list（列出）。-l 是 long（长格式），-a 是 all（包括隐藏项）。空目录只显示 . 和 .. 两项。',
    example: 'ls -la ' + dir,
    check: r => r.cmd === 'ls' && r.path === recovery + '/' + dir && r.options.includes('l') &&
      r.options.includes('a') && r.text.split('\n').length === 2,
    note: dir === 'restore' ? '目录中没有遗留文件，解包后缺失的成员不会被上次演练的旧副本掩盖。'
      : '目标目录没有同名包。把归档放在 dist 之外，可以避免把备份本身一起打包。'
  }
}

function choose(title, goal, hint, choices, correct, note, action = 'answer') {
  return { title, goal, hint, choices, correct, note, action, check: r => r.choice === correct }
}

const extract = () => ({
  title: '解包到隔离目录',
  goal: '用 tar 将 09:00 的备份提取到 restore，保留包内的 dist 层级。',
  hint: extractHint + '本题 restore 已存在。归档中自带 dist，目标写 restore 即可。',
  example: 'tar -xzf ' + fullBackup + ' -C restore', action: 'extract',
  check: r => r.cmd === 'tar' && r.action === 'extract' && r.path === archivePath && r.dest === restore,
  note: '文件已放入 restore/dist。-C 只影响 tar，本次终端的工作目录仍是 ' + recovery + '。'
})

const enter = () => ({
  title: '切换校验位置', goal: '用 cd 进入 restore，让清单中的 dist 路径指向刚刚解出的副本。',
  hint: 'cd 是 change directory（切换目录）。本步进入 restore 这一层，下一步的文件路径会从这里开始。',
  example: 'cd restore', check: r => r.cmd === 'cd' && r.cwd === restore,
  note: '现在 dist 指向隔离副本，../dist 仍是原目录。可以随时用 pwd 确认当前目录。'
})

const verifyCopy = () => verify('逐项校验恢复副本', restore, null,
  '隔离副本中四个文件均与可信清单一致。还需从预览入口请求订单脚本，确认站点使用了这份副本。')

function visit(title, site, uri, status, note) {
  const url = 'http://' + site + '.test' + uri
  return {
    title, note, goal: '用 curl 请求 ' + url + ' 的响应头，检查状态码和内容类型。',
    hint: 'curl 可记作 Client for URLs。大写 -I 对应 --head，发出 HTTP HEAD 请求。用 X-Site 区分正式与隔离入口。',
    example: 'curl -I ' + url,
    check: r => r.cmd === 'curl' && r.site === site && r.uri === uri && r.status === status &&
      (status === 404 || (r.restored && r.type === (uri === script ? 'application/javascript' : 'text/html') &&
        r.text.includes('X-Release: v2')))
  }
}

const preview = () => visit('验证隔离站的订单脚本', 'restore', script, 200,
  '隔离站返回 200、application/javascript 和 v2。只看状态码可能漏掉把脚本请求回退到 HTML 的配置错误。')

const lessons = [
  {
    id: 'checksum', name: '发布校验', icon: 'tasks', minutes: 20,
    title: '文件名和版本都对，订单页却白屏',
    intro: '商城 v2 刚同步到发布机，订单脚本仍然存在，浏览器却报语法错误。构建系统另存了可信的 SHA256SUMS。用它判断传输后的文件是否完整。',
    tasks: [
      read('确认收到的版本', 'dist/.release', '用 cat 查看 dist 内的隐藏版本标记 .release。', 'v2',
        '版本标记是 v2。单个标记无法证明同目录下的脚本都传输完整。'),
      manifest(),
      {
        title: '单独计算订单脚本摘要',
        goal: '用 sha256sum 计算 dist/assets/orders.js 的摘要，对照清单中的同一路径。',
        hint: shaHint + '单独计算时直接给出文件名，不加 -c。',
        example: 'sha256sum ' + orderFile,
        check: r => r.cmd === 'sha256sum' && r.path === recovery + '/' + orderFile && r.hash?.startsWith('ea375212'),
        note: '当前摘要以 ea375212 开头，清单对应值以 67fda75e 开头。前缀已经不同，下一步用工具自动比对全部摘要。'
      },
      verify('定位不一致的文件', recovery, 'FAILED',
        '只有 orders.js 校验失败。程序读到了文件，但内容与清单不符。先查看脚本末尾，再决定怎么处理。'),
      read('查看异常脚本', orderFile, '本例脚本很短，用 cat 查看订单脚本的最后几个字符。', '"ord',
        '字符串中途断开。发布系统确认本次同步中断，原始构建产物仍然可用。'),
      choose('选择修复来源', '如何处理这次同步中断，同时保留原有的验收依据？', '清单由构建系统独立留存，代表预期内容。',
        ['把本地摘要写回原清单', '从同一份已核验的 v2 构建产物重新同步订单脚本', '只把版本标记改成 v2'], 1,
        '已回放订单脚本的重新同步，原校验清单保持不变。', 'repair'),
      verify('按原清单复测', recovery, null, '四项全部通过。还应在浏览器打开订单页，检查脚本执行和订单数据加载情况。')
    ],
    question: '只为刚收到的文件生成一份清单，再立即用这份清单校验，能发现传输途中已有的截断吗？',
    answers: ['能，只要文件名相同', '能，摘要足够长就可以', '不能，需要与传输前独立保留的可信摘要比较'], correct: 2,
    explain: '摘要反映输入的内容。若输入早已损坏，新清单也会记录损坏后的摘要。'
  },
  {
    id: 'backup', name: '归档备份', icon: 'box', minutes: 25,
    title: '发布前，给稳定版本留一份备份',
    intro: '09:00，商城 v2 运行正常。为下一次变更准备回退包，要求包含隐藏版本标记和按需加载的订单脚本，归档路径从 dist 开始。',
    tasks: [
      {
        title: '盘点构建目录', goal: '用 ls 长格式查看 dist，包含隐藏文件，确认版本标记和资源子目录。',
        hint: 'ls 是 list（列出），-l 是 long（长格式），-a 是 all（含隐藏项）。',
        example: 'ls -la dist',
        check: r => r.cmd === 'ls' && r.path === recovery + '/dist' && r.options.includes('l') &&
          r.text.includes('.release') && r.text.includes('assets'),
        note: '普通 ls 看不到 .release。直接归档 dist 目录可以把这个隐藏文件一起打包。'
      },
      read('找出按需加载的资源', 'dist/assets/app.js', '用 cat 阅读主脚本，找出打开订单页才加载的模块。', 'import("./orders.js")',
        '主脚本会在需要时导入同级的 orders.js。备份时不能只保留首页引用的主文件。'),
      verify('先验收备份源', recovery, null, '备份源与 v2 清单一致。演练期间这份发布目录保持只读。'),
      empty('backups'),
      {
        title: '创建压缩归档', goal: '用 tar 将 dist 整个目录打包为 ' + fullBackup + '，使用 gzip 压缩。',
        hint: createHint + '从当前目录出发，直接写 dist，保留相对路径。',
        example: 'tar -czf ' + fullBackup + ' dist', action: 'archive',
        check: r => r.cmd === 'tar' && r.action === 'archive' && r.path === archivePath,
        note: '本次模拟打包已完成。命令默认没有逐项输出，接下来检查归档文件和包内成员。'
      },
      {
        title: '确认归档落点', goal: '用 ls 列出 backups 目录，确认新文件名。',
        hint: 'ls 是 list（列出）。检查备份目录本身，再查看压缩包内部。',
        example: 'ls backups', check: r => r.cmd === 'ls' && r.path === recovery + '/backups' && r.text.includes('portal-0900.tar.gz'),
        note: '目录里能看到归档文件。还需要确认归档内包含正确的目录层级和资源。'
      },
      inspect('检查归档结构', fullBackup, '成员从 dist/ 开始，包含隐藏版本标记和两份脚本。列目录不会在磁盘上展开这些文件。'),
      {
        title: '筛出订单页依赖', goal: '将 tar 的成员列表通过管道传给 grep，单独找出 orders.js。',
        hint: listHint + '管道 | 把列表交给 grep（global / regular expression / print），本练习按普通文本匹配。',
        example: 'tar -tzf ' + fullBackup + ' | grep orders.js',
        check: r => r.cmd === 'grep' && r.path === archivePath && r.pipeline?.join('|') === 'tar -t|grep' &&
          r.pattern?.includes('orders.js') && r.text === orderFile,
        note: '找到了 dist/assets/orders.js。列出文件名可以发现漏打包，内容完整性还需解包后逐项核对。'
      }
    ],
    question: '如何确认这份归档确实能用于恢复？',
    answers: ['隔离解包，按可信清单逐项校验，再试访问关键资源', '只看压缩包文件名', '只确认归档命令没有打印错误'], correct: 0,
    explain: '创建、查看目录和恢复演练提供不同证据。实际备份还需独立保存副本，避免随源目录一起丢失。'
  },
  {
    id: 'restore', name: '隔离恢复', icon: 'folder', minutes: 25,
    title: '怎样验证备份，又不覆盖故障现场',
    intro: '订单脚本被误删。09:00 的备份和可信清单仍在。隔离站 restore.test 指向 restore/dist，正式站 portal.test 仍使用原目录。本次演练只验证恢复能力。',
    tasks: [
      verify('记录原目录缺失项', recovery, 'FAILED open or read',
        '清单中的 orders.js 无法打开或读取。本例已确认误删，保留原目录用于后续复盘。'),
      inspect('确认包内路径', fullBackup, '归档自带 dist/ 前缀，解到 restore 就会得到 restore/dist。'),
      empty('restore'),
      extract(),
      enter(),
      read('核对恢复版本', 'dist/.release', '用 cat 读取刚解出的 dist/.release。', 'v2',
        '版本标记是 v2。接下来核对同目录树中的具体文件。', restore),
      verifyCopy(),
      preview(),
      visit('确认正式站未改变', 'portal', script, 404, '正式站仍返回 404，说明隔离恢复没有改动原入口。本章目标是验证备份，尚未切换流量。')
    ],
    question: '为什么从 restore 执行 sha256sum -c ../SHA256SUMS？',
    answers: ['校验器固定从清单所在目录查文件', '清单在上一级，清单内的 dist 路径要从当前隔离目录解析', '这样会自动修复原目录'], correct: 1,
    explain: '清单文件的位置和清单内相对路径的起点可以不同。执行目录选错，可能一直在校验原始故障目录。'
  },
  {
    id: 'recovery', name: '恢复实战', icon: 'activity', minutes: 30, evidence: 4,
    title: '两份备份，哪份能救回订单页',
    intro: '09:40，订单页白屏。09:00 和 09:30 各留有一份 v2 归档。自由收集四项证据，选出候选包，在空的 restore 目录验收后恢复正式入口。',
    tasks: [
      visit('复现正式站订单脚本故障', 'portal', script, 404, '正式入口上的订单脚本返回 404，记录这条路径供切换后复测。'),
      manifest(),
      inspect('检查 09:30 归档', partialBackup, '这份较新的归档有主脚本，但没有订单脚本。'),
      inspect('检查 09:00 归档', fullBackup, '这份归档列出了订单脚本。文件内容仍需校验。'),
      choose('选择恢复候选', '根据正式站的失败路径和可信清单，哪份归档值得优先演练？', '比较两份归档中是否存在同一路径。',
        ['选择 09:30，因为它更新', '拼接两份压缩包', '选择 09:00，它包含清单要求的全部路径'], 2,
        '选择 09:00 作为候选，先在隔离目录恢复，暂时保留正式入口。'),
      extract(),
      enter(),
      verifyCopy(),
      preview(),
      choose('执行获批的切换', '发布负责人批准将已验收的整份副本接入正式站，并要求保留故障现场。如何执行？', '核对版本、完整性与预览结果，保留可回退的原目录。',
        ['把正式入口切换到已验证的 restore/dist，保留原目录', '仅把恢复目录里的 HTML 复制回原目录', '用 09:30 的归档覆盖原目录'], 0,
        '已模拟切换正式站的静态资源目录，保留原目录。回到用户访问的域名验收。', 'repair'),
      visit('复测原始失败路径', 'portal', script, 200, '同一 URL 已返回 v2 的 JavaScript。再确认订单深链能返回页面入口。'),
      visit('核对订单深链', 'portal', '/orders/42', 200, '订单深链返回 v2 的 HTML，订单脚本也能取到。实际交付还要在浏览器验证脚本执行和业务数据。')
    ],
    question: '复盘这次恢复，为什么不能只保留最新一份备份？',
    answers: ['旧包的压缩率总是更高', '误删可能已经进入新备份，需要保留多个恢复点并定期演练', '只要备份名称不同，内容就一定不同'], correct: 1,
    explain: '恢复点的时间和完整性都很重要。记录选包依据、校验结果、切换时间以及原始故障路径的复测结果。'
  }
]

export const recoveryLessons = lessons.map(lesson => ({ ...lesson, start: recovery, archive: true }))
