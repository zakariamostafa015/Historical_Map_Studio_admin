import assert from "node:assert/strict";
import { openEditorSection, approveInAdmin, openAdminScope } from "./editorial-qa.mjs";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/browser/node_modules/playwright"));
const [local = "http://127.0.0.1:3410", production = "http://127.0.0.1:3411", output = ".tools/phase-06a-browser"] = process.argv.slice(2);
const editorOnly = process.argv.includes("--editor-only");
const tile = await readFile("public/maps/tiles/natural-earth-ii/6/38/28.webp");
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const errors = [];
const frameworkWarnings = new Set();
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const inspector = page => page.locator("#admin-inspector");
const canvas = page => page.locator(".maplibregl-canvas");
const map = page => page.locator(".map-viewport");
const summary = (scope, name) => scope.locator("summary").filter({ hasText: name });
const labels = page => page.locator("[data-location-label]:visible");
const camera = page => map(page).evaluate(element => [element.dataset.center, element.dataset.zoom, element.dataset.bearing]);

async function visit(page, url) {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.locator("[data-raster-status=ready]").waitFor();
}

async function snapshot(page, kind = "draft") {
  const reply = await page.request.get(`${local}/api/studio-data?snapshot=${kind}`);
  assert.ok(reply.ok());
  return reply.json();
}

async function newPage(viewport, { unavailable = false } = {}) {
  const page = await browser.newPage({ viewport, locale: "ar", reducedMotion: "reduce",
    hasTouch: viewport.width < 500, isMobile: viewport.width < 500 });
  page.setDefaultTimeout(35_000);
  page.on("dialog", dialog => dialog.accept());
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (!["error", "warning"].includes(message.type())) return;
    if (message.type() === "warning" && /global-error\.css.*was preloaded using link preload but not used/.test(message.text())) {
      frameworkWarnings.add("Next.js development preloaded its unused global error stylesheet.");
      return;
    }
    if (unavailable && /tile\.openstreetmap\.org|HTTP status code 503|Service Unavailable/.test(message.text())) return;
    errors.push(message.text());
  });
  await page.route("https://tile.openstreetmap.org/**", route => unavailable
    ? route.fulfill({ status: 503, body: "Tile unavailable for QA" })
    : route.fulfill({ body: tile, contentType: "image/webp" }));
  return page;
}

async function chooseList(page, query, name) {
  await button(page, "اختيار موقع من الخريطة").press("Enter");
  await page.getByRole("searchbox", { name: "البحث في المواقع التاريخية" }).fill(query);
  await page.getByRole("region", { name: "اختيار موقع", exact: true }).getByRole("button", { name }).press("Enter");
  await page.getByRole("region", { name: "تفاصيل الموقع التاريخي" }).waitFor();
}

async function verifyReadOnlyProposal() {
  const page = await newPage({ width: 1440, height: 900 });
  const writes = [];
  page.on("request", request => {
    if (request.url().endsWith("/api/studio-data") && request.method() === "POST") writes.push(request.url());
  });
  await visit(page, `${production}/admin`);
  await button(page, "الخريطة").click();
  await button(page, "الأنماط").click();
  const panel = inspector(page);
  await button(panel, "أنماط المواقع").click();
  await panel.getByRole("spinbutton", { name: "حجم العلامة", exact: true }).fill("19.5");
  assert.ok(await button(panel, "حفظ المسودة").isDisabled());
  async function download() {
    const [result] = await Promise.all([page.waitForEvent("download"), button(panel, "تنزيل JSON").click()]);
    return readFile(await result.path(), "utf8");
  }
  const first = await download();
  assert.equal(await download(), first);
  assert.equal(JSON.parse(first).collections.settings[0].locationAppearance.defaults.marker.size, 19.5);
  assert.deepEqual(writes, []);
  await page.close();
}

