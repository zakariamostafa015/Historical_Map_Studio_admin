import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const playwright = process.env.STUDIO_PLAYWRIGHT || resolve('.tools/phase-01-browser/node_modules/playwright');
const { chromium } = require(playwright);
const browser = await chromium.launch({
  executablePath: process.env.STUDIO_CHROMIUM || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
});
const origin = 'http://127.0.0.1:' + Number(process.argv[2] ?? 4179);
const evidence = new URL('../../evidence/product-reimagining/UX-01/', import.meta.url);
await mkdir(evidence, { recursive: true });
const widths = [[320,640],[375,812],[390,844],[430,932],[768,1024],[1440,900]];
const failures = [];
const measurements = [];
const captures = [];
const tests = [];
const visible = locator => locator.waitFor({ state: 'visible', timeout: 5000 });
const name = (page, role, title) => page.getByRole(role, { name: title, exact: true });

async function open(page, hash) {
  await page.goto(origin + '/' + hash);
  await visible(page.locator('#page-title'));
  await page.evaluate(() => document.fonts.ready);
}
async function choose(locator, touch) {
  await visible(locator);
  if (touch) await locator.tap();
  else { await locator.focus(); await locator.press('Enter'); }
}
async function capture(page, surface, state, width, height, scrollTop = true) {
  const file = `A-${surface}-${state}-${width}x${height}-proposal.png`;
  if (scrollTop) await page.evaluate(() => scrollTo(0,0));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: fileURLToPath(new URL(file,evidence)), animations:'disabled' });
  captures.push({ file, route:new URL(page.url()).hash, surface, state, width, height });
}
async function layout(page, width, height, screen) {
  const row = await page.evaluate(() => {
    const minimum = selector => [...document.querySelectorAll(selector)].filter(el => el.getClientRects().length).reduce((min, el) => Math.min(min, Math.min(el.getBoundingClientRect().width,el.getBoundingClientRect().height)), Infinity);
    const credit = document.querySelector('.map-credit');
    const bounds = credit?.getBoundingClientRect();
    const dock = document.querySelector('.dock');
    const bottom = dock?.getClientRects().length ? dock.getBoundingClientRect().top : innerHeight;
    const colors = ['--paper','--ink','--brand','--muted','--boundary','--focus','--error'].map(token => [token,getComputedStyle(document.documentElement).getPropertyValue(token).trim()]);
    return {
      width: innerWidth, documentWidth: document.documentElement.scrollWidth, direction: document.documentElement.dir,
      language: document.documentElement.lang, buttonMinimum: minimum('.button, .dock-link, .map-pin, .step'),
      attributionVisible: bounds ? bounds.bottom <= bottom && bounds.top >= 0 : null,
      focusedTag: document.activeElement?.id || document.activeElement?.tagName, colors,
      heroLoaded: document.querySelector('.hero-art img')?.naturalWidth || null,
    };
  });
  measurements.push({ screen, width,height,...row });
  assert.equal(row.direction,'rtl');
  assert.equal(row.language,'ar');
  assert.ok(row.documentWidth <= row.width + 1, `${screen} overflow ${row.documentWidth}/${row.width}`);
  assert.ok(row.buttonMinimum >= 43.5, `${screen} target ${row.buttonMinimum}px`);
  if (screen === 'home') assert.ok(row.heroLoaded);
  if (screen === 'atlas' || screen === 'journey') assert.ok(row.attributionVisible, screen + ' attribution clipped');
}

