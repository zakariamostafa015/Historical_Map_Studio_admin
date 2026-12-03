import { openEditorSection, openAdminScope } from "./editorial-qa.mjs";
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/browser/node_modules/playwright"));
const [local = "http://127.0.0.1:3405", production = "http://127.0.0.1:3406", output = ".tools/phase-06-browser"] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const problems = [];
const frameworkWarnings = new Set();
const tile = await readFile("public/maps/tiles/natural-earth-ii/6/38/28.webp");
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const inspector = page => page.locator("#admin-inspector");
const canvas = page => page.locator(".maplibregl-canvas");
const viewport = page => page.locator(".map-viewport");
const editor = page => inspector(page).getByRole("button", { name: "مراجعة وحفظ الموقع" });
const openSummary = (scope, name) => scope.locator("summary").filter({ hasText: name });
const camera = page => viewport(page).evaluate(element => [element.dataset.center, element.dataset.zoom, element.dataset.bearing]);

async function monitor(page, failTiles = false) {
  page.setDefaultTimeout(30_000);
  page.setDefaultNavigationTimeout(90_000);
  page.on("pageerror", error => problems.push(error.message));
  page.on("console", message => {
    const url = message.location().url;
    if (message.type() === "warning" && /global-error\.css.*was preloaded using link preload but not used/.test(message.text())) {
      frameworkWarnings.add("Next.js development preloaded its unused global error stylesheet.");
      return;
    }
    if (["error", "warning"].includes(message.type()) && !(/\/api\/studio-data$/.test(url) && /status of 503\b/.test(message.text())) &&
        !(failTiles && url.includes("tile.openstreetmap.org"))) problems.push(`${url} ${message.text()}`);
  });
  const external = [];
  await page.route("https://**/*", route => {
    const url = new URL(route.request().url());
    if (url.hostname === "tile.openstreetmap.org") return failTiles ? route.fulfill({ status: 503, body: "Offline test" })
      : route.fulfill({ body: tile, contentType: "image/webp" });
    external.push(url.href);
    return route.abort();
  });
  return external;
}

async function snapshot(page, kind = "draft") {
  const response = await page.request.get(`${local}/api/studio-data?snapshot=${kind}`);
  assert.ok(response.ok());
  return response.json();
}

async function openLocations(page) {
  return openAdminScope(page, "locations");
}

async function newLocation(page, name) {
  const list = await openAdminScope(page, "locations", { actions: true });
  await button(list, "إضافة موقع").click();
  await inspector(page).getByLabel("اسم الموقع بالعربية", { exact: true }).fill(name);
}

