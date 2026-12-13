import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { fileUrls, siteFingerprint } from './files.mjs';
import { selectComparison } from '../site/assets/access.mjs';
import { escapeXml, mapMarkup } from '../site/assets/map.mjs';

const root = new URL('../', import.meta.url);
const load = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const put = (path, content) => writeFileSync(new URL(path, root), content);
const data = load('data/processed/access.json');
const map = load('data/processed/map.json');
const baseline = load('site/api/v1/districts.json');
const read = load('site/api/v1/polling-places.json');
const screens = load('submission/screens/check.json');
assert.deepEqual(screens.dataVersion, data.dataVersion);
assert.equal(screens.siteSha256, siteFingerprint(), '画面の検証記録を npm run screens -- --check-only で更新してください。');
const a = data.assumptions;
const closed = load('site/api/v1/closure/5.json');
const comparison = selectComparison(baseline, closed, 6, a.defaultThresholdMinutes, a.defaultMode);
const figurePath = 'submission/figures/';
mkdirSync(new URL(figurePath, root), { recursive: true });

const color = { ink: '#20343b', muted: '#425b64', teal: '#176b80', bg: '#f5f7f8', line: '#cbd9de' };
const nfmt = new Intl.NumberFormat('ja-JP');
const format = number => number === null ? 'データなし' : nfmt.format(number);
const numberUnit = (number, unit) => number === null ? format(number) : format(number) + unit;
const people = number => numberUnit(number, '人');
const text = (x, y, value, size = 16, fill = color.ink, weight = 400, align = 'start') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${align}">${escapeXml(value)}</text>`;
const rect = (x, y, w, h, fill, radius = 0, stroke = 'none') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}" stroke="${stroke}"/>`;
const group = (x, y, content) => `<g transform="translate(${x},${y})">${content}</g>`;
const svg = (label, width, height, content) => `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title" lang="ja" xml:lang="ja">
<title id="title">${escapeXml(label)}</title>
<g font-family="system-ui, Noto Sans CJK JP, sans-serif">${rect(0, 0, width, height, color.bg)}${content}</g>
</svg>
`;
const version = `データ版 ${data.dataVersion.retrievedOn} / ${data.dataVersion.sha256Prefix}`;
const method = `65歳以上・徒歩＋直通バス・片道${a.defaultThresholdMinutes}分超・日曜の試算 ${a.departureFrom}以降出発・${a.returnBy}までに帰宅`;
const attribution = '出典　高松市、ことでんバス、総務省統計局（e-Stat）、国土交通省（国土数値情報）';

function comparisonPanel(x, label, state, placeId, active) {
  const place = read.pollingPlaces.find(row => row.id === placeId);
  const counts = comparison.city[state];
  const district = comparison.district[state];
  return [
    rect(x, 178, 432, 444, '#fff', 8, color.line),
    text(x + 216, 206, label, 19, color.ink, 700, 'middle'),
    text(x + 216, 226, `全市・片道${a.defaultThresholdMinutes}分超 ／ 片道時間を算定 ${people(counts.estimated)}`, 14, color.muted, 400, 'middle'),
    text(x + 216, 266, people(counts.over), 38, color.teal, 750, 'middle'),
    rect(x + 1, 276, 430, 253, '#eef6fa'),
    group(x + 119, 276, mapMarkup(map, read.pollingPlaces, { focusId: placeId, closedId: active ? comparison.closedId : null, width: 194, height: 253 })),
    text(x + 14, 553, `${active ? '代替先' : '閉鎖対象'}　第${place.id}区 ${place.name}`, 16, color.ink, 700),
    text(x + 14, 579, `第${comparison.closedId}投票区　片道${a.defaultThresholdMinutes}分超 ${people(district.over)}`, 16, color.ink),
    text(x + 14, 604, `片道時間の中央値 ${numberUnit(district.distribution.medianMinutes, '分')} ／ 対象区の経路未算定 ${people(district.uncalculated)}`, 14, color.muted)
  ].join('');
}
put(figurePath + 'comparison.svg', svg('投票所を閉じる案の左右比較', 956, 728, [
  text(38, 40, '投票所まで何分　現状と変更案', 26, color.ink, 700),
  text(38, 66, `第${comparison.closedId}区から第${comparison.destinationId}区の投票所へ　${method}`, 14, color.muted),
  rect(38, 80, 880, 84, '#fff', 8, color.line),
  text(478, 115, `片道${a.defaultThresholdMinutes}分を新たに超える人　${people(comparison.newOver)}`, 25, color.teal, 750, 'middle'),
  text(478, 143, `両案で片道時間を出せた人のうち、基準以内から基準超えに変わる人。基準以内に戻る人 ${people(comparison.district.transition.relieved)}`, 14, color.muted, 400, 'middle'),
  comparisonPanel(38, '現状', 'current', comparison.closedId, false),
  comparisonPanel(486, '変更案', 'changed', comparison.destinationId, true),
  text(38, 646, '投票所の位置図　○ 現状の閉鎖対象・変更案の代替先　× 変更案で閉鎖', 14, color.ink),
  text(38, 669, `${a.populationYear}年国勢調査の小地域別${a.minimumAge}歳以上人口を投票区に配分した推計`, 14, color.muted),
  text(38, 692, attribution, 13, color.muted),
  text(38, 713, version + ` ／ 車なし・歩く速さ ${a.walkingSpeedKmh} km/h`, 13, color.muted)
].join('')));