async function matrix(page,width,height,touch) {
  const full = width === 390 || width === 1440;
  const shot = (surface,state,scroll = true) => capture(page,surface,state,width,height,scroll);
  const action = id => choose(page.locator('#'+id),touch);
  await open(page,'#home');
  await layout(page,width,height,'home');
  await shot('visitor','home');
  if (!touch) {
    await page.keyboard.press('Tab');
    assert.equal(await page.locator(':focus').innerText(),'انتقل إلى المحتوى');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator(':focus').getAttribute('id'),'content');
  }
  await page.locator('#home-query').fill('غير موجود');
  await visible(page.getByText('لا توجد نتائج.', { exact:false }));
  await page.locator('#home-query').fill('ابن الوادي');
  if (!touch) {
    await page.locator('#home-query').press('ArrowDown');
    assert.equal(await page.locator(':focus').getAttribute('id'),'home-result-0');
  }
  await action('home-result-0');
  await visible(name(page,'heading','سالم بن راشد'));
  await action('remember-profile');
  await page.goBack();
  await visible(name(page,'heading','اكتشف التاريخ الإسلامي'));
  assert.equal(await page.locator('#home-query').inputValue(),'ابن الوادي');
  assert.equal(await page.locator(':focus').getAttribute('id'),'home-result-0');
  await visible(page.getByRole('link',{name:'تابع استكشاف سالم بن راشد'}));
  if (full) await shot('visitor','home-resume');
  await action('forget-resume');
  assert.equal(await page.getByRole('link',{name:'تابع استكشاف سالم بن راشد'}).count(),0);
  tests.push({ width, journey:'Home', result:'pass', outcome:'Alias, empty recovery, Back focus and query, opt-in resume, clear' });

  await open(page,'#atlas/gate');
  await layout(page,width,height,'atlas');
  await action('map-in');
  assert.match(await page.locator('#map-plane').getAttribute('style'),/scale\(1\.2\)/);
  await action('atlas-evidence');
  await visible(page.getByText('بطاقة المسار، المحطة ٢',{exact:true}));
  await action('atlas-expand');
  await action('atlas-expand');
  await visible(page.getByText('بطاقة المسار، المحطة ٢',{exact:true}));
  assert.match(await page.locator('#map-plane').getAttribute('style'),/scale\(1\.2\)/);
  await action('map-reset');
  await shot('visitor','atlas-evidence');
  if (full && touch) {
    await page.locator('#atlas-source').scrollIntoViewIfNeeded();
    await shot('visitor','atlas-locator',false);
  }
  await action('pin-oasis');
  await visible(name(page,'heading','واحة السدر'));
  await page.locator('#atlas-places').selectOption('valley');
  await visible(name(page,'heading','وادي السرو'));
  tests.push({ width, journey:'Atlas', result:'pass', outcome:'Attribution, zoom, exact locator, collapse preserves source and camera, choose place' });

  await open(page,'#family');
  await layout(page,width,height,'genealogy');
  await action('branch-up-r-s');
  await action('branch-down-s-h');
  await visible(page.getByText('ناصر بن هلال',{exact:true}).filter({visible:true}).last());
  await visible(page.getByText('ياسر بن هناء',{exact:true}).filter({visible:true}).last());
  if (full) await shot('visitor','family-branches');
  await action('claim-up-r-s');
  await visible(name(page,'dialog','تفاصيل الصلة'));
  await visible(page.getByText('بطاقة العائلة، السطر ٢',{exact:true}));
  if (full) await shot('visitor','family-evidence',false);
  if (touch) await action('dialog-close'); else await page.keyboard.press('Escape');
  assert.equal(await page.locator(':focus').getAttribute('id'),'claim-up-r-s');
  await page.locator('#family-person').selectOption('maryam');
  await visible(name(page,'heading','مريم بنت ليلى'));
  tests.push({ width, journey:'Genealogy', result:'pass', outcome:'Both directions, nested branch, claim locator, close focus, change focal person' });

  await open(page,'#compare');
  await layout(page,width,height,'comparison');
  await page.locator('#compare-person-1').selectOption('maryam');
  await visible(name(page,'heading','ناصر بن هلال'));
  if (full) await shot('visitor','compare-ancestry');
  await action('compare-events');
  await visible(page.getByText('حدث مشترك',{exact:true}));
  await action('compare-connections');
  await visible(name(page,'heading','واحة السدر'));
  assert.equal(await page.locator('#compare-person-1').inputValue(),'maryam');
  await page.locator('#compare-person-1').selectOption('');
  await visible(page.getByText('أضف شخصية ثانية لعرض المقارنة.',{exact:true}));
  tests.push({ width, journey:'Comparison', result:'pass', outcome:'Two selections, common ancestor, shared event, connections, selection retained and clear' });

  await open(page,'#journey');
  await layout(page,width,height,'journey');
  await action('journey-play');
  await page.waitForFunction(() => parseFloat(document.querySelector('#travel-dot').style.left) < 72);
  await action('journey-play');
  const pos = await page.locator('#travel-dot').getAttribute('style');
  await page.waitForTimeout(130);
  assert.equal(await page.locator('#travel-dot').getAttribute('style'),pos);
  await action('journey-next');
  await visible(name(page,'heading','باب الوادي'));
  await action('journey-evidence');
  await visible(page.getByText('بطاقة المسار، المحطة ٢',{exact:true}));
  if (full) await shot('visitor','journey-stop');
  if (full && touch) {
    await page.locator('#journey-source').scrollIntoViewIfNeeded();
    await shot('visitor','journey-evidence',false);
  }
  await action('journey-next');
  await visible(name(page,'heading','واحة السدر'));
  assert.ok(await page.locator('#travel-dot').isHidden());
  await page.emulateMedia({ reducedMotion:'reduce' });
  await visible(page.getByText('عرض دون حركة',{exact:true}));
  assert.equal(await page.locator('#journey-play').count(),0);
  await action('journey-prev');
  await visible(name(page,'heading','باب الوادي'));
  if (full) await shot('visitor','journey-reduced');
  await page.emulateMedia({ reducedMotion:'no-preference' });
  tests.push({ width, journey:'Playback', result:'pass', outcome:'Motion and pause, stop and evidence, undrawn gap, live reduced-motion step controls' });

  await open(page,'#records');
  await layout(page,width,height,'records');
  if (full) await shot('studio','records');
  await page.locator('#record-query').fill('مجلس السدر');
  assert.equal(await page.locator('.record-row').count(),1);
  await choose(page.locator('.record-row'),touch);
  await visible(name(page,'heading','مجلس الواحة'));
  await layout(page,width,height,'editor');
  if (full) await shot('studio','editor');
  await page.locator('#field-name').fill('');
  await action('editor-next');
  assert.equal(await page.locator(':focus').getAttribute('id'),'editor-errors');
  await choose(page.locator('[data-error-to="field-name"]'),touch);
  assert.equal(await page.locator(':focus').getAttribute('id'),'field-name');
  await page.locator('#field-name').fill('مجلس الواحة المراجع');
  await action('choose-place');
  await page.locator('#place-choice').selectOption('gate');
  if (touch) await action('cancel-place'); else await page.keyboard.press('Escape');
  assert.equal(await page.locator('#field-name').inputValue(),'مجلس الواحة المراجع');
  await action('editor-next');
  await action('choose-asset');
  if (full) await shot('studio','media-picker',false);
  await choose(page.locator('[data-asset="restricted"]'),touch);
  await visible(page.getByText('الحقوق غير متاحة. يظهر الرمز البديل.',{exact:true}));
  await action('choose-asset');
  await choose(page.locator('[data-asset="scene"]'),touch);
  await action('step-preview');
  await visible(page.locator('.public-preview h3').getByText('مجلس الواحة المراجع',{exact:true}));
  if (full) await shot('studio','working-preview');
  await action('scope-published');
  await visible(page.locator('.public-preview h3').getByText('لقاء في الواحة',{exact:true}));
  await action('scope-saved');
  await visible(page.locator('.public-preview h3').getByText('مجلس الواحة',{exact:true}));
  await action('editor-save');
  await visible(page.locator('.public-preview h3').getByText('مجلس الواحة المراجع',{exact:true}));
  tests.push({ width, journey:'Admin guided editing', result:'pass', outcome:'Missing field focus, preserve typed name on cancel, select restricted/allowed media, three preview scopes, in-memory save' });

  await choose(page.getByRole('link',{name:'افتح المراجعة',exact:true}),touch);
  await visible(page.getByText('موضع الدليل مفقود من المسودة المحفوظة.',{exact:true}));
  await action('fix-evidence');
  await page.locator('#field-locator').fill('بطاقة المجلس، الفقرة ٢');
  await action('editor-save');
  await action('step-preview');
  await choose(page.getByRole('link',{name:'افتح المراجعة',exact:true}),touch);
  await action('review-advance');
  await visible(page.getByText('قيد المراجعة',{exact:true}));
  await action('review-advance');
  await visible(page.getByText('مسودة معتمدة في النموذج',{exact:true}));
  await shot('studio','review');
  await choose(page.getByRole('link',{name:'حالة النشر والاستعادة',exact:true}),touch);
  await visible(name(page,'heading','النشر متوقف'));
  assert.ok(await name(page,'button','نشر').isDisabled());
  await visible(page.locator('p').getByText('لقاء في الواحة',{exact:true}).filter({visible:true}));
  if (full) await shot('studio','release-blocked');
  tests.push({ width, journey:'Studio evidence and release', result:'pass', outcome:'Missing evidence, exact locator, in-memory submit and approve, release disabled, public snapshot unchanged' });

  if (full) {
    await open(page,'#identity');
    await layout(page,width,height,'identity');
    await shot('brand','mark-and-tokens');
    await open(page,'#events');
    await shot('visitor','event-timeline');
    await open(page,'#person/salim');
    await shot('visitor','profile');
    await open(page,'#sources');
    await shot('visitor','sources');
    await open(page,'#studio');
    await shot('studio','dashboard');
    await open(page,'#studio-map/route');
    await shot('studio','spatial');
    await open(page,'#relationships');
    await shot('studio','relationship');
    await open(page,'#studio-sources');
    await shot('studio','sources');
    await open(page,'#states');
    await action('state-offline');
    await visible(name(page,'heading','يتعذر تحديث المصدر'));
    await shot('brand','offline-recovery');
    await action('example-retry');
    await visible(page.locator('[aria-busy="true"]'));
    await action('state-conflict');
    await visible(name(page,'heading','تغيّرت المسودة منذ بدء التحرير'));
    await shot('brand','editor-conflict');
  }
}

