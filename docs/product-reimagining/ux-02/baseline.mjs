import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [origin, output] = process.argv.slice(2);
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
assert.ok(output, "Supply a local evidence directory.");
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const sizes = [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]];
const report = { browser: browser.version(), node: process.version, origin, screens: [], visitor: [], offline: [] };
await mkdir(output, { recursive: true });

async function open(width, height, serviceWorkers = "block") {
  const context = await browser.newContext({ viewport: { width, height }, locale: "ar", reducedMotion: "reduce",
    hasTouch: width <= 768, isMobile: width <= 430, serviceWorkers });
  await context.route("**/*", route => {
    const request = route.request();
    return new URL(request.url()).origin === origin && request.method() === "GET" ? route.continue() : route.abort();
  });
  return context;
}

function button(page, name) { return page.getByRole("button", { name, exact: true }); }
async function activate(locator, width) {
  if (width <= 768) await locator.tap();
  else await locator.press("Enter");
}
async function shot(page, name) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(output, `${name}.png`), animations: "disabled" });
}
async function metrics(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector("canvas.maplibregl-canvas")?.getBoundingClientRect();
    return { rtl: document.dir === "rtl", overflow: document.documentElement.scrollWidth - innerWidth,
      mapVisibleHeight: canvas ? Math.max(0, Math.round(Math.min(canvas.bottom, innerHeight) - Math.max(0, canvas.top))) : null };
  });
}
async function focusKey(page) {
  return page.evaluate(() => document.activeElement?.getAttribute("data-discovery-focus"));
}

try {
  for (const [width, height] of sizes) {
    const context = await open(width, height);
    try {
      const page = await context.newPage();
      const key = `${width}x${height}`;
      assert.ok((await page.goto(origin))?.ok());
      await page.locator("[data-raster-status=ready]").first().waitFor({ timeout: 25_000 });
      report.screens.push({ size: key, surface: "atlas", ...(await metrics(page)) });
      await shot(page, `baseline-atlas-${key}`);
      if (width === 1440) await page.locator("canvas.maplibregl-canvas").first().screenshot({
        path: resolve(output, "terrain-reference.png"), style: ".maplibregl-control-container, .map-credit { visibility: hidden }",
      });

      if (width === 1440 || width === 390) {
        const center = await page.locator(".map-viewport").first().getAttribute("data-center");
        await activate(button(page, "البحث في الأطلس"), width);
        const search = page.getByRole("searchbox", { name: "البحث في السجلات التاريخية" });
        await search.fill("أبو بكر");
        const result = page.locator('[data-discovery-focus="character:abu-bakr-al-siddiq"]:visible').first();
        await activate(result, width);
        const evidence = page.locator("summary:visible").filter({ hasText: "استشهادات هوية الشخصية" });
        if (!(await evidence.evaluate(e => e.parentElement.open))) await activate(evidence, width);
        await activate(page.locator('[data-discovery-focus="citation:evidence-abu-bakr-succession"]:visible').first(), width);
        await button(page, "العودة من الاستشهاد").waitFor();
        await shot(page, `baseline-evidence-${key}`);
        const locatorVisible = /pp\. 28/.test(await page.locator("body").innerText());
        await activate(button(page, "العودة من الاستشهاد"), width);
        await page.waitForFunction(() => document.activeElement?.getAttribute("data-discovery-focus") === "citation:evidence-abu-bakr-succession");
        const citationFocus = await focusKey(page);
        await activate(button(page, "إغلاق الشخصيات"), width);
        await page.waitForFunction(() => document.activeElement?.getAttribute("data-discovery-focus") === "character:abu-bakr-al-siddiq");
        report.visitor.push({ size: key, locatorVisible, citationFocus, query: await search.inputValue(), resultFocus: await focusKey(page),
          cameraRetained: center === await page.locator(".map-viewport").first().getAttribute("data-center") });
      }
      assert.ok((await page.goto(`${origin}/admin`))?.ok());
      await page.locator("[data-raster-status=ready]").first().waitFor({ timeout: 25_000 });
      report.screens.push({ size: key, surface: "admin-read-only", ...(await metrics(page)) });
      await shot(page, `baseline-studio-${key}`);
      if (width === 1440 || width === 390) {
        const records = button(page, "السجلات");
        if (await records.first().isVisible()) await activate(records.first(), width);
        await shot(page, `baseline-records-${key}`);
      }
    } catch (error) {
      report.screens.push({ size: `${width}x${height}`, error: error.message });
    } finally {
      await context.close();
    }
  }

  for (let attempt = 1; attempt <= 2; attempt++) {
    const context = await open(390, 844, "allow");
    try {
      const preparation = await context.newPage();
      await preparation.goto(origin);
      await preparation.locator("[data-raster-status=ready]").first().waitFor({ timeout: 25_000 });
      await button(preparation, "إعدادات الخريطة").tap();
      await preparation.locator("[data-offline-ready=true]").waitFor({ timeout: 35_000 });
      await context.setOffline(true);
      const page = await context.newPage();
      const failedChunks = [];
      page.on("requestfailed", request => {
        if (request.url().includes("/_next/static/chunks/")) failedChunks.push(new URL(request.url()).pathname);
      });
      await page.goto(origin);
      await button(page, "البحث في الأطلس").tap();
      await page.getByRole("searchbox", { name: "البحث في السجلات التاريخية" }).fill("Hejaz");
      await page.locator('[data-discovery-focus="region:hijaz"]:visible').first().tap();
      await page.locator('[data-discovery-focus="citation:hijaz-pcgn-name-anchor"]:visible').last().tap();
      const exactLocator = page.getByRole("region", { name: "الاستشهاد التاريخي" }).getByText("9 (Al Ḥijāz)", { exact: true });
      const error = page.getByText("تعذّر عرض الصفحة", { exact: true });
      await exactLocator.or(error).first().waitFor({ timeout: 8_000 });
      await page.waitForTimeout(1000);
      const outcome = await error.isVisible() ? "error boundary" : await exactLocator.isVisible()
        ? "exact locator remained visible" : "citation was interrupted";
      report.offline.push({ attempt, outcome, failedChunks });
      await shot(page, `baseline-offline-${attempt}`);
    } catch (error) {
      report.offline.push({ attempt, outcome: "probe incomplete", error: error.message });
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await writeFile(resolve(output, "baseline.json"), JSON.stringify(report, null, 2) + "\n");
}
