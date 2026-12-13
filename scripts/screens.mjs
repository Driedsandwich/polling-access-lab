import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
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

let browser;
const sizes = { 1440: { width: 1440, height: 900 }, 390: { width: 390, height: 844 } };
try {
  browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE || undefined });
  const checks = [];
  for (const [width, viewport] of Object.entries(sizes)) {
    const context = await browser.newContext({ viewport, locale: 'ja-JP', deviceScaleFactor: 1, isMobile: width === '390', hasTouch: width === '390' });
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
      await page.evaluate(() => scrollTo(0, 0));
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => ({
        viewportPx: document.documentElement.clientWidth,
        scrollWidthPx: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)
      }));
      const controls = await page.locator('select, .action-row button').evaluateAll(nodes =>
        nodes.map(node => Math.round(node.getBoundingClientRect().height)));
      const basename = `${width}-${state}.png`;
      const overflowPx = Math.max(0, overflow.scrollWidthPx - overflow.viewportPx);
      assert.equal(overflow.viewportPx, Number(width));
      assert.equal(overflowPx, 0);
      assert.ok(Math.min(...controls) >= 44);
      await page.screenshot({ path: new URL(basename, directory).pathname, fullPage: true, animations: 'disabled' });
      checks.push({ viewport, state, image: basename, ...overflow, overflowPx, minimumControlHeightPx: Math.min(...controls) });
    };

    await page.goto(url);
    await page.locator('#closed:enabled').waitFor();
    assert.equal(await page.locator('#closed option').count(), baseline.districts.length + 1);
    await verify(current);
    await screenshot('initial');

    await page.selectOption('#closed', String(scenario.closedId));
    await page.locator('#destination:enabled').waitFor();
    assert.equal(await page.locator('#destination option').count(), closure.candidates.length + 1);
    await page.selectOption('#destination', String(scenario.destinationId));
    await verify(current);
    await page.click('#apply');
    await verify(example);
    await screenshot('closure');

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
    const missing = await read('closure/50.json');
    await page.selectOption('#closed', '50');
    await page.locator('#destination:enabled').waitFor();
    await page.selectOption('#destination', String(missing.candidates[0].destinationId));
    await page.click('#apply');
    await verify(selectComparison(baseline, missing, missing.candidates[0].destinationId, 30, 'bus_walk'));

    assert.equal(await page.locator('#app-error').isVisible(), false);
    assert.deepEqual(errors, []);
    assert.deepEqual(await context.cookies(), []);
    assert.ok(requests.every(request => request.url.startsWith(url) && request.method === 'GET'));
    assert.ok(requests.filter(request => request.type === 'fetch').every(request => request.url.endsWith('.json')));
    await context.close();
  }
  const results = {
    browser: `Chromium ${browser.version()}`, basePath: '/polling-access-lab/',
    dataVersion: baseline.dataVersion, scenario: { ...scenario, thresholdMinutes: 20, mode: 'bus_walk', newOver: example.newOver },
    overflow390Px: Math.max(...checks.filter(check => check.viewport.width === 390).map(check => check.overflowPx)),
    screenshots: checks,
    verified: ['initial', 'candidate_options', 'selection_before_apply', 'closure_comparison', 'all_thresholds_and_modes',
      'reset', 'missing_data', 'touch_target_height', 'horizontal_overflow', 'no_javascript_errors', 'no_cookies', 'same_origin_get_only']
  };
  await writeFile(new URL('check.json', directory), JSON.stringify(results, null, 2) + '\n');
  console.log(JSON.stringify(results));
} finally {
  await browser?.close();
  server.close();
}
