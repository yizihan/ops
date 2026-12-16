import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const types = { html: 'text/html', js: 'text/javascript', css: 'text/css' }
const port = Number(process.env.PORT || 4173)

createServer(async (request, response) => {
  const path = request.url.split('?')[0]
  const file = path === '/' ? '/index.html' : path
  if (!/^\/(index\.html|src\/[a-z]+\.(js|css))$/.test(file)) {
    return response.writeHead(404).end()
  }
  try {
    const content = await readFile(new URL('.' + file, import.meta.url))
    response.writeHead(200, {
      'Content-Type': types[file.split('.').pop()] + '; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'self'; connect-src 'none'; base-uri 'none'; frame-ancestors 'none'"
    })
    response.end(content)
  } catch (error) {
    response.writeHead(error.code === 'ENOENT' ? 404 : 500).end()
  }
}).listen(port, '127.0.0.1', () => console.log(`OpsLab  http://127.0.0.1:${port}`))
