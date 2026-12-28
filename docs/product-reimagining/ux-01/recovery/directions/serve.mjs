import { createServer } from 'node:http';
import { readFile, realpath, stat } from 'node:fs/promises';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const base = dirname(fileURLToPath(import.meta.url));
const root = resolve(base, '../../../../..');
const port = Number(process.argv[2] ?? 4180);
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Choose an unprivileged port.');
const host = '127.0.0.1:' + port;
const js = 'text/javascript; charset=utf-8';
const mapRoot = join(root, 'node_modules/maplibre-gl/dist');
const zodRoot = join(root, 'node_modules/zod');
const publicRoot = join(root, 'public/maps');
const assets = join(base, '../../prototype/assets');
const files = new Map();
const scripts = new Map();
const sourceRoots = ['/src/domain/', '/src/map/', '/src/lib/geo/', '/prototype/'];
const allowedPackages = { zod: '/vendor/zod/index.js', 'maplibre-gl': '/vendor/map/maplibre-gl.mjs' };

function imports(source) {
  const syntax = ts.createSourceFile('entry.mjs', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS);
  const paths = new Set();
  function walk(node) {
    if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      paths.add(node.moduleSpecifier.text);
    }
    if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword && ts.isStringLiteral(node.arguments[0])) {
      paths.add(node.arguments[0].text);
    }
    ts.forEachChild(node, walk);
  }
  walk(syntax);
  return paths;
}
async function compile(url) {
  if (scripts.has(url)) return;
  if (!sourceRoots.some(prefix => url.startsWith(prefix))) throw Error('Unexpected code import ' + url);
  const file = url.replace(/^\/prototype\//, relative(root, base).replaceAll(sep, '/') + '/').replace(/^\//, '');
  const source = await readFile(join(root, file + '.ts'), 'utf8');
  const output = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText;
  scripts.set(url, output);
  for (const fileName of imports(output)) {
    if (Object.hasOwn(allowedPackages, fileName)) continue;
    if (!fileName.startsWith('.')) throw Error('Unexpected package ' + fileName);
    await compile(new URL(fileName, 'http://' + host + url).pathname);
  }
}
await compile('/prototype/main');
await compile('/prototype/atlas');
await compile('/prototype/graph');
for (const [url, file, type] of [
  ['/styles.css', join(base, 'styles.css'), 'text/css; charset=utf-8'],
  ['/vendor/map/maplibre-gl.css', join(mapRoot, 'maplibre-gl.css'), 'text/css; charset=utf-8'],
  ['/vendor/map/maplibre-gl.mjs', join(mapRoot, 'maplibre-gl.mjs'), js],
  ['/vendor/map/maplibre-gl-shared.mjs', join(mapRoot, 'maplibre-gl-shared.mjs'), js],
  ['/maps/vendor/maplibre-gl-worker.mjs', join(publicRoot, 'vendor/maplibre-gl-worker.mjs'), js],
  ['/maps/vendor/maplibre-gl-shared.mjs', join(mapRoot, 'maplibre-gl-shared.mjs'), js],
  ...['Regular','SemiBold'].map(name => ['/assets/IBMPlexSansArabic-' + name + '.woff2', join(assets, 'IBMPlexSansArabic-' + name + '.woff2'), 'font/woff2']),
  ['/assets/architectural-study.jpg', join(assets, 'architectural-study.jpg'), 'image/jpeg'],
  ['/assets/mark-compact.svg', join(assets, 'mark-compact.svg'), 'image/svg+xml'],
  ['/assets/OFL.txt', join(assets, 'OFL.txt'), 'text/plain; charset=utf-8'],
]) files.set(url, { file, type });
const referenced = new Set();
async function includeZod(url) {
  if (referenced.has(url)) return;
  if (!/^\/vendor\/zod\/(?:[a-zA-Z0-9-]+\/)*[a-zA-Z0-9-]+\.js$/.test(url)) throw Error('Unexpected schema import ' + url);
  const file = join(zodRoot, url.slice('/vendor/zod/'.length));
  referenced.add(url);
  files.set(url, { file, type: js });
  const source = await readFile(file, 'utf8');
  for (const fileName of imports(source)) {
    if (!fileName.startsWith('.')) throw Error('Unexpected schema dependency ' + fileName);
    await includeZod(new URL(fileName, 'http://' + host + url).pathname);
  }
}
await includeZod(allowedPackages.zod);
const index = (await readFile(join(base, 'index.html'), 'utf8')).replace('IMPORT_MAP', JSON.stringify({ imports: allowedPackages }));
const terrain = await realpath(join(publicRoot, 'tiles/natural-earth-ii'));

const server = createServer(async (request, response) => {
  const send = (status, data, contentType = 'text/plain; charset=utf-8') => {
    response.writeHead(status, { 'Content-Type': contentType });
    response.end(request.method === 'HEAD' ? undefined : data);
  };
  response.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self' 'sha256-" + indexHash + "'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; worker-src 'self' blob:; connect-src 'self' https://tile.openstreetmap.org; base-uri 'none'; frame-ancestors 'none'; form-action 'none'");
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Cache-Control', 'no-store');
  if (request.headers.host !== host || !['GET', 'HEAD'].includes(request.method)) return send(403, 'Read-only loopback prototype');
  const path = request.url?.split('?')[0] ?? '';
  if (['/', '/register/', '/field/'].includes(path)) return send(200, index, 'text/html; charset=utf-8');
  if (scripts.has(path)) return send(200, scripts.get(path), js);
  const tile = /^\/maps\/tiles\/natural-earth-ii\/([3-6]\/\d{1,2}\/\d{1,2}\.webp)$/.exec(path);
  try {
    let asset = files.get(path);
    if (tile) {
      const file = await realpath(join(terrain, tile[1]));
      if (!file.startsWith(terrain + sep)) return send(404, 'Unavailable terrain');
      asset = { file, type: 'image/webp' };
    }
    if (!asset || !(await stat(asset.file)).isFile()) return send(404, 'Unavailable');
    return send(200, await readFile(asset.file), asset.type);
  } catch (error) {
    if (error.code !== 'ENOENT') console.error(error);
    return send(404, 'Unavailable');
  }
});
const { createHash } = await import('node:crypto');
const indexHash = createHash('sha256').update(JSON.stringify({ imports: allowedPackages })).digest('base64');
server.listen(port, '127.0.0.1', () => console.log('UX-01 directions at http://' + host + '/ (' + scripts.size + ' compiled modules)'));
