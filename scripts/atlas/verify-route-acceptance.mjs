import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { routeIds } from "./route-acceptance-data.mjs";

const output = resolve(".tools/phase09-route-acceptance");
const plan = JSON.parse(await readFile(join(output, "plan.json"), "utf8"));
const live = process.argv[2] === "--live";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const { datasetContentDiff } = require(resolve(".tools/tests/src/domain/data-transfer.js"));
const screenshots = join(output, live ? "live" : "rehearsal");
await mkdir(screenshots, { recursive: true });
let origin, server, expectedPublished, browser;
if (live) {
  const result = JSON.parse(await readFile(join(output, "live-release.json"), "utf8"));
  origin = result.origin;
  expectedPublished = result.published;
  assert.equal(result.dataSha256, plan.dataSha256);
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
} else {
  const scratch = await realpath(plan.scratch);
  assert.equal(dirname(scratch).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
  assert.match(basename(scratch), /^studio-route-acceptance-[a-z0-9]+$/i);
  const socket = createServer();
  await new Promise((ready, fail) => socket.once("error", fail).listen(0, "127.0.0.1", ready));
  const { port } = socket.address();
  await new Promise(ready => socket.close(ready));
  origin = `http://127.0.0.1:${port}`;
  expectedPublished = plan.rehearsal.at(-1).published;
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack", "--hostname", "127.0.0.1", "--port", String(port)],
    { cwd: scratch, env: { ...process.env, STUDIO_LOCAL_EDITOR_PORT: String(port) }, stdio: ["ignore", "inherit", "inherit"] });
}
const warning = "مسار تصوري للتوضيح، وليس طريقًا تاريخيًا موثقًا";
const prophet = "هجرة النبي ﷺ";
const abuBakr = "هجرة أبي بكر";
const hudaybiyyah = "مسير النبي ﷺ إلى الحديبية";
const variant = "مسير الحديبية — بديل تصوري للاختبار";
const errors = [];
const metrics = [1440, 390, 320];
const btn = (where, name) => where.getByRole("button", { name, exact: typeof name === "string" });
const inspector = page => page.locator("#admin-inspector");
const overlay = page => page.getByLabel("مفتاح المسارات").locator('[data-confidence="illustrative"]');

async function snapshot(kind = "published") {
  const response = await fetch(`${origin}/api/studio-data?snapshot=${kind}`, { signal: AbortSignal.timeout(8000) });
  assert.ok(response.ok, await response.clone().text());
  return response.json();
}
async function ready() {
  for (let i = 0; i < 60 && (!server || server.exitCode === null); i++) {
    try { return await snapshot(); } catch { await delay(1000); }
  }
  throw new Error("The route acceptance server did not start.");
}
async function pageFor(path, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, locale: "ar", reducedMotion: "reduce",
    isMobile: width < 500, hasTouch: width < 500, acceptDownloads: true });
  page.setDefaultTimeout(14_000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (["error", "warning"].includes(message.type()) &&
        !/global-error\.css.*preloaded/.test(message.text())) errors.push(message.text());
  });
  assert.ok((await page.goto(origin + path, { waitUntil: "domcontentloaded", timeout: 90_000 })).ok());
  await page.locator("[data-raster-status=ready]").waitFor();
  return page;
}
async function openRoute(page, title) {
  const records = page.locator("#admin-browser");
  if (!(await records.isVisible())) await btn(page, "السجلات").click();
  await btn(records, "المسارات").click();
  await btn(records, new RegExp(title)).click();
  const panel = inspector(page);
  await panel.getByRole("heading", { name: "محرر المسار" }).waitFor();
  return panel;
}
async function publicRoute(page, title) {
  await btn(page, "تصفح المسارات").click();
  const directory = page.getByRole("region", { name: "المسارات", exact: true });
  await btn(directory, new RegExp(title)).click();
  await directory.getByRole("heading", { name: title, exact: true }).waitFor();
  return directory;
}
async function publicViewport(width, height) {
  const page = await pageFor("/", width, height);
  try {
    const toggle = btn(page, "طبقة المسارات");
    assert.equal(await toggle.getAttribute("aria-pressed"), "false");
    await overlay(page).waitFor({ state: "hidden" });
    await toggle.click();
    await overlay(page).waitFor();
    await page.getByText(warning, { exact: true }).waitFor();
    const journey = await publicRoute(page, prophet);
    for (const stop of ["مكة", "غار ثور", "قباء", "المدينة المنورة"]) await btn(journey, stop).first().waitFor();
    await journey.getByText(warning, { exact: true }).waitFor();
    await journey.getByText("استشهادات المرحلة المشتركة", { exact: true }).first().click();
    await journey.getByText("Shared sample / mecca-thawr", { exact: true }).waitFor();
    await btn(journey, "إظهار المسار على الخريطة").click();
    await page.locator("[data-raster-status=ready]").waitFor();
    await page.locator(".map-viewport").screenshot({ path: join(screenshots, `public-hijrah-${width}.png`) });
    const companion = await publicRoute(page, abuBakr);
    await companion.getByText("استشهادات مشاركة الشخصية", { exact: true }).click();
    await companion.locator('details[open] a[href="https://sunnah.com/bukhari:3905"]').waitFor();
    assert.equal(await btn(companion, "المدينة المنورة").count(), 0);
    const treatyJourney = await publicRoute(page, hudaybiyyah);
    await btn(treatyJourney, new RegExp(variant)).click();
    await treatyJourney.getByRole("heading", { name: variant, exact: true }).waitFor();
    await treatyJourney.getByText(warning, { exact: true }).waitFor();
    if (width === 1440) {
      await btn(treatyJourney, "إظهار المسار على الخريطة").click();
      await page.locator("[data-raster-status=ready]").waitFor();
      await page.locator(".map-viewport").screenshot({ path: join(screenshots, "public-hudaybiyyah.png") });
    }
    const gaps = await publicRoute(page, "محاولة أبي بكر الخروج");
    assert.equal(await gaps.getByText(/محطات معروفة دون خط مرسوم/).count(), 2);
    assert.equal(await btn(gaps, "إظهار المسار على الخريطة").count(), 0);
    await toggle.click();
    await overlay(page).waitFor({ state: "hidden" });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.equal(await page.locator("nextjs-portal").evaluateAll(nodes => nodes.some(node =>
      node.shadowRoot?.querySelector("[data-nextjs-dialog-overlay], [data-nextjs-error-overlay]"))), false);
  } finally { await page.close(); }
}

