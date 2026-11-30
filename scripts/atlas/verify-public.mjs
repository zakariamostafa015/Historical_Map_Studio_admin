import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const report = resolve(".tools/atlas-approval");
const manifest = JSON.parse(await readFile(join(report, "approval-manifest.json"), "utf8"));
const live = process.argv[2] === "--live";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const { datasetContentDiff } = require(resolve(".tools/tests/src/domain/data-transfer.js"));
let server;
let origin;
let expectedPublished;
if (live) {
  origin = process.argv[3];
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
  const cutover = JSON.parse(await readFile(join(report, "live-cutover.json"), "utf8"));
  assert.equal(cutover.origin, origin);
  assert.equal(cutover.candidateSha256, manifest.candidateSha256);
  expectedPublished = cutover.operations.at(-1).published;
} else {
  const scratch = await realpath(manifest.rehearsalWorkspace);
  assert.equal(dirname(scratch).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
  assert.match(basename(scratch), /^studio-atlas-rehearsal-[a-zA-Z0-9]+$/);
  const socket = createServer();
  await new Promise((ready, fail) => socket.once("error", fail).listen(0, "127.0.0.1", ready));
  const { port } = socket.address();
  await new Promise(ready => socket.close(ready));
  origin = `http://127.0.0.1:${port}`;
  expectedPublished = manifest.rehearsal.at(-1).published;
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack",
    "--hostname", "127.0.0.1", "--port", String(port)],
  { cwd: scratch, env: { ...process.env, STUDIO_LOCAL_EDITOR_PORT: String(port) }, stdio: ["ignore", "inherit", "inherit"] });
}
const output = live ? join(report, "screenshots", "live-atlas") : join(report, "screenshots");
await mkdir(output, { recursive: true });
const button = (scope, name) => scope.getByRole("button", { name, exact: typeof name === "string" });
const failures = [];
const runs = [];
let browser;

async function readPublished() {
  const endpoint = `${origin}/api/studio-data?snapshot=published`;
  for (let attempt = 0; attempt < 65 && (!server || server.exitCode === null); attempt++) {
    try {
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(6000) });
      if (response.ok) return await response.json();
    } catch { /* Wait for the isolated development server. */ }
    await delay(1000);
  }
  throw new Error("The atlas API did not start.");
}

const regionCases = [
  ["العهد النبوي", "gregorian", "610", "period-prophetic-meccan"],
  ["العهد النبوي", "hijri", "6", "period-prophetic-medinan"],
  ["عهد الخلفاء الراشدين", "hijri", "12", "period-rashidun-abu-bakr"],
  ["عهد الخلفاء الراشدين", "hijri", "18", "period-rashidun-umar"],
  ["عهد الخلفاء الراشدين", "hijri", "30", "period-rashidun-uthman"],
  ["عهد الخلفاء الراشدين", "hijri", "38", "period-rashidun-ali"],
];
const illustrativeText = "Approximate / Illustrative — Not historically verified";

async function selectYear(filters, era, calendar, year) {
  await filters.getByLabel("العصر").selectOption({ label: era });
  await filters.getByLabel("التقويم").selectOption(calendar);
  await filters.getByLabel("السنة").fill(year);
  await button(filters, "تطبيق السنة").click();
}

