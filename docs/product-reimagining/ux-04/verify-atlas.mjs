import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import { openAdminScope, openEditorSection } from "../../../scripts/editorial-qa.mjs";

const origin = process.argv[2] ?? "http://127.0.0.1:4196";
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
const evidence = resolve(process.argv[3] ?? "docs/evidence/product-reimagining/UX-04/integrated");
await mkdir(evidence, { recursive: true });
const require = createRequire(import.meta.url);
const { chromium } = require(resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const api = origin + "/api/studio-data";
const button = (page, name) => page.getByRole("button", { name, exact: true });
const initial = await fetch(api+"?snapshot=published&acceptDataset=7").then(response => response.json());
assert.ok(initial.writable && initial.dataset.schemaVersion === 7);
assert.ok(initial.dataset.collections.locations.some(record => record.id === "location-hira-cave"));
const camera = page => page.locator(".map-viewport").evaluate(node => ({
  center: node.dataset.center, zoom: node.dataset.zoom, bearing: node.dataset.bearing,
}));
const screenshots = [];
const results = { browser:browser.version(), public:[], admin:[], failures:[], browserErrors:[] };

async function shot(page,name) {
  await page.evaluate(async () => { await document.fonts.ready; });
  await page.screenshot({ path:join(evidence,name+".png"),animations:"disabled" });
  screenshots.push(name+".png");
}
async function makeContext(width,height) {
  const context = await browser.newContext({
    viewport: {width,height}, locale: "ar", hasTouch: width < 800,
    isMobile: width < 800, reducedMotion: width < 800 ? "reduce" : "no-preference",
    serviceWorkers:"block",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", error => results.browserErrors.push({ width, location:page.url(), error:error.message }));
  return { page, context };
}
async function ready(page) {
  await page.locator('.map-viewport[data-raster-status="ready"]').first().waitFor({state:"visible"});
  assert.equal(await page.locator("canvas.maplibregl-canvas").count(), 1);
}
async function unobstructedCredit(page, pattern = "Made with Natural Earth") {
  const link = page.getByRole("link",{ name:pattern, exact:true }).first();
  await unobstructed(link);
}
async function unobstructed(target, edge = 4) {
  assert.equal(await target.evaluate((node, edge) => {
    const box = node.getBoundingClientRect();
    const y = box.top + box.height / 2;
    return [box.left + edge, box.left + box.width / 2, box.right - edge].every(x => {
      const hit = document.elementFromPoint(x, y);
      return hit === node || node.contains(hit);
    });
  }, edge),true);
}
async function viewport(page) {
  return page.evaluate(() => ({
    rtl: document.documentElement.dir === "rtl",
    overflow: document.documentElement.scrollWidth > innerWidth + 1,
    map: document.querySelector(".map-viewport").getBoundingClientRect().height / innerHeight,
  }));
}
async function switchBasemap(page) {
  const reference = button(page,"الخريطة المرجعية");
  const historical = button(page,"الخريطة التاريخية");
  const before = await camera(page);
  await reference.click();
  await page.getByRole("link",{name:"© OpenStreetMap contributors",exact:true}).first().waitFor({state:"visible"});
  assert.deepEqual(await camera(page),before);
  await historical.click();
  await ready(page);
  assert.deepEqual(await camera(page),before);
}

async function atlas(page,width,height) {
  const size = width+"x"+height;
  await page.goto(origin + "/#place=location-badr");
  await ready(page);
  await page.getByRole("heading",{name:"بدر",exact:true}).first().waitFor();
  await unobstructedCredit(page);
  await unobstructed(page.locator(".maplibregl-ctrl-zoom-in"));
  await unobstructed(page.locator(".maplibregl-ctrl-zoom-out"));
  await unobstructed(page.locator(".atlas-overview button"));
  const measurement = await viewport(page);
  assert.ok(measurement.rtl && !measurement.overflow && measurement.map >= .65);
  const photo = page.locator(".atlas-place-media img");
  await photo.waitFor({state:"visible"});
  assert.ok(await photo.evaluate(image => image.complete && image.naturalWidth > 0));
  await shot(page,"atlas-"+size);
  results.public.push({ size,...measurement,photo:"licensed web image rendered",controls:"zoom, fit and attribution reachable"});
  if (width !== 390 && width !== 1440) return;
  const before = await camera(page);
  await button(page,"طي التفاصيل").click();
  const peek = page.locator("[data-place-peek=true]");
  assert.ok(await peek.isVisible());
  await unobstructedCredit(page);
  await shot(page,"atlas-peek-"+size);
  if (width === 390) await button(peek,"الشواهد").tap();
  else {
    await button(peek,"الشواهد").focus();
    await page.keyboard.press("Enter");
  }
  await page.getByRole("heading",{name:"الاستشهاد التاريخي"}).waitFor();
  await shot(page,"atlas-evidence-"+size);
  await page.goBack();
  await peek.waitFor();
  assert.deepEqual(await camera(page),before);
  assert.ok(await button(peek,"الشواهد").evaluate(node => document.activeElement === node));

  await page.getByRole("button",{name:/^الخط الزمني والأقاليم/}).click();
  const periodCount = () => page.locator(".map-viewport").getAttribute("data-location-count").then(Number);
  const all = await periodCount();
  await button(page,"العهد المكي").click();
  assert.ok(await periodCount() < all);
  assert.deepEqual(await camera(page),before);
  await shot(page,"atlas-period-"+size);
  await button(page,"كل الحقب").click();
  assert.equal(await periodCount(),all);
  await button(page,"إعدادات الخريطة").click();
  await shot(page,"atlas-layers-"+size);
  await switchBasemap(page);
  await page.getByRole("checkbox",{name:"تسميات المواقع",exact:true}).uncheck();
  await page.getByRole("checkbox",{name:"تسميات المواقع",exact:true}).check();
  await button(page,"مواقع بلا إحداثيات").click();
  await page.getByRole("button",{name:/^غار حراء/}).click();
  await page.getByText("الموضع التاريخي غير معروف.",{exact:true}).waitFor();
  assert.equal(await page.getByRole("button",{name:"عرض الموقع على الخريطة",exact:true}).isVisible(),false);
  await shot(page,"atlas-unlocated-"+size);
  const beforeZoom = await camera(page);
  await page.locator(".maplibregl-ctrl-zoom-in").click();
  await page.waitForFunction(zoom => Number(document.querySelector(".map-viewport").dataset.zoom) > Number(zoom), beforeZoom.zoom);
  await page.locator(".atlas-overview button").click();
  await page.waitForFunction(zoom => document.querySelector(".map-viewport").dataset.zoom === zoom, beforeZoom.zoom);
}

async function admin(page,width,height) {
  const size = width+"x"+height;
  await page.goto(origin+"/admin");
  await page.getByRole("navigation",{name:"مساحات الإدارة"}).waitFor();
  const records = await openAdminScope(page,"locations");
  await records.getByRole("button",{name:/^بدر/}).first().click();
  const inspector = page.locator("#admin-inspector");
  const name = inspector.getByLabel("اسم الموقع بالعربية",{exact:true});
  await name.waitFor({state:"visible"});
  const initialName = await name.inputValue();
  await shot(page,"admin-place-"+size);
  await name.fill("بدر · تعديل محلي");
  await openEditorSection(inspector,"الموضع التاريخي");
  await button(inspector,"تحديد على الخريطة").first().click();
  const capture = page.getByRole("region",{name:"أدوات تحديد الموقع على الخريطة"}).or(page.locator("[data-atlas-location-capture]")).first();
  await capture.waitFor();
  const lng = capture.getByLabel("خط الطول المقترح",{exact:true});
  await lng.fill("190");
  assert.equal(await button(capture,"تطبيق على النموذج").isDisabled(),true);
  await lng.fill("38.791");
  await ready(page);
  await shot(page,"admin-capture-"+size);
  await button(capture,"إلغاء تحديد الموضع").click();
  assert.equal(await name.inputValue(),"بدر · تعديل محلي");
  const workingLongitude = inspector.locator('details[data-editor-section="الموضع التاريخي"]')
    .getByLabel("خط الطول (شرق / غرب)",{exact:true});
  assert.equal(await workingLongitude.inputValue(),"38.79047");
  await button(inspector,"تحديد على الخريطة").first().click();
  await lng.fill("38.791");
  await button(capture,"تطبيق على النموذج").click();
  assert.equal(await workingLongitude.inputValue(),"38.791");
  await workingLongitude.fill("38.79047");
  if (width === 1440) {
    await button(inspector,"مراجعة وحفظ الموقع").click();
    await button(inspector,"حفظ المسودة").click();
    await page.getByText("حُفظت المسودة محليًا.",{exact:true}).waitFor();
    const saved = await page.request.get(api+"?snapshot=draft&acceptDataset=7").then(response => response.json());
    const publication = await page.request.get(api+"?snapshot=published&acceptDataset=7").then(response => response.json());
    assert.ok(saved.revision > publication.revision);
    assert.equal(saved.dataset.collections.locations.find(record => record.id === "location-badr").name.ar,"بدر · تعديل محلي");
    assert.equal(publication.dataset.collections.locations.find(record => record.id === "location-badr").name.ar,initialName);
    assert.equal(await button(inspector,"نشر المسودة").isDisabled(),true);
    results.admin.push({size, saved:saved.revision, readOnlyDemoRevision:publication.revision, publishDisabled:true});
    await shot(page,"admin-review-"+size);
  } else {
    results.admin.push({size,capture:"invalid candidate blocked, Cancel restored coordinates and retained text, Apply updated the working form"});
  }
}

async function overlapAndOffline() {
  const {page,context} = await makeContext(1440,900);
  try {
    const fixture = structuredClone(initial);
    const example = fixture.dataset.collections.locations.find(record => record.id === "location-badr");
    fixture.dataset.collections.locations.push({...example,id:"qa-coincident-point",name:{ar:"نقطة اختبار التداخل"},mediaIds:[]});
    fixture.dataset.collections.settings = [{
      id:"qa-atlas-view",schemaVersion:1,revision:1,editorialStatus:"draft",
      createdAt:example.createdAt,updatedAt:example.updatedAt,
      defaultMapId:"natural-earth-ii",language:"ar",calendar:"hijri",timelineMode:"year-snapshot",
      atlasDisplay:{title:{ar:"الأطلس التاريخي",en:"Historical Atlas"},initialCamera:{center:[38.79047,23.78292],zoom:11}},
    }];
    await page.route(api+"?*", route => route.fulfill({status:200,json:fixture}));
    await page.goto(origin+"/#atlas");
    await ready(page);
    const canvas = page.locator("canvas.maplibregl-canvas");
    const bounds = await canvas.boundingBox();
    await canvas.click({position:{x:bounds.width/2,y:bounds.height/2}});
    await page.getByRole("heading",{name:"مواقع متقاربة",exact:true}).waitFor();
    await shot(page,"atlas-overlap-technical-fixture-1440x900");
    const chooser = page.getByRole("region",{name:"اختيار موقع",exact:true});
    await chooser.getByRole("button",{name:/^نقطة اختبار التداخل/}).focus();
    await page.keyboard.press("Enter");
    await page.locator("[data-place-peek=true]").getByRole("heading",{name:"نقطة اختبار التداخل"}).waitFor();
    results.public.push({ overlap:"coincident test-only geometry, keyboard selection through real MapLibre" });
    await page.route("**/maps/tiles/**",route => route.abort());
    await page.goto(origin+"/#atlas");
    await button(page,"البحث في الأطلس").click();
    await page.locator('input[data-discovery-focus="search"]:visible').fill("حراء");
    await page.getByRole("button",{name:/غار حراء/}).first().waitFor();
    results.public.push({ fallback:"search while all terrain requests fail" });
    await shot(page,"atlas-terrain-fallback-1440x900");
  } finally { await context.close(); }
}

try {
  const referenceTile = await readFile("public/maps/tiles/natural-earth-ii/6/38/28.webp");
  for (const [width,height] of [[390,844],[320,640],[375,812],[430,932],[768,1024],[1440,900]]) {
    const {page,context} = await makeContext(width,height);
    // Supply bounded reference tile bytes in QA. The real provider's attribution and camera behavior still run.
    await page.route("https://tile.openstreetmap.org/**", route => route.fulfill({body:referenceTile,contentType:"image/webp"}));
    try { await atlas(page,width,height); }
    catch (error) { results.failures.push({scope:"atlas",width,error:String(error)}); }
    if (width === 1440 || width === 390) {
      try { await admin(page,width,height); }
      catch (error) { results.failures.push({scope:"admin",width,error:String(error)}); }
    }
    await context.close();
  }
  try { await overlapAndOffline(); }
  catch (error) { results.failures.push({scope:"recovery",error:String(error)}); }
} finally {
  await writeFile(join(evidence,"browser.json"), JSON.stringify({...results,screenshots},null,2)+"\n");
  await browser.close();
}
assert.deepEqual(results.browserErrors,[]);
assert.deepEqual(results.failures,[]);