async function previews() {
  const page = await pageFor("/admin", 1440, 900);
  try {
    const panel = await openRoute(page, prophet);
    await panel.getByText("اعتُمدت هذه المراجعة المحفوظة.", { exact: true }).first().waitFor();
    const map = page.getByRole("region", { name: "خريطة مساحة العمل" });
    await btn(panel, "ملاءمة المسار في الخريطة").click();
    for (const [title, file] of [["معاينة العمل", "working"], ["المسودة المحفوظة", "saved"], ["معاينة المنشور", "published"]]) {
      await btn(map, title).click();
      assert.equal(await btn(map, title).getAttribute("aria-pressed"), "true");
      await overlay(page).waitFor();
      await map.getByText(warning, { exact: true }).waitFor();
      await page.screenshot({ path: join(screenshots, `admin-${file}.png`), fullPage: false });
    }
  } finally { await page.close(); }
}

async function editor() {
  const page = await pageFor("/admin", 1440, 900);
  try {
    const panel = await openRoute(page, variant);
    const downloaded = page.waitForEvent("download");
    await btn(panel, "تنزيل هندسة GeoJSON").click();
    const file = await downloaded;
    assert.equal(file.suggestedFilename(), `${routeIds.alternative}.geojson`);
    const exportData = JSON.parse(await readFile(await file.path(), "utf8"));
    assert.deepEqual(exportData.coordinates[1], [39.617222, 24.439167]);
    if (live) return;
    await file.saveAs(join(output, "hudaybiyyah-alternative-sample.geojson"));
    const legSelect = panel.getByLabel("تحرير مرحلة");
    await legSelect.selectOption(`${routeIds.alternative}-leg-1`);
    await panel.getByText("التقاط إحداثيات موقع أو تقسيم المرحلة", { exact: true }).click();
    await panel.getByLabel("اختر رأسًا").selectOption({ label: "الرأس 2" });
    await panel.getByLabel(/الموقع التاريخي/).selectOption("location-quba");
    await btn(panel, "تقسيم المرحلة عند هذا الموقع").click();
    assert.equal(await legSelect.locator('option:not([value=""])').count(), 2);
    await btn(panel, "تراجع عن تعديل المسار").click();
    assert.equal(await legSelect.locator('option:not([value=""])').count(), 1);
    await btn(panel, "إعادة تعديل المسار").click();
    assert.equal(await legSelect.locator('option:not([value=""])').count(), 2);
    await legSelect.selectOption(`${routeIds.alternative}-leg-1`);
    await btn(panel, "دمج مع المرحلة التالية").click();
    assert.equal(await legSelect.locator('option:not([value=""])').count(), 1);
    await btn(panel, "ملاءمة المسار في الخريطة").click();
    await btn(panel, "إضافة وتحريك الرؤوس على الخريطة").click();
    await page.locator(".map-route-vertex").nth(2).waitFor();
    const handle = page.locator(".map-route-vertex").nth(2);
    await handle.hover();
    const box = await handle.boundingBox();
    assert.ok(box);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 24, box.y + box.height / 2 - 8, { steps: 6 });
    await page.mouse.up();
    await btn(page, "العودة إلى محرر المسار").click();
    assert.notEqual(await panel.getByLabel("خط طول الرأس 3").inputValue(), "39.51");
    await btn(panel, "تراجع عن تعديل المسار").click();
    assert.equal(await panel.getByLabel("خط طول الرأس 3").inputValue(), "39.51");
    await btn(panel, "إضافة وتحريك الرؤوس على الخريطة").click();
    await page.locator(".maplibregl-canvas").click({ position: { x: 145, y: 125 } });
    await btn(page, "العودة إلى محرر المسار").click();
    await panel.getByLabel("خط طول الرأس 11", { exact: true }).waitFor();
    await btn(panel, "تراجع عن تعديل المسار").click();
    assert.equal(await panel.getByLabel("خط طول الرأس 11", { exact: true }).count(), 0);
  } finally { await page.close(); }
}

