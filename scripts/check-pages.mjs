import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { fileUrls } from './files.mjs';
import { pagesPrefix, startServer } from './serve.mjs';

const site = new URL('../site/', import.meta.url);
const readme = new URL('../README.md', import.meta.url);
const { server, url } = await startServer({ prefix: pagesPrefix });
const types = {
  '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain'
};
const fromLocal = path => new URL(path, url);
let requests = 0;

async function verify(url, status, type, method = 'GET') {
  const response = await fetch(url, { method, redirect: 'manual' });
  requests++;
  const label = `${method} ${url.pathname}`;
  assert.equal(response.status, status, label);
  assert.equal(response.headers.get('content-type')?.split(';')[0], type, label);
  return response;
}

function expand(template, ids) {
  return template.includes('{districtId}') ? ids.map(id => template.replace('{districtId}', id)) : [template];
}

try {
  const servedFiles = fileUrls(site).map(file => file.href.slice(site.href.length))
    .filter(path => !path.split('/').some(part => part.startsWith('.'))).sort();
  const served = new Map();
  for (const path of servedFiles) {
    const target = fromLocal(path);
    const type = types[extname(path)];
    assert.ok(type, path);
    await verify(target, 200, type, 'HEAD');
    const body = Buffer.from(await (await verify(target, 200, type)).arrayBuffer());
    assert.deepEqual(body, await readFile(new URL(path, site)), path);
    served.set(target.href, body.toString('utf8'));
  }
  const home = fromLocal('');
  await verify(home, 200, 'text/html', 'HEAD');
  assert.equal(await (await verify(home, 200, 'text/html')).text(), served.get(fromLocal('index.html').href));

  const openApiUrl = fromLocal('openapi.json');
  const spec = JSON.parse(served.get(openApiUrl.href));
  const indexUrl = fromLocal('api/v1/index.json');
  const { districtIds, files } = JSON.parse(served.get(indexUrl.href));
  const apiBase = new URL('./', indexUrl).href;
  const relativeBase = new URL(spec.servers.find(server => server.url.startsWith('.')).url, openApiUrl);
  assert.equal(relativeBase.href + '/', apiBase);
  const publicBase = new URL(spec.servers.find(server => server.url.startsWith('https://')).url);
  const publicHome = new URL(pagesPrefix, publicBase);
  assert.equal(publicBase.href + '/', new URL('api/v1/', publicHome).href);
  assert.deepEqual(spec.components.schemas.DistrictId.enum, districtIds);
  const apiFiles = [...served.keys()].filter(href => href.startsWith(apiBase)).sort();
  const openApiFiles = Object.keys(spec.paths).flatMap(template => expand(template, districtIds))
    .map(path => relativeBase.href + path).sort();
  assert.deepEqual(openApiFiles, apiFiles);
  const indexFiles = Object.values(files).flatMap(template => expand(template, districtIds))
    .map(path => new URL(path, indexUrl).href).sort();
  assert.deepEqual(indexFiles, [...apiFiles, openApiUrl.href].sort());

  const docs = [served.get(fromLocal('llms.txt').href), await readFile(readme, 'utf8')];
  let projectReferences = 0;
  for (const doc of docs) {
    for (const [href] of doc.matchAll(/https:\/\/[^\s)<>]+/g)) {
      const target = new URL(href);
      if (target.origin !== publicHome.origin) continue;
      assert.ok(target.href.startsWith(publicHome.href), href);
      const local = fromLocal(target.href.slice(publicHome.href.length));
      assert.ok(local.href === home.href || served.has(local.href), href);
      projectReferences++;
    }
  }
  assert.ok(projectReferences > 0);

  const notFound = served.get(fromLocal('404.html').href);
  for (const path of ['api/v1/closure/54.json', 'unlisted/deep/path.html']) {
    const target = fromLocal(path);
    await verify(target, 404, 'text/html', 'HEAD');
    assert.equal(await (await verify(target, 404, 'text/html')).text(), notFound);
    const stylesheet = notFound.match(/<link rel="stylesheet" href="([^"]+)"/)[1];
    const returnLink = notFound.match(/<a class="return-home" href="([^"]+)"/)[1];
    assert.equal(new URL(returnLink, target).href, home.href);
    assert.ok(served.has(new URL(stylesheet, target).href));
  }
  console.log(JSON.stringify({ basePath: pagesPrefix, files: servedFiles.length, apiFiles: apiFiles.length, projectReferences, requests }));
} finally {
  server.close();
}
