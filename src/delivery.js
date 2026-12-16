import { bundle, bundleSize, files, staticRoot } from './files.js'

const htmlSize = new TextEncoder().encode(files[staticRoot + '/index.html']).length + 1

export const deliveryCommands = [
  ['curl', '-H（header）附加请求头。If-None-Match 携带已有的 ETag（entity tag，实体标签）', `curl -I -H 'If-None-Match: "v1"' http://portal.test/index.html`],
  ['curl', '-s（silent）隐藏进度，-D（dump-header）输出响应头，- 表示标准输出，-o（output）将正文写入 /dev/null 丢弃。--compressed 请求压缩并自动解压', 'curl -s --compressed -D - -o /dev/null http://portal.test' + bundle],
  ['curl', '-w（write-out）输出统计值，size_download 是下载的正文字节数。去掉 --compressed 可以比较原始大小', "curl -s --compressed -o /dev/null -w '%{size_download}' http://portal.test" + bundle]
]

function options(args) {
  const request = { method: 'GET', acceptsGzip: false }
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg === '-I' || arg === '--head') request.method = 'HEAD'
    else if (arg === '-s' || arg === '--silent') continue
    else if (arg === '--compressed') request.acceptsGzip = true
    else if (arg === '-H' || arg === '--header') {
      const header = args[++i] || ''
      const tag = /^If-None-Match:\s*(?:W\/)?("[^"]+")$/i.exec(header)
      if (tag) request.validator = tag[1]
      else if (/^Accept-Encoding:\s*(gzip|identity)$/i.test(header)) request.acceptsGzip = /gzip$/i.test(header)
      else throw new Error('请用单引号包住整个请求头，并保留 ETag 的双引号。例如 -H \'If-None-Match: "v1"\'。')
    } else if (arg === '-D' || arg === '--dump-header') {
      if (args[++i] !== '-') throw new Error('本练习用 -D - 将响应头输出到终端。')
      request.dump = true
    } else if (arg === '-o' || arg === '--output') {
      if (args[++i] !== '/dev/null') throw new Error('本练习只支持 -o /dev/null，不写入本地文件。')
      request.discard = true
    } else if (arg === '-w' || arg === '--write-out') {
      if (args[++i] !== '%{size_download}') throw new Error("本练习用 -w '%{size_download}' 查看下载字节数。")
      request.measure = true
    } else if (arg.startsWith('-') || request.url) {
      throw new Error('请使用命令速查中的 curl 选项，每次只请求一个地址。')
    } else request.url = arg
  }
  if (request.method === 'GET' && (!request.discard || !(request.dump || request.measure))) {
    throw new Error('本练习用 -I 检查响应头，或用 -o /dev/null 搭配 -D - 或 -w 查看 GET 结果。')
  }
  return request
}

export function runDelivery(args, lab) {
  const { url, method, acceptsGzip, validator, dump, discard, measure } = options(args)
  const match = /^(?:http:\/\/)?portal\.test(\/[^?#]*)?(?:[?#].*)?$/.exec(url)
  if (!match) throw new Error('本章只模拟 http://portal.test，未发送网络请求。')
  const uri = match[1] || '/'
  const script = uri === bundle
  const missing = !script && uri.startsWith('/assets/')
  const longEntry = lab.delivery === 'cache' && !lab.loaded
  const policy = script ? 'public, max-age=31536000, immutable' : longEntry ? 'max-age=86400' : 'no-cache'
  const tag = script ? '"6f2c"' : '"v2"'
  const status = missing ? 404 : validator === tag ? 304 : 200
  // 本场景只演示 Nginx 对 GET 正文做动态压缩，HEAD 不经过压缩过滤器。
  const vary = lab.delivery === 'gzip' && lab.loaded && method === 'GET' && status === 200
  const compressed = vary && acceptsGzip
  const size = missing ? 153 : script ? bundleSize : htmlSize
  const transfer = compressed ? (script ? 72000 : 78) : size
  const bytes = method === 'HEAD' || status === 304 ? 0 : transfer
  const reason = { 200: 'OK', 304: 'Not Modified', 404: 'Not Found' }
  const headers = ['HTTP/1.1 ' + status + ' ' + reason[status], 'Server: nginx']
  if (!missing) headers.push('Cache-Control: ' + policy, 'ETag: ' + (compressed ? 'W/' : '') + tag)
  if (status !== 304) {
    headers.push('Content-Type: ' + (script ? 'application/javascript' : 'text/html'))
    if (vary) headers.push('Vary: Accept-Encoding')
    if (compressed) headers.push('Content-Encoding: gzip')
    else headers.push('Content-Length: ' + size)
  }
  const lines = dump || !discard ? headers : []
  if (measure) lines.push(String(bytes))
  return { uri, method, validator, status, acceptsGzip, compressed, measure, bytes, text: lines.join('\n') }
}
