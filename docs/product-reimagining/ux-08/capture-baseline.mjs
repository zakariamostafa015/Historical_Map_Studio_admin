import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// UX-08 T01 baseline: current event/time task on the canonical dataset,
// before any UX-08 change. Read-only GET traffic against a local origin.
const [origin, output] = process.argv.slice(2);
assert.match(origin ?? "", /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(output, "output directory required");
await mkdir(output, { recursive: true });
const { chromium } = createRequire(import.meta.url)(
  process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM,
  args: ["--enable-unsafe-swiftshader"] });
const receipt = { origin, viewports: [], checks: {} };
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.locator("[data-raster-status=ready]").waitFor();
    await page.getByRole("button", { name: /^الخط الزمني والأقاليم/ }).click();
    const controls = page.locator(".atlas-panel .map-timeline-controls");
    await controls.waitFor();
    const periodButtons = await page.locator(".atlas-period-choices button").allTextContents();
    const undatedVisible = await page.locator(".map-undated-timeline").count();
    const cardsBeforeYear = await page.getByRole("region", { name: "أحداث الخط الزمني" }).count();
    await page.screenshot({ path: join(output, `before-era-selector-${width}x${height}.png`) });
    // Arabic-numeral year entry already works at baseline; record it.
    await controls.getByLabel("السنة", { exact: true }).fill("٢");
    await controls.getByRole("button", { name: "تطبيق السنة", exact: true }).click();
    const cards = page.getByRole("region", { name: "أحداث الخط الزمني" });
    await cards.waitFor();
    const cardText = await cards.innerText();
    await page.screenshot({ path: join(output, `before-filtered-list-${width}x${height}.png`) });
    receipt.viewports.push({ width, height, periodButtons, undatedVisible, cardsBeforeYear,
      year2CardsIncludeBadr: cardText.includes("غزوة بدر"), errors });
    await page.close();
  }
  receipt.checks = {
    periodCardsPlainLabels: receipt.viewports.every(view => view.periodButtons.every(label => !/\d/.test(label))),
    undatedGroupAbsentOnCanonicalData: receipt.viewports.every(view => view.undatedVisible === 0),
    eventCardsRequireYear: receipt.viewports.every(view => view.cardsBeforeYear === 0),
    arabicNumeralYearWorks: receipt.viewports.every(view => view.year2CardsIncludeBadr),
  };
  await writeFile(join(output, "baseline.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("UX-08 baseline captured:", JSON.stringify(receipt.checks));
} finally {
  await browser.close();
}
