import { readdirSync } from 'node:fs';

export function fileUrls(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const name = encodeURIComponent(entry.name);
    if (entry.isDirectory()) return fileUrls(new URL(name + '/', directory));
    return entry.isFile() ? [new URL(name, directory)] : [];
  });
}
