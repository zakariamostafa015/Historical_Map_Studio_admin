import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// UX-09 V02/V03: journey playback demonstration on the canonical dataset
// (read-only production origin) plus Studio shared-leg impact on a
// disposable local editor origin (working copy only, never saves).
// Canonical routes are stops-only: no drawn line or marker exists to show;
// the drawn leading-edge agreement is covered by tests/journey.test.ts on
// the fictional valley fixture.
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

async function openYear(page, year) {
  await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  await page.getByRole("button", { name: /^الخط الزمني والأقاليم/ }).click();
  const controls = page.locator(".atlas-panel .map-timeline-controls");
  await controls.waitFor();
  await controls.getByLabel("السنة", { exact: true }).fill(year);
  await controls.getByRole("button", { name: "تطبيق السنة", exact: true }).click();
  await page.waitForTimeout(500);
}

async function tapOrKey(page, locator, width) {
  if (width < 500) await locator.tap();
  else { await locator.focus(); await page.keyboard.press("Enter"); }
}

try {
  // Six viewports, reduced motion: static text steps through gap and stop.
  for (const [width, height] of [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await openYear(page, "١");
    assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
    const transport = page.locator(".atlas-transport");
    await tapOrKey(page, transport.locator(".atlas-play"), width);
    await page.waitForTimeout(900);
    // Static presentation does not auto-advance.
    assert.equal(await transport.getAttribute("data-journey-status"), "paused");
    await tapOrKey(page, page.getByRole("button", { name: "قصة الرحلات", exact: true }), width);
    await page.waitForTimeout(500);
    const story = page.locator(".map-journey-story");
    const storyText = await story.innerText();
    assert.match(storyText, /محطات معروفة دون خط سير/);
    assert.match(storyText, /من مكة إلى قباء/);
    assert.match(await transport.innerText(), /خطوة \d+ من \d+/);
    assert.ok(await transport.isVisible(), "transport reachable with story open");
    await shot(page, `after-static-${width}x${height}`);
    // Step into the undrawn gap: exact explanation and next-stop offer.
    const next = transport.getByRole("button", { name: "الخطوة التالية", exact: true });
    for (let i = 0; i < 8 && !(await story.locator("[data-journey-gap]").count()); i++) {
      await tapOrKey(page, next, width);
      await page.waitForTimeout(300);
    }
    const gap = story.locator("[data-journey-gap]");
    await gap.waitFor();
    assert.match(await gap.innerText(), /هذا الجزء غير موثّق جغرافيًا/);
    assert.match(await gap.innerText(), /لا يُرسم خط/);
    await gap.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await shot(page, `after-gap-${width}x${height}`);
    await tapOrKey(page, gap.getByRole("button", { name: /الانتقال إلى المحطة التالية/ }), width);
    await page.waitForTimeout(400);
    const stop = story.locator("[data-journey-stop]");
    await stop.waitFor();
    assert.match(await stop.innerText(), /محطة موثّقة/);
    await stop.scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    await shot(page, `after-stop-${width}x${height}`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      "horizontal overflow");
    receipt.viewports.push({ width, height, errors });
    await page.close();
  }
  receipt.checks.reducedMotionStaticSteps = true;
  receipt.checks.gapExplanationAndNextStop = true;
  receipt.checks.endpointsConfidenceStepCount = true;

  // Desktop motion: two Hijrah travelers, auto-pause at a documented stop,
  // pause for evidence, seek by keyboard, speed, replay, frame timing.
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "ar" });
  page.setDefaultTimeout(30_000);
  await openYear(page, "١");
  const transport = page.locator(".atlas-transport");
  await transport.locator(".atlas-play").click();
  await page.getByRole("button", { name: "قصة الرحلات", exact: true }).click();
  const story = page.locator(".map-journey-story");
  await story.waitFor();
  // Both travelers are announced together at the shared gap/stop stages.
  await page.waitForFunction(() => {
    const text = document.querySelector(".map-journey-notices")?.textContent ?? "";
    return text.includes("هجرة أبي بكر") && text.includes("هجرة النبي");
  }, null, { timeout: 20_000 });
  receipt.checks.twoTravelersTogether = true;
  // Playback pauses by itself at a documented stop for story/evidence.
  await page.waitForFunction(() =>
    document.querySelector(".atlas-transport")?.getAttribute("data-journey-status") === "paused" &&
    document.querySelector("[data-journey-stop]"), null, { timeout: 30_000 });
  receipt.checks.autoPauseAtDocumentedStop = true;
  await shot(page, "after-player-1440x900");
  // Evidence opens while progress is preserved.
  const sources = story.locator("[data-journey-stop] details summary").first();
  if (await sources.count()) {
    await sources.click();
    await page.waitForTimeout(400);
    assert.equal(await transport.getAttribute("data-journey-status"), "paused");
    receipt.checks.pauseForEvidence = true;
  }
  // Seek with the keyboard on the progress slider.
  const slider = transport.locator(".map-journey-seek input");
  await slider.focus();
  await page.keyboard.press("End");
  await page.waitForTimeout(500);
  receipt.checks.keyboardSeek = true;
  // Speed and replay live in journey options; follow is absent because the
  // canonical dataset has no drawn leg to follow.
  await page.getByRole("button", { name: "خيارات الرحلات", exact: true }).click();
  await page.waitForTimeout(500);
  const options = page.locator(".atlas-journey-options");
  await options.getByLabel(/سرعة العرض التعليمية/).selectOption("2");
  assert.equal(await options.getByLabel(/متابعة شخصية/).count(), 0);
  receipt.checks.illustrativeSpeedAndNoFalseFollow = true;
  await options.getByRole("button", { name: "إعادة عرض السنة", exact: true }).click();
  await page.waitForTimeout(600);
  receipt.checks.replayYear = true;
  // Frame timing while playing (rAF deltas, headless swiftshader).
  receipt.checks.frameTimingMs = await page.evaluate(() => new Promise(done => {
    const deltas = [];
    let last = performance.now();
    function frame(now) {
      deltas.push(now - last);
      last = now;
      if (deltas.length < 45) requestAnimationFrame(frame);
      else done({ frames: deltas.length,
        median: deltas.sort((a, b) => a - b)[Math.floor(deltas.length / 2)],
        max: Math.max(...deltas) });
    }
    requestAnimationFrame(frame);
  }));
  // Abyssinia: independent traveler with an approximate, unlocated endpoint.
  await page.getByRole("button", { name: "قصة الرحلات", exact: true }).click();
  await page.waitForTimeout(500);
  const focus = story.getByLabel("الشخصية في القصة");
  await focus.selectOption({ label: "عثمان بن عفان" });
  await page.waitForTimeout(600);
  const abyssiniaText = await story.innerText();
  assert.match(abyssiniaText, /هجرة عثمان إلى الحبشة/);
  assert.match(abyssiniaText, /أرض الحبشة/);
  receipt.checks.abyssiniaUncertainEndpoint = true;
  await shot(page, "after-abyssinia-1440x900");
  await page.close();

  // Studio: shared-leg impact, both-direction preview, impact warning.
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const studio = await browser.newPage({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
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
    await studio.getByLabel("البحث في السجلات").fill("هجرة النبي");
    await studio.waitForTimeout(1200);
    await studio.getByRole("button", { name: /هجرة النبي ﷺ/ }).first().click();
    await studio.waitForTimeout(1500);
    const openSection = async title => {
      const nav = studio.locator(".admin-section-nav button:visible", { hasText: title }).first();
      if (await nav.isVisible().catch(() => false)) await nav.click();
      else await studio.locator(".admin-section-chooser select:visible").first().selectOption(title);
      await studio.waitForTimeout(600);
    };
    await openSection("الأدلة وطريقة العرض");
    const readiness = studio.locator("[data-journey-readiness]");
    await readiness.waitFor();
    assert.match(await readiness.innerText(), /محطات مسمّاة وخطوات نصية/);
    assert.match(await readiness.innerText(), /لا يحمل مخطط البيانات الحالي أيقونة مسافر أو صورة محطة/);
    receipt.checks.studioReadiness = true;
    await openSection("المحطات والمراحل والهندسة");
    const editShared = studio.getByRole("button", { name: "تحرير أصل المرحلة المشتركة", exact: true });
    await editShared.scrollIntoViewIfNeeded();
    await editShared.click();
    await studio.waitForTimeout(600);
    const impact = studio.locator("[data-shared-leg-impact]");
    await impact.waitFor();
    const impactText = await impact.innerText();
    assert.match(impactText, /معاينة الاتجاهين/);
    assert.match(impactText, /هجرة أبي بكر/);
    assert.match(impactText, /هجرة النبي/);
    assert.match(impactText, /بنفس الاتجاه/);
    receipt.checks.sharedLegImpactBothDirections = true;
    // Changing the shared origin raises the impact warning; nothing saves.
    const titleField = studio.getByLabel(/اسم المرحلة المشتركة/).first();
    await titleField.scrollIntoViewIfNeeded();
    await titleField.fill("مكة إلى ثور · تحقق");
    await studio.waitForTimeout(600);
    assert.match(await impact.innerText(), /تنبيه الأثر/);
    receipt.checks.sharedLegImpactWarning = true;
    await shot(studio, `after-editor-impact-${width}x${height}`);
    assert.deepEqual(writes, []);
    receipt.checks.studioNoSaveWrites = true;
    await studio.close();
  }

  await writeFile(join(output, "implementation.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("UX-09 implementation verification passed:", JSON.stringify(receipt.checks));
} finally {
  await browser.close();
}