async function browse(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, locale: "ar", reducedMotion: "reduce",
    isMobile: width < 500, hasTouch: width < 500 });
  page.setDefaultTimeout(12_000);
  page.on("pageerror", error => failures.push(error.message));
  page.on("console", message => {
    if (["error", "warning"].includes(message.type()) && !/global-error\.css.*preloaded/.test(message.text())) failures.push(message.text());
  });
  try {
    assert.ok((await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 })).ok());
    await page.getByRole("heading", { name: "أطلس صدر الإسلام" }).waitFor();
    await page.getByText("Atlas of Early Islam", { exact: true }).waitFor();
    const viewport = page.locator(".map-viewport");
    await page.locator("[data-raster-status=ready]").waitFor();
    await page.locator('[data-region-boundary-count="6"]').waitFor();
    await page.waitForFunction(() => {
      const viewport = document.querySelector(".map-viewport");
      const map = viewport?.querySelector(".map-canvas");
      const canvas = map?.querySelector("canvas");
      return map && canvas && map.clientHeight === viewport.clientHeight && canvas.clientHeight === map.clientHeight;
    });
    await page.getByRole("button", { name: "تكبير", exact: true }).waitFor();
    const view = () => viewport.evaluate(element => [element.dataset.center, Number(element.dataset.zoom), Number(element.dataset.bearing)]);
    const opening = await view();
    assert.ok(opening[0] && opening[1] >= 2 && opening[1] <= 6, JSON.stringify(opening));
    await page.screenshot({ path: join(output, `historical-opening-${width}.png`), fullPage: true });
    const canvas = page.locator(".maplibregl-canvas");
    await canvas.focus();
    await page.keyboard.press("ArrowRight");
    await page.waitForFunction(center => document.querySelector(".map-viewport").dataset.center !== center, opening[0]);
    await delay(400);
    const moved = await view();
    assert.notDeepEqual(moved, opening);
    const filters = page.locator(".map-region-filters");
    await filters.locator("summary").click();
    await filters.getByLabel("العصر").selectOption({ label: "العهد النبوي" });
    await filters.getByLabel("السنة").fill("0");
    await button(filters, "تطبيق السنة").click();
    await filters.getByRole("alert").waitFor();
    await filters.getByLabel("التقويم").selectOption("gregorian");
    await filters.getByLabel("السنة").fill("610");
    await button(filters, "تطبيق السنة").click();
    await button(page, "اختيار إقليم").click();
    const regions = page.getByRole("region", { name: "اختيار إقليم تاريخي" });
    await button(regions, /الفترة المكية/).click();
    await page.getByRole("heading", { name: "الفترة المكية" }).waitFor();
    await button(page, "إغلاق تفاصيل الإقليم").click();
    await filters.getByLabel("العصر").selectOption({ label: "عهد الخلفاء الراشدين" });
    await filters.getByLabel("التقويم").selectOption("hijri");
    await filters.getByLabel("السنة").fill("13");
    await button(filters, "تطبيق السنة").click();
    await page.locator('[data-region-boundary-count="2"]').waitFor();
    await button(page, "اختيار إقليم").click();
    await button(regions, /خلافة عمر بن الخطاب/).waitFor();
    await button(regions, /خلافة أبي بكر|خلافة أبو بكر/).waitFor();
    assert.equal(await button(regions, /خلافة علي/).count(), 0);
    await button(page, "إغلاق قائمة الأقاليم").click();
    if (width === 1440) {
      await canvas.click();
      const overlaps = page.getByRole("heading", { name: "أقاليم متداخلة" });
      await overlaps.waitFor();
      await button(page, "إغلاق قائمة الأقاليم").click();
    }
    await filters.getByLabel("العصر").selectOption({ label: "العهد النبوي" });
    await filters.getByLabel("السنة").fill("1");
    await button(filters, "تطبيق السنة").click();
    await button(page, "اختيار إقليم").click();
    await button(regions, /الفترة المدنية \(يثرب\)/).click();
    await page.getByRole("heading", { name: "الاسم التاريخي المعروض" }).waitFor();
    await button(page, "إغلاق تفاصيل الإقليم").click();
    await filters.locator("summary").click();
    assert.deepEqual(await view(), moved);

    await button(page, "تصفح الشخصيات").click();
    const people = page.getByRole("region", { name: "الشخصيات" });
    await people.getByRole("searchbox").fill("Abu Bakr al-Siddiq");
    await button(people, "أبو بكر الصديق").click();
    await people.getByRole("heading", { name: "أبو بكر الصديق" }).waitFor();
    await button(people, /هجرة أبي بكر/).click();
    const journeys = page.getByRole("region", { name: "المسارات" });
    await journeys.getByRole("heading", { name: "هجرة أبي بكر" }).waitFor();
    await journeys.getByText("استشهادات مشاركة الشخصية", { exact: true }).click();
    const bukhari = journeys.locator('details[open] a[href="https://sunnah.com/bukhari:3905"]');
    await bukhari.waitFor();
    await journeys.getByText("كتاب مناقب الأنصار، حديث 3905", { exact: true }).waitFor();
    assert.equal(await journeys.getByText("محطات معروفة دون خط مرسوم", { exact: false }).count(), 2);
    await journeys.getByText(/تفاصيل خط السير بين ثور وقباء/).waitFor();
    assert.equal(await button(journeys, "إظهار المسار على الخريطة").count(), 0);
    await page.screenshot({ path: join(output, `historical-journey-${width}.png`), fullPage: true });
    await button(journeys, "الهجرة إلى المدينة").click();
    const events = page.getByRole("region", { name: "الأحداث" });
    await events.getByRole("heading", { name: "الهجرة إلى المدينة" }).waitFor();
    await button(events, /مكة/).click();
    const place = page.getByRole("region", { name: "تفاصيل الموقع التاريخي" });
    await place.getByRole("heading", { name: "مكة" }).waitFor();
    await place.getByText("استشهادات المرجع الحديث", { exact: true }).click();
    await place.locator('details[open] a[href="https://www.geonames.org/104515/makkah.html"]').waitFor();
    assert.deepEqual(await view(), moved);
    await button(place, "إغلاق تفاصيل الموقع").click();
    await button(page, "تصفح الأحداث").click();
    await events.getByRole("searchbox").fill("First revelation");
    await button(events, /بدء الوحي في حراء/).click();
    await events.getByText("c. 610 CE", { exact: true }).waitFor();
    await button(page, "تصفح المسارات").click();
    await button(journeys, /هجرة النبي/).waitFor();
    assert.equal(await button(journeys, /مسير النبي ﷺ إلى الحديبية/).count(), 0);
    await journeys.getByRole("heading", { name: "مسارات غير مؤرخة" }).waitFor();
    await button(journeys, /محاولة أبي بكر الخروج/).click();
    await button(journeys, "برك الغماد").first().click();
    await place.getByText("الموضع التاريخي غير معروف.").waitFor();
    assert.equal(await button(place, "عرض الموقع على الخريطة").count(), 0);
    await button(place, "إغلاق تفاصيل الموقع").click();

    const routeLayer = button(page, "طبقة المسارات");
    assert.equal(await routeLayer.getAttribute("aria-pressed"), "false");
    await routeLayer.click();
    assert.equal(await routeLayer.getAttribute("aria-pressed"), "true");
    assert.equal(await page.getByLabel("مفتاح المسارات").count(), 0);
    await routeLayer.click();
    assert.equal(await routeLayer.getAttribute("aria-pressed"), "false");
    const modes = page.getByRole("group", { name: "طبقة الأساس" }).getByRole("button");
    await modes.nth(1).click();
    await modes.nth(0).click();
    assert.deepEqual(await view(), moved);
    await button(page, "إعادة عرض الأطلس").click();
    assert.deepEqual(await view(), opening);
    const boundaryPeriods = [];
    await filters.locator("summary").click();
    for (const [era, calendar, year, id] of regionCases) {
      await selectYear(filters, era, calendar, year);
      await page.locator('[data-region-boundary-count="1"]').waitFor();
      await button(page, "اختيار إقليم").click();
      const group = regions.getByRole("list", { name: era, exact: true });
      assert.equal(await group.locator("[data-region-id]").count(), 1);
      await group.locator(`[data-region-id="${id}"]`).click();
      const details = page.locator(".map-location-details").filter({ has: page.getByRole("heading", { name: "الحدود", exact: true }) });
      await details.getByText(illustrativeText, { exact: true }).waitFor();
      await details.getByRole("heading", { name: "مراجع السياق الجغرافي" }).waitFor();
      if (width === 1440 || id === "period-rashidun-ali") {
        const priorView = await view();
        await button(details, "إظهار الحدود على الخريطة").click();
        await page.waitForFunction(previous => {
          const map = document.querySelector(".map-viewport");
          return map.dataset.center !== previous[0] || Number(map.dataset.zoom) !== previous[1];
        }, priorView);
        await page.locator("[data-raster-status=ready]").waitFor();
        await viewport.screenshot({ path: join(output, `historical-region-${id}-${width}.png`) });
      }
      boundaryPeriods.push(id);
      await button(details, "إغلاق تفاصيل الإقليم").click();
    }
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "horizontal RTL overflow");
    runs.push({ width, height, opening, moved, boundaryPeriods, passed: true });
  } catch (error) {
    await page.screenshot({ path: join(output, `historical-failure-${width}.png`), fullPage: true, timeout: 8000 });
    throw error;
  } finally {
    await page.close();
  }
}