function districtBars() {
  const rows = baseline.districts.map(row => ({
    id: row.id, estimatedPopulation: row.estimatedPopulation, ...row.current[a.defaultMode].thresholds[a.defaultThresholdMinutes]
  }));
  const maximum = Math.max(...rows.map(row => row.over ?? 0));
  const tickSize = 500;
  const ceiling = Math.ceil(maximum / tickSize) * tickSize;
  const cols = [rows.slice(0, Math.ceil(rows.length / 2)), rows.slice(Math.ceil(rows.length / 2))];
  const col = (list, left) => {
    const x = left + 82;
    const ratio = 330 / ceiling;
    const firstY = 118, step = 21;
    const axis = [];
    for (let tick = 0; tick <= ceiling; tick += tickSize) {
      const at = x + tick * ratio;
      axis.push(text(at, 94, format(tick), 12, color.muted, 400, 'middle'));
      axis.push(`<path d="M${at} 102v${list.length * step}" stroke="#d7e2e7"/>`);
    }
    const bars = list.map((row, i) => {
      const y = firstY + i * step;
      const width = row.over === null ? 0 : row.over * ratio;
      const label = row.estimatedPopulation === null ? '人口推計なし'
        : row.over === null && row.uncalculated > 0 ? `全員の経路未算定（${people(row.uncalculated)}）`
        : format(row.over);
      return [
        text(left + 65, y, `${row.id === comparison.closedId ? '● ' : ''}第${row.id}区`, 13, color.ink, 600, 'end'),
        width > 0 ? rect(x, y - 9, width, 10, row.id === comparison.closedId ? '#0d5064' : '#397e8f', 2) : '',
        text(x + width + 6, y, label, 12, color.muted, 550)
      ].join('');
    });
    return [...axis, ...bars].join('');
  };
  return svg('投票区別の基準を超える65歳以上人口', 1060, 904, [
    text(28, 39, '投票区ごとの基準超過人口（現状）', 26, color.ink, 700),
    text(28, 64, method + ' ／ 人口は推計・単位は人　● 比較図の閉鎖対象', 14, color.muted),
    col(cols[0], 27),
    col(cols[1], 546),
    text(28, 861, `経路未算定 ${people(baseline.city[a.defaultMode][a.defaultThresholdMinutes].uncalculated)} ／ 人口の配分対象外 ${people(data.counts.populationOutsideEstimate)}`, 13, color.muted),
    text(28, 883, attribution + ' ／ ' + version, 13, color.muted)
  ].join(''));
}
put(figurePath + 'district-over-threshold.svg', districtBars());

put(figurePath + 'polling-places-and-stops.svg', svg('高松市の投票所とことでんバス停留所', 790, 707, [
  text(30, 38, '高松市の投票所とことでんバス停留所', 25, color.ink, 700),
  text(30, 66, '施設・停留所・行政界の位置', 15, color.muted),
  group(30, 85, mapMarkup(map, read.pollingPlaces, { width: 730, height: 532, showStops: true })),
  '<circle cx="38" cy="639" r="4.5" fill="#286d82" stroke="#fff"/><circle cx="210" cy="639" r="3" fill="#4b606c"/>',
  text(51, 645, `投票所 ${format(read.pollingPlaces.length)}か所`, 15),
  text(223, 645, `停留所 ${format(map.stops.length)}点（乗り場別）`, 15),
  text(30, 671, '出典　高松市オープンデータ・ことでんバス（CC BY 4.0）・国土交通省「国土数値情報」', 13, color.muted),
  text(30, 691, version, 12, color.muted)
].join('')));

