import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { apiIndex, assumptionsInfo, closureOptions, districtAccess, pollingPlaces, selectComparison, selectDistrict } from '../site/assets/access.mjs';
import { fileUrls } from '../scripts/files.mjs';
import { distanceKm } from '../scripts/geo.mjs';
import { contentHash } from '../scripts/provenance.mjs';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
const data = json('data/processed/access.json');
const api = 'site/api/v1/';
const baseline = json(api + 'districts.json');
const map = json('data/processed/map.json');

describe('収録版', () => {
  test('有効70投票区と70投票所、第54区の欠番、第63区の公式座標', () => {
    expect(data.places.map(p => p.id)).toEqual(data.districts.map(d => d.id));
    expect(new Set(data.places.map(p => p.id)).size).toBe(70);
    expect(data.places.some(p => p.id === 54)).toBe(false);
    expect(data.places.find(p => p.id === 63)).toMatchObject({
      name: '国分寺図書館研修展示室', latitude: 34.29706944, longitude: 133.95999528, sourceIds: ['library', 'district-pdf']
    });
  });

  test('付属の原本マニフェスト、フィードと小地域集計の実測値', async () => {
    const manifest = json('data/manifests/source-manifest.json');
    expect(manifest.sources).toHaveLength(7);
    for (const {file, contentSha256, ...source} of manifest.sources) {
      expect(source.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(source.bytes).toBeGreaterThan(0);
      expect(typeof Date.parse(source.retrievedAt)).toBe('number');
      expect(new Date(source.retrievedAt).toISOString()).toBe(source.retrievedAt);
      expect(source.termsUrl).toMatch(/^https:\/\//);
      expect(source.quote).toBeTruthy();
      expect(data.sources.find(s => s.id === source.id)).toEqual({ ...source, contentSha256 });
      const raw = '.cache/raw/' + file;
      if (existsSync(raw)) expect(await contentHash(source.id, readFileSync(raw))).toBe(contentSha256);
    }
    expect(data.counts).toMatchObject({
      districts: 70, pollingPlaces: 70, gtfsStops: 658, gtfsTrips: 1034, sundayTrips: 435,
      censusSmallAreaRows: 277, smallAreasInBoundary: 245, matchedCensusAreas: 228,
      numericAreas: 219, areasWithCentroid: 219, splitAreas: 53, parentTotals: 7, privateRowsUnmatched: 9,
      municipalPopulation: 115270, estimatedPopulation: 115019, populationOutsideEstimate: 251, closureOptions: 350
    });
    expect(data.feed.end).toBe('2027-03-31');
    expect(map.stops).toHaveLength(data.counts.cityMapStops);
    expect(map.boundary.length).toBeGreaterThan(0);
    expect(json('site/assets/map.json')).toEqual(map);
  });

  test('近い順の別会場を各区で5か所、全350件', () => {
    let total = 0;
    for (const district of data.districts) {
      const own = data.places.find(p => p.id === district.id);
      const rank = data.places.filter(p => p !== own).map(p => ({
        id: p.id, distance: distanceKm([own.longitude, own.latitude], [p.longitude, p.latitude])
      })).sort((a, b) => a.distance - b.distance || a.id - b.id);
      expect(district.candidates.map(c => c.destinationId)).toEqual(rank.slice(0, 5).map(p => p.id));
      total += district.candidates.length;
    }
    expect(total).toBe(data.counts.closureOptions);
  });

  test('市全体の既定値と推計人口の保存', () => {
    expect(baseline.city.bus_walk['20']).toEqual({ over: 53075, estimated: 114526, uncalculated: 493 });
    expect(baseline.city.walk['20'].over).toBe(60690);
    expect(baseline.districts.reduce((sum, d) => sum + (d.estimatedPopulation ?? 0), 0)).toBe(115019);
    for (const row of baseline.districts) {
      for (const mode of data.assumptions.modes) {
        const { thresholds } = row.current[mode];
        expect(thresholds[15].over ?? 0).toBeGreaterThanOrEqual(thresholds[20].over ?? 0);
        expect(thresholds[20].over ?? 0).toBeGreaterThanOrEqual(thresholds[30].over ?? 0);
        expect(thresholds[20].estimated + thresholds[20].uncalculated).toBe(row.estimatedPopulation ?? 0);
      }
    }
  });
});

describe('公開 API と画面の共通関数', () => {
  test('索引・現状・位置・仮定・全閉鎖ファイルは同じ関数の出力', () => {
    expect(json(api + 'index.json')).toEqual(apiIndex(data));
    expect(baseline).toEqual(districtAccess(data));
    expect(json(api + 'polling-places.json')).toEqual(pollingPlaces(data));
    expect(json(api + 'assumptions.json')).toEqual(assumptionsInfo(data));
    const closureFiles = readdirSync(api + 'closure');
    expect(closureFiles).toHaveLength(70);
    for (const {id} of data.places) expect(json(api + 'closure/' + id + '.json')).toEqual(closureOptions(data, id));
  });

  test('画面と同じ関数で全2100通りの選択結果と人口の整合を検査', () => {
    let scenarios = 0;
    for (const {id} of data.places) {
      const closure = json(api + 'closure/' + id + '.json');
      for (const option of closure.candidates) {
        for (const mode of data.assumptions.modes) for (const limit of data.assumptions.thresholdsMinutes) {
          const result = selectComparison(baseline, closure, option.destinationId, limit, mode);
          const { current, changed, transition } = result.district;
          expect(current).toEqual(selectDistrict(baseline, id, limit, mode).current);
          expect(changed.over).toBe(option.changed[mode].thresholds[limit].over);
          expect(result.district.changes.overDelta).toBe(current.over === null || changed.over === null ? null : changed.over - current.over);
          expect(result.newOver).toBe(option.transitions[mode][limit].newOver);
          expect(result.city.changed.estimated + result.city.changed.uncalculated).toBe(data.counts.estimatedPopulation);
          expect(transition.comparable + transition.newlyUncalculated).toBe(current.estimated);
          expect(transition.comparable + transition.newlyCalculated).toBe(changed.estimated);
          if (transition.comparable) expect(transition.newOver + transition.relieved).toBeLessThanOrEqual(transition.comparable);
          scenarios++;
        }
      }
    }
    expect(scenarios).toBe(2100);
  });

  test('初期、実行、データなし、不正な入力、異なる版の妥当性', () => {
    const closure = json(api + 'closure/5.json');
    expect(selectComparison(baseline, null, null, 20, 'bus_walk').newOver).toBe(0);
    expect(selectComparison(baseline, closure, 6, 20, 'bus_walk').newOver).toBe(2204);
    expect(selectDistrict(baseline, 50, 20, 'bus_walk').current.over).toBeNull();
    expect(() => selectComparison(baseline, closure, 5, 20, 'bus_walk')).toThrow(RangeError);
    expect(() => selectDistrict(baseline, 54, 20, 'walk')).toThrow(RangeError);
    expect(() => selectDistrict(baseline, 5, 17, 'walk')).toThrow(RangeError);
    expect(() => selectComparison(baseline, {...closure, dataVersion: {sha256Prefix: 'older'}}, 6, 20, 'bus_walk')).toThrow();
  });

  test('公開URL・ローカル用の相対URL・GETのみの OpenAPI 3.1 と公開ディレクトリのデータ境界', () => {
    const spec = json('site/openapi.json');
    expect(spec.openapi).toBe('3.1.0');
    expect(spec.servers.map(server => server.url)).toEqual([
      'https://driedsandwich.github.io/polling-access-lab/api/v1', './api/v1'
    ]);
    for (const item of Object.values(spec.paths)) expect(Object.keys(item)).toEqual(['get']);
    const files = ['site', 'data/processed'].flatMap(path => fileUrls(new URL('../' + path + '/', import.meta.url)));
    expect(files.reduce((total, path) => total + statSync(path).size, 0)).toBeLessThan(20_000_000);
    for (const path of files.filter(path => path.pathname.endsWith('.json'))) {
      const raw = readFileSync(path, 'utf8');
      expect(raw).not.toMatch(/番地の範囲|KEY_CODE|町丁字コード|国勢調査の小地域のコード|_private_inputs/);
    }
  });
});
