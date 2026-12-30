import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [origin, output, proposal] = process.argv.slice(2);
for (const value of [origin, proposal]) assert.match(value, /^http:\/\/127\.0\.0\.1:\d+$/);
assert.ok(output);
await mkdir(output, { recursive: true });
const { chromium } = createRequire(import.meta.url)(resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const sizes = [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]];
const report = { browser: browser.version(), node: process.version, screens: [], recovery: [], supplement: [], failures: [] };
const preference = "historical-map-studio:atlas-continuation";

function button(page, name) { return page.getByRole("button", { name, exact: true }).first(); }
async function shot(page, name) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(output, name + ".png"), animations: "disabled" });
}
async function restrict(context, allowed) {
  await context.route("**/*", route => {
    const request = route.request();
    return new URL(request.url()).origin === allowed && request.method() === "GET" ? route.continue() : route.abort();
  });
}

for (const [width, height] of sizes) {
  const size = width + "x" + height;
  const touch = width <= 768;
  const context = await browser.newContext({ viewport: { width, height }, locale: "ar", reducedMotion: touch ? "reduce" : "no-preference",
    hasTouch: touch, isMobile: width <= 430, serviceWorkers: "block" });
  await restrict(context, origin);
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.on("pageerror", error => report.failures.push({ size, error: error.message }));
  const activate = (target) => touch ? target.tap({ timeout: 6_000 }) : target.click({ timeout: 6_000 });
  const canvas = page.locator(".atlas-stage .map-viewport");
  const ready = () => page.locator('.atlas-stage [data-raster-status="ready"]').waitFor({ timeout: 18_000 });
  const home = page.locator('[data-home-open="true"]');
  const guide = page.locator('[data-guide-open="true"]');
  try {
    assert.ok((await page.goto(origin + "/"))?.ok());
    await home.waitFor();
    await ready();
    const dimensions = await page.evaluate(() => ({ dir: document.dir, overflow: document.documentElement.scrollWidth - innerWidth,
      height: document.querySelector(".atlas-stage .map-viewport")?.getBoundingClientRect().height,
      canvas: document.querySelectorAll(".atlas-stage canvas.maplibregl-canvas").length }));
    assert.equal(dimensions.dir, "rtl");
    assert.equal(dimensions.overflow, 0);
    assert.equal(dimensions.canvas, 1);
    assert.ok(dimensions.height >= height / 2);
    await shot(page, "home-" + size);
    await activate(button(home, "ابدأ الاستكشاف"));
    await guide.waitFor();
    await page.waitForTimeout(380);
    await ready();
    const firstStep = await guide.getByRole("heading").innerText();
    const center = await canvas.getAttribute("data-center");
    await shot(page, "guide-" + size);
    await activate(button(guide, "افتح السجل"));
    await page.locator("[data-discovery-open=true]").waitFor();
    await page.goBack();
    await guide.waitFor();
    assert.equal(await guide.getByRole("heading").innerText(), firstStep);
    await page.waitForFunction(previous => document.querySelector(".atlas-stage .map-viewport").getAttribute("data-center") === previous, center);
    assert.equal(await page.evaluate(() => document.activeElement.dataset.discoveryFocus), "guide-record");
    await activate(button(guide, "الخطوة التالية"));
    const savedStep = await guide.getByRole("heading").innerText();
    await activate(button(guide, "احفظ سياق الاستكشاف"));
    assert.ok(await page.evaluate(key => !!localStorage.getItem(key), preference));
    await page.reload();
    await home.waitFor();
    assert.equal(await guide.count(), 0);
    await activate(button(home, "تابع الاستكشاف"));
    await guide.getByRole("heading", { name: savedStep, exact: true }).waitFor();
    while (await button(guide, "الخطوة التالية").count()) await activate(button(guide, "الخطوة التالية"));
    const openPlayback = button(guide, "افتح عرض الرحلة في الأطلس");
    await activate(openPlayback);
    const dock = page.locator(".atlas-transport");
    assert.equal(await dock.getAttribute("data-journey-status"), "idle");
    await activate(button(dock, "تشغيل الرحلات"));
    await page.waitForFunction(() => document.querySelector(".atlas-transport")?.dataset.journeyStatus !== "idle");
    await page.goBack();
    await guide.waitFor();
    await activate(button(page, "الاكتشاف"));
    await home.waitFor();
    await activate(button(home, "انسَ التقدّم"));
    assert.equal(await page.evaluate(key => localStorage.getItem(key), preference), null);
    await activate(button(page, "البحث في الأطلس"));
    const query = page.getByRole("searchbox", { name: "البحث في السجلات التاريخية", exact: true });
    await query.fill("ابو بَكر");
    await page.locator("[data-discovery-focus=kind]").selectOption("character");
    const result = page.locator('[data-discovery-focus="character:abu-bakr-al-siddiq"]');
    await result.waitFor();
    await shot(page, "search-" + size);
    if (touch) await activate(result);
    else {
      await query.focus();
      await query.press("ArrowDown");
      await result.press("Enter");
    }
    await page.getByRole("heading", { name: "أبو بكر الصديق", exact: true }).first().waitFor();
    await page.goBack();
    assert.equal(await query.inputValue(), "ابو بَكر");
    await page.locator("[data-discovery-focus=kind]").selectOption("event");
    await page.locator("[data-discovery-focus=period]").selectOption("medinan");
    await query.fill("");
    await page.locator('[data-discovery-focus="event:event-hijrah-to-medina"]').waitFor();
    await page.goto("about:blank");
    await page.goto(origin + "/#character=abu-bakr-al-siddiq&citation=evidence-abu-bakr-succession");
    await page.getByRole("heading", { name: "الاستشهاد التاريخي", exact: true }).waitFor();
    assert.equal(await home.count(), 0);
    await page.goto(origin + "/admin");
    if (!(await page.getByText("معاينة البحث في الأطلس", { exact: true }).first().isVisible())) await activate(button(page, "السجلات"));
    await activate(page.getByText("معاينة البحث في الأطلس", { exact: true }).first());
    const preview = page.locator("details[open]").filter({ has: page.getByText("معاينة البحث في الأطلس", { exact: true }) }).last();
    await preview.getByLabel("نسخة معاينة البحث").selectOption("published");
    await preview.getByRole("searchbox").fill("ابو بكر");
    await preview.locator("[data-discovery-focus=kind]").selectOption("character");
    await preview.locator('[data-discovery-focus="character:abu-bakr-al-siddiq"]').waitFor();
    await shot(page, "studio-search-" + size);
    report.screens.push({ size, input: touch ? "touch emulation" : "keyboard and pointer", ...dimensions });
  } catch (error) {
    report.failures.push({ size, error: error.message });
    await shot(page, "failed-" + size);
  } finally {
    await context.close();
  }
}

