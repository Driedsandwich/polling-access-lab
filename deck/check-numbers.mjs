import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const facts = JSON.parse(read('../submission/facts.json'));
const deck = read('./index.html');
const formatter = new Intl.NumberFormat('en-US', { maximumFractionDigits: 20 });
const errors = [];
const entries = [];
const image = label => `画面・${label}`;
const cropReadings = {
  'screenshot-hero': [
    ['comparison.thresholdMinutes','20分'], ['comparison.newOver','2,204人'],
    ['comparison.closedId','第5区'], ['comparison.destinationId','第6区'],
    ['comparison.district.transition.relieved','0人'], ['assumptions.populationYear','2020年','raw'],
    ['assumptions.minimumAge','65歳以上'], ['assumptions.walkingSpeedKmh','3 km/h'],
    ['comparison.thresholdMinutes','20分'], ['assumptions.departureFrom','07:00'], ['assumptions.returnBy','19:00'],
  ],
  'screenshot-settings': [['comparison.closedId','第5区']],
  'screenshot-conditions': [],
  'screenshot-maps': [
    ['comparison.thresholdMinutes','20分'], ['comparison.city.current.over','53,075人'],
    ['comparison.city.changed.over','55,279人'], ['comparison.closedId','5区'], ['comparison.closedId','5区'],
  ],
  'screenshot-counts': [['comparison.city.current.over','53,075人'], ['comparison.city.changed.over','55,279人']],
  'screenshot-uncomputed': [
    ['comparison.city.current.uncalculated','493人'], ['comparison.closedId','第5区'],
    ['comparison.city.changed.uncalculated','493人'], ['comparison.destinationId','第6区'],
  ],
  'screenshot-details': [
    ['comparison.closedId','第5投票区'], ['assumptions.minimumAge','65歳以上'],
    ['comparison.district.estimatedPopulation','2,967人'], ['comparison.thresholdMinutes','20 分'],
    ['comparison.district.current.over','589人'], ['comparison.district.changed.over','2,793人'],
    ['comparison.district.current.distribution.medianMinutes','16.03分'],
    ['comparison.district.changed.distribution.medianMinutes','39.98分'],
    ['comparison.district.current.distribution.p90Minutes','9割','decile'],
    ['comparison.district.current.distribution.p90Minutes','67.23分'],
    ['comparison.district.changed.distribution.p90Minutes','93.47分'],
    ['comparison.district.current.uncalculated','0人'], ['comparison.district.changed.uncalculated','0人'],
    ['assumptions.minimumAge','65歳以上'], ['counts.estimatedPopulation','115,019人'],
    ['counts.populationOutsideEstimate','251人'], ['comparison.district.transition.newlyUncalculated','0人'],
    ['comparison.district.transition.comparable','2,967人'],
  ],
  'screenshot-header': [],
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
const getFact = path => path.split('.').reduce((value, key) => Object.hasOwn(value ?? {}, key) ? value[key] : undefined, facts);
const stripTags = html => html.replace(/<!--[\s\S]*?-->|<[^>]*>/g, ' ');
const digit = /[0-9０-９]/u;

function expected(value, path, format) {
  switch (format) {
    case 'raw': return typeof value === 'number' ? String(value) : undefined;
    case 'length': return Array.isArray(value) ? String(value.length) : undefined;
    case 'percentile': return leaf(path).match(/^p(\d+)Minutes$/)?.[1];
    case 'decile': return leaf(path).match(/^p(\d)0Minutes$/)?.[1];
    case 'width': return leaf(path).match(/^overflow(\d+)Px$/)?.[1];
    case 'excerpt': return typeof value === 'string' ? value.match(/(\d+)か所/)?.[1] : undefined;
    case undefined: return typeof value === 'number' ? formatter.format(value) : typeof value === 'string' ? value : undefined;
    default: return undefined;
  }
}

function record(page, path, written, format, options = {}) {
  const value = getFact(path);
  const spelling = expected(value, path, format);
  const { prefix, suffix, location = '本文' } = options;
  const exact = prefix !== undefined || suffix !== undefined
    ? written === `${prefix ?? ''}${spelling}${suffix ?? ''}`
    : location === '本文' ? written === spelling : written.match(/[0-9]+(?:[,.:-][0-9]+)*/g)?.join('') === spelling;
  const matched = value !== undefined && spelling !== undefined && exact;
  if (!matched) errors.push(`p${page} ${path}: ${JSON.stringify(written)} / ${JSON.stringify(spelling)}`);
  entries.push({ page, path, written, value, location, matched });
}

const sections = [...deck.matchAll(/<section\s([^>]*\bclass="slide[^\"]*"[^>]*)>([\s\S]*?)<\/section>/g)];
if (!sections.length) errors.push('資料の section がありません');
for (const [index, [, tag, body]] of sections.entries()) {
  const page = index + 1;
  const remainder = body.replace(/<span\s([^>]*\bdata-fact="[^"<>]+"[^>]*)>([^<>]*)<\/span>/g, (_, attrs, written) => {
    const prefix = attribute(attrs, 'data-prefix');
    const suffix = attribute(attrs, 'data-suffix');
    if (digit.test(`${prefix ?? ''}${suffix ?? ''}`)) errors.push(`p${page} 数字を単位・接頭語に含めています`);
    record(page, attribute(attrs, 'data-fact'), written, attribute(attrs, 'data-format'), { prefix, suffix });
    return '';
  });
  if (digit.test(stripTags(remainder))) errors.push(`p${page} (${attribute(tag, 'id')}) に出典未指定の数字があります`);
  if (/<span\b[^>]*\bdata-fact=/.test(remainder)) errors.push(`p${page} に照合できない数値マークがあります`);
  for (const [, crop] of body.matchAll(/class="crop (screenshot-[\w-]+)"/g)) {
    const readings = cropReadings[crop];
    if (!readings) {
      errors.push(`p${page} 未登録の切り出し ${crop}`);
      continue;
    }
    for (const [path, written, format] of readings) {
      record(page, path, written, format, { location: image(crop) });
    }
  }
}

