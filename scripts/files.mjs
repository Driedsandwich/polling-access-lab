import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

export function fileUrls(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const name = encodeURIComponent(entry.name);
    if (entry.isDirectory()) return fileUrls(new URL(name + '/', directory));
    return entry.isFile() ? [new URL(name, directory)] : [];
  });
}

export function siteFingerprint() {
  const site = new URL('../site/', import.meta.url);
  const hash = createHash('sha256');
  for (const path of fileUrls(site).map(file => file.href.slice(site.href.length)).sort()) {
    hash.update(path + '\0');
    hash.update(createHash('sha256').update(readFileSync(new URL(path, site))).digest());
  }
  return hash.digest('hex');
}