async function confirmReference(page, query, label) {
  const panel = inspector(page);
  await openEditorSection(panel, "المرجع الحديث");
  await openSummary(panel, "البحث عن مرجع حديث").click();
  await panel.getByLabel("اسم المكان أو الاسم البديل").fill(query);
  await panel.getByLabel("اسم المكان أو الاسم البديل").press("Enter");
  await panel.getByRole("list", { name: "نتائج دليل الأماكن" }).getByRole("button", { name: new RegExp(label) }).click();
  const preview = panel.getByRole("region", { name: "معاينة المرجع الحديث" });
  assert.match(await preview.getByRole("link", { name: /فتح سجل المرجع/ }).getAttribute("href"), /^https:\/\/(www\.geonames\.org|www\.wikidata\.org)\//);
  await button(preview, "اعتماد كنقطة مرجعية حديثة").click();
  assert.equal(await panel.getByLabel("نوع الهندسة التاريخية").inputValue(), "unknown");
}

async function reviewLocation(page) {
  await editor(page).click();
  await inspector(page).getByRole("heading", { name: "التغييرات" }).waitFor();
}

async function saveLocation(page) {
  await button(inspector(page), "حفظ المسودة").click();
  await page.getByText("حُفظت المسودة محليًا.", { exact: true }).waitFor();
}

async function desktop() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "ar", reducedMotion: "reduce" });
  const external = await monitor(page);
  try {
    const initial = await snapshot(page);
    assert.equal(initial.dataset.collections.locations.length, 0, "Use a fresh, disposable local workspace.");
    await page.goto(`${local}/admin`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-raster-status="ready"]').waitFor();
    await newLocation(page, "مكة التجريبية");
    await confirmReference(page, "مَكَّة الْمُكَرَّمَة", "مكة");
    await page.waitForFunction(() => Number(document.querySelector(".map-viewport")?.dataset.zoom) >= 10);
    const beforeSwitch = await camera(page);
    await button(page, "الخريطة المرجعية").click();
    await page.locator('[data-raster-status="ready"]').waitFor();
    assert.deepEqual(await camera(page), beforeSwitch);
    await button(page, "الخريطة التاريخية").click();
    assert.deepEqual(await camera(page), beforeSwitch);

    const panel = inspector(page);
    await openEditorSection(panel, "الموضع التاريخي");
    await panel.getByLabel("نوع الهندسة التاريخية").selectOption("point");
    const historical = panel.getByRole("group", { name: /النقطة التاريخية/ });
    await historical.getByLabel(/خط الطول/).fill("20");
    await historical.getByLabel(/خط العرض/).fill("120");
    assert.equal(await historical.getByLabel(/خط العرض/).getAttribute("aria-invalid"), "true");
    await editor(page).click();
    await page.getByRole("alert").filter({ hasText: "خط طول وعرض صالحين" }).waitFor();
    await button(historical, "تحديد على الخريطة").click();
    await button(page, "استخدام مركز الخريطة للموقع").press("Enter");
    const marker = page.locator(".selected-point-draggable");
    const markerBox = await marker.boundingBox();
    assert.ok(markerBox);
    await page.mouse.move(markerBox.x + markerBox.width / 2, markerBox.y + markerBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(markerBox.x + 65, markerBox.y + 46, { steps: 8 });
    await page.mouse.up();
    assert.notEqual(await historical.getByLabel(/خط الطول/).inputValue(), "39.82563");
    await button(page, "اعتماد والعودة إلى محرر الموقع").click();
    await panel.getByLabel("دقة الموضع").selectOption("approximate");
    await panel.getByLabel("مصدر الإحداثيات التاريخية").fill("نقطة اختبار من الخريطة في مساحة التحقق المعزولة");
    await openSummary(panel, "مساحة عدم اليقين").click();
    await panel.getByLabel("نصف قطر عدم اليقين بالأمتار").fill("150");
    await button(panel, "رسم مضلع على الخريطة").click();
    const mapBox = await canvas(page).boundingBox();
    assert.ok(mapBox);
    for (const [x, y] of [[-25, -24], [35, -24], [6, 25]]) {
      await canvas(page).click({ position: { x: mapBox.width / 2 + x, y: mapBox.height / 2 + y } });
    }
    await button(page, "إغلاق المضلع").click();
    assert.equal(JSON.parse(await panel.getByLabel("مضلع GeoJSON").inputValue()).type, "Polygon");
    await openEditorSection(panel, "الأسماء البديلة والفترة والملاحظات");
    await button(panel, "إضافة اسم بديل").click();
    await panel.getByLabel("الاسم البديل", { exact: true }).fill("مكة للتجربة");
    const legend = page.getByRole("list", { name: "مفتاح معاينة الموقع" });
    assert.deepEqual(await legend.getByRole("listitem").allTextContents(), ["الموضع التاريخي", "المرجع الحديث", "مساحة عدم اليقين"]);
    await page.screenshot({ path: join(output, "desktop-location.png"), animations: "disabled" });
    await reviewLocation(page);
    await page.route("**/api/studio-data", async route => {
      if (route.request().method() === "POST") await route.fulfill({ status: 503, contentType: "application/json", body: '{"code":"unavailable","message":"Test"}' });
      else await route.continue();
    });
    await button(panel, "حفظ المسودة").click();
    await page.getByRole("alert").filter({ hasText: "تعذّرت العملية" }).waitFor();
    assert.equal((await snapshot(page)).workspaceRevision, initial.workspaceRevision);
    assert.equal(await button(panel, "حفظ المسودة").isEnabled(), true);
    await page.unroute("**/api/studio-data");
    await saveLocation(page);
    const mecca = (await snapshot(page)).dataset.collections.locations[0];
    assert.equal(mecca.geometry.type, "Point");
    assert.equal(mecca.uncertaintyRadiusMeters, 150);
    assert.equal(mecca.uncertaintyArea.coordinates[0].length, 4);
    assert.notDeepEqual(mecca.geometry.coordinates, mecca.modernReference.centroid.coordinates);

    for (const [name, query, result] of [["المدينة التجريبية", "Madinah", "المدينة المنورة"],
      ["الغار التجريبي", "Ghar Thawr", "غار ثور"], ["قباء التجريبية", "Quba", "مسجد قباء"]]) {
      await newLocation(page, name);
      await confirmReference(page, query, result);
      await reviewLocation(page);
      await saveLocation(page);
    }
    await newLocation(page, "موضع تجريبي مجهول");
    await reviewLocation(page);
    await saveLocation(page);
    const saved = (await snapshot(page)).dataset.collections;
    assert.equal(saved.locations.length, 5);
    assert.equal(new Set(saved.locations.flatMap(row => row.modernReference ? [String(row.modernReference.centroid.coordinates)] : [])).size, 4);
    assert.equal(saved.locations.find(row => row.name.ar === "موضع تجريبي مجهول").geometry, null);
    assert.deepEqual((await snapshot(page, "published")).dataset, initial.dataset);
    await page.reload();
    const list = await openLocations(page);
    await list.getByLabel("البحث في السجلات").fill("مكة للتجربة");
    await list.locator('[data-result-key="locations:' + mecca.id + '"]').click();
    assert.equal(await inspector(page).getByLabel("اسم الموقع بالعربية", { exact: true }).inputValue(), "مكة التجريبية");
    await openLocations(page);
    await list.getByLabel("البحث في السجلات").fill("موضع تجريبي مجهول");
    await list.getByRole("button", { name: /موضع تجريبي مجهول.*الموضع غير معروف/ }).waitFor();

    await newLocation(page, "موقع متداخل للاختبار");
    await openEditorSection(inspector(page), "الموضع التاريخي");
    await inspector(page).getByLabel("نوع الهندسة التاريخية").selectOption("point");
    const overlapping = inspector(page).getByRole("group", { name: /النقطة التاريخية/ });
    await overlapping.getByLabel(/خط الطول/).fill(String(mecca.geometry.coordinates[0]));
    await overlapping.getByLabel(/خط العرض/).fill(String(mecca.geometry.coordinates[1]));
    await inspector(page).getByLabel("دقة الموضع").selectOption("approximate");
    await inspector(page).getByLabel("مصدر الإحداثيات التاريخية").fill("موضع متداخل لاختبار التجميع");
    await openSummary(inspector(page), "مواقع متشابهة").click();
    await openSummary(inspector(page), "معاينة دمج مع مكة التجريبية").click();
    await inspector(page).getByText("المراجع المرتبطة بالموقعين", { exact: true }).waitFor();
    assert.equal((await snapshot(page)).dataset.collections.locations.length, 5);
    await button(overlapping, "معاينة النقطة").click();
    await reviewLocation(page);
    await saveLocation(page);
    await button(page, "إغلاق التغييرات").click();
    const locations = await openLocations(page);
    await locations.getByRole("searchbox").fill("موضع تجريبي مجهول");
    await locations.getByRole("button", { name: /^موضع تجريبي مجهول/ }).click();
    await inspector(page).getByLabel("اسم الموقع بالعربية", { exact: true }).waitFor();
    // Test coincident points above the clustering zoom.
    for (let zoom = Number((await camera(page))[1]); zoom < 14; zoom = Number((await camera(page))[1])) {
      await button(page, "تكبير").click();
      await page.waitForFunction(previous => Number(document.querySelector(".map-viewport")?.dataset.zoom) > previous, zoom);
    }
    const size = await canvas(page).boundingBox();
    assert.ok(size);
    await canvas(page).click({ position: { x: size.width / 2, y: size.height / 2 } });
    const chooser = page.getByLabel("اختيار موقع", { exact: true });
    await chooser.getByRole("button", { name: /^مكة التجريبية/ }).waitFor();
    await chooser.getByRole("button", { name: /^موقع متداخل للاختبار/ }).press("Enter");
    assert.equal(await inspector(page).getByLabel("اسم الموقع بالعربية", { exact: true }).inputValue(), "موقع متداخل للاختبار");
    assert.deepEqual(external, []);
    process.stdout.write("Desktop location workflow passed\n");
  } catch (error) {
    await page.screenshot({ path: join(output, "desktop-failure.png"), animations: "disabled" }).catch(() => {});
    throw error;
  } finally { await page.close(); }
}

