import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';
import { selectComparison } from '../site/assets/access.mjs';
import { siteFingerprint } from './files.mjs';
import { pagesPrefix, startServer } from './serve.mjs';

const directory = new URL('../submission/screens/', import.meta.url);
const api = new URL('../site/api/v1/', import.meta.url);
const read = async name => JSON.parse(await readFile(new URL(name, api), 'utf8'));
const baseline = await read('districts.json');
const { pollingPlaces } = await read('polling-places.json');
const closure = await read('closure/5.json');
const digits = number => new Intl.NumberFormat('ja-JP').format(number) + '人';
const scenario = { closedId: 5, destinationId: 6 };
const current = selectComparison(baseline, null, null, 20, 'bus_walk');
const example = selectComparison(baseline, closure, scenario.destinationId, 20, 'bus_walk');
const siteSha256 = siteFingerprint();
const capture = !process.argv.includes('--check-only');
const { server, url } = await startServer({ prefix: pagesPrefix });
await mkdir(directory, { recursive: true });

const sizes = { 1440: { width: 1440, height: 900 }, 390: { width: 390, height: 844 } };
const viewSettings = (viewport, mobile) => ({
  viewport, locale: 'ja-JP', deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile
});

async function measure(page) {
  await page.evaluate(() => scrollTo(0, 0));
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() => {
    const viewportPx = document.documentElement.clientWidth;
    const scrollWidthPx = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
    const rect = selector => document.querySelector(selector).getBoundingClientRect();
    const settings = rect('#settings');
    const results = rect('.results');
    const targets = [...document.querySelectorAll('select, button, .top-links a, summary, .site-footer a, .mobile-settings')]
      .map(node => node.getBoundingClientRect()).filter(box => box.width && box.height);
    return {
      viewportPx, scrollWidthPx, overflowPx: Math.max(0, scrollWidthPx - viewportPx),
      minimumControlHeightPx: Math.floor(Math.min(...targets.map(box => box.height))),
      minimumControlWidthPx: Math.floor(Math.min(...targets.map(box => box.width))),
      settingsPosition: settings.right <= results.left ? 'left' : settings.top >= results.bottom ? 'below' : 'overlap',
      firstView: {
        primaryCountTopPx: Math.round(rect('#hero-number').top),
        comparisonCountsTopPx: Math.round(Math.max(rect('#current-over').top, rect('#changed-over').top)),
        mapsTopPx: Math.round(Math.max(rect('#before-map').top, rect('#after-map').top)),
        mapsBottomPx: Math.round(Math.max(rect('#before-map').bottom, rect('#after-map').bottom))
      }
    };
  });
}

async function chooseScenario(page, closure, destinationId) {
  await page.selectOption('#closed', String(closure.closedId));
  await page.locator('#destination:enabled').waitFor();
  assert.equal(await page.locator('#destination option').count(), closure.candidates.length + 1);
  await page.selectOption('#destination', String(destinationId));
}

const compareExample = page => chooseScenario(page, closure, scenario.destinationId);

async function checkExtraEngine(engine) {
  let browser;
  let page;
  const viewport = sizes[390];
  try {
    browser = await engine.launch({ timeout: 15000 });
    page = await browser.newPage(viewSettings(viewport, engine === webkit));
  } catch {
    await browser?.close();
    return { engine: engine.name(), status: 'unavailable' };
  }
  try {
    await page.goto(url);
    await page.locator('#closed:enabled').waitFor();
    const initial = await measure(page);
    await compareExample(page);
    await page.click('#apply');
    assert.equal((await page.locator('#hero-number').textContent()).replaceAll(/\s/g, ''), digits(example.newOver));
    const applied = await measure(page);
    for (const result of [initial, applied]) {
      assert.equal(result.viewportPx, viewport.width);
      assert.equal(result.overflowPx, 0);
    }
    return {
      engine: engine.name(), version: browser.version(), status: 'measured', viewport,
      states: { initial, closure: applied }, overflow390Px: Math.max(initial.overflowPx, applied.overflowPx)
    };
  } finally {
    await browser.close();
  }
}

