import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'vitest';
import { mapMarkup } from '../site/assets/map.mjs';

const api = new URL('../site/api/v1/', import.meta.url);
const read = (path, base = api) => JSON.parse(readFileSync(new URL(path, base), 'utf8'));
const { pollingPlaces } = read('polling-places.json');
const { districtIds } = read('index.json');
const geography = read('../site/assets/map.json', import.meta.url);

const elements = (svg, tag, key) => [...svg.matchAll(new RegExp(`<${tag} data-${key}="[^"]+"[^>]*>`, 'g'))].map(match => ({
  ...Object.fromEntries([...match[0].matchAll(/([a-z-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value])),
  order: match.index
}));

function distanceToSegment(x, y, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const along = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - x1 - along * dx, y - y1 - along * dy);
}

function checkMap(size, initial, selected) {
  const svg = mapMarkup(geography, pollingPlaces, size);
  const points = elements(svg, 'circle', 'place');
  const labels = elements(svg, 'rect', 'label');
  const leaders = elements(svg, 'path', 'leader').map(leader => ({
    ...leader, segments: [...leader.d.matchAll(/M([\d.]+),([\d.]+)L([\d.]+),([\d.]+)/g)]
  }));
  assert.deepEqual(points.map(point => Number(point['data-place'])).sort((a, b) => a - b), districtIds);
  assert.deepEqual(labels.map(label => Number(label['data-label'])).sort((a, b) => a - b), selected);
  assert.deepEqual(leaders.map(leader => leader['data-leader']), labels.map(label => label['data-label']));
  for (const point of points) {
    const id = Number(point['data-place']);
    const x = Number(point.cx), y = Number(point.cy);
    const radius = Number(point.r) + Number(point['stroke-width']) / 2;
    assert.ok(radius > 0);
    assert.deepEqual([point.cx, point.cy], initial.get(id));
    if (selected.includes(id)) {
      assert.ok(point.order > Math.max(...labels.map(label => label.order)));
      for (const other of points.filter(candidate => candidate !== point)) {
        const otherRadius = Number(other.r) + Number(other['stroke-width']) / 2;
        assert.ok(Math.hypot(x - other.cx, y - other.cy) >= radius + otherRadius, `投票所 ${id}`);
      }
    }
    for (const label of labels) {
      const left = Number(label.x), top = Number(label.y);
      const right = left + Number(label.width), bottom = top + Number(label.height);
      const clearance = radius + Number(label['stroke-width']) / 2;
      assert.ok(Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom)) > clearance);
    }
    for (const leader of leaders.filter(line => line['data-leader'] !== point['data-place'])) {
      for (const [, ...coords] of leader.segments) {
        assert.ok(distanceToSegment(x, y, ...coords.map(Number)) > radius + Number(leader['stroke-width']) / 2);
      }
    }
  }
  for (const [index, leader] of leaders.entries()) {
    const [, , , endX, endY] = leader.segments.at(-1);
    const label = labels[index];
    assert.equal(Number(endX), Number(label.x) + Number(label.width) / 2);
    assert.equal(Number(endY), Number(label.y) + (index === 0 ? Number(label.height) : 0));
  }
  if (leaders.length === 2) {
    const verticalRange = leader => leader.segments.flatMap(([, , y1, , y2]) => [Number(y1), Number(y2)]);
    assert.ok(Math.max(...verticalRange(leaders[0])) <= Math.min(...verticalRange(leaders[1])));
  }
}

test.each([[196, 260], [194, 253]])('%i × %i の地図で全閉鎖案の点・ラベル・引出線を検査', (width, height) => {
  const size = { width, height };
  const initial = new Map(elements(mapMarkup(geography, pollingPlaces, size), 'circle', 'place')
    .map(point => [Number(point['data-place']), [point.cx, point.cy]]));
  let scenarios = 0;
  for (const id of districtIds) {
    checkMap({ ...size, focusId: id }, initial, [id]);
    for (const { destinationId } of read(`closure/${id}.json`).candidates) {
      checkMap({ ...size, focusId: destinationId, closedId: id }, initial, [id, destinationId].sort((a, b) => a - b));
      scenarios++;
    }
  }
  console.log(JSON.stringify({ width, height, scenarios, pointOcclusions: 0 }));
});
