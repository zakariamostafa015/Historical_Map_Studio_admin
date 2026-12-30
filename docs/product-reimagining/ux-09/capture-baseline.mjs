import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// UX-09 T01 baseline: current journey task on the canonical dataset before
// implementation. Read-only production origin for the visitor; disposable
// local editor origin for Studio (working copy only, never saves).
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

async function openYear(page, year) {
  await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
  await page.getByRole("button", { name: /^الخط الزمني والأقاليم/ }).click();
  const controls = page.locator(".atlas-panel .map-timeline-controls");
  await controls.waitFor();
  await controls.getByLabel("السنة", { exact: true }).fill(year);
  await controls.getByRole("button", { name: "تطبيق السنة", exact: true }).click();
  await page.waitForTimeout(600);
}

try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    await openYear(page, "١");
    const transport = page.locator(".atlas-transport");
    await transport.locator(".atlas-play").click();
    await page.waitForTimeout(700);
    await page.getByRole("button", { name: "قصة الرحلات", exact: true }).click();
    await page.waitForTimeout(500);
    const story = page.locator(".map-journey-story");
    receipt.observations[`storyAtGap${width}`] = (await story.innerText()).slice(0, 900);
    await shot(page, `before-gap-${width}x${height}`);
    // Pause, then step forward through text steps to the documented stop.
    if (await transport.getAttribute("data-journey-status") === "playing") {
      await transport.locator(".atlas-play").click();
    }
    for (let i = 0; i < 6; i++) {
      const next = transport.getByRole("button", { name: "الخطوة التالية", exact: true });
      if (await next.isDisabled()) break;
      await next.click();
      await page.waitForTimeout(350);
      if ((await story.innerText()).includes("محطة موثّقة")) break;
    }
    receipt.observations[`storyAtStop${width}`] = (await story.innerText()).slice(0, 900);
    await shot(page, `before-stop-${width}x${height}`);
    await page.close();
  }

  // Reduced-motion static mode at phone width.
  const reduced = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "ar",
    reducedMotion: "reduce", isMobile: true, hasTouch: true });
  reduced.setDefaultTimeout(30_000);
  await openYear(reduced, "١");
  await reduced.locator(".atlas-transport .atlas-play").click();
  await reduced.waitForTimeout(1600);
  receipt.observations.reducedMotionStatus =
    await reduced.locator(".atlas-transport").getAttribute("data-journey-status");
  await reduced.getByRole("button", { name: "قصة الرحلات", exact: true }).click();
  await reduced.waitForTimeout(500);
  receipt.observations.reducedStory = (await reduced.locator(".map-journey-story").innerText()).slice(0, 900);
  await shot(reduced, "before-static-390x844");
  await reduced.close();

  // Studio route editor with the shared Hijrah leg (working copy only).
  const studio = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "ar" });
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
  const section = studio.getByRole("button", { name: "المحطات والمراحل والهندسة", exact: true }).first();
  if (await section.isVisible().catch(() => false)) await section.click();
  else await studio.getByLabel("القسم").selectOption({ label: "المحطات والمراحل والهندسة" }).catch(() => {});
  await studio.waitForTimeout(800);
  receipt.observations.studioRouteEditor = (await studio.locator("body").innerText()).slice(0, 1200);
  await shot(studio, "before-editor-1440x900");
  receipt.observations.studioWrites = writes;
  await studio.close();

  await writeFile(join(output, "baseline.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("UX-09 baseline captured:", receipt.captures.join(", "));
} finally {
  await browser.close();
}
