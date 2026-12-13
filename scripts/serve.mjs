import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { extname, resolve, sep } from 'node:path';

const site = fileURLToPath(new URL('../site', import.meta.url));
export const pagesPrefix = '/polling-access-lab/';
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8'
};

export async function startServer({ port = 0, prefix = '/' } = {}) {
  const notFound = prefix === pagesPrefix ? await readFile(resolve(site, '404.html')) : null;
  const server = createServer(async (request, response) => {
    try {
      if (!['GET', 'HEAD'].includes(request.method)) {
        response.writeHead(405, { Allow: 'GET, HEAD' }).end();
        return;
      }
      const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      if (!path.startsWith(prefix)) throw new Error();
      const relative = path.slice(prefix.length);
      const filename = resolve(site, relative || 'index.html');
      if (!filename.startsWith(site + sep)) throw new Error();
      const file = await stat(filename);
      if (!file.isFile()) throw new Error();
      response.writeHead(200, { 'Content-Type': mime[extname(filename)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      if (request.method === 'HEAD') response.end();
      else createReadStream(filename).on('error', () => response.destroy()).pipe(response);
    } catch {
      response.writeHead(404, { 'Content-Type': mime[notFound ? '.html' : '.txt'], 'Cache-Control': 'no-store' });
      response.end(request.method === 'HEAD' ? undefined : notFound ?? 'データなし');
    }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve));
  return { server, url: `http://127.0.0.1:${server.address().port}${prefix}` };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { url } = await startServer({ port: Number(process.env.PORT ?? 8080) });
  console.log(url);
}
