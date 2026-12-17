import { recoveryFiles } from './archive.js'
import { workshopFiles } from './workshops.js'

export const home = '/home/dev'
export const policyDir = '/srv/access'
export const aclFile = policyDir + '/subnet-acl.txt'
export const aclReturn = '110  ALLOW  TCP  203.0.113.9/32  49152-65535'
export const site = '/var/www/shop'
export const logs = '/var/log/nginx'
export const confDir = '/etc/nginx/conf.d'
export const config = confDir + '/portal.conf'
export const migration = home + '/migration.txt'
export const certificate = '/etc/nginx/tls/portal.pem'
export const tlsConfig = `server {
    listen 443 ssl;
    server_name portal.test;
    ssl_certificate ${certificate};
    ssl_certificate_key /etc/nginx/tls/portal.key;
    root /srv/static/portal;
    location / {
        try_files $uri $uri/ /index.html;
    }
}`
export const snapshot = home + '/browser-cache.txt'
export const staticRoot = '/srv/static/portal'
export const bundle = '/assets/app.6f2c.js'
export const bundleSize = 240000
export const root = '/var/www/portal/dist'
export const style = root + '/assets/theme.css'
export const portalError = logs + '/portal.error.log'
export const build = '/srv/build/portal'
export const bench = '/srv/bench/portal'
export const benchScripts = {
  'bench:cpu': 'node tools/bundle.js --workers=2',
  'bench:memory': 'node tools/images.js --batch-size=16'
}
export const pack = build + '/.cache/webpack.pack'
export const context = '/srv/docker/portal'
export const dockerfile = context + '/Dockerfile'
export const project = '/srv/compose/portal'
export const manifest = project + '/compose.yaml'
export const proxy = project + '/nginx/default.conf'
export const imageLines = [
  'FROM nginx:alpine',
  'COPY site.conf /etc/nginx/conf.d/default.conf',
  'COPY dist/ /usr/share/nginx/html/'
]
export const workspace = '/srv/release/portal'
export const current = workspace + '/current'
export const checkScript = workspace + '/check.sh'
export const deployScript = workspace + '/deploy.sh'
export const checks = [
  'dir=$1',
  'test -s "$dir/index.html" || exit 1',
  'test -s "$dir/assets/app.js" || exit 1'
]

const portal = `server {
    listen 80;
    server_name portal.test;
    root /var/www/portal/dist;
    error_log /var/log/nginx/portal.error.log;

    location /assets/ {
        try_files $uri =404;
    }
    location /api/ {
        proxy_pass http://127.0.0.1:3100;
    }
    location / {
        try_files $uri $uri/ =404;
    }
}`

const access = [
  ['08:56:03', '/', 200, 381],
  ['08:56:03', '/assets/app.a13c.js', 200, 72196],
  ['08:56:04', '/api/products', 200, 2761],
  ['09:02:17', '/', 200, 382],
  ['09:02:17', '/assets/style.css', 200, 4130],
  ['09:02:17', '/assets/app.b72d.js', 404, 153],
  ['09:02:18', '/favicon.ico', 200, 1694],
  ['09:03:51', '/', 200, 382],
  ['09:03:51', '/assets/app.b72d.js', 404, 153],
  ['09:03:51', '/assets/style.css', 304, 0]
]

const gateway = `server {
    listen 80;
    root /usr/share/nginx/html;

    location /api/ {
        proxy_pass http://api:3100;
    }
    location /assets/ {
        try_files $uri =404;
    }
    location / {
        try_files $uri $uri/ /index.html;
    }
}`

const delivery = `server {
    listen 80;
    server_name portal.test;
    root ${staticRoot};
    types { text/html html; application/javascript js; }
    gzip off;
    gzip_types application/javascript;
    gzip_vary on;

    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }
    location / {
        add_header Cache-Control "no-cache";
        try_files $uri $uri/ /index.html;
    }
}`

export const deliveryConfigs = {
  cache: [delivery.replace('no-cache', 'max-age=86400'), delivery],
  gzip: [delivery, delivery.replace('gzip off;', 'gzip on;')]
}

