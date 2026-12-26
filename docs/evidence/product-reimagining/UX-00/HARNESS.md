# UX-00 · Browser and adapter replay source

[Run conditions, permissions and results](REPLAY.md) · [Evidence](INDEX.md)

These are excerpts from the disposable test harness, formatted with the installed TypeScript printer. They do not install dependencies or run in the application. Keep the harness outside the repository in a fresh, checked QA directory. Never point it at another server. For each task concatenate the common prelude and the chosen block in one CommonJS file beside the disposable app directory. Run only the approved subset from the disposable app working directory. Use the QA comparison file isolation.json from the evidence directory as the expected fingerprint under out/. The warm test intentionally reproduces a failure. For the online-only alias check omit the last offline tuple. The final paired run used separate output names.

The editor block uses the existing test helper for the reviewer and intercepts the Studio endpoint. Review the path guard and endpoint before use. Only use processes and origins reserved for this fixture. The initial local server save failure, later removal of the test citation and final archive comparisons are documented separately. No publication, rollback or import scenario belongs in this harness.

## Common prelude

```js
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT), fs = require('fs'), assert = require('node:assert/strict');
const prod = 'http://127.0.0.1:35671', dev = 'http://127.0.0.1:35672', base = __dirname + '/out/', sizes = [[390, 844], [1440, 900], [320, 640], [375, 812], [430, 932], [768, 1024]];
const wait = t => new Promise(r => setTimeout(r, t)), btn = (p, name) => p.getByRole('button', { name, exact: typeof name === 'string' }), save = (n, x) => fs.writeFileSync(base + n + '.json', JSON.stringify(x, null, 2));
let current, br;
async function start() { br = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ['--enable-unsafe-swiftshader'] }); console.log(br.version()); return br; }
async function open(w, h, options = {}) { let ctx = await br.newContext({ viewport: { width: w, height: h }, locale: 'ar', hasTouch: w <= 768, isMobile: w < 500, deviceScaleFactor: 1, reducedMotion: 'reduce', serviceWorkers: 'block', ...options }); let p = await ctx.newPage(); current = p; p.setDefaultTimeout(12000); p.on('pageerror', e => console.log('pageerror', String(e))); return p; }
async function act(l, w) { await l.scrollIntoViewIfNeeded(); if (w <= 768)
    await l.tap();
else
    await l.press('Enter'); }
async function shot(p, n) { await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(280); await p.screenshot({ path: base + n + '.png', animations: 'disabled' }); }
const active = p => p.evaluate(() => { const a = document.activeElement, b = a.getBoundingClientRect(); return [a.getAttribute('data-discovery-focus') || a.getAttribute('aria-label') || a.tagName, Math.round(b.y), Math.round(b.height)]; });
const inspect = async (p) => console.log((await p.locator('body').innerText()).slice(0, 950));
async function finish(e) { console.log(e.message); if (current && !current.isClosed()) {
    await inspect(current).catch(() => { });
    await shot(current, 'failure').catch(() => { });
} process.exitCode = 1; }
async function main(fn) { try {
    await start();
    await fn();
}
catch (e) {
    await finish(e);
}
finally {
    if (br)
        await br.close();
} }
```

## public.cjs

```js
const rows = [];
main(async () => {
    for (let [w, h] of sizes) {
        const p = await open(w, h);
        await p.goto(prod, { waitUntil: 'domcontentloaded' });
        await p.locator('[data-raster-status=ready]').waitFor({ timeout: 40000 });
        const row = await p.evaluate(() => { const box = e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); }, map = document.querySelector('canvas.maplibregl-canvas'), b = map.getBoundingClientRect(), tools = [...document.querySelectorAll('button,a,input,summary')].filter(x => x.getClientRects().length && x.getBoundingClientRect().top < innerHeight && x.getBoundingClientRect().bottom > 0).map(e => [e.getAttribute('aria-label') || e.innerText || e.tagName, ...box(e)]); return { w: innerWidth, h: innerHeight, lang: document.documentElement.lang, dir: document.dir, overflow: document.documentElement.scrollWidth - innerWidth, canvas: box(map), visible: Math.round(Math.min(innerHeight, b.bottom) - Math.max(b.top, 0)), tools, bytes: performance.getEntriesByType('resource').filter(x => x.name.includes('/tiles/')).reduce((s, x) => s + x.encodedBodySize, 0), center: map.closest('.map-viewport').dataset.center }; });
        rows.push(row);
        console.log(w, row.canvas);
        await shot(p, 'visitor-' + w + '-before');
        await act(btn(p, 'البحث في الأطلس'), w);
        const q = p.getByRole('searchbox', { name: 'البحث في السجلات التاريخية' });
        await q.fill('أبو بكر');
        const r = p.locator('[data-discovery-focus="character:abu-bakr-al-siddiq"]:visible');
        await r.waitFor();
        await shot(p, 'visitor-' + w + '-results');
        await act(r, w);
        const s = p.locator('summary:visible').filter({ hasText: 'استشهادات هوية الشخصية' });
        if (!(await s.evaluate(e => e.parentElement.open)))
            await act(s, w);
        const cite = p.locator('[data-discovery-focus="citation:evidence-abu-bakr-succession"]:visible').first();
        await act(cite, w);
        await btn(p, 'العودة من الاستشهاد').waitFor();
        await shot(p, 'visitor-' + w + '-evidence');
        row.link = p.url().split('#')[1];
        row.locator = (await p.locator('body').innerText()).includes('pp. 28');
        row.widthAtEvidence = await p.evaluate(() => document.documentElement.scrollWidth);
        await act(btn(p, 'العودة من الاستشهاد'), w);
        await wait(220);
        row.returnFocus = await active(p);
        await act(btn(p, 'إغلاق الشخصيات'), w);
        await wait(220);
        row.query = await q.inputValue();
        row.resultFocus = await active(p);
        row.returnCenter = await p.locator('.map-viewport').first().getAttribute('data-center');
        await shot(p, 'visitor-' + w + '-return');
        save('visitor', rows);
        await p.context().close();
    }
});
```

