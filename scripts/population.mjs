import { parseCsv } from '../packages/transit-core/dist/index.js';
import { centroid } from './geo.mjs';

const aliases = new Map(Object.entries({
  '旅篭町': '旅籠町',
  '御廐町': '御厩町',
  '東浜町一丁目': '東浜町',
  '新田町丙': '新田町',
  '国分寺町新居甲': '国分寺町新居',
  '国分寺町福家甲': '国分寺町福家',
  '国分寺町福家乙': '国分寺町福家'
}));
const numeric = value => /^\d+$/.test(value) ? Number(value) : null;
const push = (map, key, value) => {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(value);
};

export function populationInputs(censusText, localText, shapes, places, pdfUrl, splitAudit = null) {
  const cityRows = parseCsv(censusText.split(/\r?\n/).slice(4).join('\n'))
    .filter(row => row['市区町村コード'] === '37201' && row['男女'] === '総数')
    .map(row => ({
      name: row['大字・町名'] + row['字・丁目名'],
      code: row['町丁字コード'],
      level: Number(row['地域階層レベル']),
      population: numeric(row['（再掲）65歳以上'])
    }));
  const municipalPopulation = cityRows.find(row => row.level === 1)?.population;
  if (!Number.isInteger(municipalPopulation)) throw new Error('高松市全体の公表値がありません');

  const names = new Map();
  for (const row of cityRows.filter(row => row.level > 1)) push(names, row.name, row);
  const assigned = new Map();
  const districtRows = new Map(places.map(p => [p.id, []]));
  const incomplete = new Map(places.map(p => [p.id, 0]));
  const input = parseCsv(localText);
  const covered = new Set();

  for (const row of input) {
    if (!row['町字'] || row['出典URL'] !== pdfUrl) throw new Error('手元の区域表の列または出典URLが不正です');
    const id = Number(row['投票区'].normalize('NFKC').match(/^第(\d+)区$/)?.[1]);
    if (!districtRows.has(id)) throw new Error('手元の区域表に対象外の投票区があります');
    covered.add(id);
    const name = row['町字'];
    const exact = names.get(name) ?? [];
    const matches = exact.length ? exact : (names.get(aliases.get(name)) ?? []);
    const leaves = matches.filter(row => row.level === 2 || row.level === 4);
    const parents = matches.filter(row => row.level === 3);
    const match = leaves.length === 1 ? leaves[0] : parents.length === 1 ? parents[0] : null;
    if (!match) {
      incomplete.set(id, incomplete.get(id) + 1);
      continue;
    }
    if (!assigned.has(match.code)) assigned.set(match.code, { ...match, ids: new Set() });
    assigned.get(match.code).ids.add(id);
  }
  if (covered.size !== places.length) throw new Error('手元の区域表の投票区に欠損があります');

  let estimatedPopulation = 0, numericAreas = 0, areasWithCentroid = 0, parentTotals = 0;
  const matched = [...assigned.values()];
  const split = matched.filter(row => row.ids.size > 1);
  if (splitAudit !== null) {
    const key = (code, ids) => [code, ...[...ids].sort()].join('/');
    const calculated = split.map(row => key(row.code, [...row.ids].map(id => `第${id}区`))).sort();
    const supplied = parseCsv(splitAudit).map(row =>
      key(row['小地域コード'], row['またがる区'].split('；'))
    ).sort();
    if (calculated.join('\n') !== supplied.join('\n')) throw new Error('手元の分割照合表と再集計が一致しません');
  }
  for (const row of matched) {
    if (row.level === 3 && matched.some(child => child.level === 4 && child.code.startsWith(row.code))) {
      throw new Error('小地域の親の合計と子行が二重に選択されています');
    }
    if (row.population === null) continue;
    numericAreas++;
    if (row.level === 3) parentTotals++;
    // 町全体の合計を使用する場合は、同じコード接頭辞の境界を面積でまとめる。
    const geometry = row.level === 3
      ? [...shapes.entries()].filter(([code]) => code.startsWith(row.code)).flatMap(([, parts]) => parts)
      : shapes.get(row.code) ?? [];
    const point = centroid(geometry);
    if (point) areasWithCentroid++;
    estimatedPopulation += row.population;

    const ids = [...row.ids].sort((a, b) => a - b);
    const shared = Math.floor(row.population / ids.length);
    ids.forEach((id, index) => {
      const population = shared + Number(index < row.population % ids.length);
      districtRows.get(id).push({ point, population });
    });
  }
  if (estimatedPopulation > municipalPopulation) throw new Error('推計人口が公表の市人口を超えています');

  return {
    districtRows, incomplete,
    counts: {
      censusMunicipalRows: cityRows.length,
      censusSmallAreaRows: cityRows.filter(row => row.level > 1).length,
      smallAreasInBoundary: shapes.size,
      matchedCensusAreas: matched.length,
      numericAreas, areasWithCentroid, parentTotals, splitAreas: split.length,
      privateRowsUnmatched: [...incomplete.values()].reduce((total, n) => total + n, 0),
      municipalPopulation, estimatedPopulation,
      populationOutsideEstimate: municipalPopulation - estimatedPopulation
    }
  };
}