const cell = value => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ');
const table = [
  '<!-- numbers:start -->',
  '| 頁 | 資料での書き方 | 掲載箇所 | facts.json の欄の道 | 欄の値 |',
  '| --- | --- | --- | --- | --- |',
  ...entries.map(row => `| ${row.page} | ${cell(row.written)} | ${row.location} | \`${row.path}\` | \`${cell(JSON.stringify(row.value))}\` |`),
  '<!-- numbers:end -->',
].join('\n');
if (process.argv.includes('--print-table')) {
  console.log(table);
} else {
  const ledger = read('./NUMBERS.md').match(/<!-- numbers:start -->[\s\S]*?<!-- numbers:end -->/)?.[0];
  if (ledger !== table) errors.push('NUMBERS.md の表が資料と一致しません（--print-table で更新）');
}

const form = read('./FORM_FIELDS.md');
const titles = ['作品概要', '実用度', '完成度', '挑戦度'];
const formChars = {};
const visibleNumbers = new Set(entries.filter(row => row.matched).flatMap(row => row.written.match(/[0-9]+(?:[,.][0-9]+)*/g) ?? []));
for (const title of titles) {
  const field = form.match(new RegExp(`^## ${title}\\n\\n([\\s\\S]+?)\\n\\n（空白を除き(\\d+)字）$`, 'm'));
  if (!field) {
    errors.push(`フォームの欄または字数がありません ${title}`);
    continue;
  }
  const [, content, stated] = field;
  const count = [...content.replace(/\s/gu, '')].length;
  formChars[title] = count;
  if (count > 200 || count !== Number(stated)) errors.push(`フォームの字数 ${title}: ${count}字 / 表記 ${stated}字`);
  for (const token of content.match(/[0-9]+(?:[,.][0-9]+)*/g) ?? []) {
    if (!visibleNumbers.has(token)) errors.push(`資料にないフォームの数 ${title}: ${token}`);
  }
}

const corrections = read('./NUMBERS.md').match(/^## 改訂原稿からの修正\n([\s\S]*)/m)?.[1] ?? '';
const fixed = (corrections.match(/^\d+\. /gm) ?? []).length;
const report = { total: entries.length, matched: entries.filter(row => row.matched).length, fixed_from_draft: fixed, form_chars: formChars, errors };
if (!process.argv.includes('--print-table')) console.log(JSON.stringify(report, null, 2));
else if (errors.length) console.error(errors.join('\n'));
if (errors.length) process.exitCode = 1;
