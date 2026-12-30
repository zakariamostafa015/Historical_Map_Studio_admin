import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// UX-12 T01 baseline: current completeness panel (gap lists only, no
// six-period reconciliation), visitor era cards, and the disputed
// Yarmuk event whose empty participant list is silently omitted.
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
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    await page.goto(studioOrigin + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.getByText(/مساحة عمل محلية/).waitFor();
    await page.waitForTimeout(1500);
    await page.getByRole("button", { name: "المراجعة", exact: true }).first().click();
    await page.waitForTimeout(1000);
    await page.getByRole("button", { name: "اكتمال البيانات", exact: true }).first().click();
    await page.waitForTimeout(1200);
    const panel = page.locator("#admin-inspector");
    receipt.observations[`completeness${width}`] = (await panel.innerText()).slice(0, 1200);
    receipt.observations[`catalogAuditSections${width}`] =
      await panel.locator("[data-catalog-audit]").count();
    receipt.observations[`periodSummaries${width}`] =
      await panel.locator("[data-audit-period]").count();
    await shot(page, `before-completeness-${width}x${height}`);
    await page.close();
  }

  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
    await page.waitForTimeout(1200);
    await page.getByRole("button", { name: /^الخط الزمني والأقاليم/ }).click();
    await page.waitForTimeout(800);
    const umar = page.locator(".atlas-period-card", { hasText: "خلافة عمر" });
    await umar.click();
    await page.waitForTimeout(1000);
    receipt.observations[`periodResults${width}`] =
      await page.locator(".atlas-period-results").innerText().catch(() => "");
    await shot(page, `before-period-umar-${width}x${height}`);
    const cards = page.getByRole("region", { name: "أحداث الخط الزمني" });
    await cards.getByRole("button", { name: /وقعة اليرموك/ }).first().click();
    await page.waitForTimeout(1500);
    const body = await page.locator("body").innerText();
    receipt.observations[`yarmukDisputedShown${width}`] = /متنازع|خلاف/.test(body);
    receipt.observations[`yarmukParticipantsHeading${width}`] =
      await page.getByRole("heading", { name: "المشاركون", exact: true }).count();
    receipt.observations[`yarmukExplicitGap${width}`] =
      body.includes("لا مشاركون موثّقون");
    receipt.observations[`yarmukUnlocatedShown${width}`] = body.includes("الموضع غير معروف");
    await shot(page, `before-yarmuk-${width}x${height}`);
    await page.close();
  }

  await writeFile(join(output, "baseline.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("UX-12 baseline captured:", receipt.captures.join(", "));
  console.log(JSON.stringify(receipt.observations, null, 2).slice(0, 3000));
} finally {
  await browser.close();
}
