import { readFileSync, writeFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const facts = JSON.parse(read('../submission/facts.json'));
const deck = read('./index.html');
const sources = read('./SOURCES.md');
const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 20 });
const errors = [];
const entries = [];
const image = label => `画面・${label}`;
const closurePath = `../site/api/v1/closure/${facts.comparison.closedId}.json`;
const closure = JSON.parse(read(closurePath));
const cropReadings = {
  'screenshot-settings': [
    ['comparison.closedId','第5区'], ['comparison.destinationId','第6区'],
    [`candidates[destinationId=${facts.comparison.destinationId}].distanceKm`,'1.39','roundedDistance', 'api'],
  ],
  'screenshot-conditions': [['comparison.thresholdMinutes','20分']],
  'screenshot-maps': [
    ['comparison.thresholdMinutes','20分'], ['comparison.city.current.over','53,075人'],
    ['comparison.city.changed.over','55,279人'], ['comparison.closedId','5区'], ['comparison.closedId','5区'],
    ['map-scale-km','5 km',undefined,'source'],
    ['comparison.destinationId','6区'], ['map-scale-km','5 km',undefined,'source'],
  ],
  'screenshot-mobile': [
    ['counts.districts','70投票区'], ['description','1か所','excerpt'], ['description','1か所','excerpt'],
    ['comparison.thresholdMinutes','20分'], ['comparison.newOver','2,204人'],
    ['comparison.closedId','第5区'], ['comparison.destinationId','第6区'],
    ['comparison.district.transition.relieved','0人'], ['assumptions.populationYear','2020年','raw'],
    ['assumptions.minimumAge','65歳以上'], ['assumptions.walkingSpeedKmh','3 km/h'],
    ['comparison.thresholdMinutes','20分'], ['assumptions.departureFrom','07:00'], ['assumptions.returnBy','19:00'],
  ],
};

const attribute = (tag, name) => tag.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1];
const leaf = path => path.split('.').at(-1);
const getValue = (root, path) => path.split('.').reduce((value, key) => Object.hasOwn(value ?? {}, key) ? value[key] : undefined, root);
function getCandidateValue(path) {
  const match = path.match(/^candidates\[destinationId=(\d+)\]\.(.+)$/);
  if (!match) return undefined;
  const [, id, field] = match;
  const candidate = closure.candidates.find(row => row.destinationId === Number(id));
  return getValue(candidate, field);
}
const stripTags = html => html.replace(/<!--[\s\S]*?-->|<[^>]*>/g, ' ');
const digit = /[0-9０-９]/u;
const externalNumbers = new Map();
for (const [, id, value] of sources.matchAll(/^\| <a id="([a-z][a-z0-9-]*)"><\/a>[^|]*\| ([^|\s]+) \|/gm)) {
  if (externalNumbers.has(id)) errors.push(`SOURCES.md の参照が重複しています ${id}`);
  externalNumbers.set(id, value);
}

function expected(value, path, format) {
  switch (format) {
    case 'raw': return typeof value === 'number' ? String(value) : undefined;
    case 'length': return Array.isArray(value) ? String(value.length) : undefined;
    case 'percentile': return leaf(path).match(/^p(\d+)Minutes$/)?.[1];
    case 'decile': return leaf(path).match(/^p(\d)0Minutes$/)?.[1];
    case 'width': return leaf(path).match(/^overflow(\d+)Px$/)?.[1];
    case 'excerpt': return typeof value === 'string' ? value.match(/(\d+)か所/)?.[1] : undefined;
    case 'roundedDistance': return typeof value === 'number' ? value.toFixed(2) : undefined;
    case undefined: return typeof value === 'number' ? formatter.format(value) : typeof value === 'string' ? value : undefined;
    default: return undefined;
  }
}

function record(page, path, written, format, options = {}) {
  const { prefix, suffix, location = '本文', source = 'fact' } = options;
  const value = source === 'api' ? getCandidateValue(path)
    : source === 'source' ? externalNumbers.get(path)
    : getValue(facts, path);
  const spelling = expected(value, path, format);
  const exact = prefix !== undefined || suffix !== undefined
    ? written === `${prefix ?? ''}${spelling}${suffix ?? ''}`
    : location === '本文' ? written === spelling : written.match(/[0-9]+(?:[,.:-][0-9]+)*/g)?.join('') === spelling;
  const matched = value !== undefined && spelling !== undefined && exact;
  if (!matched) errors.push(`p${page} ${path}: ${JSON.stringify(written)} / ${JSON.stringify(spelling)}`);
  entries.push({ page, path, written, value, location, matched, source });
}

