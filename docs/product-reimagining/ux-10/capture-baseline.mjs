import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// UX-10 T01 baseline: current Studio task entry, filtered records and the
// single canonical media record before unification. Read-only production
// origin for the visitor; disposable local editor origin for Studio
// (working copy only, never saves).
const [origin, studioOrigin, output] = process.argv.slice(2);
for (const value of [origin, studioOrigin]) assert.match(value ?? "", /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(output, "output directory required");
await mkdir(output, { recursive: true });
const { chromium } = createRequire(import.meta.url)(
  process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM,
  args: ["--enable-unsafe-swiftshader"] });
const receipt = { origin, studioOrigin, captures: [], observations: {} };
const shot = async (page, name) => {
  await page.screenshot({ path: join(output, name + ".png") });
  receipt.captures.push(name + ".png");
};

try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const studio = await browser.newPage({ viewport: { width, height }, locale: "ar",
      isMobile: width < 500, hasTouch: width < 500 });
    studio.setDefaultTimeout(30_000);
    const writes = [];
    studio.on("request", request => { if (request.method() === "POST") writes.push(request.url()); });
    await studio.goto(studioOrigin + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
    await studio.getByText(/مساحة عمل محلية/).waitFor();
    await studio.waitForTimeout(1500);
    if (!(await studio.getByLabel("البحث في السجلات").isVisible())) {
      await studio.getByRole("button", { name: "السجلات", exact: true }).first().click();
      await studio.waitForTimeout(800);
    }
    receipt.observations[`dashboardPresent${width}`] =
      await studio.locator("[data-studio-dashboard]").count();
    receipt.observations[`recordsEntry${width}`] =
      (await studio.locator("#admin-browser").innerText()).slice(0, 700);
    await shot(studio, `before-dashboard-${width}x${height}`);
    // Filter to the media collection and open the only canonical asset.
    await studio.locator("#admin-browser select").first().selectOption("media");
    await studio.waitForTimeout(800);
    receipt.observations[`filteredMedia${width}`] =
      (await studio.locator(".admin-results").innerText().catch(() => "")).slice(0, 400);
    await shot(studio, `before-filtered-${width}x${height}`);
    await studio.locator(".admin-result").first().click();
    await studio.waitForTimeout(1500);
    const editorText = await studio.locator("#admin-inspector").innerText();
    receipt.observations[`mediaEditor${width}`] = editorText.slice(0, 1200);
    receipt.observations[`mediaUsageList${width}`] =
      await studio.locator("[data-media-usage]").count();
    await shot(studio, `before-media-editor-${width}x${height}`);
    receipt.observations[`studioWrites${width}`] = writes;
    await studio.close();
  }

  // Visitor: home artwork for Badr and its attribution/fallback treatment.
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
    await page.waitForTimeout(1200);
    receipt.observations[`visitorHome${width}`] =
      (await page.locator("body").innerText()).slice(0, 900);
    await shot(page, `before-visitor-home-${width}x${height}`);
    await page.close();
  }

  await writeFile(join(output, "baseline.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("UX-10 baseline captured:", receipt.captures.join(", "));
} finally {
  await browser.close();
}
