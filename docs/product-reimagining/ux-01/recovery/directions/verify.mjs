import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve('.tools/phase-01-browser/node_modules/playwright'));
const origin = process.env.UX01_ORIGIN || 'http://127.0.0.1:4180';
const output = new URL('../../../../evidence/product-reimagining/UX-01/recovery-checkpoint-a/', import.meta.url);
const widths = [[320,640],[375,812],[390,844],[430,932],[768,1024],[1440,900]];
const requestedWidth = Number(process.argv[2] || 0);
const tests = widths.filter(([width]) => !requestedWidth || requestedWidth === width);
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM ||
  'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--enable-unsafe-swiftshader'] });
const items = [];
await mkdir(output, { recursive: true });

async function verify(direction, [width, height]) {
  const mobile = width < 500;
  const prefix = direction + '-' + width;
  const row = { direction, width, height, scenarios: {}, screenshots: [], errors: [], blockedRequests: [] };
  items.push(row);
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, locale: 'ar',
    isMobile: mobile, hasTouch: mobile, serviceWorkers: 'block' });
  let blockTerrain = false;
  await context.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (blockTerrain && url.pathname.startsWith('/maps/tiles/')) return route.abort();
    if (url.origin === origin && ['GET', 'HEAD'].includes(request.method())) return route.continue();
    row.blockedRequests.push({ origin: url.origin, method: request.method() });
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(7500);
  page.on('pageerror', error => row.errors.push(error.message));
  let tracksWorker = false;
  let tileResponses = 0;
  page.on('response', response => {
    if (response.url().includes('maplibre-gl-worker.mjs') && response.ok()) tracksWorker = true;
    if (response.url().includes('/tiles/natural-earth-ii/') && response.ok()) tileResponses++;
  });
  const get = selector => page.locator(selector);
  const action = value => get(`[data-action="${value}"]`).filter({ visible: true }).first();
  const byText = text => page.getByText(text, { exact: true }).filter({ visible: true }).first();
  const act = async locator => { if (mobile) await locator.tap(); else await locator.click(); };
  const open = async hash => {
    await page.goto('about:blank');
    const response = await page.goto(origin + '/' + direction + '/' + hash, { waitUntil: 'domcontentloaded' });
    assert.equal(response?.status(), 200);
  };
  const shot = async (name, allSizes = false) => {
    if (!allSizes && ![320, 390, 1440].includes(width)) return;
    await page.evaluate(() => document.fonts.ready);
    const file = prefix + '-' + name + '.png';
    await page.screenshot({ path: fileURLToPath(new URL(file, output)), animations: 'disabled' });
    row.screenshots.push(file);
  };
  const waitAttr = async (selector, name, value) => page.waitForFunction(([selector, name, value]) =>
    document.querySelector(selector)?.getAttribute(name) === value, [selector, name, value]);
  const press = async value => get('#graph-surface').press(value);
  const select = async (id, value) => get('#' + id).selectOption(String(value));
  const see = locator => locator.waitFor({ state: 'visible' });
  const measure = async () => page.evaluate(() => {
    const app = document.querySelector('#content'), canvas = document.querySelector('canvas.maplibregl-canvas');
    const dock = document.querySelector('.phone-nav'), box = canvas?.getBoundingClientRect();
    return { scroll: document.documentElement.scrollWidth, viewport: innerWidth, height: innerHeight, map: box?.height ?? 0,
      usable: innerHeight - (document.querySelector('.site-head')?.getBoundingClientRect().height ?? 0) - (dock?.getBoundingClientRect().height ?? 0),
      content: app?.getBoundingClientRect().width ?? 0 };
  });
  const count = () => get('[data-node]').count();
  const elapsed = async () => Number(await get('[data-progress]').getAttribute('data-elapsed'));
  const markerPoint = () => get('[data-action="map-place:demo-valley"]').evaluate(element => [element.style.left, element.style.top].map(parseFloat));
  const play = () => action('play');
  async function scenario(id, fn) {
    try {
      row.scenarios[id] = { status: 'pass', ...await fn() };
    } catch (error) {
      row.scenarios[id] = { status: 'fail', error: error.message.slice(0, 850) };
      await shot('failure-' + id, true).catch(() => {});
    }
    console.log(prefix, id, row.scenarios[id].status);
  }

  await scenario('home', async () => {
    await open('');
    const navigation = '.desktop-nav:visible, .phone-nav:visible';
    const stories = get(navigation).locator('a[href="#home"]');
    if (direction === 'register') {
      await waitAttr('#atlas-status', 'data-state', 'ready');
      assert.equal(await get('canvas.maplibregl-canvas').count(), 1);
      assert.equal(await get(navigation).locator('a[aria-current="page"]').getAttribute('href'), '#atlas');
      await act(stories);
      await see(get('.register-hero'));
      assert.equal(await stories.getAttribute('aria-current'), 'page');
      await act(get('.wordmark'));
      await see(get('canvas.maplibregl-canvas'));
      await page.goBack();
      await see(get('.register-hero'));
    }
    await see(get('.catalogue'));
    assert.equal(await get('.catalogue-card').count(), 6);
    assert.equal((await measure()).scroll, width);
    await shot('home', true);
    await get('#home-query').fill('Valley guide');
    await get('#home-query').press('Enter');
    await see(get('a[href="#person/demo-p-7-0"]').filter({ visible: true }).first());
    assert.equal(await get('#directory-query').inputValue(), 'Valley guide');
    return { landing: direction === 'register' ? 'atlas' : 'home', storySearch: true };
  });

  await scenario('genealogy', async () => {
    await open('#tree');
    await see(get('#graph-surface'));
    assert.ok(await count() >= 33);
    const initial = await count();
    const edges = await get('[data-edge]').count();
    assert.ok(edges >= initial - 1);
    const depth = Number((await get('#graph-count').innerText()).match(/(\d+) أجيال/)?.[1]);
    assert.ok(depth >= 8);
    const topDown = await get('#graph-scene').evaluate(scene => {
      const generations = [...scene.querySelectorAll('[data-node]')].map(node => [Number(node.dataset.generation), node.offsetTop]);
      return generations.every(([level, top]) => generations.every(([other, position]) => other <= level || position > top));
    });
    assert.ok(topDown);
    await shot('genealogy');
    await act(action('graph-fit'));
    if (width === 1440) await shot('genealogy-overview');
    const scale = await get('#graph-surface').getAttribute('data-zoom');
    await act(action('graph-in'));
    assert.notEqual(await get('#graph-surface').getAttribute('data-zoom'), scale);
    const transform = () => get('#graph-scene').evaluate(el => el.style.transform);
    const beforeKey = await transform();
    await press('ArrowLeft');
    assert.notEqual(await transform(), beforeKey);
    await get('#graph-surface').scrollIntoViewIfNeeded();
    const rectangle = await get('#graph-surface').boundingBox();
    const start = await get('#graph-surface').evaluate(el => {
      const box = el.getBoundingClientRect();
      for (let y = box.top + 10; y < Math.min(box.bottom - 20, innerHeight - 90); y += 15) {
        for (let x = box.left + 15; x < box.right - 100; x += 15) {
          const hit = document.elementFromPoint(x, y);
          if (hit && el.contains(hit) && !hit.closest("[data-action]")) return { x, y };
        }
      }
    });
    assert.ok(start && rectangle);
    const beforePan = await transform();
    if (mobile) {
      const cdp = await context.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start.x + 57, y: start.y + 20 }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(start.x + 57, start.y + 20, { steps: 4 });
      await page.mouse.up();
    }
    assert.notEqual(await transform(), beforePan);
    await act(action('graph-fit'));
    await act(action('graph-center'));
    await act(action('branch:demo-p-0-0'));
    assert.equal(await count(), 1);
    await act(action('expand-all'));
    assert.equal(await count(), initial);
    await select('graph-root', 'demo-p-7-0');
    assert.ok(await count() < initial);
    assert.ok(await get('#graph-count').textContent().then(text => text.includes('8 أجيال')));
    await get('.graph-list summary').click();
    await act(get('.graph-list button[data-action^="claim:"]').first());
    await see(get('dialog[open]'));
    await act(get('dialog button[data-action^="evidence:"]').first());
    assert.match(await get('dialog').innerText(), /باب الأسرة، القيد/);
    await shot('genealogy-source');
    await page.keyboard.press('Escape');
    assert.equal(await get('dialog[open]').count(), 0);
    assert.equal((await measure()).scroll, width);
    return { nodes: initial, edges, depth, orientation: "top-to-bottom", pan: mobile ? 'touch' : 'pointer', keyboardPan: true };
  });

  await scenario('comparison', async () => {
    await open('#compare');
    await see(get('.graph-frame'));
    if (direction === 'field' && width <= 360) await act(get('.field-graph-top summary'));
    await see(get('#roster-count'));
    assert.equal(await get('#roster-count').innerText(), '2 / 4');
    await act(action('mode:shared'));
    await see(action('ancestor:demo-p-6-0'));
    await act(action('ancestor:demo-p-6-3'));
    assert.equal(await action('ancestor:demo-p-6-3').getAttribute('aria-pressed'), 'true');
    await select('roster-add', 'demo-p-7-2');
    assert.equal(await get('#roster-count').innerText(), '3 / 4');
    await select('roster-add', 'demo-p-7-3');
    assert.equal(await get('#roster-count').innerText(), '4 / 4');
    assert.ok(await get('.edge.shared').count() > 0);
    await select('roster-add', 'demo-stranger');
    assert.equal(await get('#roster-count').innerText(), '4 / 4');
    assert.match(await get('#notice').innerText(), /أربع/);
    await get('#graph-surface').scrollIntoViewIfNeeded();
    await shot('comparison');
    await act(action('remove:demo-p-7-3'));
    await select('roster-add', 'demo-stranger');
    await see(get('.tree-paths').getByText('لم يثبت سلف مشترك للمجموعة في هذه السجلات.'));
    await act(get('.comparison-records a[href="#event/demo-council"]').first());
    await see(get('main h1').getByText('مجلس السدر'));
    await act(action('back'));
    await see(action('remove:demo-stranger'));
    assert.equal(await get('#roster-count').innerText(), '4 / 4');
    return { roster: [2,3,4], rejectedFifth: true, ties: true, noCommonAncestor: true };
  });

  await scenario('atlas', async () => {
    await open(direction === 'register' ? '' : '#atlas');
    await waitAttr('#atlas-status', 'data-state', 'ready');
    const map = await measure();
    assert.ok(map.map / map.height >= 0.70);
    assert.equal(map.map, map.usable);
    assert.equal(await get('canvas.maplibregl-canvas').count(), 1);
    await see(get('#map-credit'));
    assert.match(await get('#map-credit').innerText(), /Natural Earth/);
    assert.ok(tracksWorker && tileResponses > 0);
    await shot('atlas', true);
    const start = await markerPoint();
    await act(get('.maplibregl-ctrl-zoom-in'));
    await page.waitForFunction(before => {
      const el = document.querySelector('[data-action="map-place:demo-valley"]');
      return el && Math.abs(parseFloat(el.style.top) - before[1]) > 5;
    }, start);
    await act(action('map-reset'));
    await act(action('map-fit'));
    await act(action('atlas-panel:layers'));
    await get('[data-select="layer:events"]').uncheck();
    assert.equal(await get('.event-marker').count(), 0);
    await get('[data-select="layer:events"]').check();
    assert.ok(await get('.event-marker').count() > 0);
    await act(action('atlas-close'));
    const clusters = get('[data-action="map-events:demo-council,demo-letter"]').filter({ visible: true });
    await act(clusters);
    await see(action('map-event:demo-council'));
    await act(action('map-event:demo-council'));
    await see(get('#atlas-panel h3').getByText('مجلس السدر'));
    await act(get('#atlas-panel button[data-action^="evidence:"]').first());
    await see(byText('بطاقة المجلس، فقرة ٢'));
    await page.keyboard.press('Escape');
    await act(action('atlas-close'));
    assert.equal(await get('canvas.maplibregl-canvas').count(), 1);
    return { canvasHeight: map.map, viewportHeight: map.height, usableHeight: map.usable, tileResponses, tracksWorker };
  });

  await scenario('journey', async () => {
    await open('#atlas/journey/demo-crossing');
    await waitAttr('#atlas-status', 'data-state', 'ready');
    await see(get('#atlas-panel h2').getByText('محطات الرحلة'));
    await act(action('atlas-close'));
    await act(play());
    await page.waitForFunction(() => {
      const el = document.querySelector('[data-progress]');
      return Number(el?.getAttribute('data-markers')) >= 2 && Number(el?.getAttribute('data-elapsed')) > 2300;
    });
    await act(play());
    const pause = await elapsed();
    await page.waitForTimeout(250);
    assert.equal(await elapsed(), pause);
    await shot('journey-paused');
    const position = await markerPoint();
    await act(action('atlas-panel:story'));
    await see(get('#atlas-panel').getByText('مجلس السدر', { exact: true }));
    await act(get('#atlas-panel a[href="#event/demo-council"]'));
    await see(get('main h1').getByText('مجلس السدر'));
    await act(action('back'));
    await waitAttr('[data-progress]', 'data-status', 'paused');
    assert.equal(await elapsed(), pause);
    const restored = await markerPoint();
    assert.ok(Math.hypot(restored[0] - position[0], restored[1] - position[1]) < 2.5);
    await act(play());
    await page.waitForFunction(before => Number(document.querySelector('[data-progress]')?.getAttribute('data-elapsed')) > before + 220, pause);
    await act(play());
    await act(get('#atlas-panel button').getByText('فجوة غير مرسومة', { exact: true }).first());
    await waitAttr('[data-progress]', 'data-stage', 'gap');
    await waitAttr('[data-progress]', 'data-markers', '0');
    await waitAttr('.atlas', 'data-painted-stage', 'gap');
    await shot('journey-gap');
    await act(action('step-next'));
    await waitAttr('[data-progress]', 'data-stage', 'stop');
    await see(get('#atlas-panel').getByText('واحة النخيل', { exact: true }).first());
    await act(action('step-prev'));
    await waitAttr('[data-progress]', 'data-stage', 'gap');
    await act(action('atlas-panel:routes'));
    await get('[data-select="route-visible:demo-crossing-mariam"]').uncheck();
    await act(action('atlas-close'));
    await act(action('replay'));
    await page.waitForFunction(() => document.querySelector('[data-progress]')?.getAttribute('data-markers') === '1');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await waitAttr('[data-progress]', 'data-status', 'paused');
    await waitAttr('[data-progress]', 'data-markers', '0');
    await act(action('step-next'));
    await waitAttr('[data-progress]', 'data-stage', 'stop');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    return { pausedAtMs: pause, pausedCursorRestored: true, mapDriftPx: Math.hypot(restored[0] - position[0], restored[1] - position[1]),
      independentTravelers: true, gapHasNoMarker: true, reducedMotionSteps: true };
  });

  await scenario('continuity', async () => {
    await open('#discover');
    await see(get('#directory-query'));
    if (direction === 'field') await act(get('.directory-filters summary'));
    await select('discovery-kind', 'event');
    await select('period-year', 194);
    await select('period-category', 'political');
    await get('#directory-query').fill('مجلس');
    await see(get('.directory-link[href="#event/demo-council"]'));
    await shot('directory');
    await act(get('.directory-link[href="#event/demo-council"]'));
    await act(get('a[href="#atlas/event/demo-council/fit"]'));
    await waitAttr('#atlas-status', 'data-state', 'ready');
    await act(get('#atlas-back'));
    await see(get('main h1').getByText('مجلس السدر'));
    await page.goBack();
    await see(get('#directory-query'));
    assert.equal(await get('#directory-query').inputValue(), 'مجلس');
    assert.equal(await get('#period-category').inputValue(), 'political');
    assert.equal(await get('#period-year').inputValue(), '194');
    assert.equal(await get('#discovery-kind').inputValue(), 'event');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('href')), '#event/demo-council');
    await select('period-calendar', 'gregorian');
    assert.ok(Number(await get('#period-year').inputValue()) > 800);
    await select('period-calendar', 'hijri');
    await select('period-category', '');
    await select('event-scope', 'undated');
    await get('#directory-query').fill('منزل القافلة');
    await act(get('.directory-link[href="#event/demo-account"]'));
    await act(get('a[href="#atlas/event/demo-account/fit"]'));
    await see(get('#atlas-panel').getByText('لا إحداثيات متاحة لهذا السجل.'));
    return { queryRestored: true, categoryRestored: true, yearRestored: true, focusRestored: true, calendarSwitch: true, missingGeometry: true };
  });

  await scenario('editor', async () => {
    await open('#editor');
    await see(get('#edit-locator'));
    await get('#edit-locator').fill('');
    await act(get('#edit-demo button[type=submit]'));
    assert.equal(await get('#edit-locator').getAttribute('aria-invalid'), 'true');
    await get('#edit-locator').fill('المجلس · الفقرة ٤');
    await get('#edit-title').fill('مجلس السدر — تصحيح العرض');
    await select('edit-media', 'restricted');
    await see(byText('الصورة مقيّدة؛ يظهر رمز السجل.'));
    await act(get('#edit-demo button[type=submit]'));
    await select('preview-scope', 'saved');
    assert.match(await get('#editor-preview-title').innerText(), /تصحيح العرض/);
    await act(action('edit-approve'));
    await see(byText('تمت الموافقة التوضيحية على المسودة المحفوظة.'));
    await select('preview-scope', 'public');
    assert.equal(await get('#editor-preview-title').innerText(), 'مجلس السدر');
    assert.equal(await page.getByRole('button', { name: 'النشر محجوب في العرض', exact: true }).isDisabled(), true);
    await shot('editor-public');
    return { review: 'simulated', publishedRevision: 1, writeBoundary: 'memory only' };
  });

  if ([390, 1440].includes(width)) await scenario('recovery', async () => {
    const write = await context.request.post(origin + '/api/studio-data');
    assert.equal(write.status(), 403);
    for (const path of ['/api/studio-data', '/maps/vendor/studio-offline-worker.js', '/data/characters.json']) {
      assert.equal((await context.request.get(origin + path)).status(), 404);
    }
    await open('#person/missing-demo');
    await see(get('main h1').getByText('السجل غير متاح'));
    blockTerrain = true;
    await open('#atlas');
    await see(action('retry-map'));
    blockTerrain = false;
    await act(action('retry-map'));
    await waitAttr('#atlas-status', 'data-state', 'ready');
    return { noWriteEndpoint: true, missingRecordRecovery: true, terrainRetry: true };
  });
  await context.close();
}

try {
  for (const dimensions of tests) {
    await Promise.all(['register', 'field'].map(direction => verify(direction, dimensions)));
  }
} finally {
  await browser.close();
  const result = { browser: 'Chrome ' + browser.version(), runs: items };
  await writeFile(new URL(requestedWidth ? 'results-' + requestedWidth + '.json' : 'results.json', output), JSON.stringify(result, null, 2));
}
if (items.some(row => row.errors.length || Object.values(row.scenarios).some(scenario => scenario.status !== 'pass'))) process.exitCode = 1;