const sections = [...deck.matchAll(/<section\s([^>]*\bclass="slide[^\"]*"[^>]*)>([\s\S]*?)<\/section>/g)];
if (!sections.length) errors.push('資料の section がありません');
for (const [index, [, tag, body]] of sections.entries()) {
  const page = index + 1;
  const remainder = body.replace(/<span\s([^>]*\bdata-(?:fact|source|api)="[^"<>]+"[^>]*)>([^<>]*)<\/span>/g, (_, attrs, written) => {
    const prefix = attribute(attrs, 'data-prefix');
    const suffix = attribute(attrs, 'data-suffix');
    const references = ['fact', 'source', 'api'].filter(kind => attribute(attrs, `data-${kind}`) !== undefined);
    const [source] = references;
    if (references.length !== 1) errors.push(`p${page} 数値の出典を一つ指定してください`);
    if (digit.test(`${prefix ?? ''}${suffix ?? ''}`)) errors.push(`p${page} 数字を単位・接頭語に含めています`);
    record(page, attribute(attrs, `data-${source}`), written, attribute(attrs, 'data-format'), { prefix, suffix, source });
    return '';
  });
  if (digit.test(stripTags(remainder))) errors.push(`p${page} (${attribute(tag, 'id')}) に出典未指定の数字があります`);
  if (/<span\b[^>]*\bdata-(?:fact|source|api)=/.test(remainder)) errors.push(`p${page} に照合できない数値マークがあります`);
  for (const [, crop] of body.matchAll(/class="crop (screenshot-[\w-]+)"/g)) {
    const readings = cropReadings[crop];
    if (!readings) {
      errors.push(`p${page} 未登録の切り出し ${crop}`);
      continue;
    }
    for (const [path, written, format, source] of readings) {
      record(page, path, written, format, { location: image(crop), source });
    }
  }
}

const cell = value => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ');
const table = [
  '<!-- numbers:start -->',
  '| 頁 | 資料での書き方 | 掲載箇所 | 出典の欄または行 | 欄の値 |',
  '| --- | --- | --- | --- | --- |',
  ...entries.map(row => {
    const reference = row.source === 'source' ? `[SOURCES.md の数値行](SOURCES.md#${row.path})`
      : row.source === 'api' ? `[振替案の配布データ](${closurePath}) の \`${row.path}\``
      : `\`${row.path}\``;
    return `| ${row.page} | ${cell(row.written)} | ${row.location} | ${reference} | \`${cell(JSON.stringify(row.value))}\` |`;
  }),
  '<!-- numbers:end -->',
].join('\n');
const numbers = read('./NUMBERS.md');
const ledger = numbers.match(/<!-- numbers:start -->[\s\S]*?<!-- numbers:end -->/)?.[0];
const printTable = process.argv.includes('--print-table');
const writeTable = process.argv.includes('--write');
if (!ledger) errors.push('NUMBERS.md に数値表の範囲がありません');
else if (ledger !== table && !printTable && !writeTable) errors.push('NUMBERS.md の表が資料と一致しません（--write で更新）');

const form = read('./FORM_FIELDS.md');
const titles = ['作品概要', '実用度', '完成度', '挑戦度'];
const formChars = {};
const visibleNumbers = new Set(entries.filter(row => row.matched).flatMap(row => row.written.match(/[0-9]+(?:[,.][0-9]+)*/g) ?? []));
for (const title of titles) {
  const field = form.match(new RegExp(`^## ${title}\\n\\n([\\s\\S]+?)\\n\\n（空白を含めて(\\d+)字）$`, 'm'));
  if (!field) {
    errors.push(`フォームの欄または字数がありません ${title}`);
    continue;
  }
  const [, content, stated] = field;
  const count = [...content].length;
  formChars[title] = count;
  if (count > 200 || count !== Number(stated)) errors.push(`フォームの字数 ${title}: ${count}字 / 表記 ${stated}字`);
  for (const token of content.match(/[0-9]+(?:[,.][0-9]+)*/g) ?? []) {
    if (!visibleNumbers.has(token)) errors.push(`資料にないフォームの数 ${title}: ${token}`);
  }
}

if (writeTable && !errors.length) writeFileSync(new URL('./NUMBERS.md', import.meta.url), numbers.replace(ledger, () => table));
const report = { total: entries.length, matched: entries.filter(row => row.matched).length, form_chars: formChars, errors };
if (printTable) {
  console.log(table);
  if (errors.length) console.error(errors.join('\n'));
} else console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exitCode = 1;