async function compact(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true,
    locale: "ar", reducedMotion: "reduce", acceptDownloads: true });
  const external = await monitor(page, true);
  const writes = [];
  page.on("request", request => { if (request.method() === "POST") writes.push(request.url()); });
  try {
    await page.goto(`${production}/admin`, { waitUntil: "domcontentloaded" });
    await page.locator('[data-raster-status="ready"]').waitFor();
    await button(page, "الخريطة المرجعية").tap();
    await page.locator('[data-raster-status="unavailable"]').waitFor();
    await newLocation(page, "مقترح موقع");
    await confirmReference(page, "Quba", "مسجد قباء");
    const panel = inspector(page);
    await openEditorSection(panel, "الأدلة والوسائط");
    const sourceFields = openSummary(panel, "إضافة استشهاد للموقع");
    if (await sourceFields.locator("..").getAttribute("open") === null) await sourceFields.click();
    await panel.getByLabel("عنوان المصدر", { exact: true }).fill("مصدر اختبار محلي");
    await panel.getByLabel("حقوق الاستخدام").fill("اختبار محلي");
    await panel.getByLabel("نص الاستشهاد").fill("استشهاد تجريبي");
    await panel.getByLabel("موضع الاستشهاد").fill("قسم الاختبار");
    await openEditorSection(panel, "الموضع التاريخي");
    await panel.getByLabel("نوع الهندسة التاريخية").selectOption("point");
    const historical = panel.getByRole("group", { name: /النقطة التاريخية/ });
    await button(historical, "تحديد على الخريطة").tap();
    await canvas(page).tap({ position: { x: 120, y: 130 } });
    await button(page, "اعتماد والعودة إلى محرر الموقع").tap();
    assert.equal(await panel.getByLabel("اسم الموقع بالعربية", { exact: true }).inputValue(), "مقترح موقع");
    assert.ok(await historical.getByLabel(/خط الطول/).inputValue());
    await panel.getByLabel("دقة الموضع").selectOption("approximate");
    await panel.getByLabel("مصدر الإحداثيات التاريخية").fill("اختيار تجريبي من الخريطة");
    await openEditorSection(panel, "الأدلة والوسائط");
    if (await sourceFields.locator("..").getAttribute("open") === null) await sourceFields.click();
    assert.equal(await panel.getByLabel("عنوان المصدر", { exact: true }).inputValue(), "مصدر اختبار محلي");
    assert.equal(await panel.getByLabel("موضع الاستشهاد").inputValue(), "قسم الاختبار");
    await button(panel, "إرفاق الاستشهاد").tap();
    await page.screenshot({ path: join(output, `location-${width}.png`), animations: "disabled" });
    await reviewLocation(page);
    assert.equal(await button(panel, "حفظ المسودة").isDisabled(), true);
    const files = [];
    for (let index = 0; index < 2; index++) {
      const [download] = await Promise.all([page.waitForEvent("download"), button(panel, "تنزيل JSON").tap()]);
      files.push(await readFile(await download.path(), "utf8"));
    }
    assert.equal(files[0], files[1]);
    const exported = JSON.parse(files[0]).collections;
    const location = exported.locations[0];
    assert.equal(location.modernReference.name.en, "Quba Mosque");
    assert.equal(exported.citations.find(citation => citation.id === location.citationIds[0]).claim.ar, "استشهاد تجريبي");
    assert.deepEqual(writes, []);
    assert.deepEqual(external, []);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    process.stdout.write(`Touch location workflow passed at ${width}px\n`);
  } catch (error) {
    await page.screenshot({ path: join(output, `mobile-${width}-failure.png`), animations: "disabled" }).catch(() => {});
    throw error;
  } finally { await page.close(); }
}

try {
  await mkdir(output, { recursive: true });
  await desktop();
  await compact(390, 844);
  await compact(320, 640);
  assert.deepEqual(problems, []);
  for (const warning of frameworkWarnings) console.log(warning);
} finally { await browser.close(); }