## alias.cjs

```js
main(async () => { const data = []; for (let [w, h, offline] of [[390, 844, false], [1440, 900, false], [390, 844, true]]) {
    let p = await open(w, h, { serviceWorkers: offline ? 'allow' : 'block' });
    await p.goto(prod);
    const ready = p => p.locator('[data-raster-status=ready]').waitFor();
    await ready(p);
    if (offline) {
        await btn(p, 'إعدادات الخريطة').tap();
        await p.locator('[data-offline-ready=true]').waitFor({ timeout: 40000 });
        await p.context().setOffline(true);
        p = await p.context().newPage();
        current = p;
        await p.goto(prod);
        await ready(p);
    }
    let tag = 'visitor-' + w + '-' + (offline ? 'warm' : 'alias');
    await act(btn(p, 'البحث في الأطلس'), w);
    const q = p.getByRole('searchbox', { name: 'البحث في السجلات التاريخية' });
    await q.fill('Hejaz');
    const entry = p.locator('[data-discovery-focus="region:hijaz"]:visible');
    await entry.waitFor();
    await shot(p, tag + 'Results');
    await act(entry, w);
    await wait(450);
    await inspect(p);
    console.log(await p.locator('summary:visible,button[data-discovery-focus]:visible').evaluateAll(es => es.map(e => [e.innerText, e.getAttribute('data-discovery-focus')])));
    const key = '[data-discovery-focus="citation:hijaz-pcgn-name-anchor"]:visible';
    const e = p.locator(key).last();
    await act(e, w);
    await btn(p, 'العودة من الاستشهاد').waitFor();
    await shot(p, tag + 'Source');
    assert((await p.locator('body').innerText()).includes('9 (Al Ḥijāz)'));
    let url = p.url();
    await act(btn(p, 'العودة من الاستشهاد'), w);
    await wait(300);
    let target = await active(p);
    const i = await p.locator(key).evaluateAll(es => es.indexOf(document.activeElement));
    await act(btn(p, 'إغلاق تفاصيل الإقليم'), w);
    await wait(400);
    await shot(p, tag + 'Return');
    data.push({ w, h, offline, url, target, index: i, result: await active(p), query: await q.inputValue(), center: await p.locator('.map-viewport').first().getAttribute('data-center') });
    save('alias', data);
    await p.context().close();
} });
```

## warm.cjs

