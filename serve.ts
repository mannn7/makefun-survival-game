// Emberfall Keep — serve.ts
// Tiny static server for local playtesting: serves the entry directory so
// game/index.html loads exactly as the grader will serve it. Node 22,
// standard library only.
//
//   node serve.ts [port]     (default 8123)
//   open http://localhost:8123/game/

import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';

const port = Number(process.argv[2] ?? 8123);
const root = process.cwd();

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

const server = createServer((req, res) => {
  const url = decodeURIComponent((req.url ?? '/').split('?')[0]);
  let path = normalize(join(root, url === '/' ? 'game/index.html' : url));
  if (!path.startsWith(root)) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found: ' + url);
    return;
  }
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
  if (!existsSync(path) || !statSync(path).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found: ' + url);
    return;
  }
  res.writeHead(200, { 'content-type': MIME[extname(path)] ?? 'application/octet-stream' });
  res.end(readFileSync(path));
});

server.listen(port, () => {
  console.log(`Emberfall Keep serving ${root} at http://localhost:${port}/game/`);
});
