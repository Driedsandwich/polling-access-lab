import { assumptions } from './conditions.mjs';

const toRad = Math.PI / 180;

export function distanceKm(a, b) {
  const dLat = (b[1] - a[1]) * toRad;
  const dLon = (b[0] - a[0]) * toRad;
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(a[1] * toRad) * Math.cos(b[1] * toRad) * Math.sin(dLon / 2) ** 2;
  return assumptions.earthRadiusKm * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function polygons(geometry) {
  if (geometry?.type === 'Polygon') return [geometry.coordinates];
  if (geometry?.type === 'MultiPolygon') return geometry.coordinates;
  return [];
}

function ringMoments(ring) {
  const [x0, y0] = ring[0];
  let area2 = 0, mx = 0, my = 0;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = [ring[i - 1][0] - x0, ring[i - 1][1] - y0];
    const [bx, by] = [ring[i][0] - x0, ring[i][1] - y0];
    const cross = ax * by - bx * ay;
    area2 += cross;
    mx += (ax + bx) * cross;
    my += (ay + by) * cross;
  }
  return area2 === 0 ? [0, x0, y0] : [Math.abs(area2) / 2, x0 + mx / (3 * area2), y0 + my / (3 * area2)];
}

export function centroid(parts) {
  let area = 0, x = 0, y = 0;
  for (const part of parts) {
    part.forEach((ring, index) => {
      const [magnitude, cx, cy] = ringMoments(ring);
      const signed = index === 0 ? magnitude : -magnitude;
      area += signed;
      x += cx * signed;
      y += cy * signed;
    });
  }
  return area > 0 ? [x / area, y / area] : null;
}

function inRing([x, y], ring) {
  let inside = false;
  for (let i = 1; i < ring.length; i++) {
    const [ax, ay] = ring[i - 1], [bx, by] = ring[i];
    if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside;
  }
  return inside;
}

export function inPolygon(point, [outer, ...holes]) {
  return inRing(point, outer) && !holes.some(ring => inRing(point, ring));
}

function segmentDistanceSquared([x, y], [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const length = dx * dx + dy * dy;
  const ratio = length ? Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / length)) : 0;
  return (x - ax - ratio * dx) ** 2 + (y - ay - ratio * dy) ** 2;
}

export function landLookup(parts) {
  const major = parts
    .map(rings => ({ rings, area: ringMoments(rings[0])[0] }))
    .filter(p => p.area >= assumptions.minimumLandPolygonDegreesSquared)
    .sort((a, b) => b.area - a.area);
  return point => {
    const contained = major.findIndex(p => inPolygon(point, p.rings));
    if (contained >= 0) return contained;
    // 施設点・重心が境界の外に落ちる場合は、一番近い主要陸地を採用する。
    let closest = 0, best = Infinity;
    for (const [index, { rings: [ring] }] of major.entries()) {
      for (let i = 1; i < ring.length; i++) {
        const score = segmentDistanceSquared(point, ring[i - 1], ring[i]);
        if (score < best) {
          closest = index;
          best = score;
        }
      }
    }
    return closest;
  };
}

function simplifyLine(points, toleranceSquared) {
  let furthest = -1, score = toleranceSquared;
  for (let i = 1; i < points.length - 1; i++) {
    const distance = segmentDistanceSquared(points[i], points[0], points.at(-1));
    if (distance > score) {
      furthest = i;
      score = distance;
    }
  }
  if (furthest === -1) return [points[0], points.at(-1)];
  return [...simplifyLine(points.slice(0, furthest + 1), toleranceSquared).slice(0, -1),
    ...simplifyLine(points.slice(furthest), toleranceSquared)];
}

export function simplifyBoundary(parts) {
  return parts.map(polygon => polygon.map(ring => {
    const simplified = simplifyLine(ring, 0.000055 ** 2);
    return (simplified.length >= 4 ? simplified : ring)
      .map(point => point.map(value => Number(value.toFixed(6))));
  }));
}