```js
main(async () => { const data = []; for (let [w, h, offline] of [[390, 844, true], [390, 844, true]]) {
    let p = await open(w, h, { serviceWorkers: offline ? 'allow' : 'block' });
    await p.goto(prod);
    const ready = p => p.locator('[data-raster-status=ready]').waitFor();
    await ready(p);
    if (offline) {
        await btn(p, 'إعدادات الخريطة').tap();
        await p.locator('[data-offline-ready=true]').waitFor({ timeout: 40000 });
        await p.context().setOffline(true);
        p = await p.context().newPage();
        current = p;
        const errors = [];
        p.on('requestfailed', r => errors.push([r.url(), r.failure()?.errorText]));
        p.on('pageerror', e => errors.push(e.message.slice(0, 200)));
        p.on('console', m => { if (m.type() === 'error')
            errors.push(m.text().slice(0, 240)); });
        p.qa = errors;
        await p.goto(prod);
        await ready(p);
    }
    let tag = 'visitor-' + w + '-' + (offline ? 'warm' : 'alias');
    await act(btn(p, 'البحث في الأطلس'), w);
    const q = p.getByRole('searchbox', { name: 'البحث في السجلات التاريخية' });
    await q.fill('Hejaz');
    const entry = p.locator('[data-discovery-focus="region:hijaz"]:visible');
    await entry.waitFor();
    await shot(p, tag + 'Results');
    await act(entry, w);
    await wait(450);
    await inspect(p);
    console.log(await p.locator('summary:visible,button[data-discovery-focus]:visible').evaluateAll(es => es.map(e => [e.innerText, e.getAttribute('data-discovery-focus')])));
    const key = '[data-discovery-focus="citation:hijaz-pcgn-name-anchor"]:visible';
    const e = p.locator(key).last();
    await act(e, w);
    await wait(1400);
    await shot(p, tag + 'Outcome' + data.length);
    let row = { url: p.url(), errors: p.qa.slice(0, 10), view: (await p.locator('body').innerText()).slice(0, 230) };
    data.push(row);
    save('warm', data);
    if (await btn(p, 'إعادة المحاولة').isVisible()) {
        await btn(p, 'إعادة المحاولة').tap();
        await wait(1300);
        row.retry = (await p.locator('body').innerText()).slice(0, 150);
        await p.context().setOffline(false);
        await p.reload();
        await ready(p);
        await wait(800);
        row.reconnect = (await p.locator('body').innerText()).slice(0, 260);
        await shot(p, tag + 'Reload' + data.length);
    }
    else if (await btn(p, 'العودة من الاستشهاد').isVisible()) {
        await act(btn(p, 'العودة من الاستشهاد'), w);
        await wait(400);
        row.focus = await active(p);
    }
    save('warm', data);
    await p.context().close();
} });
```

## extra.cjs

```js
const result = {}, record = () => save('probes', result), link = prod + '/#' + require('./out/visitor.json')[0].link;
const ready = p => p.locator('[data-raster-status=ready]').first().waitFor({ timeout: 30000 }), search = p => btn(p, 'البحث في الأطلس'), q = p => p.getByRole('searchbox', { name: 'البحث في السجلات التاريخية' });
async function dims(p) { return p.evaluate(() => [innerWidth, document.documentElement.scrollWidth, innerHeight, ...[...document.querySelectorAll('button,summary,input')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.y >= 0 && r.bottom <= innerHeight && r.height < 44; }).slice(0, 4).map(e => [e.getAttribute('aria-label') || e.innerText, Math.round(e.getBoundingClientRect().height)])]); }
main(async () => {
    let p = await open(390, 844, { serviceWorkers: 'allow' });
    await p.context().setOffline(true);
    result.cold = await p.goto(prod).then(r => r?.status(), e => e.message.split('\n')[0]);
    record();
    await p.context().close();
    p = await open(390, 844, { serviceWorkers: 'allow' });
    await p.goto(prod);
    await ready(p);
    await btn(p, 'إعدادات الخريطة').tap();
    await p.locator('[data-offline-ready=true]').waitFor({ timeout: 40000 });
    await p.context().setOffline(true);
    let t = await p.context().newPage();
    await t.goto(prod);
    await ready(t);
    await search(t).tap();
    await q(t).fill('اختبار موقع غزوة بدر');
    await t.getByText('لا توجد سجلات مطابقة.', { exact: true }).waitFor({ timeout: 5000 });
    await shot(t, 'visitor-390-empty');
    await q(t).fill('أبو بكر');
    await t.locator('[data-discovery-focus="character:abu-bakr-al-siddiq"]:visible').tap();
    let s = t.locator('summary:visible').filter({ hasText: 'استشهادات هوية الشخصية' });
    if (!await s.evaluate(e => e.parentElement.open))
        await s.tap();
    await t.locator('[data-discovery-focus="citation:evidence-abu-bakr-succession"]:visible').first().tap();
    await btn(t, 'العودة من الاستشهاد').waitFor();
    await shot(t, 'visitor-390-offline');
    await btn(t, 'العودة من الاستشهاد').tap();
    await btn(t, 'إغلاق الشخصيات').tap();
    await wait(300);
    result.warm = [await q(t).inputValue(), await active(t)];
    result.offlineAdmin = await p.goto(prod + '/admin').then(r => r?.status(), e => e.message.split('\n')[0]);
    await p.context().close();
    record();
    p = await open(768, 1024, { reducedMotion: 'no-preference' });
    await p.goto(link);
    await ready(p);
    await btn(p, 'العودة من الاستشهاد').waitFor();
    await p.setViewportSize({ width: 1024, height: 768 });
    await wait(600);
    result.rotate = [await dims(p), await btn(p, 'العودة من الاستشهاد').isVisible(), p.url()];
    await shot(p, 'visitor-1024-rotate');
    await btn(p, 'العودة من الاستشهاد').click();
    await wait(350);
    result.fromDirect = [p.url(), await active(p)];
    await p.goBack({ timeout: 5000 }).catch(() => { });
    await wait(400);
    result.history = p.url();
    record();
    await p.context().close();
    for (let path of ['/', '/admin']) {
        p = await open(390, 844);
        await p.goto(prod + path);
        await ready(p);
        if (path === '/admin')
            await btn(p.getByRole('navigation', { name: 'مساحات الإدارة' }), 'السجلات').tap();
        else {
            await search(p).tap();
            await q(p).fill('أبو بكر Abu Bakr 11 هـ');
        }
        ;
        await p.setViewportSize({ width: 390, height: 489 });
        await wait(300);
        result[path] = { short: await dims(p), focus: await active(p) };
        await shot(p, (path === '/' ? 'visitor' : 'admin') + '-390-short');
        await p.setViewportSize({ width: 320, height: 640 });
        await p.addStyleTag({ content: 'html{font-size:200%!important}' });
        await wait(500);
        result[path].large = await dims(p);
        await shot(p, (path === '/' ? 'visitor' : 'admin') + '-320-large');
        await p.context().close();
        record();
        p = await open(768, 1024);
        await p.goto(prod + path);
        await ready(p);
        if (path === '/admin')
            await btn(p.getByRole('navigation', { name: 'مساحات الإدارة' }), 'السجلات').tap();
        else {
            await search(p).tap();
            await q(p).fill('أبو بكر');
        }
        ;
        let a = result[path].resize = [];
        for (let width of [959, 960, 961, 1343, 1344, 1345, 768]) {
            await p.setViewportSize({ width, height: 900 });
            await wait(240);
            a.push([await dims(p), path === '/' ? await q(p).isVisible() && await q(p).inputValue() : await p.locator('#admin-browser').isVisible()]);
        }
        ;
        record();
        await p.context().close();
    }
    result.coldMetrics = [];
    for (let i = 0; i < 3; i++) {
        p = await open(390, 844);
        await p.addInitScript(() => { window.cls = 0; new PerformanceObserver(l => { for (let e of l.getEntries())
            if (!e.hadRecentInput)
                window.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
        await p.goto(prod, { waitUntil: 'domcontentloaded' });
        await p.locator('.atlas-search:enabled').waitFor();
        let start = await p.evaluate(() => performance.now());
        await search(p).tap();
        await q(p).fill('أبو بكر');
        await p.locator('[data-discovery-focus="character:abu-bakr-al-siddiq"]:visible').waitFor();
        const done = await p.evaluate(() => performance.now());
        await ready(p);
        await wait(600);
        result.coldMetrics.push([Math.round(start), Math.round(done), ...await p.evaluate(() => [window.cls, performance.getEntriesByType('resource').reduce((s, e) => s + e.transferSize, 0)])]);
        record();
        await p.context().close();
    }
});
```