async function sharedAndImport() {
  const page = await pageFor("/admin", 1440, 900);
  try {
    const panel = await openRoute(page, abuBakr);
    await panel.getByLabel("تحرير مرحلة").selectOption(`${routeIds.abu}-leg-1`);
    await btn(panel, "فصل المرحلة إلى نسخة مستقلة").click();
    await panel.getByText("shared-hijrah-mecca-thawr", { exact: true }).waitFor();
    await btn(panel, "تراجع عن تعديل المسار").click();
    await btn(panel, "تحرير أصل المرحلة المشتركة").click();
    await panel.getByLabel("خط طول الرأس 2", { exact: true }).fill("39.8333");
    await btn(panel, "إضافة المسار إلى مراجعة التغييرات").click();
    const affected = await panel.getByLabel("تأثير تعديل المراحل المشتركة").innerText();
    assert.ok(affected.includes(prophet) && affected.includes(abuBakr));
    await page.screenshot({ path: join(screenshots, "shared-impact.png"), fullPage: false });
  } finally { await page.close(); }
  const importPage = await pageFor("/admin", 1440, 900);
  try {
    const records = importPage.locator("#admin-browser");
    if (!(await records.isVisible())) await btn(importPage, "السجلات").click();
    await btn(records, "المسارات").click();
    await btn(records, "إضافة مسار").click();
    const panel = inspector(importPage);
    await panel.getByText("استيراد GeoJSON", { exact: true }).click();
    await panel.getByLabel("ملف GeoJSON").setInputFiles(join(output, "hudaybiyyah-alternative-sample.geojson"));
    await panel.getByLabel("بداية الجزء 1").selectOption("location-8e326210-17cd-4e88-9053-dae50aad6497");
    await panel.getByLabel("نهاية الجزء 1").selectOption("location-hudaybiyyah");
    await btn(panel, "إضافة الأجزاء بالترتيب المعروض").click();
    assert.equal(await panel.getByLabel("خط طول الرأس 2", { exact: true }).inputValue(), "39.617222");
  } finally { await importPage.close(); }
}

try {
  const published = await ready();
  assert.equal(published.revision, expectedPublished);
  assert.deepEqual(datasetContentDiff(published.dataset, plan.rehearsalContent), []);
  const saved = await snapshot("draft");
  browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  for (const [width, height] of [[1440, 900], [390, 844], [320, 640]]) await publicViewport(width, height);
  await previews();
  await editor();
  if (!live) await sharedAndImport();
  assert.deepEqual(await snapshot("draft"), saved);
  assert.deepEqual(await snapshot(), published);
  assert.deepEqual(errors, []);
  await writeFile(join(output, live ? "browser-live.json" : "browser-rehearsal.json"), JSON.stringify({
    origin, published: published.revision, viewports: metrics, previews: true, editor: true,
    interactiveEditing: !live, dataSha256: plan.dataSha256, errors, chromium: browser.version(),
  }, null, 2) + "\n");
  console.log(`Phase 09 route acceptance browser checks passed on ${live ? "live" : "rehearsal"} revision ${published.revision}.`);
} finally {
  await browser?.close();
  server?.kill();
}
