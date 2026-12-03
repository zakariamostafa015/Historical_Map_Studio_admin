import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { openEditorSection } from "./editorial-qa.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const [origin, output] = process.argv.slice(2);
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
assert.ok(output, "An evidence directory is required.");
const snapshot = await fetch(origin + "/api/studio-data?snapshot=draft").then(response => response.json());
assert.equal(snapshot.writable, true);
assert.ok(snapshot.dataset.collections.characters.some(record => record.id === "qa-valley-narrator"),
  "Use a disposable loopback editor with the Valley fixture.");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const editor = page => page.locator("#admin-record-editor");
const dimensions = [[1440, 900], [768, 1024], [390, 844], [320, 640]];

async function openRecord(page, collection, id) {
  const records = page.locator("#admin-browser");
  if (!await records.isVisible()) {
    const back = page.getByRole("button", { name: /^(العودة إلى|إظهار) نتائج البحث$/ });
    if (await back.isVisible()) await back.click();
    else await button(page.getByRole("navigation", { name: "مساحات الإدارة" }), "السجلات").click();
  }
  await records.locator("[data-result-key]").first().waitFor();
  await records.getByLabel("المجموعة").selectOption(collection);
  await records.getByRole("searchbox").fill(id);
  await records.locator('[data-result-key="' + collection + ':' + id + '"]').click();
  await editor(page).locator('[data-studio-record="' + id + '"]').first().waitFor();
}

async function showSection(page, title) {
  return openEditorSection(editor(page), title);
}

async function characterize(page, width) {
  await openRecord(page, "characters", "qa-valley-narrator");
  await editor(page).getByLabel("الاسم بالعربية", { exact: true }).fill("راوي الوادي · تعديل محلي");
  const section = await showSection(page, "ارتباطات المواقع");
  const association = section.locator('[data-studio-related="person-locations:qa-valley-person-location-1"]');
  await association.locator(":scope > summary").click();
  const trigger = button(association, "فتح السجل المرتبط");
  await trigger.scrollIntoViewIfNeeded();
  await trigger.focus();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const scroller = page.locator("#admin-inspector .admin-panel-body");
  const before = await scroller.evaluate(element => element.scrollTop);
  await trigger.press("Enter");
  await editor(page).locator('[data-studio-record="qa-valley-archive"]').waitFor();
  await button(editor(page), "العودة إلى السجل السابق").press("Enter");
  await trigger.waitFor();
  await page.waitForFunction(() => document.activeElement?.textContent === "فتح السجل المرتبط");
  assert.equal(await editor(page).getByLabel("الاسم بالعربية", { exact: true }).inputValue(), "راوي الوادي · تعديل محلي");
  const after = await scroller.evaluate(element => element.scrollTop);
  assert.ok(Math.abs(after - before) < 8, "Keep the exact editor scroll position (" + before + " → " + after + ").");
  const evidence = association.locator("[data-evidence-picker]");
  await evidence.locator(":scope > summary").click();
  await evidence.getByText("Association 1", { exact: true }).waitFor();
  await evidence.locator("[data-evidence-search] > summary").click();
  const search = evidence.getByRole("searchbox");
  await search.fill("Foundation region");
  await evidence.getByText("Foundation region", { exact: true }).waitFor();
  await search.fill("دليل سيناريو وادي السيرة");
  await evidence.getByText("Foundation region", { exact: true }).waitFor();
  await search.fill("فترة الإقليم الاصطناعية");
  await evidence.getByText("Foundation region", { exact: true }).waitFor();
  await search.fill("تدوين سجل التأسيس");
  await evidence.locator("[data-evidence-search]").getByText("Foundation event summary", { exact: true }).waitFor();
  if (width === 320) await writeFile(join(output, "citation-picker-320.aria.yml"), await evidence.ariaSnapshot());
  await page.screenshot({ path: join(output, "citation-return-" + width + ".png") });
  if (width === 390) {
    await button(association, "إنشاء سجل وربطه").click();
    await editor(page).getByLabel("اسم الموقع بالعربية", { exact: true }).fill("موضع تجريبي مرتبط");
    await button(editor(page), "مراجعة وحفظ الموقع").click();
    const place = association.getByLabel("الموقع", { exact: false }).filter({ visible: true }).first();
    await place.waitFor();
    assert.match(await place.locator("option:checked").textContent(), /موضع تجريبي مرتبط/);
    assert.equal(await editor(page).getByLabel("الاسم بالعربية", { exact: true }).inputValue(), "راوي الوادي · تعديل محلي");
  }
}