## fragments.cjs

```js
main(async () => { const data = []; for (let k of ['place=location-badr', 'region=hijaz', 'event=event-battle-of-badr', 'journey=journey-abu-bakr-hijrah', 'compare=abu-bakr-al-siddiq,asma-bint-abi-bakr', 'family=abu-bakr-al-siddiq', 'period=hijaz', 'character=unknown-test']) {
    let p = await open(390, 844);
    await p.goto(prod + '/#' + k);
    await p.locator('[data-raster-status=ready]').waitFor();
    await wait(800);
    let content = (await p.locator('body').innerText()).split('Made with Natural Earth').at(-1).trim().slice(0, 160);
    data.push([k, p.url(), content]);
    console.log(k, content);
    await shot(p, 'visitor-390-' + k.split('=')[0]);
    await p.context().close();
    save('fragments', data);
} });
```

## style.cjs

```js
const result = [];
async function report(p, l, name) {
    let a = await l.evaluate(e => {
        let s = getComputedStyle(e), c = s.color, b;
        for (let el = e; el; el = el.parentElement) {
            let st = getComputedStyle(el);
            if (st.backgroundColor.startsWith('rgb(')) {
                b = st.backgroundColor;
                break;
            }
        }
        const v = c => c.match(/\d+/g).slice(0, 3).reduce((a, x, i) => { let t = x / 255; return a + [.2126, .7152, .0722][i] * (t <= .04045 ? t / 12.92 : ((t + .055) / 1.055) ** 2.4); }, 0);
        let lum = [v(c), v(b)].sort((x, y) => y - x);
        let r = e.getBoundingClientRect();
        return { c, b, ratio: ((lum[0] + .05) / (lum[1] + .05)).toFixed(2), font: s.fontSize, outline: s.outline, box: [r.x, r.y, r.width, r.height].map(Math.round), focus: document.activeElement === e, centerHit: e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)) };
    });
    result.push({ name, ...a });
    save('styles', result);
}
main(async () => { const p = await open(390, 844); await p.goto(prod); await p.locator('[data-raster-status=ready]').waitFor(); await p.keyboard.press('Tab'); result.push({ firstTab: await active(p) }); await report(p, btn(p, 'البحث في الأطلس'), 'atlas search'); await btn(p, 'البحث في الأطلس').tap(); const q = p.getByRole('searchbox', { name: 'البحث في السجلات التاريخية' }); await q.fill('أبو بكر الصديق رضي الله عنه Abu Bakr 11 هـ'); await wait(420); await report(p, q, 'Arabic mixed query'); await p.goto(prod + '/admin'); await p.locator('[data-raster-status=ready]').waitFor(); let rec = btn(p.getByRole('navigation', { name: 'مساحات الإدارة' }), 'السجلات'); await rec.tap(); await wait(280); await report(p, rec, 'records'); const field = p.locator('#admin-browser').getByRole('searchbox').first(); await field.tap(); await field.fill('بدر Badr'); await p.setViewportSize({ width: 390, height: 489 }); await wait(450); await report(p, field, 'short editor before scroll'); await shot(p, 'admin-390-typing'); await field.scrollIntoViewIfNeeded(); await report(p, field, 'short editor after scroll'); console.log(result); });
```

