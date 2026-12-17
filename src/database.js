import { change, choice, file, lesson, step, view } from './practice.js'

const mysql = 'mysql 是 MySQL 命令行客户端，-e 是 execute（执行一条语句），用引号把 SQL 作为一个参数传入。'
function sql(query, hint, output, db = 'shop', options) {
  return view("mysql " + db + " -e '" + query + "'", mysql + hint, output, options)
}
const target = 'mysql -h 127.0.0.1 -P 3306 shop'
const tcp = mysql + '-h 是 host（主机），大写 -P 是 port（端口）。本题使用 IPv4 回环地址连接 TCP。'
const ping = view("mysql -h localhost -P 3306 shop -e 'SELECT 1'", mysql + '-h 选择主机，-P 指定 TCP 端口。本题使用 Linux 上的 MySQL 客户端默认协议选择。',
  { text: "ERROR 2002 (HY000): Can't connect to local MySQL server through socket '/tmp/mysql.sock'", exitCode: 1 })
const tcpQuery = view(target + " -e 'SELECT 1'", tcp, '1\n1')
const endpoint = file('app.log', change('orders-api: connect /tmp/mysql.sock failed\nGET /orders 503',
  'orders-api: connect /tmp/mysql.sock failed\nGET /orders 503\norders-api: TCP 127.0.0.1:3306 database=shop connected\nGET /orders 200'))
const list = 'SELECT id FROM orders WHERE user_id = 42 ORDER BY created_at DESC LIMIT 10'
const explain = 'EXPLAIN 查看执行计划。type 为访问类型，key 为选中索引，rows 为估算检查行数。'
const scan = 'table   type  key   rows   Extra\norders  ALL   NULL  80000  Using where; Using filesort'
const indexed = 'table   type  key               rows  Extra\norders  ref   idx_user_created  24    Using index'
const slow = 'Time: 10:10:01\nQuery_time: 1.420  Rows_sent: 10  Rows_examined: 80000\n' + list + ';'
const indexList = 'Table   Key_name  Seq_in_index  Column_name\norders  PRIMARY   1             id'
const indexes = sql('SHOW INDEX FROM orders', 'SHOW INDEX 列出索引，Seq_in_index 表示列在索引中的顺序。',
  change(indexList, indexList + '\norders  idx_user_created  1  user_id\norders  idx_user_created  2  created_at'))
const plan = sql('EXPLAIN ' + list, explain, change(scan, indexed))
const metrics = 'SELECT COUNT(*), MAX(id), SUM(total_cents) FROM orders'
const metricsHint = 'COUNT 统计行数，MAX 取最大值，SUM 求和，本表金额单位为分。'
const expected = 'COUNT(*)  MAX(id)  SUM(total_cents)\n3         103      7800'
const original = sql(metrics, metricsHint, expected)
const copy = sql(metrics, metricsHint, change({ text: "ERROR 1146: Table 'shop_restore.orders' doesn't exist", exitCode: 1 }, expected, 'import'), 'shop_restore')
const dump = 'CREATE TABLE orders (id INT PRIMARY KEY, total_cents INT) ENGINE=InnoDB;\nINSERT INTO orders VALUES (101,1200),(102,2500),(103,4100);'
const restoreTables = sql('SHOW TABLES', 'SHOW TABLES 列出目标库中的表。', change('Empty set', 'Tables_in_shop_restore\norders', 'import'), 'shop_restore')

