import { selectComparison } from './access.mjs';
import { escapeXml, mapMarkup } from './map.mjs';

const get = id => document.getElementById(id);
const closed = get('closed');
const destination = get('destination');
const threshold = get('threshold');
const mode = get('mode');
const apply = get('apply');
const reset = get('reset');
const status = get('app-error');
const countFormatter = new Intl.NumberFormat('ja-JP');
const count = number => number === null ? 'データなし' : countFormatter.format(number);
const people = number => number === null ? 'データなし' : `${count(number)}人`;
const minutes = number => number === null ? 'データなし' : `${count(number)}分`;
const modeNames = { walk: '徒歩のみ', bus_walk: '徒歩＋直通バス' };
const missingPopulation = '人口推計なし';
const allRoutesUncalculated = (population, result) => population > 0 && result.uncalculated === population;

let places, baseline, geography, assumptions;
let draft = null;
let applied = null;
let requestId = 0;
let lastMap = '';
const closureCache = new Map();

async function readJson(path) {
  const response = await fetch(new URL(path, import.meta.url), { credentials: 'omit' });
  if (!response.ok) throw new Error(`データを読めませんでした（HTTP ${response.status}）。`);
  return response.json();
}

function reportError(error) {
  status.textContent = error.message;
  status.hidden = false;
}
function clearError() {
  status.hidden = true;
}
function addOption(select, value, label) {
  select.add(new Option(label, value));
}

function place(id) {
  const site = places.find(row => row.id === id);
  return `第${site.id}区 ${site.name}`;
}

function setNumber(id, value) {
  const node = get(id);
  node.classList.toggle('missing', value === null);
  node.replaceChildren(document.createTextNode(count(value)));
  if (value !== null) {
    const unit = document.createElement('small');
    unit.textContent = '人';
    node.append(unit);
  }
}

function renderMap(id, label, options) {
  const width = 196, height = 260;
  get(id).innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(label)}">${mapMarkup(geography, places, { width, height, ...options })}</svg>`;
}

function tableRow(label, current, changed) {
  const row = document.createElement('tr');
  const header = document.createElement('th');
  header.scope = 'row';
  header.textContent = label;
  row.append(header);
  for (const value of [current, changed]) row.insertCell().textContent = value;
  return row;
}

function renderDistricts(limit, travelMode, comparison) {
  const fragment = document.createDocumentFragment();
  for (const district of baseline.districts) {
    const row = document.createElement('div');
    row.className = 'district-row';
    const label = document.createElement('span');
    label.textContent = place(district.id);
    const value = document.createElement('strong');
    const current = district.current[travelMode].thresholds[limit];
    const changed = comparison.closedId === district.id ? comparison.district.changed : null;
    value.textContent = district.estimatedPopulation === null ? missingPopulation
      : changed ? `${people(current.over)} → ${people(changed.over)}` : people(current.over);
    row.append(label, value);
    if (current.uncalculated || changed?.uncalculated || district.unmatchedAreaRows) {
      const note = document.createElement('small');
      note.textContent = [
        current.uncalculated || changed?.uncalculated
          ? `経路未算定 ${people(current.uncalculated)}${changed ? ' → ' + people(changed.uncalculated) : ''}` : '',
        district.unmatchedAreaRows ? '対応を確認できない区域あり' : ''
      ].filter(Boolean).join(' ／ ');
      row.append(note);
    }
    fragment.append(row);
  }
  get('district-rows').replaceChildren(fragment);
}