## qa.cjs

```js
const adminHelpers = () => import('./app/scripts/editorial-qa.mjs');
const path = require('path'), dir = fs.mkdtempSync(path.join(__dirname, 'private-')), root = fs.realpathSync(dir);
assert.equal(path.dirname(root), fs.realpathSync(__dirname));
assert.match(path.basename(root), /^private-\w+$/);
function check(t) { const abs = path.resolve(t); assert.ok(abs === root || path.dirname(abs) === root); assert.equal(fs.realpathSync(root), root); assert.ok(!fs.lstatSync(root).isSymbolicLink()); if (fs.existsSync(abs))
    assert.ok(!fs.lstatSync(abs).isSymbolicLink()); }
assert.throws(() => check(path.join(root, '../other')));
assert.throws(() => check('D:/dummy'));
console.log('guard passed', path.basename(root));
const guard = Object.fromEntries(['readFile', 'open', 'lstat', 'mkdir', 'rename', 'rm'].map(k => [k, (t, ...args) => { check(t); if (k === 'rename')
        check(args[0]); if (k === 'rm')
        assert.notEqual(t, root); return fs.promises[k](t, ...args); }]));
const file = require.resolve('./app/.tools/tests/src/services/studio/workspace.js'), local = require('module').createRequire(file), exportsQA = {};
require('vm').runInThisContext('(function(exports, require){' + fs.readFileSync(file, 'utf8') + '\n})')(exportsQA, k => k === 'node:fs/promises' ? guard : local(k));
const seed = local('./seed').studioSeed, store = new exportsQA.StudioWorkspace(root, seed), read = (...a) => store.read(...a);
const allowed = x => ['edit', 'review'].includes(x.operation);
assert.ok(!allowed({ operation: 'publish' }) && !allowed({ operation: 'restore' }));
const api = local('./http').createStudioHttp(seed, { origin: dev, read, run: x => { assert(allowed(x)); return store.run(x); } });
async function intercept(p) {
    await p.route('**/api/studio-data*', async (r) => {
        let q = r.request(), method = q.method(), headers = await q.allHeaders();
        assert.equal(new URL(q.url()).origin, dev);
        headers.host = new URL(q.url()).host;
        if (method === 'POST') {
            assert(allowed(q.postDataJSON()));
            console.log(q.postDataJSON().operation, q.postDataJSON().decision);
        }
        else
            assert.equal(method, 'GET');
        let a = await api[method === 'POST' ? 'write' : 'read'](new Request(q.url(), { method, headers, body: q.postData() || undefined }));
        let body = await a.text();
        if (!a.ok)
            console.log(a.status, body.slice(0, 190));
        await r.fulfill({ status: a.status, headers: Object.fromEntries(a.headers), body });
    });
}
const fingerprint = x => require('crypto').createHash('sha256').update(JSON.stringify(x.dataset)).digest('hex');
async function admin(w, h) {
    const p = await open(w, h);
    await p.route('**/*', async (r) => { let q = r.request(); if (new URL(q.url()).origin !== dev)
        return r.abort(); if (q.method() === 'POST') {
        let x = q.postDataJSON();
        if (!['edit', 'review'].includes(x.operation))
            return r.abort();
        console.log('POST', x.operation, x.decision, x.baseRevision);
    } await r.continue(); });
    p.on('response', r => { if (r.request().method() === 'POST')
        console.log('result', r.status()); });
    await intercept(p);
    await p.goto(dev + '/admin', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.getByRole('navigation', { name: 'مساحات الإدارة' }).waitFor({ timeout: 30000 });
    await p.waitForTimeout(700);
    return p;
}
const place = 'location-badr', citation = 'evidence-badr-site';
async function records(p, w) { let rec = p.locator('#admin-browser'); if (!await rec.isVisible())
    await act(btn(p.getByRole('navigation', { name: 'مساحات الإدارة' }), 'السجلات'), w); await rec.waitFor(); return rec; }
async function edit(p, w) { const { openEditorSection } = await adminHelpers(); const rec = await records(p, w); await rec.getByLabel('المجموعة').selectOption('locations'); await rec.getByRole('searchbox').fill(place); await act(rec.locator('[data-result-key="locations:' + place + '"]'), w); const f = p.locator('form[data-studio-record="' + place + '"]'); await f.waitFor(); let sec = await openEditorSection(f, 'الأسماء البديلة والفترة والملاحظات'); return [f, sec]; }
const aliasName = 'موقع غزوة بدر', aliasSel = '[data-studio-related^="location-names:"]';
async function stage(p, f, w) { await act(btn(f, 'مراجعة وحفظ الموقع'), w); await inspect(p); let response = p.waitForResponse(r => r.url().includes('studio-data') && r.request().method() === 'POST' && r.request().postDataJSON().operation === 'edit', { timeout: 24000 }); await btn(p, 'حفظ المسودة').press('Enter'); assert.equal((await response).status(), 200); }
const queue = p => p.getByRole('region', { name: 'المراجعة التحريرية' });
const item = p => queue(p).locator('[data-review-record^="location-names:"][data-review-status]').first();
async function expand(l) { if (!await l.evaluate(e => e.open))
    await l.locator(':scope > summary').press('Enter'); }
const pubbutton = p => btn(p, 'نشر المسودة');
async function inspectGate(p, n) { let a = await read('draft'), b = await read('published'); let result = { operation: n, draft: a.revision, workspace: a.workspaceRevision, published: b.revision, hash: fingerprint(b), publishDisabled: await pubbutton(p).isDisabled(), alias: a.dataset.collections['location-names'].map(x => [x.id, x.revision, x.citationIds]) }; console.log(JSON.stringify(result)); assert.equal(result.hash, require('./out/isolation.json').published); save(n, result); }
main(async () => {
    const w = 390, p = await admin(w, 844);
    assert.equal((await read('draft')).revision, 0);
    const [f, sec] = await edit(p, w);
    await act(btn(sec, 'إضافة اسم بديل'), w);
    const alias = sec.locator(aliasSel).last();
    const field = alias.getByLabel('الاسم البديل', { exact: true });
    await field.fill(aliasName);
    await field.scrollIntoViewIfNeeded();
    await shot(p, 'admin-390-edit');
    await stage(p, f, w);
    await item(p).waitFor();
    await inspectGate(p, 'unsupported');
    await shot(p, 'admin-390-blocked');
    await inspect(p);
    const aliasText = 'اختبار موقع غزوة بدر', review = queue(p);
    await review.getByLabel("اسم المراجع").fill("مراجع اختبار");
    await expand(item(p));
    await btn(item(p), 'إرسال للمراجعة').press('Enter');
    await item(p).getByLabel('ملاحظات المراجعة أو سبب الرفض').fill('أضف موضع الاستشهاد للاختبار');
    await btn(item(p), 'رفض المراجعة').press('Enter');
    await review.locator('[data-review-status="rejected"]').waitFor();
    await inspectGate(p, 'rejected');
    const [f2, s2] = await edit(p, w);
    const a = s2.locator(aliasSel).last();
    await a.getByLabel('الاسم البديل', { exact: true }).fill(aliasText);
    const choices = a.locator('[data-evidence-picker]');
    await expand(choices);
    await choices.getByText('إرفاق استشهاد', { exact: true }).press('Enter');
    await choices.getByRole('searchbox').fill(citation);
    await choices.locator('[data-citation-id="' + citation + '"]').check();
    await shot(p, 'admin-390-picker');
    const audit = [];
    async function preview(t, sw, scope, match, label) { const r = await records(t, sw), v = r.locator("details").filter({ has: t.getByText("معاينة البحث في الأطلس", { exact: true }) }).first(); await expand(v); const mode = v.getByLabel('نسخة معاينة البحث'); await mode.selectOption(scope); const box = v.getByRole('searchbox', { name: 'البحث في نسخة المعاينة' }); await box.fill(aliasText); let owner = v.locator('button[data-discovery-focus="place:' + place + '"]:visible'); if (match) {
        await owner.waitFor();
        const dis = v.locator('summary').filter({ hasText: 'استشهادات المطابقة' }).first();
        if (!(await dis.evaluate(e => e.parentElement.open)))
            await dis.press('Enter');
        assert.ok((await v.innerText()).includes("Site of the Battle of Badr"));
    }
    else
        await v.getByText("لا توجد سجلات مطابقة.", { exact: true }).waitFor(); audit.push([sw, label, scope, await owner.count()]); await mode.evaluate(e => e.scrollIntoView({ block: 'start' })); await shot(t, 'admin-' + sw + '-' + label); save('preview', audit); return owner; }
    await preview(p, w, 'working', true, 'working');
    await preview(p, w, 'saved', false, 'old');
    await preview(p, w, 'published', false, 'public');
    await (await preview(p, w, 'working', true, 'working')).press('Enter');
    await f2.waitFor();
    await stage(p, f2, w);
    await item(p).waitFor();
    await inspectGate(p, 'corrected');
    const saved = await read('draft'), row = saved.dataset.collections['location-names'][0];
    const stale = async (x) => { try {
        assert(allowed(x));
        await store.run(x);
        throw Error('stale accepted');
    }
    catch (e) {
        console.log(e.code, e.status);
        assert.equal(e.status, 409);
        return e.code;
    } };
    const target = { collection: 'location-names', id: row.id, kind: 'upsert', revision: 2 };
    const denied = await stale({ operation: 'review', baseRevision: saved.workspaceRevision, reviewer: 'QA', decision: 'approve', checklistConfirmed: true, targets: [target] });
    const editDenied = await stale({ operation: 'edit', baseRevision: 0, changes: [{ collection: 'location-names', id: row.id, kind: 'upsert', record: row, expectedRevision: 2 }] });
    save('conflicts', { denied, editDenied, unchanged: (await read('draft')).workspaceRevision === saved.workspaceRevision });
    const { approveInAdmin } = await adminHelpers();
    await approveInAdmin(p);
    await inspectGate(p, 'eligible');
    await pubbutton(p).evaluate(e => e.scrollIntoView({ block: 'center' }));
    await shot(p, 'admin-390-eligible');
    for (let [sw, sh] of sizes) {
        const t = await admin(sw, sh);
        await preview(t, sw, 'saved', true, 'saved');
        await preview(t, sw, 'published', false, 'comparison');
        await t.context().close();
    }
});
```