async function verifyDenseMap(saved, mecca) {
  const dense = await newPage({ width: 1440, height: 900 }, { unavailable: true });
  const coordinates = mecca.geometry.coordinates;
  const unknown = { ...mecca, id: "unknown-position", name: { ar: "موضع مجهول للتحقق" }, confidence: "unknown",
    accuracy: "unknown", geometry: null, coordinateProvenance: null, uncertaintyRadiusMeters: null, appearance: undefined };
  const polygon = { ...mecca, id: "disputed-area", name: { ar: "مساحة مختلف عليها" }, featureType: "landmark",
    confidence: "disputed", accuracy: "disputed", uncertaintyRadiusMeters: null, appearance: undefined,
    geometry: { type: "Polygon", coordinates: [[[39.92, 21.35], [39.99, 21.35], [39.99, 21.43], [39.92, 21.43], [39.92, 21.35]]] } };
  const standalone = { ...mecca, id: "nearby-cave", name: { ar: "غار قريب للتحقق", en: "Nearby Cave" }, featureType: "cave",
    geometry: { type: "Point", coordinates: [39.856, 21.446] }, uncertaintyRadiusMeters: null };
  const duplicates = Array.from({ length: 55 }, (_, index) => ({
    ...mecca, id: `cluster-site-${index}`, name: { ar: `موقع متداخل ${index}` }, uncertaintyRadiusMeters: null,
    geometry: { type: "Point", coordinates: [coordinates[0] - 0.045, coordinates[1]] },
    appearance: { ...mecca.appearance, label: { ...mecca.appearance.label, priority: index === 0 ? 90 : 10 } },
  }));
  const regional = Array.from({ length: 4_945 }, (_, index) => ({
    ...mecca, id: `load-site-${index}`, name: { ar: `موضع تحقق ${index}` }, uncertaintyRadiusMeters: null,
    geometry: { type: "Point", coordinates: [25 + index % 100 / 3, 23 + Math.floor(index / 100) / 4] },
  }));
  await dense.route("**/api/studio-data?snapshot=published&acceptDataset=7", route => route.fulfill({ json: { ...saved, kind: "published",
    writable: false, history: undefined, dataset: { ...saved.dataset, collections: { ...saved.dataset.collections,
      locations: [mecca, unknown, polygon, standalone, ...duplicates, ...regional] } } } }));
  const start = performance.now();
  await visit(dense, production);
  await chooseList(dense, "موضع مجهول", /موضع مجهول للتحقق/);
  assert.equal(await button(dense, "عرض الموقع على الخريطة").count(), 0);
  assert.equal(await dense.locator('[data-location-label="unknown-position"]').count(), 0);
  await button(dense, "إغلاق تفاصيل الموقع").click();
  await dense.getByRole("combobox", { name: /^الفئة/ }).selectOption("landmark");
  await chooseList(dense, "مساحة مختلف", /مساحة مختلف عليها/);
  await dense.getByText("مختلف عليها", { exact: true }).waitFor();
  await button(dense, "عرض الموقع على الخريطة").click();
  await dense.locator('[data-location-label="disputed-area"]:visible').waitFor();
  const areaBox = await canvas(dense).boundingBox();
  assert.ok(areaBox);
  await button(dense, "إغلاق تفاصيل الموقع").click();
  await canvas(dense).click({ position: { x: areaBox.width / 2, y: areaBox.height / 2 } });
  await dense.getByRole("heading", { name: "مساحة مختلف عليها", exact: true }).waitFor();
  await button(dense, "إغلاق تفاصيل الموقع").click();
  await dense.getByRole("combobox", { name: /^الفئة/ }).selectOption("cave");
  await chooseList(dense, "Nearby Cave", /غار قريب للتحقق/);
  await button(dense, "عرض الموقع على الخريطة").click();
  await dense.locator('[data-location-label="nearby-cave"]:visible').waitFor();
  await button(dense, "إغلاق تفاصيل الموقع").click();
  await dense.getByRole("combobox", { name: /^الفئة/ }).selectOption("city");
  await chooseList(dense, "موقع متداخل 0", /موقع متداخل 0/);
  await button(dense, "عرض الموقع على الخريطة").click();
  await dense.waitForFunction(() => document.querySelector(".map-viewport")?.dataset.center === "[39.781000, 21.423000]");
  await dense.locator("[data-raster-status=ready]").waitFor();
  await button(dense, "إغلاق تفاصيل الموقع").click();
  const clusterBox = await canvas(dense).boundingBox();
  assert.ok(clusterBox);
  await canvas(dense).click({ position: { x: clusterBox.width / 2, y: clusterBox.height / 2 } });
  const chooser = dense.getByRole("region", { name: "اختيار موقع", exact: true });
  await chooser.waitFor();
  assert.ok(await chooser.getByRole("listitem").count() > 1);
  await button(chooser, "البحث في كل المواقع").press("Enter");
  await dense.getByRole("searchbox", { name: "البحث في المواقع التاريخية" }).fill("load-site-4900");
  await chooser.getByRole("button", { name: /موضع تحقق 4900/ }).waitFor();
  await button(chooser, "إغلاق قائمة المواقع").click();
  for (let zoom = 11; zoom <= 14; zoom++) {
    await button(dense, "تكبير").click();
    await dense.waitForFunction(target => Number(document.querySelector(".map-viewport")?.dataset.zoom) >= target, zoom);
  }
  await dense.locator('[data-location-label="cluster-site-0"]:visible').waitFor();
  assert.equal(await dense.locator('[data-location-label="cluster-site-1"]:visible').count(), 0);
  assert.ok(await dense.locator("[data-location-label]").count() <= 150);
  const before = await camera(dense);
  await button(dense, "الخريطة المرجعية").click();
  await dense.locator("[data-raster-status=unavailable],[data-raster-status=partial]").waitFor();
  assert.deepEqual(await camera(dense), before);
  await chooseList(dense, "load-site-4900", /موضع تحقق 4900/);
  process.stdout.write(`5,004 records: polygon, category filters, unknown record, clusters and tile-outage search passed in ${Math.round(performance.now() - start)} ms.\n`);
  await dense.close();
}

