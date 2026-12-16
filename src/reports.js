import { files, logs } from './files.js'

const before = 'performance.log'
const after = 'after.log'
const format = 'format.txt'
const source = name => logs + '/' + name
const awk = 'awk 得名于三位作者 Aho、Weinberger、Kernighan。'
const count = 'uniq 来自 unique（唯一），-c 是 count（计数），只合并相邻的相同行。'
const descending = 'sort 的 -n 是 numeric（按数值），-r 是 reverse（反向），合写 -nr 表示按数值降序。'
const head = 'head 取开头几行，-n 是 number（行数）。'
const status = "awk '{print $4}' performance.log"
const missing = "awk '$4 == 404 {print $3}' performance.log"
const slow = "awk '$5 >= 1 {print $5, $3, $6}' performance.log"
const orders = "awk '$3 == \"/api/orders\" {print $5, $6, $7}' "
const rank = ' | sort | uniq -c | sort -nr'
const slowRows = ['3.200 /assets/banner.webp -', '1.000 /api/orders 0.980',
  '10.500 /api/orders 10.480', '2.400 /api/orders 2.380']
const rankedRows = [slowRows[2], slowRows[0], slowRows[3], slowRows[1]]

// 管道和直接读文件两种写法都按实际数据来源判题。
function report(file, stages, expected) {
  const output = Array.isArray(expected) ? expected.join('\n') : expected
  return r => {
    if (r.path !== source(file) || !r.pipeline) return false
    const steps = r.pipeline.filter(cmd => cmd !== 'cat').map(cmd => cmd === 'sort -n' ? 'sort' : cmd)
    return steps.join('|') === stages && r.text.split('\n').map(line => line.trimStart()).join('\n') === output
  }
}

const readFormat = {
  title: '确认日志字段',
  goal: '用 cat 阅读 format.txt，找出路径、状态码、总耗时和上游耗时各在第几列。',
  hint: 'cat 来自 concatenate（连接）。每个站点可以自定义日志格式，先看字段说明，再决定取哪一列。',
  example: 'cat format.txt',
  check: r => r.cmd === 'cat' && r.path === source(format) && r.text.includes('$upstream_response_time'),
  note: '本题按空白分列。第 3 列是路径，第 4 列是状态码，第 5、6 列分别记录总耗时和上游响应耗时，单位都是秒。'
}