## contract.cjs

```js
const path = require('path'), dir = fs.mkdtempSync(path.join(__dirname, 'private-')), root = fs.realpathSync(dir);
assert.equal(path.dirname(root), fs.realpathSync(__dirname));
assert.match(path.basename(root), /^private-\w+$/);
function check(t) { const abs = path.resolve(t); assert.ok(abs === root || path.dirname(abs) === root); assert.equal(fs.realpathSync(root), root); assert.ok(!fs.lstatSync(root).isSymbolicLink()); if (fs.existsSync(abs))
    assert.ok(!fs.lstatSync(abs).isSymbolicLink()); }
assert.throws(() => check(path.join(root, '../other')));
assert.throws(() => check('D:/dummy'));
console.log('guard passed', path.basename(root));
const guard = Object.fromEntries(['readFile', 'open', 'lstat', 'mkdir', 'rename', 'rm'].map(k => [k, (t, ...args) => { check(t); if (k === 'rename')
        check(args[0]); if (k === 'rm')
        assert.notEqual(t, root); return fs.promises[k](t, ...args); }]));
const file = require.resolve('./app/.tools/tests/src/services/studio/workspace.js'), local = require('module').createRequire(file), exportsQA = {};
require('vm').runInThisContext('(function(exports, require){' + fs.readFileSync(file, 'utf8') + '\n})')(exportsQA, k => k === 'node:fs/promises' ? guard : local(k));
const seed = local('./seed').studioSeed, store = new exportsQA.StudioWorkspace(root, seed), read = (...a) => store.read(...a);
const allowed = x => ['edit', 'review'].includes(x.operation);
assert.ok(!allowed({ operation: 'publish' }) && !allowed({ operation: 'restore' }));
const api = local('./http').createStudioHttp(seed, { origin: dev, read, run: x => { assert(allowed(x)); return store.run(x); } });
async function intercept(p) {
    await p.route('**/api/studio-data*', async (r) => {
        let q = r.request(), method = q.method(), headers = await q.allHeaders();
        assert.equal(new URL(q.url()).origin, dev);
        if (method === 'POST') {
            assert(allowed(q.postDataJSON()));
            console.log(q.postDataJSON().operation, q.postDataJSON().decision);
        }
        else
            assert.equal(method, 'GET');
        let a = await api[method === 'POST' ? 'write' : 'read'](new Request(q.url(), { method, headers, body: q.postData() || undefined }));
        let body = await a.text();
        if (!a.ok)
            console.log(a.status, body.slice(0, 190));
        await r.fulfill({ status: a.status, headers: Object.fromEntries(a.headers), body });
    });
}
async function verify() {
    const snap = await read('published'), dataset = snap.dataset, hash = x => require('crypto').createHash('sha256').update(JSON.stringify(x)).digest('hex');
    let out = { packaged: hash(dataset), counts: Object.fromEntries(Object.entries(dataset.collections).map(([k, x]) => [k, x.length])), aliases: dataset.collections.characters.reduce((n, x) => n + x.aliases.length, 0), decode: [] };
    let input = snap;
    const reader = local('./published-reader').createPublishedReader(async () => Response.json(input)), a = await reader.readPublished();
    for (let bad of [{ ...snap, kind: 'draft' }, null, { ...snap, revision: -1 }, { ...snap, dataset: { ...dataset, schemaVersion: 77 } }]) {
        input = bad;
        await assert.rejects(reader.readPublished(), e => { out.decode.push([e.status, e.code]); return e.status === 502; });
    }
    assert.equal(hash(a.dataset), out.packaged);
    let old = dataset.collections.citations.find(x => x.id === 'evidence-badr-site');
    let change = { kind: 'upsert', collection: 'citations', id: old.id, expectedRevision: old.revision, record: { ...old, locator: undefined } };
    let r = await api.write(new Request(dev + '/api/studio-data', { method: 'POST', headers: { origin: dev, host: new URL(dev).host, 'content-type': 'application/json' }, body: JSON.stringify({ operation: 'edit', baseRevision: 0, changes: [change] }) }));
    let response = await r.json();
    out.missing = [r.status, response.code, response.issues?.map(x => x.path)];
    assert(!r.ok);
    out.denied = [];
    for (let operation of ['publish', 'rollback-publication']) {
        const gate = x => allowed(x) ? store.run(x) : { status: 403 };
        out.denied.push([operation, gate({ operation }).status]);
    }
    assert.equal((await read('draft')).revision, 0);
    assert.equal(hash((await read('published')).dataset), out.packaged);
    out.after = (await read('published')).revision;
    for (let origin of [dev, prod]) {
        let j = await (await fetch(origin + '/api/studio-data?snapshot=published', { headers: { origin, 'sec-fetch-site': 'same-origin' } })).json();
        out[origin] = [j.kind, j.revision, hash(j.dataset)];
        assert.equal(hash(j.dataset), out.packaged);
    }
    console.log(out);
    save('contracts', out);
}
verify();
```