// 两段等量请求用于对照。订单接口的上游耗时缩短，静态文件的耗时保持不变。
const traffic = [
  ['/', 200, '0.015', '-'],
  ['/assets/old.js', 404, '0.002', '-'],
  ['/api/orders', 200, '0.270', '0.250'],
  ['/api/products', 200, '0.990', '0.940'],
  ['/assets/banner.webp', 200, '3.200', '-'],
  ['/assets/old.js', 404, '0.003', '-'],
  ['/api/orders', 200, '1.000', '0.980'],
  ['/api/orders', 200, '10.500', '10.480'],
  ['/favicon.ico', 404, '0.001', '-'],
  ['/api/products', 502, '0.015', '0.014'],
  ['/assets/app.js', 200, '0.190', '-'],
  ['/api/orders', 200, '2.400', '2.380'],
  ['/assets/old.js', 404, '0.001', '-'],
  ['/api/cart', 200, '0.210', '0.180'],
  ['/api/orders', 200, '0.380', '0.360'],
  ['/', 200, '0.017', '-']
]

function trafficLog(after) {
  return traffic.map(([path, status, total, upstream], i) => {
    const id = String(i + 1).padStart(2, '0')
    const time = (after ? '11:00:' : '10:00:') + id
    if (after && path === '/api/orders' && Number(total) >= 1) {
      total = '0.320'
      upstream = '0.300'
    }
    return [time, 'GET', path, status, total, upstream, (after ? 'new-' : 'req-') + id].join(' ')
  }).join('\n')
}

export const fieldFiles = {
  '/etc/hosts': {
    id: 'resolver', host: 'client', text: '127.0.0.1 localhost\n192.0.2.10 preview.test', revised: '127.0.0.1 localhost'
  },
  '/etc/nsswitch.conf': { id: 'resolver', host: 'client', text: 'hosts: files dns' },
  [policyDir + '/browser.txt']: {
    id: 'forward', host: 'client',
    text: 'Browser · managed settings\nhttp://192.0.2.20:8080/  DIRECT\nHTTP 200  X-Site: portal-preview'
  },
  [policyDir + '/tcp.log']: {
    id: 'handshake', host: 'server',
    text: '09:40:00.010 198.51.100.18:51500 -> 192.0.2.20:8080 SYN\n' +
      '09:40:00.011 192.0.2.20:8080 -> 198.51.100.18:51500 SYN-ACK\n' +
      '09:40:00.018 198.51.100.18:51500 -> 192.0.2.20:8080 ACK\n' +
      '09:40:00.021 198.51.100.18:51500 -> 192.0.2.20:8080 HEAD /  req-72\n' +
      '09:40:30.022 192.0.2.20:8080 -> 198.51.100.18:51500 HTTP 504  req-72'
  },
  [policyDir + '/upstream.log']: {
    id: 'handshake', host: 'server',
    text: '09:40:29 req-17 web-02 200 0.035s\n09:40:30 req-72 web-01 upstream timed out while reading response header 30.001s\n09:40:31 health web-01 unhealthy web-02 healthy'
  },
  [policyDir + '/mapping.txt']: {
    id: 'mapping', host: 'server',
    text: 'TCP DNAT 203.0.113.80:18080 -> 192.0.2.20:8081',
    revised: 'TCP DNAT 203.0.113.80:18080 -> 192.0.2.20:8080'
  },
  [policyDir + '/ingress.log']: {
    id: 'incident', host: 'server',
    text: '10:19:32 ens3 SRC=198.51.100.18 DST=192.0.2.20 TCP DPT=8080 ACCEPT\n' +
      '10:20:00 office NAT 198.51.100.18 -> 203.0.113.9\n' +
      '10:21:02 ens3 SRC=203.0.113.9 DST=192.0.2.20 TCP DPT=8080 DROP'
  }
}

