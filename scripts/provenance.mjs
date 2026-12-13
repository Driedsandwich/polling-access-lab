import { createHash } from 'node:crypto';
import { unzipSync } from 'fflate';
import { read as readShape } from 'shapefile';

export const sha256 = body => createHash('sha256').update(body).digest('hex');

export async function readBoundary(body) {
  const files = unzipSync(body);
  const member = extension => {
    const entry = Object.entries(files).find(([name]) => name.endsWith(extension));
    if (!entry) throw new Error(`小地域境界の ${extension} がありません`);
    return entry[1];
  };
  const shape = await readShape(member('.shp'), member('.dbf'), { encoding: 'shift_jis' });
  // e-Stat may reorder same-code records in the ZIP it generates for each request.
  const features = shape.features.map(feature =>
    JSON.stringify([feature.properties.KEY_CODE.trim(), feature.geometry])
  ).sort();
  const contentSha256 = createHash('sha256')
    .update(member('.prj')).update('\0').update(features.join('\n')).digest('hex');
  return { features: features.map(row => JSON.parse(row)), contentSha256 };
}

export async function contentHash(id, body) {
  return id === 'areas' ? (await readBoundary(body)).contentSha256 : sha256(body);
}