async function previewSettings() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "ar", reducedMotion: "reduce" });
  page.setDefaultTimeout(15_000);
  try {
    assert.ok((await page.goto(`${origin}/admin`, { waitUntil: "domcontentloaded", timeout: 90_000 })).ok());
    await page.locator("[data-raster-status=ready]").waitFor();
    const records = page.locator("#admin-browser");
    if (!(await records.isVisible())) await button(page, "السجلات").click();
    await button(records, "المعاينة").click();
    const inspector = page.locator("#admin-inspector");
    const fields = inspector.getByRole("group", { name: "عرض الأطلس", exact: true });
    assert.equal(await fields.getByLabel("عنوان الأطلس بالعربية").inputValue(), "أطلس صدر الإسلام");
    assert.equal(await fields.getByLabel("عنوان الأطلس بالإنجليزية").inputValue(), "Atlas of Early Islam");
    assert.equal(await fields.getByLabel("حدود العرض (غرب، جنوب، شرق، شمال)").inputValue(), "38.3, 21.1, 40.5, 24.9");
    const mode = inspector.getByRole("group", { name: "نسخة الخريطة المعروضة" });
    for (const name of ["نسخة العمل", "المسودة المحفوظة", "النسخة المنشورة"]) {
      await mode.getByRole("radio", { name }).check();
      assert.equal(await mode.getByRole("radio", { name }).isChecked(), true);
      await page.getByRole("region", { name: "خريطة مساحة العمل" }).getByText("Atlas of Early Islam", { exact: true }).waitFor();
    }
    await page.screenshot({ path: join(output, "historical-admin-preview.png"), fullPage: true });
    await fields.getByLabel("حدود العرض (غرب، جنوب، شرق، شمال)").fill("40.5, 21.1, 38.3, 24.9");
    await button(fields, "إضافة عرض الأطلس إلى التغييرات").click();
    await fields.getByRole("alert").waitFor();
  } finally {
    await page.close();
  }
}

