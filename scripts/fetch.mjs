import { contentHash, sha256 } from './provenance.mjs';
import { execFile } from 'node:child_process';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { sources } from './sources.mjs';

const pinnedUrl = new URL('../data/manifests/source-manifest.json', import.meta.url);
const cacheUrl = new URL('../.cache/raw/', import.meta.url);
const refresh = process.argv.includes('--refresh');
await mkdir(cacheUrl, { recursive: true });

const entries = await Promise.all(sources.map(async source => {
  const url = new URL(source.file, cacheUrl);
  const temporary = new URL(source.file + '.download', cacheUrl);
  const { stdout } = await promisify(execFile)('curl', [
    '--fail', '--silent', '--show-error', '--location', '--retry', '2', '--max-time', '90',
    '--write-out', '%{url_effective}', '--output', decodeURIComponent(temporary.pathname), source.url
  ]);
  const body = await readFile(temporary);
  const digest = sha256(body);
  if (!body.length) throw new Error(`空の原本: ${source.id}`);
  await rename(temporary, url);
  return { ...source, finalUrl: stdout, retrievedAt: new Date().toISOString(), bytes: body.length, sha256: digest, contentSha256: await contentHash(source.id, body) };
}));
const manifest = { sources: entries };
await writeFile(new URL('source-manifest.json', cacheUrl), JSON.stringify(manifest, null, 2) + '\n');

if (refresh) {
  await writeFile(pinnedUrl, JSON.stringify(manifest, null, 2) + '\n');
} else {
  const pinned = JSON.parse(await readFile(pinnedUrl, 'utf8'));
  const changed = entries.filter(item => pinned.sources.find(s => s.id === item.id)?.contentSha256 !== item.contentSha256);
  if (changed.length) {
    throw new Error(`収録版から変わった原本: ${changed.map(s => s.id).join(', ')}。内容を確認後、更新は npm run fetch -- --refresh。`);
  }
}
console.log(JSON.stringify(entries.map(({id, bytes, sha256}) => ({id, bytes, sha256})), null, 2));
