import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const width = 1920;
const height = 1080;
const out = new URL('./out/', import.meta.url);
const png = new URL('png/', out);
const entry = new URL('./index.html', import.meta.url).href;
const report = { pages: 0, overflow: 0, min_font_px: null, images_ok: false, external_requests: 0, details: {}, errors: [] };

async function inspect(page) {
  return page.evaluate(async ({ width, height }) => {
    const overflow = [];
    const fonts = [];
    const images = [];
    const badCrops = [];
    const dimensions = [];
    const epsilon = 0.5;
    const outside = (rect, bounds) => rect.width > 0 && rect.height > 0 && (
      rect.left < bounds.left - epsilon || rect.top < bounds.top - epsilon ||
      rect.right > bounds.right + epsilon || rect.bottom > bounds.bottom + epsilon
    );
    for (const slide of document.querySelectorAll('main > section.slide')) {
      const bounds = slide.getBoundingClientRect();
      if (bounds.width !== width || bounds.height !== height ||
          slide.scrollWidth > width || slide.scrollHeight > height) {
        dimensions.push({ slide: slide.id, width: bounds.width, height: bounds.height, scrollWidth: slide.scrollWidth, scrollHeight: slide.scrollHeight });
      }
      const content = slide.querySelector('.content');
      if (content && content.scrollHeight > content.clientHeight + 1) {
        overflow.push(`${slide.id} / content overlaps footer`);
      }
      const label = el => `${slide.id} / ${el.tagName.toLowerCase()}${el.classList.length ? '.' + [...el.classList].join('.') : ''}`;
      for (const el of slide.querySelectorAll('*')) {
        const rects = [...el.getClientRects()];
        if (el.tagName === 'IMG') {
          try {
            await el.decode();
            if (!el.naturalWidth || !el.naturalHeight) images.push(el.getAttribute('src'));
          } catch {
            images.push(el.getAttribute('src'));
          }
          // Source screenshots extend beyond their crop; check the viewport and its coverage.
          const crop = el.parentElement;
          if (crop.classList.contains('crop') && getComputedStyle(crop).overflow === 'hidden') {
            const rect = el.getBoundingClientRect();
            const frame = crop.getBoundingClientRect();
            if (frame.width && frame.height && outside(frame, rect)) badCrops.push(label(crop));
            continue;
          }
        }
        if (rects.some(rect => outside(rect, bounds))) overflow.push(label(el));
      }
      const walker = document.createTreeWalker(slide, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent.trim()) continue;
        const style = getComputedStyle(node.parentElement);
        if (style.visibility === 'hidden') continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const rects = [...range.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0);
        if (!rects.length) continue;
        fonts.push(Number.parseFloat(style.fontSize));
        if (rects.some(rect => outside(rect, bounds))) overflow.push(`${label(node.parentElement)} / ${node.textContent.trim().slice(0, 40)}`);
      }
    }
    return { overflow, dimensions, min_font_px: fonts.length ? Math.min(...fonts) : null, images, badCrops };
  }, { width, height });
}

await mkdir(png, { recursive: true });
let browser;
const external = [];
try {
  const { chromium } = await import('playwright').catch(error => {
    if (error.code !== 'ERR_MODULE_NOT_FOUND') throw error;
    return import('playwright-core');
  });
  browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  const isExternal = url => !/^(?:file:|data:|blob:|about:)/.test(url);
  context.on('request', request => {
    if (isExternal(request.url())) external.push(request.url());
  });
  await context.route('**/*', route => isExternal(route.request().url()) ? route.abort() : route.continue());
  await context.routeWebSocket('**/*', socket => {
    external.push(socket.url());
    return socket.close();
  });
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  await page.goto(entry, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const slides = page.locator('main > section.slide');
  report.pages = await slides.count();

  report.details.screen = await inspect(page);
  for (let index = 0; index < report.pages; index++) {
    const name = `${String(index + 1).padStart(2, '0')}.png`;
    await slides.nth(index).screenshot({ path: fileURLToPath(new URL(name, png)), animations: 'disabled' });
  }

  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => document.fonts.ready);
  report.details.print = await inspect(page);
  // Keep repo source labels in the PDF without embedding this machine's file URLs.
  await page.locator('a[href]').evaluateAll(links => links.forEach(link => {
    if (link.protocol === 'file:' && !link.getAttribute('href').startsWith('#')) link.removeAttribute('href');
  }));
  const pdf = await page.pdf({ path: fileURLToPath(new URL('deck.pdf', out)), preferCSSPageSize: true, printBackground: true });
  const pdfText = pdf.toString('latin1');
  const pageCount = [...pdfText.matchAll(/\/Type\s*\/Page\b/g)].length;
  const boxes = [...pdfText.matchAll(/\/MediaBox\s*\[([^\]]+)\]/g)].map(match => match[1].trim().split(/\s+/).map(Number));
  if (/\/URI\s*\(file:/i.test(pdfText)) report.errors.push('PDF contains a local file link');
  report.details.pdf_pages = pageCount;
  report.details.pdf_size_ok = boxes.length === pageCount && boxes.every(box => box.join(',') === '0,0,1440,810');
  if (pageCount !== report.pages || !report.details.pdf_size_ok) report.errors.push('PDF page count or dimensions do not match the deck');
} catch (error) {
  report.errors.push(error.message);
} finally {
  await browser?.close();
  const checks = [report.details.screen, report.details.print].filter(Boolean);
  report.overflow = checks.reduce((total, check) => total + check.overflow.length + check.dimensions.length + check.badCrops.length, 0);
  const sizes = checks.map(check => check.min_font_px).filter(Number.isFinite);
  report.min_font_px = sizes.length ? Math.min(...sizes) : null;
  report.images_ok = checks.length === 2 && checks.every(check => !check.images.length);
  report.external_requests = external.length;
  report.details.external_urls = external;
  await writeFile(new URL('check.json', out), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
  if (report.errors.length || !report.pages || report.overflow || report.min_font_px === null ||
      report.min_font_px < 24 || !report.images_ok || report.external_requests) process.exitCode = 1;
}