async function recoverDate(page, width) {
  await openRecord(page, "events", "qa-valley-founding-record");
  const date = await showSection(page, "التاريخ التاريخي");
  const end = date.locator('[data-studio-field="end"]').getByLabel("السنة", { exact: true });
  await end.fill("٠");
  await button(editor(page), "إضافة إلى مراجعة التغييرات").click();
  const issue = button(page, "انتقال إلى الحقل").first();
  await issue.click();
  await page.waitForFunction(() => document.activeElement?.closest('[data-studio-field="end"]'));
  assert.equal(await end.inputValue(), "٠");
  await page.screenshot({ path: join(output, "date-recovery-" + width + ".png") });
  await end.fill("٧");
  assert.equal(await end.getAttribute("aria-invalid"), "false");
}

async function cancelMap(page, width) {
  await openRecord(page, "locations", "qa-valley-archive");
  const position = await showSection(page, "الموضع التاريخي");
  const point = position.getByLabel("خط الطول (شرق / غرب)", { exact: true });
  const original = await point.inputValue();
  if (width === 320) {
    const latitude = position.getByLabel("خط العرض (شمال / جنوب)", { exact: true });
    const originalLatitude = await latitude.inputValue();
    await latitude.fill("120");
    await button(editor(page), "مراجعة وحفظ الموقع").click();
    await button(page, "انتقال إلى الحقل").first().click();
    assert.equal(await latitude.evaluate(input => input === document.activeElement), true);
    assert.equal(await latitude.inputValue(), "120");
    await latitude.fill(originalLatitude);
  }
  const pick = button(position, "تحديد على الخريطة");
  await pick.press("Enter");
  const map = page.locator(".map-viewport");
  await map.waitFor();
  const camera = await map.evaluate(element => [element.dataset.center, element.dataset.zoom, element.dataset.bearing]);
  await button(page, "استخدام مركز الخريطة للموقع").press("Enter");
  await page.screenshot({ path: join(output, "capture-" + width + ".png") });
  await button(page, "إلغاء تحديد الموضع").press("Enter");
  await page.waitForFunction(() => document.activeElement?.textContent === "تحديد على الخريطة");
  assert.equal(await point.inputValue(), original);
  assert.deepEqual(await map.evaluate(element => [element.dataset.center, element.dataset.zoom, element.dataset.bearing]), camera);
}

async function verifyRegionAndRoute(page, width) {
  await openRecord(page, "regions", "region-22813203-de1c-4b71-83f7-04844cd9075e");
  const boundary = await showSection(page, "الحدود وموضع التسمية");
  const firstRing = boundary.getByRole("group", { name: "الحلقة الخارجية", exact: true }).first();
  const draw = button(firstRing, "إضافة رؤوس من الخريطة");
  if (await draw.count()) {
    await draw.press("Enter");
    await button(page, "استخدام مركز الخريطة للإقليم").press("Enter");
    await page.screenshot({ path: join(output, "region-ring-" + width + ".png") });
    await button(page, "إلغاء تحديد حدود الإقليم").press("Enter");
    await page.waitForFunction(() => document.activeElement?.textContent === "إضافة رؤوس من الخريطة");
  }

  await openRecord(page, "routes", "qa-route-narrator");
  const legs = await showSection(page, "المحطات والمراحل والهندسة");
  await legs.getByLabel("تحرير مرحلة").selectOption("qa-route-narrator-first");
  await button(legs, "تحرير أصل المرحلة المشتركة").click();
  const longitude = legs.getByLabel("خط طول الرأس 2", { exact: true });
  const original = await longitude.inputValue();
  await button(legs, "تحديد موضع الرأس على الخريطة").nth(1).press("Enter");
  await page.locator(".map-route-vertex[data-selected]").waitFor();
  await button(page, "استخدام مركز الخريطة للمسار").press("Enter");
  await page.screenshot({ path: join(output, "route-vertex-" + width + ".png") });
  await button(page, "إلغاء تعديل الهندسة").press("Enter");
  assert.equal(await longitude.inputValue(), original);
}

try {
  for (const [width, height] of dimensions) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar", reducedMotion: "reduce",
      hasTouch: width < 500, isMobile: width < 500 });
    page.setDefaultTimeout(20_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(origin + "/admin", { waitUntil: "domcontentloaded" });
    await page.locator('[data-raster-status="ready"]').waitFor({ state: "attached" });
    await characterize(page, width);
    await recoverDate(page, width);
    await cancelMap(page, width);
    await verifyRegionAndRoute(page, width);
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors, []);
    console.log(width + " × " + height + " · evidence search, exact return, date recovery and map capture passed");
    await page.close();
  }
} finally {
  await browser.close();
}
