import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';
import { selectComparison } from '../site/assets/access.mjs';
import { startServer } from './serve.mjs';

const directory = new URL('../submission/screens/', import.meta.url);
const api = new URL('../site/api/v1/', import.meta.url);
const read = async name => JSON.parse(await readFile(new URL(name, api), 'utf8'));
const baseline = await read('districts.json');
const closure = await read('closure/5.json');
const digits = number => new Intl.NumberFormat('ja-JP').format(number) + '人';
const scenario = { closedId: 5, destinationId: 6 };
const current = selectComparison(baseline, null, null, 20, 'bus_walk');
const example = selectComparison(baseline, closure, scenario.destinationId, 20, 'bus_walk');
const { server, url } = await startServer({ prefix: '/polling-access-lab/' });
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
    const targets = [...document.querySelectorAll('select, button, .top-links a, summary, .site-footer a, .mobile-settings')]
      .map(node => node.getBoundingClientRect()).filter(box => box.width && box.height);
    return {
      viewportPx, scrollWidthPx, overflowPx: Math.max(0, scrollWidthPx - viewportPx),
      minimumControlHeightPx: Math.floor(Math.min(...targets.map(box => box.height))),
      minimumControlWidthPx: Math.floor(Math.min(...targets.map(box => box.width))),
      firstView: {
        primaryCountTopPx: Math.round(rect('#hero-number').top),
        comparisonCountsTopPx: Math.round(Math.max(rect('#current-over').top, rect('#changed-over').top)),
        mapsTopPx: Math.round(Math.max(rect('#before-map').top, rect('#after-map').top)),
        mapsBottomPx: Math.round(Math.max(rect('#before-map').bottom, rect('#after-map').bottom))
      }
    };
  });
}

async function compareExample(page) {
  await page.selectOption('#closed', String(scenario.closedId));
  await page.locator('#destination:enabled').waitFor();
  assert.equal(await page.locator('#destination option').count(), closure.candidates.length + 1);
  await page.selectOption('#destination', String(scenario.destinationId));
}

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
    for (const result of [initial, applied]) assert.equal(result.viewportPx, viewport.width);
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
  const checks = [];
  let platformFonts, contrastRatios;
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

    const screenshot = async state => {
      const layout = await measure(page);
      const { firstView } = layout;
      assert.equal(layout.viewportPx, Number(width));
      assert.equal(layout.overflowPx, 0);
      assert.ok(layout.minimumControlHeightPx >= 44);
      assert.ok(layout.minimumControlWidthPx >= 44);
      assert.ok(firstView.primaryCountTopPx < firstView.comparisonCountsTopPx);
      assert.ok(firstView.comparisonCountsTopPx < firstView.mapsTopPx);
      assert.ok(firstView.mapsBottomPx <= viewport.height);
      const basename = `${width}-${state}.png`;
      await page.screenshot({ path: new URL(basename, directory).pathname, fullPage: true, animations: 'disabled' });
      checks.push({ viewport, state, image: basename, ...layout });
    };

    await page.goto(url);
    await page.locator('#closed:enabled').waitFor();
    assert.equal(await page.locator('#closed option').count(), baseline.districts.length + 1);
    assert.match(await page.locator('#hero-state').textContent(), /未設定/);
    await verify(current);
    await screenshot('initial');

    if (width === '390') {
      await page.locator('.mobile-settings').click();
      assert.equal(await page.locator('#settings').evaluate(node => node === document.activeElement), true);
    }
    await compareExample(page);
    assert.match(await page.locator('#draft-state').textContent(), /編集中/);
    await verify(current);
    if (width === '390') await screenshot('draft');
    await page.click('#apply');
    await verify(example);
    assert.match(await page.locator('#hero-state').textContent(), /適用中の案/);
    await screenshot('closure');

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
    await verify(example);
    await page.selectOption('#closed', '');
    assert.match(await page.locator('#draft-state').textContent(), /編集中/);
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
    const missing = await read('closure/50.json');
    await page.selectOption('#closed', '50');
    await page.locator('#destination:enabled').waitFor();
    await page.selectOption('#destination', String(missing.candidates[0].destinationId));
    await page.click('#apply');
    await verify(selectComparison(baseline, missing, missing.candidates[0].destinationId, 30, 'bus_walk'));

    assert.match(await page.locator('#impact-note').textContent(), /推計人数はデータなし/);
    const uncalculated = await read('closure/68.json');
    await page.selectOption('#closed', '68');
    await page.locator('#destination:enabled').waitFor();
    const destinationId = uncalculated.candidates[0].destinationId;
    await page.selectOption('#destination', String(destinationId));
    await page.click('#apply');
    await verify(selectComparison(baseline, uncalculated, destinationId, 30, 'bus_walk'));
    assert.match(await page.locator('#impact-note').textContent(), /現状は対象区の全員の経路が未算定/);

    assert.equal(await page.locator('#app-error').isVisible(), false);
    assert.deepEqual(errors, []);
    assert.deepEqual(await context.cookies(), []);
    assert.ok(requests.every(request => request.url.startsWith(url) && request.method === 'GET'));
    assert.ok(requests.filter(request => request.type === 'fetch').every(request => request.url.endsWith('.json')));
    await context.close();
  }
  const notFound = await browser.newPage();
  await notFound.goto(new URL('404.html', url).href);
  const returnLink = await notFound.locator('.return-home').getAttribute('href');
  assert.equal(new URL(returnLink, new URL('api/v1/closure/54.json', url)).href, url);
  await notFound.locator('.return-home').click();
  await notFound.locator('#closed:enabled').waitFor();
  await notFound.close();

  const extraEngines = await Promise.all([webkit, firefox].map(checkExtraEngine));
  const results = {
    browser: `Chromium ${browser.version()}`, basePath: '/polling-access-lab/',
    dataVersion: baseline.dataVersion, scenario: { ...scenario, thresholdMinutes: 20, mode: 'bus_walk', newOver: example.newOver },
    overflow390Px: Math.max(...checks.filter(check => check.viewport.width === 390).map(check => check.overflowPx)),
    screenshots: checks, contrastRatios, platformFonts, extraEngines,
    verified: ['initial', 'candidate_options', 'selection_before_apply', 'closure_comparison', 'all_thresholds_and_modes',
      'draft_and_applied_states', 'mobile_settings_link', 'reset', 'missing_population', 'all_routes_uncalculated',
      'touch_target_size', 'horizontal_overflow', 'three_results_in_first_view', 'contrast_ratios', 'not_found_return_link',
      'no_javascript_errors', 'no_cookies', 'same_origin_get_only']
  };
  await writeFile(new URL('check.json', directory), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results));
} finally {
  await browser?.close();
  server.close();
}