export const logLessons = [
  {
    id: 'stats', name: '日志统计', icon: 'stats', minutes: 25, start: logs,
    title: '哪条路径最常报 404',
    intro: '商城发布后出现一批请求错误。先统计各种状态码的次数，再只看 404，找出最值得优先排查的资源。',
    tasks: [
      readFormat,
      {
        title: '抽看三条请求',
        goal: '用 head 读取 performance.log 的前 3 行，按字段说明找到第一条 404 的路径。',
        hint: head + '文件名放在行数之后。对照第二行的第 3、4 列。',
        example: 'head -n 3 performance.log',
        check: report(before, 'head', files[source(before)].split('\n').slice(0, 3)),
        note: '第二条记录显示 /assets/old.js 返回 404。抽样能找到线索，接下来统计整份日志。'
      },
      {
        title: '统计样本总量',
        goal: '用 wc 统计 performance.log 的总行数，作为之后核对分类计数的依据。',
        hint: 'wc 是 word count（字词计数），-l 是 lines（行数），这里是小写字母 l。每行代表一次请求。',
        example: 'wc -l performance.log',
        check: r => r.cmd === 'wc' && r.path === source(before) && r.pipeline.every(cmd => ['cat', 'wc'].includes(cmd)) && /^16(?: |$)/.test(r.text),
        note: '共有 16 条请求。后面各状态码次数之和也应该是 16。'
      },
      {
        title: '逐行取出状态码',
        goal: '用 awk 从 performance.log 中只打印第 4 列，保留每条请求原有的顺序。',
        hint: awk + '把程序放进单引号。print 表示输出，$4 是第 4 列，列号从 1 开始。',
        example: status,
        check: report(before, 'awk', files[source(before)].split('\n').map(line => line.split(' ')[3])),
        note: '状态码分散在各行，同一个值会反复出现。下一步先把相同值排在一起。'
      },
      {
        title: '把相同状态码排在一起',
        goal: '用管道把 awk 输出的第 4 列交给 sort，按升序保留所有状态码。',
        hint: awk + '| 是 pipe（管道），把左边的输出当作右边的输入。sort 默认按文本升序排列，三位状态码可以直接排序。',
        example: status + ' | sort',
        check: report(before, 'awk|sort', files[source(before)].split('\n').map(line => line.split(' ')[3]).sort()),
        note: '现在所有 200 相邻，之后是 404 和 502。注意排序本身不会减少行数。'
      },
      {
        title: '合并相邻项并计数',
        goal: '取出状态码、排序，再用 uniq 统计每个状态码出现的次数。',
        hint: awk + '先用 sort 排序。' + count,
        example: status + ' | sort | uniq -c',
        check: report(before, 'awk|sort|uniq -c', ['11 200', '4 404', '1 502']),
        note: '11 次成功、4 次 404、1 次 502，合计 16。可以去掉 sort 再试一次，观察同一状态码为什么会分成多组。'
      },
      {
        title: '按请求次数降序排列',
        goal: '在计数管道末尾再加一次 sort，按第一列的次数从大到小列出结果。',
        hint: awk + count + descending,
        example: status + rank,
        check: report(before, 'awk|sort|uniq -c|sort -nr', ['11 200', '4 404', '1 502']),
        note: '这份样本的两种排序碰巧相同。第一次 sort 为分组做准备，第二次按统计结果排名。下一步单独分析 404。'
      },
      {
        title: '只提取失败资源的路径',
        goal: '用 awk 筛选第 4 列等于 404 的记录，逐行打印第 3 列的路径。',
        hint: awk + '把 $4 == 404 放在花括号之前，两个等号表示相等。花括号里用 print $3 选择路径。',
        example: missing,
        check: report(before, 'awk', ['/assets/old.js', '/assets/old.js', '/favicon.ico', '/assets/old.js']),
        note: '4 条失败请求中有两种路径。只在状态码列判断可以避免把路径中包含 404 的正常请求算进去。'
      },
      {
        title: '找出最常报错的资源',
        goal: '把 404 路径排序、合并计数，再按次数从高到低列出，确定优先排查的文件。',
        hint: awk + '用 $4 == 404 筛选，print $3 输出路径。' + count + descending,
        example: missing + rank,
        check: report(before, 'awk|sort|uniq -c|sort -nr', ['3 /assets/old.js', '1 /favicon.ico']),
        note: '/assets/old.js 占本批 404 的 3/4。先检查入口页面或旧缓存是否仍引用这个脚本，单靠出现次数还不能确定原因。'
      }
    ],
    question: '直接把未排序的状态码交给 uniq -c，为什么同一个 404 会出现多行？',
    answers: ['它默认忽略三个字符以上的值', '它会按小时自动分组', '它只合并相邻且相同的行'],
    correct: 2,
    explain: '先选择要统计的字段，再排序、合并并计数。统计前先确定范围，区分全部请求、失败请求和具体资源。'
  },
  {
    id: 'latency', name: '慢请求', icon: 'timing', minutes: 25, start: logs,
    title: '订单页慢在哪里',
    intro: '用户反馈订单页打开很慢，但接口返回 200。把总耗时至少 1 秒的请求找出来，区分图片传输和接口等待，再对照优化后的日志。',
    tasks: [
      { ...readFormat, goal: '用 cat 读 format.txt，确认两列耗时的单位和可以关联应用日志的字段。',
        note: '第 5 列是总耗时，第 6 列是上游响应耗时。短横线表示没有上游计时。第 7 列的请求编号可以用来查应用日志。' },
      {
        title: '筛出至少一秒的请求',
        goal: '用 awk 筛选 performance.log 中总耗时大于或等于 1 秒的请求，按总耗时、路径、上游耗时的顺序输出。',
        hint: awk + '$5 >= 1 包含恰好 1 秒的记录。用 print $5, $3, $6 调整输出顺序，整个程序放在单引号中。',
        example: slow,
        check: report(before, 'awk', slowRows),
        note: '有 4 条请求达到阈值，其中包括一条 1.000 秒的订单请求。把耗时放在行首，方便下一步按数值排序。'
      },
      {
        title: '按总耗时降序排列',
        goal: '保留至少 1 秒的筛选条件和三列输出，用 sort 把最慢的请求排在第一行。',
        hint: awk + '仍按 $5, $3, $6 输出。' + descending + '按文本比较时，3.200 会排在 10.500 前面。',
        example: slow + ' | sort -nr',
        check: report(before, 'awk|sort -nr', rankedRows),
        note: '最慢的请求用了 10.500 秒，其中上游响应耗时 10.480 秒。另一条 3.200 秒的图片请求没有上游计时。'
      },
      {
        title: '查看最慢的三条',
        goal: '用 head 从上一条降序管道里只取前 3 行，对照图片与接口的上游耗时。',
        hint: awk + descending + head + '把 head 放在管道末尾，避免先截断原始日志。',
        example: slow + ' | sort -nr | head -n 3',
        check: report(before, 'awk|sort -nr|head', rankedRows.slice(0, 3)),
        note: '两条订单请求的耗时大多在等待上游。图片没有上游计时，还需要结合文件大小和网络情况继续排查。'
      },
      {
        title: '统计反复变慢的路径',
        goal: '从完整的 performance.log 筛出总耗时至少 1 秒的请求，只打印路径，再统计次数并降序排列。',
        hint: awk + '用 $5 >= 1 筛选，print $3 输出路径。' + count + descending,
        example: "awk '$5 >= 1 {print $3}' performance.log" + rank,
        check: report(before, 'awk|sort|uniq -c|sort -nr', ['3 /api/orders', '1 /assets/banner.webp']),
        note: '/api/orders 出现了 3 次，既有单次很慢的请求，也有重复出现的慢请求。下一步把该接口的正常请求也纳入对照。'
      },
      {
        title: '找出订单请求编号',
        goal: '筛出路径等于 /api/orders 的所有请求，按总耗时、上游耗时、请求编号输出，再按总耗时降序排列。',
        hint: awk + '在单引号内用 $3 == "/api/orders" 精确匹配，再用 print $5, $6, $7 输出三列。' + descending,
        example: orders + before + ' | sort -nr',
        check: report(before, 'awk|sort -nr', ['10.500 10.480 req-08', '2.400 2.380 req-12', '1.000 0.980 req-07',
          '0.380 0.360 req-15', '0.270 0.250 req-03']),
        note: '5 条订单请求中有 3 条达到慢请求阈值。最慢的一条编号是 req-08，接下来用它查询应用日志。'
      },
      {
        title: '关联应用查询耗时',
        goal: '用 grep 在 orders.log 里查找 req-08，查看同一次请求的 query_ms。',
        hint: 'grep 源自 global / regular expression / print（搜索并打印匹配行）。req 表示 request（请求），ms 是 milliseconds（毫秒）。',
        example: 'grep req-08 orders.log',
        check: report('orders.log', 'grep', '10:00:08 req-08 orders list query_ms=10400'),
        note: '查询耗时 10400 毫秒，约 10.4 秒，与上游的 10.480 秒接近。可以优先分析订单查询，仍需进一步证据才能确定具体原因。'
      },
      {
        title: '对照优化后的订单样本',
        goal: '换用 after.log，按相同口径筛选全部订单请求，输出总耗时、上游耗时、请求编号，并按总耗时降序排列。',
        hint: awk + '沿用 $3 == "/api/orders" 和 print $5, $6, $7，只更换日志文件。' + descending,
        example: orders + after + ' | sort -nr',
        check: report(after, 'awk|sort -nr', ['0.380 0.360 new-15', '0.320 0.300 new-12', '0.320 0.300 new-08',
          '0.320 0.300 new-07', '0.270 0.250 new-03']),
        note: '对照样本同样有 5 条订单请求，最慢一条是 0.380 秒。样本中的慢订单已经消失，再检查其他路径。'
      },
      {
        title: '检查剩余慢请求',
        goal: '对 after.log 重做最初的筛选，列出总耗时至少 1 秒的请求，输出总耗时、路径、上游耗时。',
        hint: awk + '不再限制订单路径。使用 $5 >= 1 和 print $5, $3, $6，留意上游耗时列的短横线。',
        example: "awk '$5 >= 1 {print $5, $3, $6}' after.log",
        check: report(after, 'awk', '3.200 /assets/banner.webp -'),
        note: '这批样本仍有一张 3.200 秒的图片。订单接口改善之后，前端仍可以继续检查图片体积、缓存和传输耗时。'
      }
    ],
    question: '优化后的样本里，5 条订单请求都低于 1 秒，图片仍需 3.2 秒。现在能得出什么结论？',
    answers: ['本批订单请求已改善，图片还需单独排查', '所有用户都能在 1 秒内打开页面', '图片一定是数据库查询拖慢的'],
    correct: 0,
    explain: '用相同口径比较两个时间段，区分请求总耗时和上游响应时间。少量样本能指导下一步排查，页面的实际体验还需要浏览器侧数据。'
  }
]
