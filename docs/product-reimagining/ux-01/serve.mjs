import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ...['main','public','studio','map','fixtures','ui'].map(name => ['/' + name + '.mjs', [name + '.mjs', 'text/javascript; charset=utf-8']]),
  ...['Regular','SemiBold'].map(name => {
    const path = 'assets/IBMPlexSansArabic-' + name + '.woff2';
    return ['/' + path, [path,'font/woff2']];
  }),
  ['/assets/architectural-study.jpg', ['assets/architectural-study.jpg','image/jpeg']],
  ['/assets/mark-primary.svg', ['assets/mark-primary.svg','image/svg+xml']],
  ['/assets/mark-compact.svg', ['assets/mark-compact.svg','image/svg+xml']],
  ['/assets/OFL.txt', ['assets/OFL.txt','text/plain; charset=utf-8']],
]);
const port = Number(process.argv[2] ?? 4179);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Pass an unprivileged port.');
const host = '127.0.0.1:' + port;
const server = createServer(async (request,response) => {
  response.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  response.setHeader('X-Content-Type-Options','nosniff');
  response.setHeader('Cache-Control','no-store');
  if (request.headers.host !== host || (request.method !== 'GET' && request.method !== 'HEAD')) {
    response.writeHead(403).end();
    return;
  }
  const file = files.get(request.url?.split('?')[0]);
  if (!file) {
    response.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL('./prototype/' + file[0], import.meta.url));
    response.writeHead(200, { 'Content-Type': file[1], 'Content-Length': data.length });
    response.end(request.method === 'HEAD' ? undefined : data);
  } catch {
    response.writeHead(500).end();
  }
});
server.listen(port,'127.0.0.1',() => process.stdout.write('UX-01 prototype at http://' + host + '/\n'));