export const databaseLessons = [
  lesson({
    id: 'mysql', name: '数据库连接', icon: 'server', minutes: 25,
    title: '端口有监听，为什么客户端还报连接失败',
    intro: '练习机运行 MySQL 8.4，客户端已有实验账户授权。应用误用了不存在的本地套接字。对照两种访问方式，再核实真正连接的库。',
    tasks: [
      step(endpoint, '读取应用错误', '用 cat 阅读 app.log，记录失败的连接路径。', '503', '应用尝试连接 /tmp/mysql.sock，先核对服务监听协议。'),
      step(view('ss -ltnp', 'ss 是 socket statistics。-l 是 listening，-t 选 TCP，-n 是 numeric，-p 是 processes。',
        'LISTEN 0 151 127.0.0.1:3306 0.0.0.0:* users:(("mysqld",pid=711,fd=17))', { aliases: ['ss -ntlp', 'ss -nt -lp'] }),
        '检查 TCP 监听', '用 ss 列出监听中的 TCP 数字端口和进程。', '127.0.0.1:3306', 'mysqld 在回环地址监听 3306，仍需确认客户端使用了哪个协议。'),
      step(ping, '复现本地连接', '使用 mysql，主机 localhost、端口 3306、库 shop，执行 SELECT 1。', 'ERROR 2002', '在本题的默认协议设置下，localhost 选择 Unix 套接字，即使写了端口也没有改走 TCP。'),
      step(tcpQuery, '对照回环 TCP', '只把主机改成 127.0.0.1，其他参数不变。', '1\n1', '该路径可建立连接并执行查询。继续检查目标库。'),
      step(view(target + " -e 'SELECT DATABASE(), @@port'", tcp + 'DATABASE() 返回当前数据库，@@port 返回服务器端口。',
        'DATABASE()  @@port\nshop        3306'), '检查实际数据库', '沿回环 TCP 连接 shop，查询 SELECT DATABASE(), @@port。', 'shop        3306', '数据库和端口均符合应用预期。'),
      choice('对齐应用连接方式', '变更单允许更新应用连接配置并重新加载，要求保持数据库仅本机可达。', '参考验证成功的协议与端点。',
        ['让数据库监听所有网卡', '应用使用已验证的 127.0.0.1:3306 TCP 连接并重新加载', '仅增大套接字连接超时'], 1, '已模拟应用配置更新和重新连接。'),
      step(endpoint, '复查应用侧', '再次读取 app.log，对照新连接和订单请求结果。', ['database=shop connected', 'GET /orders 200'], '应用已连接 shop，新请求返回成功。原始套接字错误保留在历史记录中。')
    ],
    question: '为什么只看到 3306 在监听，仍无法保证应用能连接？',
    answers: ['应用还要使用正确的端点、协议和授权身份', '所有本地客户端都强制使用 TCP', '只要服务存在就可读任意库'], correct: 0,
    explain: '区分服务监听、客户端协议、登录授权和业务查询，沿实际访问路径逐项核实。',
    summary: ['用应用日志找到失败的套接字路径，再用 ss 核对回环 TCP 监听。', '本例 Linux 客户端默认用 localhost 走本地套接字。用 127.0.0.1 进行 TCP 对照。', '验证库名与端口，再更新应用连接配置并复查新请求。']
  }),
  lesson({
    id: 'slowquery', name: '慢查询', icon: 'clock', minutes: 25,
    title: '只取十个订单，时间花在哪里',
    intro: '商城订单列表约需 1.5 秒，数据库已启用慢日志。教学记录已简化，统一使用 UTC。用时间和 SQL 对照应用记录，定位主要耗时。',
    tasks: [
      step(file('orders.log', '10:10:01 req-88 GET /orders user_id=42 total_ms=1500 db_ms=1420 rows=10\n10:10:04 req-89 GET /health total_ms=12'),
        '找出慢请求', '用 cat 查看 orders.log，记录请求编号、数据库时间与筛选条件。', 'req-88', '请求共 1500 毫秒，其中数据库调用耗时 1420 毫秒。'),
      step(sql('SELECT @@slow_query_log, @@long_query_time', '@@ 读取服务器变量。long_query_time 的单位是秒。',
        '@@slow_query_log  @@long_query_time\n1                 1.000000'),
        '核对日志开关与阈值', '在 shop 查询 SELECT @@slow_query_log, @@long_query_time。', '1.000000', '本例慢日志已开启，应用会话也采用 1 秒阈值。'),
      step(file('slow.log', slow), '匹配数据库记录', '用 cat 读取 slow.log，核对时间、用户条件、返回与检查行数。', 'Rows_examined: 80000', '1.420 秒与应用样本吻合。返回 10 行，实际检查了 80000 行。'),
      step(sql('EXPLAIN ' + list, explain, scan), '检查这条查询的计划', '在 shop 用 EXPLAIN 查看 slow.log 中查询的计划，保留筛选、排序和条数限制。', ['ALL', 'NULL', '80000'], '当前为全表扫描，未选中索引，额外排序。计划中的估算要与真实记录区分。'),
      choice('确定下一步', '现有证据最支持先验证哪个方向？', '把 WHERE、ORDER BY 和 LIMIT 连起来看。',
        ['提高日志阈值', '只计算响应体大小', '检查能否用索引同时支持筛选和排序'], 2, '先核对已有索引，避免重复创建。', 'answer'),
      step(sql('SHOW INDEX FROM orders', indexes.hint.slice(mysql.length), indexList), '清点现有索引', '在 shop 查询 orders 表的索引。', 'PRIMARY', '当前只有 id 主键，缺少以 user_id 开头的索引。下一章用相同的查询比较候选方案。')
    ],
    question: '慢日志中哪一项直接记录本次查询检查的行数？',
    answers: ['Rows_sent', 'Rows_examined', 'EXPLAIN 的 rows'], correct: 1,
    explain: 'Rows_sent 是返回量，Rows_examined 是本次检查量，普通 EXPLAIN 的 rows 是估算值。',
    summary: ['把应用毫秒数与数据库秒数对齐，按时间、条件和语句关联同一次查询。', '慢日志显示返回 10 行、检查 80000 行。EXPLAIN 提示全表扫描和额外排序。', '先用 SHOW INDEX 清点已有索引，再针对筛选和排序验证候选方案。']
  }),
  lesson({
    id: 'indexes', name: '联合索引', icon: 'stats', minutes: 25,
    title: '为订单列表挑选索引并验证收益',
    intro: '在隔离副本上比较同一份数据、同一条查询。变更由演练平台回放，只读客户端负责检查索引、计划与基准记录。',
    tasks: [
      step(file('baseline.log', slow), '锁定基准查询', '用 cat 读取 baseline.log，记录原 SQL、耗时和检查行数。', '1.420', '筛选列为 user_id，按 created_at 降序，取十行。'),
      step(indexes, '检查原有索引', '用 mysql 在 shop 查询 orders 表的索引。', r => r.text.includes('PRIMARY') && !r.text.includes('idx_user_created'), '只有主键，无法直接按用户定位时间序列。'),
      step(plan, '记录原计划', '在 shop 给基准 SQL 加上 EXPLAIN，观察 type、key、rows 和 Extra。', 'Using filesort', '全表扫描后额外排序。filesort 这个名称本身不能证明发生了磁盘写入。'),
      choice('选择候选列序', '当前需求固定一个用户，再按时间取最近订单。在副本中先试哪种索引？', '前导列用于等值过滤，后续列按该用户内的时间组织。',
        ['(user_id, created_at)', '(id, user_id)', '再次给 id 建单列索引'], 0, '已在隔离副本模拟建立 idx_user_created，并用同一组参数回放基准。'),
      step(indexes, '复核新增列顺序', '再查 orders 表索引，按 Seq_in_index 阅读联合索引。', ['1  user_id', '2  created_at'], '两列顺序符合预期。'),
      step(plan, '比较选中索引', '再次对完全相同的查询执行 EXPLAIN。', ['ref', 'idx_user_created', '24'], '优化器选中了新索引，估算检查 24 行。仍要验证实际运行。'),
      step(file('benchmark.log', change('baseline: 1.420 s, rows_examined=80000', 'baseline: 1.420 s, rows_examined=80000\ncandidate: 0.008 s, rows_examined=10, rows_sent=10, result_match=yes')),
        '检查复测样本', '用 cat 读取 benchmark.log，比较实际耗时、检查行数和返回结果。', 'result_match=yes', '测试样本从 1420 毫秒降至 8 毫秒，结果一致。上线前还要评估写入成本、空间和不同用户的数据分布。')
    ],
    question: '计划估算 24 行、实际检查 10 行，这两个数为什么可以不同？',
    answers: ['说明执行计划失效', '查询一定漏了数据', '估算依赖统计信息，实际执行还会受 LIMIT 等条件影响'], correct: 2,
    explain: '计划用于解释访问路径，实际指标和结果一致性用于验收本次测试。',
    summary: ['固定样本、筛选条件、排序和 LIMIT，保留原计划与耗时。', '本例先按 user_id 等值定位，再利用 created_at 的顺序取最近记录。用 SHOW INDEX 和 EXPLAIN 核实列序及选择。', '基准回放对比实际耗时、检查行数与结果一致性。单次样本的收益不能直接外推到其他查询。']
  }),
  lesson({
    id: 'dbrestore', name: '数据库恢复实战', icon: 'disk', minutes: 30, evidence: 4,
    title: '能否从备份中找回这批订单',
    intro: '独立的三行教学表，演练期间无写入和结构变更。任意顺序核对工单、源表、基准和空目标。只向 shop_restore 导入，保留源库 shop。',
    tasks: [
      step(file('ticket.txt', 'source=shop.orders\ntarget=shop_restore (empty)\noutput=orders.sql (reserved)\ncheck=count,max_id,sum_cents,order_102=2500'),
        '核对恢复边界', '用 cat 读取 ticket.txt，记录源、目标、文件名和抽样要求。', 'order_102=2500', '工单为本次演练保留空目标库和新文件名。'),
      step(sql('SHOW CREATE TABLE orders', 'SHOW CREATE TABLE 查看建表语句及引擎。', dump.split('\n')[0]), '查源表定义', '在 shop 查看 orders 的建表语句和引擎。', 'ENGINE=InnoDB', '本例表使用 InnoDB，适合单事务一致性导出。'),
      step(original, '记录源表基准', '在 shop 查询 orders 的 COUNT(*)、MAX(id)、SUM(total_cents)。', '3         103      7800', '源表共 3 行，最大编号 103，金额合计 7800 分。'),
      step(restoreTables, '检查隔离目标', '在 shop_restore 中执行 SHOW TABLES，确认没有已有表。', 'Empty set', '目标为空，避免把验收数据与历史副本混在一起。'),
      step(view('mysqldump --single-transaction --no-tablespaces --result-file=orders.sql shop orders',
        'mysqldump 导出逻辑备份。--single-transaction 使用一致性事务，--no-tablespaces 省略表空间语句，--result-file 指定输出文件。',
        '[已模拟生成 orders.sql]', { action: 'dump', local: true }), '仅导出指定表', '用 mysqldump 单事务导出 shop 的 orders 表，省略表空间语句，写入预留的 orders.sql。', 'orders.sql', '已生成模拟文件。这里展示精简的建表和插入语句。'),
      step(file('orders.sql', done => done.has('dump') ? dump : null), '检查导出内容', '用 cat 读取 orders.sql，检查表名、数据以及是否包含切库语句。', ['CREATE TABLE orders', 'INSERT INTO orders'], '样例没有 USE 或指定源库的限定表名。还要在导入命令中选对目标库。'),
      choice('确认导入方向', '按工单应当选择哪一个目标？', '保留源表，只写入已检查的隔离库。',
        ['shop.orders', 'shop_restore 中的 orders', '直接替换原服务入口'], 1, '已确认隔离目标，尚未执行导入。', 'answer'),
      step(sql('source orders.sql', 'source 是 mysql 客户端命令，从当前目录读取脚本，只允许本章生成的模拟文件。',
        'Query OK, 3 rows affected', 'shop_restore', { action: 'import', local: true }), '导入隔离库', '选择 shop_restore，用 mysql 客户端执行 source orders.sql。', '3 rows affected', '已模拟导入，源库保持原状。'),
      step(copy, '比对恢复结果', '在 shop_restore 对 orders 重新查询相同的三项聚合指标。', '3         103      7800', '三项汇总一致，继续抽样检查具体订单。'),
      step(sql('SELECT total_cents FROM orders WHERE id = 102', 'WHERE 按订单编号等值筛选。',
        change({ text: 'ERROR 1146: table missing', exitCode: 1 }, 'total_cents\n2500', 'import'), 'shop_restore'),
        '抽查订单金额', '在 shop_restore 查询 orders 中 id 为 102 的 total_cents。', '2500', '目标订单金额为 2500 分，符合工单。本次验证覆盖样例汇总和单行抽查，没有切换业务连接。')
    ],
    question: '为什么导出命令成功后还要做隔离恢复？',
    answers: ['要验证文件能导入、目标正确且数据符合验收条件', '必须先覆盖源表', '只要存在文件就能证明所有业务一致'], correct: 0,
    explain: '导出、可恢复性和业务一致性分别需要证据。真实恢复还需按业务要求覆盖结构、关联关系和应用行为。',
    summary: ['核对工单、InnoDB 表定义、源表汇总和空目标库，明确源与目标。', '在无结构变更的演练窗口导出指定表，检查脚本内容后只向 shop_restore 导入。', '比对行数、最大编号与金额合计，再抽查订单 102。保留原库与演练记录。']
  })
]
