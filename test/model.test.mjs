import { expect, test } from 'vitest';
import { accessTimes, summarize, transitions } from '../scripts/model.mjs';
import { centroid, landLookup } from '../scripts/geo.mjs';

const point = [134, 34];
const home = { point, land: 1, stops: [{ stop_id: 'A' }] };
const distant = { point: [134.6, 34], land: 1, stops: [{ stop_id: 'B' }] };
const ride = (leave, arrive) => ({ leave_at: { sec: leave }, arrive_at: { sec: arrive }, total_min: (arrive - leave) / 60 });

test('往復は投票時間を挟み19時まで、行きが短いだけの便は数えない', () => {
  const now = 7 * 3600;
  const evening = 19 * 3600;
  const outbound = [ride(now, now + 66 * 60), ride(evening - 30 * 60, evening - 20 * 60)];
  const search = back => back[0].stop_id === 'A' ? outbound : [ride(evening - 15 * 60, evening)];
  expect(accessTimes(home, distant, search)).toEqual({ walk: null, bus_walk: 66 });
  expect(accessTimes(home, distant, () => [])).toEqual({ walk: null, bus_walk: null });
});

test('バス利用条件でも徒歩を選べ、異なる陸地への徒歩は未算定', () => {
  const nearby = { point: [134.006, 34], land: 1, stops: [] };
  const walk = accessTimes(home, nearby, () => []);
  expect(walk.walk).toBeGreaterThan(0);
  expect(walk.bus_walk).toBe(walk.walk);
  expect(accessTimes(home, { ...nearby, land: 2 }, () => [])).toEqual({ walk: null, bus_walk: null });
});

test('閾値ちょうどは超過から除外。人口加重分位と未算定の変化を保持', () => {
  const before = [{ walk: 20, population: 10 }, { walk: 30, population: 4 }, { walk: null, population: 5 }];
  const after = [{ walk: 20.1, population: 10 }, { walk: 19, population: 4 }, { walk: 90, population: 5 }];
  expect(summarize(before, 'walk')).toMatchObject({
    distribution: { medianMinutes: 20, p90Minutes: 30 },
    thresholds: { 20: { over: 4, estimated: 14, uncalculated: 5 } }
  });
  expect(transitions(before, after, 'walk')[20]).toEqual({
    newOver: 10, relieved: 4, newlyUncalculated: 0, newlyCalculated: 5, comparable: 14
  });
  expect(summarize([{ walk: null, population: 9 }], 'walk').thresholds[20].over).toBeNull();
});

test('重心は大きい部分ほど強く効き、離島の中と海上で陸地を区別', () => {
  const rectangle = (x, y, width, height) => [[[x,y],[x+width,y],[x+width,y+height],[x,y+height],[x,y]]];
  const main = rectangle(0, 0, 2, 2);
  const island = rectangle(5, 0, 1, 1);
  expect(centroid([main, island])).toEqual([1.9, .9]);
  const lookup = landLookup([main, island]);
  expect(lookup([5.5, .5])).toBe(1);
  expect(lookup([2.02, 1])).toBe(0);
});