async function verifyRegionEditor() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "ar", reducedMotion: "reduce" });
  try {
    assert.ok((await page.goto(`${origin}/admin`, { waitUntil: "domcontentloaded", timeout: 90_000 })).ok());
    await page.locator("[data-raster-status=ready]").waitFor();
    const records = page.locator("#admin-browser");
    if (!(await records.isVisible())) await button(page, "السجلات").click();
    await button(records, "الأقاليم").click();
    await button(records, /الفترة المكية/).click();
    const inspector = page.locator("#admin-inspector");
    await inspector.getByText(illustrativeText, { exact: true }).waitFor();
    const vertex = inspector.getByRole("group", { name: "الرأس 1، الجزء 1، الحلقة الخارجية", exact: true }).getByLabel("خط الطول");
    assert.equal(await vertex.inputValue(), "39.38");
    assert.ok(await vertex.isEditable());
    await page.screenshot({ path: join(output, "historical-admin-region.png"), fullPage: true });
    if (!live) {
      await vertex.fill("39.40");
      await button(inspector, "مراجعة وحفظ الإقليم").click();
      await button(inspector, "حفظ المسودة").waitFor();
      assert.ok(await button(inspector, "حفظ المسودة").isEnabled());
    }
  } finally {
    await page.close();
  }
}

try {
  const snapshot = await readPublished();
  assert.equal(snapshot.revision, expectedPublished);
  const candidateText = await readFile(join(report, "candidate.json"), "utf8");
  assert.equal(createHash("sha256").update(candidateText).digest("hex"), manifest.candidateSha256);
  const candidate = JSON.parse(candidateText);
  assert.deepEqual(datasetContentDiff(snapshot.dataset, candidate), []);
  assert.equal(snapshot.dataset.collections.routes.length, 4);
  browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  for (const [width, height] of [[1440, 900], [390, 844], [320, 640]]) await browse(width, height);
  await previewSettings();
  await verifyRegionEditor();
  assert.deepEqual(failures, []);
  await writeFile(join(report, live ? "live-browser.json" : "historical-browser.json"), JSON.stringify({ origin, revision: snapshot.revision,
    candidateSha256: manifest.candidateSha256, adminPreview: true, regionEditor: true, browser: browser.version(), runs, failures }, null, 2) + "\n");
  console.log(`Historical public atlas passed at 1440, 390, and 320 px in Chromium ${browser.version()}.`);
} finally {
  await browser?.close();
  server?.kill();
}