export const files = {
  ...workshopFiles,
  ...recoveryFiles,
  ...Object.fromEntries(Object.entries(fieldFiles).map(([path, entry]) => [path, entry.text])),
  [policyDir + '/flow.log']: `10:15:01 NAT 198.51.100.18 -> 203.0.113.9   translated ports 49152-65535
10:15:02 IN  TCP 203.0.113.9:53124 -> 192.0.2.20:8080  SYN     ACCEPT
10:15:02 OUT TCP 192.0.2.20:8080 -> 203.0.113.9:53124  SYN-ACK REJECT`,
  [policyDir + '/security-group.txt']: `Target web-01 / 192.0.2.20   group sg-preview   stateful
IN   ALLOW TCP  source 203.0.113.9/32   destination port 8080
OUT  ALLOW TCP  destination 192.0.2.0/24   destination port 443`,
  [aclFile]: `Subnet web-01 / 192.0.2.0/24   ACL preview   stateless
IN   action protocol source           destination port
100  ALLOW  TCP  203.0.113.9/32  8080
*    DENY   ALL  any             any
OUT  action protocol destination      destination port
100  ALLOW  TCP  203.0.113.9/32  8080
*    DENY   ALL  any             any`,
  [bench + '/package.json']: JSON.stringify({
    name: 'portal-benchmark',
    scripts: {
      bundle: 'node tools/bundle.js --workers=6',
      images: 'node tools/images.js --batch-size=128',
      ...benchScripts
    }
  }, null, 2),
  [bench + '/tools/bundle.js']: '/* 模拟打包任务，workers 控制并行进程数 */',
  [bench + '/tools/images.js']: '/* 模拟图片处理任务，batch-size 控制每批处理的图片数量 */',
  [logs + '/format.txt']: `performance.log 和 after.log 均按空白分列
1  记录时间
2  $request_method  请求方法
3  $uri  路径
4  $status  响应状态码
5  $request_time  请求总耗时（秒）
6  $upstream_response_time  上游响应耗时（秒），- 表示无上游计时
7  请求编号，可关联 orders.log`,
  [logs + '/performance.log']: trafficLog(false),
  [logs + '/after.log']: trafficLog(true),
  [logs + '/orders.log']: `10:00:03 req-03 orders list query_ms=180
10:00:07 req-07 orders list query_ms=910
10:00:08 req-08 orders list query_ms=10400
10:00:12 req-12 orders list query_ms=2310
10:00:15 req-15 orders list query_ms=300`,
  [migration]: `Site: http://portal.test/
Old: 192.0.2.10 (v1)
New: 192.0.2.20 (v2)
Authoritative DNS: 192.0.2.53
Change: A record updated 180 seconds ago
Previous TTL: 300 seconds`,
  [certificate]: '[模拟站点证书，使用 openssl x509 查看有效期和域名]',
  [snapshot]: `URL: http://portal.test/index.html
Cached for: 600 seconds
Cache-Control: max-age=86400
ETag: "v1"
Script: /assets/app.32ab.js`,
  [staticRoot + '/index.html']: '<title>Portal v2</title><script src="' + bundle + '"></script>',
  [staticRoot + bundle]: '/* 模拟构建产物，正文省略，共 ' + bundleSize + ' 字节 */',
  [manifest]: `services:
  api:
    image: orders-api:1.0
    expose:
      - "3100"
  web:
    image: portal:1.0
    depends_on:
      - api
    ports:
      - "127.0.0.1:8080:80"
    volumes:
      - ./nginx:/etc/nginx/conf.d:ro`,
  [proxy]: gateway.replace('api:3100;', 'api:3100/;'),
  [proxy + '.new']: gateway,
  [dockerfile]: imageLines.join('\n'),
  [context + '/.dockerignore']: 'node_modules\n.git\n*.log\nsrc',
  [context + '/site.conf']: `server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    location /assets/ {
        try_files $uri =404;
    }
    location / {
        try_files $uri $uri/ /index.html;
    }
}`,
  [context + '/dist/index.html']: '<title>Portal</title><div id="app"></div><script type="module" src="/assets/app.js"></script>',
  [context + '/dist/assets/app.js']: 'document.querySelector("#app").textContent = "商城后台"',
  [context + '/src/main.js']: '/* 前端项目源码 */',
  [context + '/build.log']: 'Build completed.',
  [checkScript]: checks.join('\n'),
  [deployScript]: `#!/usr/bin/env bash
set -eu
release=$1
case "$release" in
  releases/v1|releases/v2|releases/broken) ;;
  *) exit 2 ;;
esac
bash check.sh "$release"
ln -sT "$release" current.next
mv -T current.next current
echo "current -> $release"`,
  [current]: 'releases/v1',
  [workspace + '/releases/broken/index.html']: '<script src="/assets/app.js"></script>',
  [workspace + '/releases/v1/index.html']: '<title>Portal v1</title><script src="/assets/app.js"></script>',
  [workspace + '/releases/v1/assets/app.js']: 'const loadOrders = () => import("./orders.js")',
  [workspace + '/releases/v1/assets/orders.js']: 'export const page = "orders"',
  [workspace + '/releases/v2/index.html']: '<title>Portal v2</title><script src="/assets/app.js"></script>',
  [workspace + '/releases/v2/assets/app.js']: 'const loadOrders = () => import("./orders.js")',
  [build + '/package.json']: JSON.stringify({
    name: 'portal',
    scripts: { 'clean:cache': 'rimraf .cache/webpack.pack', build: 'webpack --mode production' }
  }, null, 2),
  [build + '/src/index.js']: 'import "./theme.css"',
  [build + '/src/theme.css']: 'body { margin: 0 }',
  [build + '/node_modules/.package-lock.json']: '{"name":"portal"}',
  [build + '/dist/main.js']: '/* 商城后台构建产物 */',
  [pack]: '[模拟构建缓存，二进制文件]',
  '/etc/nginx/nginx.conf': `user www-data;
events {}
http {
    include /etc/nginx/mime.types;
    include /etc/nginx/conf.d/*.conf;
}`,
  '/etc/nginx/mime.types': 'types { text/html html; text/css css; }',
  [config]: portal,
  [config + '.new']: portal.replace('$uri/ =404', '$uri/ /index.html'),
  [root + '/index.html']: '<!doctype html><link rel="stylesheet" href="/assets/theme.css"><div id="app"></div>',
  [style]: 'body { color: #19242e }',
  [portalError]: `2026/12/14 10:08:02 [error] 42#42: open() "${root}/assets/old.css" failed (2: No such file or directory)
2026/12/14 10:16:31 [error] 42#42: open() "${style}" failed (13: Permission denied), request: "GET /assets/theme.css HTTP/1.1"`,
  [home + '/notes.txt']: '商城项目在 /var/www/shop，站点根目录指向 dist。',
  [home + '/.profile']: '# OpsLab',
  [site + '/README.md']: '构建命令 npm run build，输出目录 dist/。',
  [site + '/dist/index.html']: `<!doctype html>
<html lang="zh-CN">
  <head>
    <title>商城</title>
    <link rel="stylesheet" href="/assets/style.css">
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/assets/app.b72d.js"></script>
  </body>
</html>`,
  [site + '/dist/assets/app.a13c.js']: '/* 上一版商城应用 */',
  [site + '/dist/assets/style.css']: 'body { margin: 0 }',
  [site + '/dist/favicon.ico']: '[图标文件]',
  [logs + '/access.log']: access.map(([time, url, status, size]) =>
    `192.0.2.8 - - [14/Dec/2026:${time} +0800] "GET ${url} HTTP/1.1" ${status} ${size}`
  ).join('\n'),
  [logs + '/error.log']: ['09:02:17', '09:03:51'].map(time =>
    `2026/12/14 ${time} [error] 31#31: open() "${site}/dist/assets/app.b72d.js" failed (2: No such file or directory)`
  ).join('\n')
}

export const directories = new Set(['/'])
for (const path of Object.keys(files)) {
  for (let i = path.lastIndexOf('/'); i > 0; i = path.lastIndexOf('/', i - 1)) {
    directories.add(path.slice(0, i))
  }
}