try {
  await mkdir(output, { recursive: true });
  const admin = await newPage({ width: 1440, height: 900 });
  const pub = await newPage({ width: 1440, height: 900 });
  const initial = await snapshot(admin);
  assert.equal(initial.workspaceRevision, 0, "Use a fresh, disposable local workspace.");
  await visit(admin, `${local}/admin`);
  await button(admin, "الخريطة").click();
  await button(admin, "الأنماط").click();
  const panel = inspector(admin);
  await button(panel, "أنماط المواقع").click();
  await panel.getByRole("spinbutton", { name: "حجم العلامة", exact: true }).fill("18");
  await panel.getByLabel("نطاق النمط").selectOption("city");
  await panel.getByLabel("شكل العلامة").selectOption("diamond");
  await button(panel, "حفظ المسودة").click();
  await admin.getByText("حُفظت المسودة محليًا.", { exact: true }).waitFor();
  await button(await openAdminScope(admin, "locations", { actions: true }), "إضافة موقع").click();
  await panel.getByLabel("اسم الموقع بالعربية", { exact: true }).fill("مكة المكرمة");
  await panel.getByLabel("اسم الموقع بالإنجليزية", { exact: true }).fill("Mecca");
  await openEditorSection(panel, "الموضع التاريخي");
  await panel.getByLabel("نوع الهندسة التاريخية").selectOption("point");
  const historical = panel.getByRole("group", { name: /النقطة التاريخية/ });
  await historical.getByLabel(/خط الطول/).fill("39.826");
  await historical.getByLabel(/خط العرض/).fill("21.423");
  await panel.getByLabel("دقة الموضع").selectOption("approximate");
  await panel.getByLabel("درجة التوثيق").selectOption("approximate");
  await panel.getByLabel("مصدر الإحداثيات التاريخية").fill("إحداثيات معزولة لاختبار العرض");
  await summary(panel, "مساحة عدم اليقين").click();
  await panel.getByLabel("نصف قطر عدم اليقين بالأمتار").fill("150");
  await openEditorSection(panel, "الأدلة والوسائط");
  await summary(panel, "إضافة استشهاد للموقع").click();
  await panel.getByLabel("عنوان المصدر", { exact: true }).fill("مرجع التحقق المعزول");
  await panel.getByLabel("حقوق الاستخدام").fill("عينة تحقق");
  await panel.getByLabel("نص الاستشهاد").fill("وصف اختبار الموقع");
  await panel.getByLabel("موضع الاستشهاد").fill("12");
  await panel.getByLabel("يدعم الاستشهاد").selectOption("history");
  await button(panel, "إرفاق الاستشهاد").click();
  await panel.getByLabel("نص الاستشهاد", { exact: true }).fill("اسم الموقع وفئته في عينة التحقق");
  await panel.getByLabel("موضع الاستشهاد", { exact: true }).fill("13");
  await panel.getByLabel("يدعم الاستشهاد").selectOption("location");
  await button(panel, "إرفاق الاستشهاد").click();
  await openEditorSection(panel, "المظهر والإعدادات المتقدمة");
  assert.equal(await panel.getByRole("spinbutton", { name: "حجم العلامة", exact: true }).inputValue(), "18");
  assert.equal(await panel.getByLabel("شكل العلامة").inputValue(), "diamond");
  await panel.getByRole("spinbutton", { name: "حجم العلامة", exact: true }).fill("22");
  await summary(panel, "تسمية الموقع").click();
  await panel.getByLabel("حجم النص", { exact: true }).fill("20");
  await panel.getByLabel("الحد الأدنى للتكبير").fill("7");
  await openEditorSection(panel, "الموضع التاريخي");
  await button(historical, "معاينة النقطة").click();
  await labels(admin).filter({ hasText: "مكة المكرمة" }).waitFor();
  const initialCamera = await camera(admin);
  assert.match(initialCamera[0], /39\.826000, 21\.423000/);
  await button(admin, "المسودة المحفوظة").click();
  await labels(admin).filter({ hasText: "مكة المكرمة" }).waitFor({ state: "hidden" });
  await button(admin, "معاينة المنشور").click();
  await labels(admin).filter({ hasText: "مكة المكرمة" }).waitFor({ state: "hidden" });
  await button(admin, "معاينة العمل").click();
  await labels(admin).filter({ hasText: "مكة المكرمة" }).waitFor();
  assert.deepEqual(await camera(admin), initialCamera);
  await admin.screenshot({ path: join(output, "admin-preview.png"), animations: "disabled" });
  await button(panel, "مراجعة وحفظ الموقع").click();
  await button(panel, "حفظ المسودة").click();
  await admin.getByText("حُفظت المسودة محليًا.", { exact: true }).waitFor();
  const saved = await snapshot(admin);
  const mecca = saved.dataset.collections.locations[0];
  assert.deepEqual(mecca.geometry.coordinates, [39.826, 21.423]);
  assert.equal(mecca.appearance.marker.size, 22);
  assert.equal(mecca.appearance.label.size, 20);
  assert.equal((await snapshot(admin, "published")).dataset.collections.locations.length, 0);
  await visit(pub, local);
  assert.equal(await button(pub, "اختيار موقع من الخريطة").count(), 0);
  await visit(admin, `${local}/admin`);
  await button(admin, "المراجعة").click();
  await approveInAdmin(admin);
  await button(panel, "نشر المسودة").click();
  await admin.getByText("نُشرت المسودة محليًا.", { exact: true }).waitFor();
  const publishedLocation = (await snapshot(admin, "published")).dataset.collections.locations.find(record => record.id === mecca.id);
  assert.ok(publishedLocation);
  for (const field of ["name", "geometry", "coordinateProvenance", "appearance", "citationIds", "confidence", "accuracy"]) {
    assert.deepEqual(publishedLocation[field], mecca[field]);
  }
  if (!editorOnly) {
  await visit(pub, local);
  await chooseList(pub, "مَكَّة", /مكة المكرمة/);
  await pub.getByText("مرجع التحقق المعزول", { exact: true }).waitFor();
  await pub.getByText("إحداثيات معزولة لاختبار العرض", { exact: true }).waitFor();
  assert.ok(Number((await camera(pub))[1]) < 7);
  assert.equal(await labels(pub).filter({ hasText: "مكة المكرمة" }).count(), 0);
  await button(pub, "عرض الموقع على الخريطة").click();
  await labels(pub).filter({ hasText: "مكة المكرمة" }).waitFor();
  const centered = await camera(pub);
  assert.match(centered[0], /39\.826000, 21\.423000/);
  await button(pub, "الخريطة المرجعية").click();
  await pub.locator("[data-raster-status=ready]").waitFor();
  assert.deepEqual(await camera(pub), centered);
  await button(pub, "الخريطة التاريخية").click();
  await pub.setViewportSize({ width: 1280, height: 840 });
  await labels(pub).filter({ hasText: "مكة المكرمة" }).waitFor();
  assert.deepEqual(await camera(pub), centered);
  await canvas(pub).press("ArrowRight");
  await pub.waitForFunction(center => document.querySelector(".map-viewport")?.dataset.center !== center, centered[0]);
  await pub.getByRole("heading", { name: "مكة المكرمة", exact: true }).waitFor();
  await button(pub, "عرض الموقع على الخريطة").click();
  await pub.waitForFunction(center => document.querySelector(".map-viewport")?.dataset.center === center, centered[0]);
  await pub.setViewportSize({ width: 1440, height: 900 });
  await pub.getByLabel("لغة التسميات").selectOption("en");
  await labels(pub).filter({ hasText: "Mecca" }).waitFor();
  await pub.getByLabel("تسميات المواقع", { exact: true }).uncheck();
  await labels(pub).filter({ hasText: "Mecca" }).waitFor({ state: "hidden" });
  await pub.getByLabel("تسميات المواقع", { exact: true }).check();
  await pub.getByLabel("لغة التسميات").selectOption("ar");
  await labels(pub).filter({ hasText: "مكة المكرمة" }).waitFor();
  const box = await canvas(pub).boundingBox();
  assert.ok(box);
  await button(pub, "إغلاق تفاصيل الموقع").click();
  await canvas(pub).click({ position: { x: box.width / 2, y: box.height / 2 } });
  await pub.getByRole("heading", { name: "مكة المكرمة", exact: true }).waitFor();
  await pub.screenshot({ path: join(output, "public-desktop.png"), animations: "disabled", fullPage: true });

  for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 640 }]) {
    const mobile = await newPage(viewport);
    await visit(mobile, local);
    assert.equal(await mobile.locator("html").getAttribute("dir"), "rtl");
    assert.equal(await mobile.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), true);
    await chooseList(mobile, "Mecca", /مكة المكرمة/);
    await button(mobile, "عرض الموقع على الخريطة").tap();
    await labels(mobile).filter({ hasText: "مكة المكرمة" }).waitFor();
    assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await mobile.screenshot({ path: join(output, `public-${viewport.width}.png`), animations: "disabled", fullPage: true });
    await mobile.close();
  }

  }
  await button(panel, "استعادة النشر السابق للمواقع").click();
  await admin.getByText("استُعيدت النسخة المنشورة السابقة.", { exact: true }).waitFor();
  assert.equal((await snapshot(admin, "published")).dataset.collections.locations.some(record => record.id === mecca.id), false);
  assert.deepEqual((await snapshot(admin)).dataset, saved.dataset);
  if (!editorOnly) {
    await visit(pub, local);
    assert.equal(await button(pub, "اختيار موقع من الخريطة").count(), 0);
    await visit(pub, production);
    assert.equal((await pub.request.get(`${production}/api/studio-data?snapshot=draft`)).status(), 403);
    await verifyReadOnlyProposal();
    await verifyDenseMap(saved, mecca);
  }
  assert.deepEqual(errors, []);
  for (const warning of frameworkWarnings) console.log(warning);
  process.stdout.write(editorOnly ? "Location styles, all three previews, publication and rollback passed in the disposable editor.\n"
    : "Location styles, snapshot isolation, public selection and publication rollback passed at desktop, 390px and 320px.\n");
} finally {
  await browser.close();
}