## Dependency check

Run graph.cjs without the prelude, from the same sandbox.

```js
const ts = require('./app/node_modules/typescript'), path = require('path'), fs = require('fs'), assert = require('assert/strict');
const d = process.cwd(), config = ts.parseJsonConfigFileContent(ts.readConfigFile('tsconfig.json', ts.sys.readFile).config, ts.sys, d);
const graph = {}, all = new Set(), problems = [], edges = [];
function walk(id) {
    if (all.has(id))
        return;
    all.add(id);
    const full = path.resolve(id), s = ts.createSourceFile(full, fs.readFileSync(full, 'utf8'), ts.ScriptTarget.Latest, true);
    graph[id] = [];
    function visit(n) {
        const name = ts.isImportDeclaration(n) || ts.isExportDeclaration(n) ? n.moduleSpecifier?.text : ts.isCallExpression(n) && (n.expression.kind === ts.SyntaxKind.ImportKeyword || n.expression.text === 'require') ? n.arguments[0]?.text : ts.isImportTypeNode(n) ? n.argument?.literal?.text : null;
        if (name) {
            let target = ts.resolveModuleName(name, full, config.options, ts.sys).resolvedModule?.resolvedFileName;
            let local = target ? path.relative(d, target).replaceAll('\\', '/') : name;
            if (!target && (/^(\.|@\/)/.test(name)) && !name.endsWith('.css'))
                problems.push([id, name]);
            if (!local.startsWith('node_modules/') && !local.endsWith('css')) {
                graph[id].push(local);
                edges.push([id, local]);
                if (/^src\/.*\.tsx?$/.test(local))
                    walk(local);
            }
        }
        if (ts.isCallExpression(n) && n.expression.text === 'fetch')
            graph[id].push('fetch()');
        ts.forEachChild(n, visit);
    }
    visit(s);
}
const roots = ['src/app/page.tsx', 'src/app/admin/page.tsx'];
roots.forEach(walk);
function scan(start, g) {
    let queue = [[start]], seen = new Set(), bad = [];
    while (queue.length) {
        let chain = queue.shift(), x = chain.at(-1);
        if (seen.has(x))
            continue;
        seen.add(x);
        for (let y of g[x] || []) {
            if (/\.json$|^(?:node:)?fs|^fetch\(\)$/.test(y) && !/^src\/services\//.test(x) || x.startsWith('src/domain/') && /^src\/(admin|public|services|map|shared)\//.test(y) || start === roots[0] && /^(src\/admin\/|src\/services\/studio\/(client|editor-port|workspace)\.)/.test(y) || start === roots[1] && y.startsWith('src/public/'))
                bad.push([...chain, y]);
            queue.push([...chain, y]);
        }
    }
    return { count: seen.size, bad };
}
let out = { typescript: ts.version, edges: edges.length, unresolved: problems, public: scan(roots[0], graph), admin: scan(roots[1], graph), negative: scan(roots[0], { [roots[0]]: ['src/public/sample.ts'], 'src/public/sample.ts': ['data/forbidden.json'] }), ports: edges.filter(x => x[1].startsWith('src/services/') && !x[0].startsWith('src/services/')) };
assert.equal(out.negative.bad.length, 1);
console.log(JSON.stringify(out).slice(0, 1900));
fs.writeFileSync('../out/graph.json', JSON.stringify(out, null, 2));

```