const reports = { standard: load('.cache/test-results.json') };
if (process.argv.includes('--include-iga')) reports.igaIntegration = load('.cache/test-iga-results.json');
const testSuites = Object.fromEntries(Object.entries(reports).map(([name, report]) => {
  assert.ok(report.numTotalTests > 0);
  assert.equal(report.numTotalTests, report.numPassedTests);
  return [name, { total: report.numTotalTests, passed: report.numPassedTests }];
}));
execFileSync(process.execPath, [fileURLToPath(new URL('node_modules/typescript/bin/tsc', root)), '--noEmit'], { cwd: root });
const sizes = path => fileUrls(new URL(path + '/', root)).map(file => statSync(file).size);
const client = new Client({ name: 'polling-access-lab-submission', version: '1.0.0' });
await client.connect(new StdioClientTransport({
  command: process.execPath, args: [fileURLToPath(new URL('mcp/server.mjs', root))], stderr: 'pipe'
}));
const tools = (await client.listTools()).tools.map(tool => tool.name);
await client.close();

const siteBytes = sizes('site').reduce((sum, bytes) => sum + bytes, 0);
const processedBytes = sizes('data/processed').reduce((sum, bytes) => sum + bytes, 0);
const facts = {
  title: '投票所まで何分',
  description: '各比較は投票所を仮に1か所閉じた場合の試算です。どの投票所についても、高松市が閉鎖を計画・検討していることや、実際の閉鎖案を示すものではありません。',
  scope: { prefecture: '香川県', municipality: '高松市', municipalityCode: '37201', excludedDistrictId: 54 },
  dataVersion: data.dataVersion,
  counts: data.counts,
  attributes: {
    pollingPlace: Object.keys(read.pollingPlaces[0]).length,
    district: Object.keys(baseline.districts[0]).length,
    candidate: Object.keys(closed.candidates[0]).length,
    source: Object.keys(data.sources[0]).length,
    assumptions: Object.keys(a).length
  },
  baseline: Object.fromEntries(a.modes.map(mode => [mode, baseline.city[mode][a.defaultThresholdMinutes]])),
  comparison: {
    closedId: comparison.closedId, destinationId: comparison.destinationId,
    mode: comparison.mode, thresholdMinutes: comparison.thresholdMinutes,
    newOver: comparison.newOver, city: comparison.city, district: comparison.district
  },
  headline_candidates: [
    `推計${people(comparison.newOver)}。第${comparison.closedId}区の投票所を仮に閉じて第${comparison.destinationId}区へ移す場合に、両案で片道時間を出せた${a.minimumAge}歳以上のうち、新たに片道${comparison.thresholdMinutes}分を超える人数（徒歩＋直通バス）。`,
    `推計${people(comparison.city.current.over)}。高松市全体の現状で、片道${comparison.thresholdMinutes}分を超える${a.minimumAge}歳以上の人数（徒歩＋直通バス）。`,
    `推計${people(comparison.city.changed.over)}。第${comparison.closedId}区の投票所を仮に閉じて第${comparison.destinationId}区へ移す場合に、高松市全体で片道${comparison.thresholdMinutes}分を超える${a.minimumAge}歳以上の人数（徒歩＋直通バス）。`
  ],
  assumptions: a,
  feed: data.feed,
  verification: {
    testsTotal: Object.values(testSuites).reduce((total, suite) => total + suite.total, 0),
    testsPassed: Object.values(testSuites).reduce((total, suite) => total + suite.passed, 0),
    testSuites, tscErrors: 0,
    siteBytes, processedBytes, siteAndProcessedBytes: siteBytes + processedBytes,
    apiFiles: sizes('site/api/v1').length, mcpTools: tools,
    screenSiteSha256: screens.siteSha256, browser: screens.browser, overflow390Px: screens.overflow390Px,
    minControlHeightPx: Math.min(...screens.layouts.map(result => result.minimumControlHeightPx)),
    minControlWidthPx: Math.min(...screens.layouts.map(result => result.minimumControlWidthPx)),
    platformFonts: screens.platformFonts,
    extraEngines: screens.extraEngines.map(({ engine, status, version, overflow390Px }) => ({ engine, status, version, overflow390Px })),
    browserChecks: screens.verified.length
  }
};
put('submission/facts.json', JSON.stringify(facts, null, 2) + '\n');
console.log(JSON.stringify(facts.verification));
