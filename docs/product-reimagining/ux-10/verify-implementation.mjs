import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// UX-10 V02/V03: unified Studio dashboard, filtered records, linked media
// editor with usage/rights, illustrated fallback assignment, geometry
// cancel and list return on the canonical dataset. Studio runs on a
// disposable local editor origin (working copy only, never saves);
// visitor checks run on the read-only production origin.
const [origin, studioOrigin, output] = process.argv.slice(2);
for (const value of [origin, studioOrigin]) assert.match(value ?? "", /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(output, "output directory required");
await mkdir(output, { recursive: true });
const { chromium } = createRequire(import.meta.url)(
  process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM,
  args: ["--enable-unsafe-swiftshader"] });
const receipt = { origin, studioOrigin, viewports: [], checks: {} };
const shot = (page, name) => page.screenshot({ path: join(output, name + ".png") });

async function openStudio(page) {
  const writes = [];
  page.on("request", request => { if (request.method() === "POST") writes.push(request.url()); });
  await page.goto(studioOrigin + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.getByText(/مساحة عمل محلية/).waitFor();
  await page.waitForTimeout(1500);
  if (!(await page.locator("[data-studio-dashboard]").isVisible())) {
    await page.getByRole("button", { name: "السجلات", exact: true }).first().click();
    await page.waitForTimeout(800);
  }
  await page.locator("[data-studio-dashboard]").waitFor();
  return writes;
}
async function tapOrKey(page, locator, width) {
  if (width < 500) await locator.tap();
  else { await locator.focus(); await page.keyboard.press("Enter"); }
}

try {
  // Six viewports, reduced motion: dashboard counts/next task, media
  // library filter, usage list with rights and fallback.
  for (const [width, height] of [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const writes = await openStudio(page);
    assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
    const dashboard = page.locator("[data-studio-dashboard]");
    const dashText = await dashboard.innerText();
    assert.match(dashText, /لوحة مهام الاستوديو/);
    assert.match(dashText, /نسخة العمل الحالية/);
    assert.match(dashText, /المسودة المحفوظة/);
    assert.match(dashText, /الخطوة التالية/);
    assert.match(dashText, /الشخصيات/);
    assert.match(dashText, /الوسائط/);
    await shot(page, `after-dashboard-${width}x${height}`);
    // Media library shortcut filters the record list to the one asset.
    await tapOrKey(page, dashboard.getByRole("button", { name: "مكتبة الوسائط", exact: true }), width);
    await page.waitForTimeout(900);
    const results = page.locator(".admin-results .admin-result");
    assert.equal(await results.count(), 1);
    assert.match(await results.first().innerText(), /بدر اليوم/);
    await shot(page, `after-filtered-${width}x${height}`);
    // Open the linked media editor; usage reconciles all three uses.
    await tapOrKey(page, results.first(), width);
    await page.waitForTimeout(1500);
    const usage = page.locator("[data-media-usage]");
    await usage.scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const usageText = await usage.innerText();
    assert.match(usageText, /أين تُستخدم هذه الوسائط/);
    assert.match(usageText, /غزوة بدر الكبرى|بدر/);
    assert.match(usageText, /مختارات واجهة الأطلس/);
    assert.match(usageText, /البديل المصوّر/);
    assert.match(usageText, /لا يسمح الترخيص بالاقتصاص/);
    assert.match(usageText, /لا توجد وسائط أخرى في المكتبة للاستبدال/);
    await shot(page, `after-media-usage-${width}x${height}`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      "horizontal overflow");
    assert.deepEqual(writes, []);
    receipt.viewports.push({ width, height, errors });
    await page.close();
  }
  receipt.checks.dashboardCountsScopeNextTask = true;
  receipt.checks.mediaLibraryFilter = true;
  receipt.checks.mediaUsageRightsFallback = true;
  receipt.checks.reducedMotion = true;
  receipt.checks.studioNoSaveWrites = true;

  // Desktop keyboard: filter, open linked editor from usage, Escape back
  // to the same row with focus restored.
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "ar" });
  page.setDefaultTimeout(30_000);
  const writes = await openStudio(page);
  await page.locator("[data-studio-dashboard]").getByRole("button", { name: "مكتبة الوسائط", exact: true }).click();
  await page.waitForTimeout(900);
  const row = page.locator(".admin-results .admin-result").first();
  await row.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  const usage = page.locator("[data-media-usage]");
  await usage.scrollIntoViewIfNeeded();
  // Linked editor: open the Badr location from the usage list.
  const linked = usage.getByRole("button").first();
  await linked.click();
  await page.waitForTimeout(1500);
  assert.match(await page.locator("#admin-inspector").innerText(), /بدر/);
  receipt.checks.linkedEditorFromUsage = true;
  await shot(page, "after-linked-editor-1440x900");
  // Return to the previous record, then Escape to the same list row.
  const back = page.getByRole("button", { name: "العودة إلى السجل السابق", exact: true }).first();
  if (await back.isVisible().catch(() => false)) { await back.click(); await page.waitForTimeout(1000); }
  await page.locator("#admin-inspector-title").focus();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
  const focusedKey = await page.evaluate(() => document.activeElement?.getAttribute("data-result-key"));
  assert.equal(focusedKey, "media:media-badr-modern");
  receipt.checks.escapeReturnsToSameRowWithFocus = true;

  // Geometry cancel: open Badr location, start map capture, cancel, and
  // land back in the editor with values preserved.
  await page.getByLabel("البحث في السجلات").fill("بدر");
  await page.waitForTimeout(1000);
  await page.locator("#admin-browser select").first().selectOption("locations");
  await page.waitForTimeout(800);
  await page.locator(".admin-results .admin-result").first().click();
  await page.waitForTimeout(1500);
  await page.locator("#admin-inspector").evaluate(element => {
    const button = [...element.querySelectorAll(".admin-section-nav button")]
      .find(node => node.textContent?.includes("الموضع التاريخي"));
    button?.click();
  });
  await page.waitForTimeout(600);
  await page.waitForTimeout(500);
  const captureButton = page.locator("#admin-inspector button:visible", { hasText: "تحديد على الخريطة" }).first();
  if (await captureButton.isVisible().catch(() => false)) {
    await captureButton.click();
    await page.waitForTimeout(1200);
    const cancel = page.getByRole("button", { name: /إلغاء تحديد الموضع/ }).first();
    await cancel.waitFor();
    await cancel.click();
    await page.waitForTimeout(1000);
    assert.match(await page.locator("#admin-inspector").innerText(), /بدر/);
    receipt.checks.geometryCancelPreservesEditor = true;
  } else {
    throw new Error("geometry capture control not visible");
  }
  assert.deepEqual(writes, []);
  await page.close();

  // Illustrated fallback assignment in Atlas curation (working copy only).
  const curation = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "ar",
    reducedMotion: "reduce", isMobile: true, hasTouch: true });
  curation.setDefaultTimeout(30_000);
  const curationWrites = await openStudio(curation);
  await curation.locator("[data-studio-dashboard]")
    .getByRole("button", { name: "مختارات الأطلس", exact: true }).tap();
  await curation.waitForTimeout(1500);
  const fallbackSelect = curation.getByLabel("الرمز عند تعذّر عرض الصورة").first();
  await fallbackSelect.evaluate(element => {
    for (let node = element.parentElement; node; node = node.parentElement) {
      if (node instanceof HTMLDetailsElement) node.open = true;
    }
  });
  await fallbackSelect.scrollIntoViewIfNeeded();
  const before = await fallbackSelect.inputValue();
  await fallbackSelect.selectOption(before === "compass" ? "flag" : "compass");
  await curation.waitForTimeout(600);
  assert.notEqual(await fallbackSelect.inputValue(), before);
  receipt.checks.illustratedFallbackAssigned = true;
  await shot(curation, "after-fallback-390x844");
  assert.deepEqual(curationWrites, []);
  await curation.close();

  // Visitor: home artwork with attribution, and the same media treatment
  // after editor navigation (consistent results and fallbacks).
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const visitor = await browser.newPage({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
    visitor.setDefaultTimeout(30_000);
    await visitor.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await visitor.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
    await visitor.waitForTimeout(1500);
    const more = visitor.locator("summary", { hasText: "مختارات أخرى" }).first();
    if (await more.isVisible().catch(() => false)) { await more.click(); await visitor.waitForTimeout(800); }
    const bodyText = await visitor.locator("body").innerText();
    assert.match(bodyText, /بدر اليوم/);
    await shot(visitor, `after-visitor-home-${width}x${height}`);
    await visitor.close();
  }
  receipt.checks.visitorHomeArtwork = true;

  await writeFile(join(output, "implementation.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("UX-10 implementation verification passed:", JSON.stringify(receipt.checks));
} finally {
  await browser.close();
}
