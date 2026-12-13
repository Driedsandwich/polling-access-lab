import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { apiIndex, assumptionsInfo, closureOptions, districtAccess, pollingPlaces } from '../site/assets/access.mjs';
import { openApi } from './openapi.mjs';

const root = new URL('../', import.meta.url);
const data = JSON.parse(await readFile(new URL('data/processed/access.json', root), 'utf8'));
const map = JSON.parse(await readFile(new URL('data/processed/map.json', root), 'utf8'));
const api = new URL('site/api/v1/', root);
await mkdir(new URL('closure/', api), { recursive: true });

const write = (url, value) => writeFile(url, JSON.stringify(value) + '\n');
const index = apiIndex(data);
await Promise.all([
  write(new URL('polling-places.json', api), pollingPlaces(data)),
  write(new URL('districts.json', api), districtAccess(data)),
  write(new URL('assumptions.json', api), assumptionsInfo(data)),
  write(new URL('index.json', api), index),
  write(new URL('site/assets/map.json', root), map),
  write(new URL('site/openapi.json', root), openApi(data)),
  ...data.places.map(({id}) => write(new URL(`closure/${id}.json`, api), closureOptions(data, id)))
]);
console.log(JSON.stringify({ apiFiles: data.places.length + 4, dataVersion: data.dataVersion }));