function renderDraftState() {
  const node = get('draft-state');
  const isCurrent = applied && Number(closed.value) === applied.closure.closedId
    && Number(destination.value) === applied.destinationId;
  const canApply = Boolean(draft && destination.value && !isCurrent);
  const cancel = applied ? ' 適用中の案を解除するには「取り消す」を押してください。' : '';
  node.dataset.pending = String(canApply);
  apply.disabled = !canApply;
  reset.disabled = !closed.value && !applied;
  const selection = get('destination-selection');
  selection.hidden = !destination.value;
  selection.textContent = destination.value ? destination.selectedOptions[0].textContent : '';
  if (isCurrent) {
    node.textContent = '選んだ閉鎖案を適用中です。' + cancel;
  } else if (canApply) {
    node.textContent = '編集中。「変更案を比較」で結果に反映します。';
  } else if (!closed.value) {
    node.textContent = '「閉鎖する投票所」を選んでください。' + cancel;
  } else if (draft) {
    node.textContent = '「代替先の投票所」を選んでください。' + cancel;
  } else {
    node.textContent = (status.hidden ? '代替先の候補を読み込み中です。' : '閉鎖する投票所を選び直してください。') + cancel;
  }
}

function render() {
  const limit = Number(threshold.value);
  const travelMode = mode.value;
  const comparison = selectComparison(baseline, applied?.closure ?? null, applied?.destinationId, limit, travelMode);
  const { city, district } = comparison;
  const isApplied = comparison.closedId !== null;
  const a = assumptions;
  const noPopulation = district?.estimatedPopulation === null;
  const currentAllUncalculated = district && allRoutesUncalculated(district.estimatedPopulation, district.current);
  const changedAllUncalculated = district && allRoutesUncalculated(district.estimatedPopulation, district.changed);

  setNumber('hero-number', comparison.newOver);
  setNumber('current-over', city.current.over);
  setNumber('changed-over', city.changed.over);
  get('new-label').textContent = `片道${limit}分を新たに超える人`;
  get('comparison-caption').textContent = `片道${limit}分を超える人数`;
  get('current-uncalculated').textContent = `全市で片道時間を出せなかった人 ${people(city.current.uncalculated)}`;
  get('changed-uncalculated').textContent = `全市で片道時間を出せなかった人 ${people(city.changed.uncalculated)}`;
  get('hero-state').textContent = isApplied
    ? `適用中の案　第${comparison.closedId}区 → 第${comparison.destinationId}区`
    : '閉鎖案は未設定';
  const heroTransition = get('hero-transition');
  const comparable = district?.transition.comparable > 0;
  heroTransition.hidden = !comparable;
  heroTransition.textContent = comparable ? `基準以内に戻る人 ${people(district.transition.relieved)}` : '';
  const heroComparability = get('hero-comparability');
  const comparability = [];
  if (isApplied && !comparable) {
    const population = people(district.estimatedPopulation);
    if (noPopulation) comparability.push('対象区の人口推計がないため、改善・悪化を比較できません。');
    else if (changedAllUncalculated) comparability.push(`変更案では対象区${population}全員の経路が未算定のため、改善・悪化を比較できません。`);
    else if (currentAllUncalculated) comparability.push(`現状では対象区${population}全員の経路が未算定のため、改善・悪化を比較できません。`);
    else comparability.push('対象区で両案ともに片道時間を出せた人がいないため、改善・悪化を比較できません。');
  } else if (district?.transition.newlyUncalculated > 0) {
    comparability.push(`対象区で新たに経路未算定 ${people(district.transition.newlyUncalculated)}。`);
  }
  if (comparability.length || city.current.estimated !== city.changed.estimated) {
    comparability.push(`全市で片道時間を出せた人は ${people(city.current.estimated)} → ${people(city.changed.estimated)}。`);
  }
  heroComparability.hidden = !comparability.length;
  heroComparability.textContent = comparability.join(' ');
  get('hero-condition').replaceChildren(...[
    `車なし・${modeNames[travelMode]}（歩く速さ ${a.walkingSpeedKmh} km/h）`,
    `片道の基準 ${limit}分`,
    `試算の日曜　${a.departureFrom}以降に出発・${a.returnBy}までに帰宅`
  ].map(condition => {
    const item = document.createElement('li');
    item.textContent = condition;
    return item;
  }));
  get('current-target').textContent = isApplied ? `閉鎖対象　${place(comparison.closedId)}` : '現行の投票所';
  get('changed-target').textContent = isApplied ? `代替先　${place(comparison.destinationId)}` : '未設定のため現状と同じ';
  const mapKey = `${comparison.closedId}/${comparison.destinationId}`;
  if (mapKey !== lastMap) {
    renderMap('before-map', isApplied ? `現状の地図。第${comparison.closedId}区の投票所を強調` : '現状の高松市の投票所の位置', {
      focusId: comparison.closedId
    });
    renderMap('after-map', isApplied ? `変更案の地図。第${comparison.closedId}区を閉鎖し、第${comparison.destinationId}区の投票所へ` : '変更案未設定。現状と同じ投票所の位置', {
      focusId: comparison.destinationId, closedId: comparison.closedId
    });
    lastMap = mapKey;
  }

  get('impact-district').textContent = isApplied ? `第${comparison.closedId}投票区` : '高松市全体';
  let impactNote = '閉鎖案を適用すると、対象の投票区の変化を表示します。';
  if (isApplied) {
    impactNote = noPopulation
      ? '人口推計なし。この投票区では65歳以上人口を配分できませんでした。'
      : `対象区に配分した65歳以上 ${people(district.estimatedPopulation)}（推計）。`;
    if (currentAllUncalculated) impactNote += ' 現状は対象区の全員の経路が未算定です。';
    if (changedAllUncalculated) impactNote += ' 変更案は対象区の全員の経路が未算定です。';
  }
  get('impact-note').textContent = impactNote;
  const current = district?.current ?? city.current;
  const changed = district?.changed ?? city.changed;
  const targetPeople = value => noPopulation ? missingPopulation : people(value);
  const targetMinutes = value => noPopulation ? missingPopulation : minutes(value);
  const rows = [tableRow(`片道 ${limit} 分超（推計）`, targetPeople(current.over), targetPeople(changed.over))];
  if (isApplied) {
    rows.push(tableRow('片道時間の中央値', targetMinutes(current.distribution.medianMinutes), targetMinutes(changed.distribution.medianMinutes)));
    rows.push(tableRow('片道時間\n（9割が収まる時間）', targetMinutes(current.distribution.p90Minutes), targetMinutes(changed.distribution.p90Minutes)));
  }
  rows.push(tableRow(`${isApplied ? '対象区' : '全市'}の経路未算定`, targetPeople(current.uncalculated), targetPeople(changed.uncalculated)));
  get('impact-body').replaceChildren(...rows);
  get('population-note').textContent = `市全体で投票区に配分できた65歳以上は ${people(baseline.counts.estimatedPopulation)}（推計）。集計外の ${people(baseline.counts.populationOutsideEstimate)} は人口を投票区に配分できなかった人です。`;
  const note = get('transition-note');
  note.hidden = !isApplied;
  if (isApplied) {
    note.textContent = [
      `対象区で新たに経路未算定 ${targetPeople(district.transition.newlyUncalculated)}`,
      `両案で片道時間を出せた人 ${targetPeople(district.transition.comparable)}`,
      district.unmatchedAreaRows ? '対応を確認できない区域あり' : ''
    ].filter(Boolean).join(' ／ ');
  }
  renderDraftState();
  renderDistricts(limit, travelMode, comparison);
}

