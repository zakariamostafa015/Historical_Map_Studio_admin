import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { openAdminScope } from "../../../scripts/editorial-qa.mjs";

const [production, demo, output = "docs/evidence/product-reimagining/UX-04/integrated"] = process.argv.slice(2);
for (const origin of [production, demo]) assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
await mkdir(output, { recursive: true });
const { chromium } = createRequire(import.meta.url)(resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const results = { browser: browser.version(), packaged: [], interactions: [], previews: [], browserErrors: [] };
const button = (page, name) => page.getByRole("button", { name, exact: true });
const snapshot = (origin, scope) => fetch(origin + "/api/studio-data?snapshot=" + scope + "&acceptDataset=7")
  .then(response => { assert.ok(response.ok); return response.json(); });
const badrName = record => record.dataset.collections.locations.find(location => location.id === "location-badr").name.ar;
const ready = page => page.locator('.map-viewport[data-raster-status="ready"]:visible').first().waitFor();
async function shot(page, filename) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(output, filename + ".png"), animations: "disabled" });
}
async function openRecord(page, origin) {
  await page.goto(origin + "/admin");
  const navigation = page.getByRole("navigation", { name: "مساحات الإدارة" });
  await navigation.waitFor();
  await button(navigation, "السجلات").click();
  const records = await openAdminScope(page, "locations");
  await records.getByRole("button", { name: /^بدر/ }).first().click();
  const inspector = page.locator("#admin-inspector");
  await inspector.getByLabel("اسم الموقع بالعربية", { exact: true }).waitFor();
  return inspector;
}

async function verifyMapInteraction(page, size) {
  await page.goto("about:blank");
  await page.addInitScript(() => {
    window.copyCount = 0;
    Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => { window.copyCount++; } } });
  });
  await page.goto(production + "/#atlas");
  await ready(page);
  const viewport = page.locator(".atlas-stage .map-viewport");
  const canvas = viewport.locator("canvas.maplibregl-canvas");
  const openingCenter = await viewport.getAttribute("data-center");
  await canvas.press("ArrowRight");
  await page.waitForFunction(center => document.querySelector(".atlas-stage .map-viewport").dataset.center !== center, openingCenter);
  await page.locator(".atlas-overview button").click();
  await page.waitForFunction(center => document.querySelector(".atlas-stage .map-viewport").dataset.center === center, openingCenter);
  const bounds = await canvas.boundingBox();
  await canvas.click({ position: { x: bounds.width / 2, y: bounds.height * .72 } });
  assert.equal(await page.evaluate(() => window.copyCount), 0);
  results.interactions.push({ size, checks: ["keyboard pan", "overview restores opening coordinates", "blank Atlas tap does not write the clipboard"] });
}

try {
  const packaged = await snapshot(production, "published");
  const demoPublication = await snapshot(demo, "published");
  const saved = await snapshot(demo, "draft");
  assert.equal(packaged.writable, false);
  assert.equal(packaged.dataset.schemaVersion, 7);
  assert.equal(packaged.dataset.collections.locations.length, 6);
  assert.equal(demoPublication.dataset.schemaVersion, 7);
  assert.equal(demoPublication.dataset.collections.locations.length, 19);
  assert.ok(saved.revision > demoPublication.revision);
  assert.equal(badrName(demoPublication), badrName(packaged));
  assert.notEqual(badrName(saved), badrName(demoPublication));
  results.snapshots = {
    packaged: { schema: 1, editable: false, revision: packaged.revision, locations: 6 },
    demo: { schema: 7, saved: saved.revision, visitor: demoPublication.revision, locations: 19 },
  };

  for (const [width, height] of [[320, 640], [375, 812], [390, 844], [430, 932], [768, 1024], [1440, 900]]) {
    const size = width + "x" + height;
    const context = await browser.newContext({ viewport: { width, height }, locale: "ar", hasTouch: width < 900,
      isMobile: width < 900, reducedMotion: "reduce", serviceWorkers: "block" });
    await context.route("**/*", route => {
      const request = route.request();
      return [production, demo].includes(new URL(request.url()).origin) && request.method() === "GET" ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    page.on("pageerror", error => results.browserErrors.push({ size, error: error.message }));
    try {
      await page.goto(production + "/#place=location-badr");
      await page.getByRole("heading", { name: "بدر", exact: true }).first().waitFor();
      await ready(page);
      await shot(page, "after-packaged-atlas-" + size);
      results.packaged.push(size);
      if (![390, 1440].includes(width)) continue;

      await verifyMapInteraction(page, size);
      await openRecord(page, production);
      await shot(page, "after-packaged-admin-" + size);

      await context.unroute("**/*");
      const inspector = await openRecord(page, demo);
      const openMap = button(inspector, "عرض معاينة الخريطة");
      if (await openMap.isVisible()) await openMap.click();
      const scope = page.getByRole("group", { name: "مقارنة معاينة المواقع" });
      await ready(page);
      const checks = [];
      for (const [label, id] of [["معاينة العمل", "working"], ["المسودة المحفوظة", "saved"], ["معاينة المنشور", "public"]]) {
        await button(scope, label).click();
        assert.equal(await button(scope, label).getAttribute("aria-pressed"), "true");
        await ready(page);
        checks.push(id);
        if (id !== "working") await shot(page, "admin-preview-" + id + "-" + size);
      }
      results.previews.push({ size, checks });
    } finally { await context.close(); }
  }
  assert.deepEqual(results.browserErrors, []);
} finally {
  await browser.close();
  await writeFile(resolve(output, "comparison.json"), JSON.stringify(results, null, 2) + "\n");
}
