export const textCommands = [
  ['awk', '名称来自 Aho、Weinberger、Kernighan。按空白分列，$0 表示整行，$1 表示第一列，print 输出指定列', "awk '{print $4}' performance.log"],
  ['awk', '先按一列筛选，再用逗号列出输出字段。支持数字比较和双引号字符串的相等、不等判断', "awk '$5 >= 1 {print $5, $3, $6}' performance.log"],
  ['sort', '排序。默认按文本升序，-n（numeric）比较行首数值，-r（reverse）反向排列，可合并为 -nr', "awk '{print $5}' performance.log | sort -nr"],
  ['uniq', 'unique（唯一），合并相邻的重复行。-c（count）在行首显示次数', "awk '{print $4}' performance.log | sort | uniq -c"]
]

// 只解释单个字段条件和 print 字段列表，不运行用户输入的脚本。
function project(lines, expression) {
  const parts = /^(.*?)\{\s*print\s+(\$\d+(?:\s*,\s*\$\d+)*)\s*\}$/.exec(expression.trim())
  if (!parts) throw new Error("请给 awk 程序加单引号，用逗号分隔列。例如 awk '{print $5, $3}' performance.log")
  const columns = parts[2].split(',').map(field => Number(field.trim().slice(1)))
  const filter = parts[1].trim()
  const condition = /^\$(\d+)\s*(==|!=|>=|<=|>|<)\s*(?:"([^"]*)"|(-?\d+(?:\.\d+)?))$/.exec(filter)
  if (filter && !condition) throw new Error('条件示例  $5 >= 1 或 $3 == "/api/orders"。比较相等请用两个等号。')
  const [, index, operator, literal, number] = condition || []
  if (literal !== undefined && !['==', '!='].includes(operator)) throw new Error('字符串只支持 == 和 !=。')
  return lines.flatMap(line => {
    const fields = [line, ...line.trim().split(/\s+/)]
    if (condition) {
      const value = fields[Number(index)] ?? ''
      const left = literal === undefined ? Number(value) : value
      const right = literal ?? Number(number)
      const matches = { '==': left === right, '!=': left !== right, '>=': left >= right,
        '<=': left <= right, '>': left > right, '<': left < right }
      if (!matches[operator]) return []
    }
    return [columns.map(n => fields[n] ?? '').join(' ')]
  })
}

function leadingNumber(line) {
  return Number(/^\s*(-?(?:\d+(?:\.\d*)?|\.\d+))/.exec(line)?.[1] ?? 0)
}

export function processText(cmd, lines, options, expression) {
  if (cmd === 'awk') return project(lines, expression).join('\n')
  if (cmd === 'sort') {
    const numeric = options.includes('n')
    const direction = options.includes('r') ? -1 : 1
    return lines.sort((a, b) => {
      const delta = numeric ? leadingNumber(a) - leadingNumber(b) : 0
      return direction * (delta || (a < b ? -1 : a > b ? 1 : 0))
    }).join('\n')
  }
  const groups = []
  for (const line of lines) {
    if (groups.at(-1)?.line === line) groups.at(-1).count++
    else groups.push({ line, count: 1 })
  }
  return groups.map(({ line, count }) => options.includes('c') ? String(count).padStart(7) + ' ' + line : line).join('\n')
}