async function checkContrast(page) {
  const ratios = await page.evaluate(() => {
    const paint = (selector, property) => getComputedStyle(document.querySelector(selector))[property];
    const luminance = color => {
      const rgb = color.match(/[\d.]+/g).map(channel => Number(channel) / 255)
        .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
      return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    };
    const pair = (foreground, background) => {
      const [low, high] = [luminance(foreground), luminance(background)].sort((a, b) => a - b);
      return Number(((high + 0.05) / (low + 0.05)).toFixed(2));
    };
    const card = paint('.hero', 'backgroundColor');
    return {
      mainText: pair(paint('h1', 'color'), paint('html', 'backgroundColor')),
      populationNote: pair(paint('#hero-population', 'color'), card),
      primaryCount: pair(paint('#hero-number', 'color'), card),
      selectBorder: pair(paint('#closed', 'borderTopColor'), paint('#closed', 'backgroundColor')),
      boundaryOnLand: pair(paint('#before-map svg > path', 'stroke'), paint('#before-map svg > path', 'fill')),
      boundaryOnWater: pair(paint('#before-map svg > path', 'stroke'), paint('#before-map svg > rect', 'fill'))
    };
  });
  for (const [name, ratio] of Object.entries(ratios)) {
    assert.ok(ratio >= (['mainText', 'populationNote', 'primaryCount'].includes(name) ? 4.5 : 3), name);
  }
  return ratios;
}

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined });
  const layouts = [];
  const screenshots = [];
  const longDestinationLayouts = [];
  let platformFonts, contrastRatios, comparisonWithoutRoutes;
  for (const [width, viewport] of Object.entries(sizes)) {
    const context = await browser.newContext(viewSettings(viewport, width === '390'));
    const page = await context.newPage();
    const errors = [];
    const requests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('request', request => requests.push({ url: request.url(), method: request.method(), type: request.resourceType() }));
    const values = async () => ({
      hero: (await page.locator('#hero-number').textContent()).replaceAll(/\s/g, ''),
      current: (await page.locator('#current-over').textContent()).replaceAll(/\s/g, ''),
      changed: (await page.locator('#changed-over').textContent()).replaceAll(/\s/g, '')
    });
    const verify = async result => assert.deepEqual(await values(), {
      hero: result.newOver === null ? 'データなし' : digits(result.newOver),
      current: digits(result.city.current.over),
      changed: digits(result.city.changed.over)
    });

    const checkLayout = async state => {
      const layout = await measure(page);
      const { firstView } = layout;
      assert.equal(layout.viewportPx, Number(width));
      assert.equal(layout.overflowPx, 0);
      assert.equal(layout.settingsPosition, width === '390' ? 'below' : 'left');
      assert.ok(layout.minimumControlHeightPx >= 44);
      assert.ok(layout.minimumControlWidthPx >= 44);
      assert.ok(firstView.primaryCountTopPx < firstView.comparisonCountsTopPx);
      assert.ok(firstView.comparisonCountsTopPx < firstView.mapsTopPx);
      assert.ok(firstView.mapsBottomPx <= viewport.height);
      layouts.push({ viewport, state, ...layout });
      if (capture) {
        const image = `${width}-${state}.png`;
        await page.screenshot({ path: new URL(image, directory).pathname, fullPage: true, animations: 'disabled' });
        screenshots.push({ viewport, state, image });
      }
    };

    await page.goto(url);
    await page.locator('#closed:enabled').waitFor();
    assert.equal(await page.locator('#closed option').count(), baseline.districts.length + 1);
    assert.match(await page.locator('#hero-state').textContent(), /未設定/);
    await verify(current);
    await checkLayout('initial');

    if (width === '390') {
      await page.locator('.mobile-settings').click();
      assert.equal(await page.locator('#settings').evaluate(node => node === document.activeElement), true);
    }
    await compareExample(page);
    assert.match(await page.locator('#draft-state').textContent(), /編集中/);
    await verify(current);
    if (width === '390') await checkLayout('draft');
    await page.click('#apply');
    await verify(example);
    assert.match(await page.locator('#hero-state').textContent(), /適用中の案/);
    await checkLayout('closure');
    assert.ok(await page.locator('#apply').isDisabled());
    assert.match(await page.locator('#draft-state').textContent(), /選んだ閉鎖案を適用中/);

    if (width === '390') {
      contrastRatios = await checkContrast(page);
      const session = await context.newCDPSession(page);
      await session.send('DOM.enable');
      await session.send('CSS.enable');
      const { root } = await session.send('DOM.getDocument');
      platformFonts = {};
      for (const selector of ['#new-label', '#changed-target', '#after-map svg text', '#hero-number']) {
        const { nodeId } = await session.send('DOM.querySelector', { nodeId: root.nodeId, selector });
        const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId });
        platformFonts[selector] = [...new Set(fonts.map(font => font.familyName))];
      }
      await session.detach();
    }

    const alternative = closure.candidates.find(candidate => candidate.destinationId !== scenario.destinationId);
    await page.selectOption('#destination', String(alternative.destinationId));
    assert.match(await page.locator('#draft-state').textContent(), /編集中/);
    assert.ok(await page.locator('#apply').isEnabled());
    await verify(example);
    await page.selectOption('#mode', 'walk');
    await verify(selectComparison(baseline, closure, scenario.destinationId, 20, 'walk'));
    await page.selectOption('#threshold', '15');
    await verify(selectComparison(baseline, closure, scenario.destinationId, 15, 'walk'));
    assert.match(await page.locator('#conditions-note').textContent(), /編集中でも現在の比較結果にすぐ反映/);
    await page.selectOption('#threshold', '20');
    await page.selectOption('#mode', 'bus_walk');
    await page.selectOption('#destination', '');
    assert.match(await page.locator('#draft-state').textContent(), /「代替先の投票所」を選んでください/);
    assert.ok(await page.locator('#apply').isDisabled());
    assert.ok(await page.locator('#destination-selection').isHidden());
    await page.selectOption('#closed', '');
    assert.match(await page.locator('#draft-state').textContent(), /適用中の案を解除するには「取り消す」/);
    assert.doesNotMatch(await page.locator('#draft-state').textContent(), /変更案を比較/);
    assert.ok(await page.locator('#apply').isDisabled());
    assert.ok(await page.locator('#reset').isEnabled());
    await verify(example);
    await compareExample(page);

    for (const mode of baseline.assumptions.modes) {
      await page.selectOption('#mode', mode);
      for (const limit of baseline.assumptions.thresholdsMinutes) {
        await page.selectOption('#threshold', String(limit));
        await verify(selectComparison(baseline, closure, scenario.destinationId, limit, mode));
      }
    }
    await page.click('#reset');
    await verify(selectComparison(baseline, null, null, 30, 'bus_walk'));
    assert.equal(await page.locator('#closed').inputValue(), '');
    assert.equal(await page.locator('#closed').evaluate(node => node === document.activeElement), true);
    assert.match(await page.locator('#draft-state').textContent(), /「閉鎖する投票所」を選んでください/);

    const longClosure = await read('closure/49.json');
    const longCandidate = longClosure.candidates.find(option => option.destinationId === 61);
    const longPlace = pollingPlaces.find(place => place.id === longCandidate.destinationId);
    await chooseScenario(page, longClosure, longPlace.id);
    const selection = page.locator('#destination-selection');
    assert.ok(await selection.isVisible());
    assert.equal(await selection.textContent(), `第${longPlace.id}区 ${longPlace.name}（${longCandidate.distanceKm.toFixed(2)} km）`);
    const textLayout = await selection.evaluate(node => {
      const range = document.createRange();
      range.selectNodeContents(node);
      const box = node.getBoundingClientRect();
      const lines = [...range.getClientRects()];
      return {
        lines: lines.length,
        fits: lines.length > 0 && lines.every(line => line.left >= box.left && line.right <= box.right
          && line.top >= box.top && line.bottom <= box.bottom)
      };
    });
    assert.ok(textLayout.fits);
    assert.equal((await measure(page)).overflowPx, 0);
    longDestinationLayouts.push({ viewport, text: await selection.textContent(), ...textLayout });

    for (const district of baseline.districts.filter(row => row.estimatedPopulation === null)) {
      const missing = await read(`closure/${district.id}.json`);
      const destinationId = missing.candidates[0].destinationId;
      await chooseScenario(page, missing, destinationId);
      await page.click('#apply');
      await verify(selectComparison(baseline, missing, destinationId, 30, 'bus_walk'));
      assert.ok(await page.locator('#hero-comparability').isVisible());
      assert.match(await page.locator('#hero-comparability').textContent(), /人口推計がないため/);
      assert.match(await page.locator('#impact-note').textContent(), /人口推計なし/);
      assert.ok((await page.locator('#impact-body td').allTextContents()).every(text => text === '人口推計なし'));
      assert.match(await page.locator('#transition-note').textContent(), /両案で片道時間を出せた人 人口推計なし/);
      assert.match(await page.locator('#transition-note').textContent(), /新たに経路未算定 人口推計なし/);
    }

    await page.selectOption('#threshold', '20');
    const uncalculatedAfter = await read('closure/65.json');
    await chooseScenario(page, uncalculatedAfter, 68);
    await page.click('#apply');
    const changedUnavailable = selectComparison(baseline, uncalculatedAfter, 68, 20, 'bus_walk');
    await verify(changedUnavailable);
    assert.equal(changedUnavailable.district.transition.comparable, 0);
    assert.ok(changedUnavailable.city.changed.over < changedUnavailable.city.current.over);
    assert.equal(changedUnavailable.city.changed.uncalculated - changedUnavailable.city.current.uncalculated,
      changedUnavailable.district.estimatedPopulation);
    const { city, district } = changedUnavailable;
    const warning = page.locator('#hero-comparability');
    assert.ok(await warning.isVisible());
    const message = await warning.textContent();
    assert.equal(message,
      `変更案では対象区${digits(district.estimatedPopulation)}全員の経路が未算定のため、改善・悪化を比較できません。 ` +
      `全市で片道時間を出せた人は ${digits(city.current.estimated)} → ${digits(city.changed.estimated)}。`);
    assert.match(await page.locator('#impact-note').textContent(), /変更案は対象区の全員の経路が未算定/);
    comparisonWithoutRoutes = { closedId: uncalculatedAfter.closedId, destinationId: 68, city, message };

    const uncalculated = await read('closure/68.json');
    const destinationId = uncalculated.candidates[0].destinationId;
    await chooseScenario(page, uncalculated, destinationId);
    await page.click('#apply');
    await verify(selectComparison(baseline, uncalculated, destinationId, 20, 'bus_walk'));
    assert.match(await page.locator('#impact-note').textContent(), /現状は対象区の全員の経路が未算定/);

    assert.equal(await page.locator('#app-error').isVisible(), false);
    assert.deepEqual(errors, []);
    assert.deepEqual(await context.cookies(), []);
    assert.ok(requests.every(request => request.url.startsWith(url) && request.method === 'GET'));
    assert.ok(requests.filter(request => request.type === 'fetch').every(request => request.url.endsWith('.json')));
    await context.close();
  }
  const notFound = await browser.newPage();
  const missingUrl = new URL('api/v1/closure/54.json', url);
  assert.equal((await notFound.goto(missingUrl.href)).status(), 404);
  const returnLink = await notFound.locator('.return-home').getAttribute('href');
  assert.equal(new URL(returnLink, missingUrl).href, url);
  await notFound.locator('.return-home').click();
  await notFound.locator('#closed:enabled').waitFor();
  await notFound.close();

  const noScript = await browser.newContext({ ...viewSettings(sizes[390], true), javaScriptEnabled: false });
  const staticPage = await noScript.newPage();
  await staticPage.goto(url);
  await staticPage.locator('#method summary').click();
  const staticSources = staticPage.locator('#source-list li');
  assert.equal(await staticSources.count(), baseline.sources.length);
  for (const source of baseline.sources) {
    const pageLink = source.id === 'district-pdf' ? source.url : source.page;
    const row = staticSources.filter({ has: staticPage.locator(`a[href="${pageLink}"]`) });
    assert.ok(await row.isVisible(), source.id);
    assert.match(await row.innerText(), /CC[ _]BY[ _]4\.0|e-Stat 利用規約|市公式サイトの著作権欄/);
  }
  await noScript.close();

  const extraEngines = await Promise.all([webkit, firefox].map(checkExtraEngine));
  const results = {
    browser: `Chromium ${browser.version()}`, basePath: pagesPrefix,
    dataVersion: baseline.dataVersion, siteSha256, scenario: { ...scenario, thresholdMinutes: 20, mode: 'bus_walk', newOver: example.newOver },
    overflow390Px: Math.max(...layouts.filter(check => check.viewport.width === 390).map(check => check.overflowPx)),
    screenshots, layouts, contrastRatios, platformFonts, extraEngines, longDestinationLayouts, comparisonWithoutRoutes,
    verified: ['initial', 'candidate_options', 'selection_before_apply', 'closure_comparison', 'all_thresholds_and_modes',
      'draft_and_applied_states', 'draft_conditions_update_applied_results', 'mobile_settings_link', 'reset', 'missing_population',
      'all_routes_uncalculated_before', 'all_routes_uncalculated_after', 'long_destination_text',
      'touch_target_size', 'settings_position', 'horizontal_overflow', 'three_results_in_first_view', 'contrast_ratios', 'not_found_return_link',
      'sources_without_javascript', 'no_javascript_errors', 'no_cookies', 'same_origin_get_only']
  };
  assert.equal(siteFingerprint(), siteSha256, '検証中に site/ が変更されました。');
  await writeFile(new URL('check.json', directory), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results));
} finally {
  await browser?.close();
  server.close();
}