closed.addEventListener('change', async () => {
  clearError();
  const id = Number(closed.value);
  const currentRequest = ++requestId;
  draft = null;
  destination.replaceChildren();
  addOption(destination, '', id ? '候補を読み込み中…' : '先に閉鎖する投票所を選ぶ');
  destination.disabled = true;
  renderDraftState();
  if (!id) return;
  try {
    const data = closureCache.get(id) ?? await readJson(`../api/v1/closure/${id}.json`);
    if (currentRequest !== requestId) return;
    if (data.closedId !== id || data.dataVersion.sha256Prefix !== baseline.dataVersion.sha256Prefix) {
      throw new Error('データの版が一致しません。ページを読み直してください。');
    }
    closureCache.set(id, data);
    draft = data;
    destination.replaceChildren();
    addOption(destination, '', '代替先を選ぶ');
    for (const option of data.candidates) {
      addOption(destination, String(option.destinationId), `${place(option.destinationId)}（${option.distanceKm.toFixed(2)} km）`);
    }
    destination.disabled = false;
  } catch (error) {
    if (currentRequest === requestId) {
      destination.options[0].textContent = '候補のデータなし';
      reportError(error);
    }
  }
  if (currentRequest === requestId) renderDraftState();
});

destination.addEventListener('change', renderDraftState);
apply.addEventListener('click', () => {
  if (!draft || !destination.value) return;
  applied = { closure: draft, destinationId: Number(destination.value) };
  render();
  get('new-label').focus();
});
reset.addEventListener('click', () => {
  applied = null;
  closed.value = '';
  closed.dispatchEvent(new Event('change'));
  closed.focus();
  render();
});
threshold.addEventListener('change', render);
mode.addEventListener('change', render);
document.querySelector('.top-links a[href="#method"]').addEventListener('click', () => { get('method').open = true; });

