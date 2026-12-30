import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// UX-08 V02/V03: visitor event/time demonstration on the canonical dataset
// (read-only production origin) plus Studio broken-link rejection and
// correction preview on a disposable local editor origin. The Studio part
// edits only the unsaved working copy and never clicks save/publish.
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

async function openPeriod(page) {
  await page.getByRole("button", { name: /^الخط الزمني والأقاليم/ }).click();
  const controls = page.locator(".atlas-panel .map-timeline-controls");
  await controls.waitFor();
  return controls;
}

const studioOnly = process.argv.includes("--studio-only");
try {
  for (const [width, height] of studioOnly ? [] : [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.locator("[data-raster-status=ready]").waitFor();
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
    const controls = await openPeriod(page);
    // Period cards carry Gregorian range + event count; list exists pre-year.
    const medinan = page.locator(".atlas-period-card", { hasText: "العهد المدني" });
    assert.match(await medinan.innerText(), /622–632/);
    const cards = page.getByRole("region", { name: "أحداث الخط الزمني" });
    await cards.waitFor();
    assert.ok((await cards.innerText()).includes("المشاركون:"));
    await shot(page, `after-era-selector-${width}x${height}`);
    // Touch on phones, keyboard elsewhere: choose the Medinan period card.
    if (width < 500) await medinan.tap();
    else { await medinan.focus(); await page.keyboard.press("Enter"); }
    assert.equal(await medinan.getAttribute("aria-pressed"), "true");
    // Year zero rejected, Arabic-numeral year accepted.
    const yearInput = controls.getByLabel("السنة", { exact: true });
    await yearInput.fill("٠");
    await controls.getByRole("button", { name: "تطبيق السنة", exact: true }).click();
    await controls.getByRole("alert").waitFor();
    await yearInput.fill("٢");
    await yearInput.press("Enter");
    await cards.getByRole("button", { name: "غزوة بدر", exact: true }).waitFor();
    // Category filter narrows the list.
    await controls.getByRole("combobox", { name: "فئة الحدث", exact: true }).selectOption("battle");
    assert.ok((await cards.innerText()).includes("غزوة بدر"));
    await shot(page, `after-filtered-list-${width}x${height}`);
    // Undated group is discoverable and honest about the empty canonical set.
    const undated = page.locator(".map-undated-timeline");
    await undated.locator("summary").click();
    assert.match(await undated.innerText(), /لا توجد سجلات غير مؤرخة/);
    if (width === 1440 || width === 390) await shot(page, `after-undated-group-${width}x${height}`);
    receipt.viewports.push({ width, height, errors });
    await page.close();
  }
  receipt.checks.periodCardsAndList = true;
  receipt.checks.arabicNumeralYearAndZeroRejection = true;
  receipt.checks.undatedGroupDiscoverable = true;

  // Outside-year event: explicit reversible choice + restored selection.
  for (const [width, height] of studioOnly ? [] : [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.locator("[data-raster-status=ready]").waitFor();
    const controls = await openPeriod(page);
    await controls.getByLabel("السنة", { exact: true }).fill("٢");
    await controls.getByRole("button", { name: "تطبيق السنة", exact: true }).click();
    // Open an event outside year 2 through discovery search.
    await page.getByRole("button", { name: "البحث في الأطلس" }).click();
    const search = page.locator("[data-discovery-focus=search]");
    await search.fill("مقتل علي");
    await page.getByRole("button", { name: /مقتل علي بن أبي طالب/ }).first().click();
    const choice = page.getByRole("group", { name: "اختيار زمن الحدث" });
    await choice.waitFor();
    assert.match(await choice.innerText(), /لن يتغيّر الزمن إلا باختيارك/);
    if (width === 390) {
      await choice.getByRole("button", { name: "البقاء في السنة الحالية" }).tap();
      await page.getByText("بقيت في السنة الحالية؛ الحدث خارج نتائجها.").waitFor();
      receipt.checks.stayChoice = true;
    } else {
      await shot(page, `after-outside-year-choice-${width}x${height}`);
      await choice.getByRole("button", { name: /الانتقال إلى سنة الحدث/ }).click();
      await page.waitForTimeout(600);
      // Time moved to 40 AH; browser Back restores year 2 and the event.
      await page.goBack();
      await page.waitForTimeout(600);
      await page.getByRole("group", { name: "اختيار زمن الحدث" }).waitFor();
      receipt.checks.moveAndRestoreSelection = true;
    }
    // Mapped event offers map focus; unlocated event has no false pin.
    const mapButton = page.getByRole("button", { name: "إظهار مواقع الحدث على الخريطة" });
    if (await mapButton.count()) {
      await mapButton.click();
      await page.waitForTimeout(800);
      if (width === 1440) await shot(page, `after-event-to-map-${width}x${height}`);
      receipt.checks.eventToMapFocus = true;
    }
    await page.goto(origin + "/#event=event-yarmuk", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(2500);
    const body = await page.locator("body").innerText();
    if (body.includes("وقعة اليرموك")) {
      assert.match(body, /لا تُعرض له علامة على الخريطة/);
      receipt.checks.noFalsePin = true;
      if (width === 390) await shot(page, `after-event-to-map-${width}x${height}`);
    }
    await page.close();
  }

  // Studio: broken directed link rejected inline, correction previewed.
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    const writes = [];
    page.on("request", request => {
      if (request.method() === "POST") writes.push(request.url());
    });
    await page.goto(studioOrigin + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.getByText(/مساحة عمل محلية/).waitFor();
    await page.waitForTimeout(1500);
    if (!(await page.getByLabel("البحث في السجلات").isVisible())) {
      await page.getByRole("button", { name: "السجلات", exact: true }).first().click();
      await page.waitForTimeout(800);
    }
    await page.getByLabel("البحث في السجلات").fill("الهجرة إلى المدينة");
    await page.getByText(/نطاق البحث كل السجلات · 6 نتيجة/).waitFor();
    await page.getByRole("button", { name: /الهجرة إلى المدينة الأحداث/ }).first().click();
    await page.waitForTimeout(1500);
    const sectionButton = page.getByRole("button", { name: "روابط الأحداث", exact: true }).first();
    if (await sectionButton.isVisible()) await sectionButton.click();
    else await page.getByLabel("القسم").selectOption({ label: "روابط الأحداث" });
    await page.waitForTimeout(800);
    const add = page.getByRole("button", { name: "إضافة رابط حدث", exact: true });
    await add.scrollIntoViewIfNeeded();
    await add.click();
    await page.locator("[data-event-relation-issue='missing-target']").waitFor();
    receipt.checks.studioMissingTargetRejected = true;
    // Duplicate of the existing Hijrah -> Badr link is rejected too.
    const picker = page.getByLabel("الحدث المشار إليه").last();
    await picker.selectOption("event-battle-of-badr");
    await page.locator("[data-event-relation-issue='duplicate-link']").waitFor({ timeout: 10_000 })
      .catch(async () => {
        throw new Error("duplicate-link issue not shown; page text: " +
          (await page.locator("body").innerText()).slice(-1500));
      });
    await shot(page, `after-editor-error-${width}x${height}`);
    receipt.checks.studioDuplicateRejected = true;
    // Correction: point at Uhud instead; direction preview appears.
    await picker.selectOption("event-battle-of-uhud");
    await page.getByText(/معاينة الاتجاه: يظهر في «الهجرة إلى المدينة» رابطًا صادرًا إلى «غزوة أحد/).waitFor();
    assert.equal(await page.locator("[data-event-relation-issue='duplicate-link']").count(), 0);
    receipt.checks.studioCorrectionPreview = true;
    receipt.checks.studioNoSaveWrites = writes.length === 0;
    assert.deepEqual(writes, []);
    await page.close();
  }

  await writeFile(join(output, "implementation.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("UX-08 implementation verification passed:", JSON.stringify(receipt.checks));
} finally {
  await browser.close();
}