for (const [width, height] of [[390, 844], [1440, 900]]) {
  const size = width + "x" + height;
  const context = await browser.newContext({ viewport: { width, height }, locale: "ar", reducedMotion: "reduce", serviceWorkers: "block" });
  await restrict(context, origin);
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const home = page.locator('[data-home-open="true"]');
  const datasetUrl = origin + "/api/studio-data?snapshot=published&acceptDataset=7";
  const unavailable = route => route.fulfill({ status: 503, contentType: "application/json", body: "{}" });
  try {
    await page.route(datasetUrl, unavailable);
    await page.goto(origin + "/");
    await page.getByRole("alert").filter({ hasText: "تعذّر تحميل السجلات التاريخية" }).waitFor();
    await shot(page, "snapshot-retry-" + size);
    await page.unroute(datasetUrl, unavailable);
    await button(page, "إعادة تحميل السجلات").click();
    await home.waitFor();
    await page.evaluate(key => localStorage.setItem(key, JSON.stringify({ version: 1, fragment: "#event=retired-example", query: "" })), preference);
    await page.reload();
    await button(home, "تابع الاستكشاف").click();
    await home.getByText("السياق المحفوظ غير متاح في النسخة المنشورة الحالية.").waitFor();
    await shot(page, "continuation-unavailable-" + size);
    await page.evaluate(key => localStorage.setItem(key, "invalid JSON"), preference);
    await page.reload();
    await home.waitFor();
    assert.equal(await button(home, "تابع الاستكشاف").count(), 0);
    await page.addInitScript(() => Object.defineProperty(window, "localStorage", { get: () => { throw new DOMException("Denied", "SecurityError"); } }));
    await page.reload();
    await button(home, "ابدأ الاستكشاف").click();
    const guide = page.locator('[data-guide-open="true"]');
    await button(guide, "احفظ سياق الاستكشاف").click();
    await guide.getByText("لا يمكن الحفظ على هذا الجهاز.").waitFor();
    const tiles = "**/maps/tiles/natural-earth-ii/**";
    let unblockTerrain;
    const terrainReleased = new Promise(resolve => { unblockTerrain = resolve; });
    let waitingForTile = false;
    const pauseTile = async route => {
      waitingForTile = true;
      await terrainReleased;
      await route.continue().catch(() => {});
    };
    await page.route(tiles, pauseTile);
    try {
      await page.goto(origin + "/", { waitUntil: "domcontentloaded" });
      await button(page, "البحث في الأطلس").click();
      await page.getByRole("searchbox", { name: "البحث في السجلات التاريخية", exact: true }).fill("بدر");
      await page.locator('[data-discovery-focus="event:event-battle-of-badr"]').waitFor();
      assert.equal(waitingForTile, true, "Held terrain requests while the record was found");
      assert.notEqual(await canvasState(page), "ready");
    } finally {
      unblockTerrain();
      await page.unroute(tiles, pauseTile);
    }
    report.recovery.push({ size, checks: ["published data retry", "stale preference", "corrupt preference", "denied storage",
      "search completes while terrain responses are held"] });
  } catch (error) {
    report.failures.push({ size, task: "recovery", error: error.message });
  } finally { await context.close(); }
}

function canvasState(page) {
  return page.locator(".atlas-stage .map-viewport").getAttribute("data-raster-status");
}

for (const [width, height] of [[390, 844], [1440, 900]]) {
  const size = width + "x" + height;
  const context = await browser.newContext({ viewport: { width, height }, locale: "ar", reducedMotion: "reduce", serviceWorkers: "block" });
  await restrict(context, proposal);
  const page = await context.newPage();
  try {
    await page.goto(proposal + "/?mini=1&expanded=1#person=ali-person");
    await page.locator('body[data-terrain="ready"]').waitFor({ timeout: 12_000 });
    await page.waitForTimeout(300);
    const mini = page.locator("details.mini-lineage");
    assert.equal(await mini.locator("li").count(), 4);
    assert.equal(await mini.getByRole("link").count(), 3);
    await mini.scrollIntoViewIfNeeded();
    await shot(page, "mini-genealogy-review-" + size);
    await button(mini, "افتح شجرة الأنساب الكاملة").click();
    await page.getByRole("heading", { name: "شجرة الأنساب · علي بن أبي طالب" }).waitFor();
    await page.goBack();
    await mini.waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.dataset.focus), "mini-family");
    report.supplement.push(size);
  } catch (error) {
    report.failures.push({ size, task: "mini genealogy", error: error.message });
  } finally { await context.close(); }
}
await browser.close();
await writeFile(resolve(output, "results.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
assert.equal(report.failures.length, 0);