try {
  for (const [width,height] of widths) {
    const touch = width < 850;
    const context = await browser.newContext({ viewport:{width,height}, hasTouch:touch, isMobile:touch, deviceScaleFactor:1, serviceWorkers:'block' });
    const page = await context.newPage();
    await context.route('**/*', route => {
      if (new URL(route.request().url()).origin === origin) return route.continue();
      failures.push('Unexpected request outside prototype origin: ' + route.request().url());
      return route.abort();
    });
    page.on('pageerror', error => failures.push(error.message));
    page.on('console', message => { if (message.type() === 'error') failures.push(message.text()); });
    try { await matrix(page,width,height,touch); }
    catch (error) { failures.push(`${width}×${height}: ${error.message}`); throw error; }
    finally { await context.close(); }
    console.log(`${width}×${height}: seven journeys completed`);
  }

  const compact = await browser.newContext({ viewport:{width:320,height:640}, hasTouch:true, isMobile:true, reducedMotion:'reduce' });
  const page = await compact.newPage();
  for (const route of ['#home','#family','#journey','#edit','#review','#identity']) {
    await open(page,route);
    await page.addStyleTag({ content:'html{font-size:200%}' });
    await layout(page,320,640,'200% ' + route);
  }
  await open(page,'#edit');
  await page.setViewportSize({ width:390,height:489 });
  await page.locator('#field-name').fill('مجلس الواحة مع نص غير محفوظ');
  await page.locator('#field-name').focus();
  await page.waitForFunction(() => {
    const field = document.querySelector('#field-name').getBoundingClientRect();
    const dock = document.querySelector('.dock');
    const bottom = dock.getClientRects().length ? dock.getBoundingClientRect().top : innerHeight;
    return field.top >= 0 && field.bottom <= bottom;
  },null,{timeout:2500});
  await capture(page,'studio','short-viewport-input',390,489,false);
  await page.setViewportSize({width:768,height:520});
  assert.equal(await page.locator('#field-name').inputValue(),'مجلس الواحة مع نص غير محفوظ');
  await compact.close();

  for (const [path,method,status] of [['/api/studio-data','GET',404],['/package.json','GET',404],['/','POST',403]]) {
    assert.equal((await fetch(origin+path,{method})).status,status);
  }
  assert.deepEqual(failures,[]);
} finally {
  const report = { browser:browser.version(), playwright:require(resolve(playwright,'package.json')).version, origin, widths, tests, measurements, captures, failures };
  await writeFile(new URL('browser-results.json',evidence),JSON.stringify(report,null,2) + '\n');
  await browser.close();
}