try {
  const [polling, districts, map, method] = await Promise.all([
    readJson('../api/v1/polling-places.json'),
    readJson('../api/v1/districts.json'),
    readJson('./map.json'),
    readJson('../api/v1/assumptions.json')
  ]);
  if (![polling, method, map].every(row => row.dataVersion.sha256Prefix === districts.dataVersion.sha256Prefix)) {
    throw new Error('データの版が一致しません。ページを読み直してください。');
  }
  places = polling.pollingPlaces;
  baseline = districts;
  geography = map;
  assumptions = baseline.assumptions;
  const a = assumptions;
  for (const row of places) addOption(closed, String(row.id), place(row.id));
  for (const limit of a.thresholdsMinutes) addOption(threshold, String(limit), `${limit}分`);
  closed.disabled = false;
  threshold.disabled = false;
  mode.disabled = false;
  mode.value = a.defaultMode;
  threshold.value = String(a.defaultThresholdMinutes);
  get('scope').textContent = `${count(places.length)}投票区`;
  get('candidate-note').textContent = `閉鎖する投票所から直線距離が近い${a.candidateCount}か所`;
  get('hero-population').textContent = `${a.populationYear}年国勢調査の小地域別${a.minimumAge}歳以上人口を投票区に配分した推計。`;
  get('allocation-note').textContent = `複数の投票区にまたがる${baseline.counts.splitAreas}の照合単位では、人口を該当する区に均等配分し、端数分の人数を区番号の小さい順に1人ずつ配ります。`;
  get('method-conditions').textContent = `徒歩は直線距離の${a.walkingDetourFactor}倍、時速${a.walkingSpeedKmh} km。バスの停留所まで片側徒歩${a.maxWalkToStopMinutes}分以内、会場滞在${a.visitMinutes}分を含め ${a.departureFrom}〜${a.returnBy} に往復できる最短の片道を採用します。日曜 ${a.serviceDate} の時刻表に合わせて家を出る想定です。基準ちょうどは基準以内です。`;
  for (const source of baseline.sources) {
    const line = document.createElement('li');
    const link = document.createElement('a');
    link.href = source.page;
    link.textContent = source.title;
    const license = document.createElement('a');
    license.href = source.license === 'CC BY 4.0' ? 'https://creativecommons.org/licenses/by/4.0/deed.ja' : source.termsUrl;
    license.textContent = source.license;
    line.append(link, '（', license, `） ${source.processing}`);
    get('source-list').append(line);
  }
  get('version').textContent = `収録版 ${baseline.dataVersion.retrievedOn} / ${baseline.dataVersion.sha256Prefix}。バスダイヤの有効期限 ${method.feed.end}。`;
  render();
} catch (error) {
  get('hero-state').textContent = 'データなし';
  reportError(error);
}
