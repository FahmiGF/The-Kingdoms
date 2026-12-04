import http from 'node:http';
import {serveMultiplayer} from './multiplayer-server.mjs';
import {browserModule} from './browser-module.mjs';
import { readFile,readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 5173);
const hostArg = process.argv.findIndex((arg) => arg === '--host');
const host = hostArg >= 0 ? process.argv[hostArg + 1] : (process.env.HOST || '127.0.0.1');

if (hostArg >= 0 && (!host || host.startsWith('--'))) {
  throw new Error('Expected an address after --host');
}

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.tsx':'text/javascript; charset=utf-8',
  '.ts': 'text/javascript; charset=utf-8',
  '.wasm':'application/wasm',
  '.glb':'model/gltf-binary',
  '.ogg':'audio/ogg',
  '.wav':'audio/wav',
  '.mp3':'audio/mpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon'
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/sandbox.html';

    if(pathname==='/public/assets/audio/tracks.json'){
      const files=await readdir(path.join(root,'public/assets/audio')).catch(()=>[]);
      const tracks=Object.fromEntries(files.filter(f=>/^(MENU|IDLE_EARLY|IDLE_LATE|COMBAT|BOSS_WAVE)\.(ogg|mp3)$/i.test(f)).map(f=>[f.split('.')[0].toUpperCase(),f]));
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(tracks));return;
    }
    const filePath = path.resolve(root, `.${pathname}`);
    if (!filePath.startsWith(root + path.sep) || pathname.split('/').some(part => part.startsWith('.'))) {
      res.writeHead(403, { 'Content-Type': 'text/plain' }).end('Forbidden');
      return;
    }

    const data = await readFile(filePath);
    const type = contentTypes[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    res.end(browserModule(filePath,data));
  } catch (err) {
    const notFound = err.code === 'ENOENT' || err.code === 'EISDIR';
    res.writeHead(notFound ? 404 : 500, { 'Content-Type': 'text/plain' });
    res.end(notFound ? 'Not Found' : 'Server Error');
  }
});

serveMultiplayer(server);
server.listen(port, host, () => {
  console.log(`Goblin Den listening on ${host}:${port}`);
});
