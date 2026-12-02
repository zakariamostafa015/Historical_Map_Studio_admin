import { openAdminScope } from "./editorial-qa.mjs";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const origin = process.argv[2] ?? "http://127.0.0.1:3000";
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
const bundled = process.argv.includes("--seed");
const evidence = join(process.env.STUDIO_JOURNEY_EVIDENCE ?? tmpdir(), "studio-phase-11-refinement", bundled ? "seed" : "atlas");
await mkdir(evidence, { recursive: true });
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const snapshot = await fetch(origin + "/api/studio-data?snapshot=published").then(response => response.json());
const people = snapshot.dataset.collections.characters;
const prophet = "journey-prophet-hijrah";
const abuBakr = "journey-abu-bakr-hijrah";
const prophetPerson = "prophet-muhammad";
const abuBakrPerson = "abu-bakr-al-siddiq";
const prophetName = people.find(person => person.id === prophetPerson).name.ar;
assert.equal(snapshot.writable, !bundled);
assert.equal(snapshot.dataset.collections.routes.find(route => route.id === prophet).allowAnimation, bundled);
if (bundled) assert.equal((await fetch(origin + "/api/studio-data?snapshot=draft")).status, 403);

const play = "تشغيل الرحلات";
const pause = "إيقاف مؤقت";
const resume = "استئناف";
const finish = "إنهاء العرض";
const demoLabel = "وضع تجربة الرحلات على الخريطة المحلية";
const previewLabel = "تشغيل مؤقت للمسارات في المعاينة";
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const controlsFor = page => page.getByRole("region", { name: play });
const storyFor = page => page.getByRole("region", { name: "قصة الرحلات" });
const card = (story, id) => story.locator(`[data-journey-event="${id}"]`);
const screenshot = (page, name) => page.screenshot({ path: join(evidence, name + ".png"), fullPage: true });
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });

async function open(width, reducedMotion, path, verify) {
  const page = await browser.newPage({ viewport: { width, height: width === 1440 ? 900 : 844 },
    locale: "ar", reducedMotion, isMobile: width < 500, hasTouch: width < 500 });
  page.setDefaultTimeout(18_000);
  const problems = [];
  page.on("pageerror", error => problems.push(error.message));
  page.on("console", message => {
    if (["warning", "error"].includes(message.type()) &&
      !/global-error\.css.*preloaded using link preload but not used/.test(message.text())) problems.push(message.text());
  });
  page.on("request", request => {
    if (request.method() === "POST" && new URL(request.url()).pathname === "/api/studio-data") problems.push("Playback made a write request");
  });
  // Read the actual line-and-point payload passed to MapLibre's worker.
  await page.addInitScript(() => {
    const post = Worker.prototype.postMessage;
    window.routeFrame = [];
    Worker.prototype.postMessage = function (message, ...rest) {
      if (message?.data?.source === "historical-route-lines" && message.data.data?.type === "FeatureCollection") {
        window.routeFrame = message.data.data.features;
      }
      return post.call(this, message, ...rest);
    };
  });
  try {
    assert.ok((await page.goto(origin + path, { waitUntil: "domcontentloaded", timeout: 90_000 }))?.ok());
    assert.equal(page.url(), origin + path);
    assert.match(await page.title(), /\S/);
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    await page.locator("[data-raster-status=ready]").waitFor();
    await verify(page);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Horizontal RTL overflow");
    assert.equal(await page.locator("nextjs-portal").evaluateAll(nodes => nodes.some(node =>
      node.shadowRoot?.querySelector("[data-nextjs-dialog-overlay], [data-nextjs-error-overlay]"))), false);
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
  }
}

async function setYear(filters, value) {
  const year = filters.getByLabel("السنة", { exact: true });
  await year.fill(String(value));
  await year.press("Enter");
}

async function chooseDemo(page) {
  const demo = page.getByRole("checkbox", { name: demoLabel, exact: true });
  if (bundled) assert.equal(await demo.count(), 0);
  else {
    assert.equal(await demo.isChecked(), false);
    await demo.check();
  }
}

function frame(page) {
  return page.evaluate(() => window.routeFrame);
}

async function markers(page, count) {
  await page.waitForFunction(count => window.routeFrame.filter(feature => feature.geometry.type === "Point").length === count, count);
}

function assertAligned(features, routeIds) {
  const points = features.filter(feature => feature.geometry.type === "Point");
  assert.deepEqual(points.map(point => point.properties.routeId).sort(), [...routeIds].sort());
  assert.equal(new Set(points.map(point => point.properties.color)).size, routeIds.length);
  if (routeIds.length > 1) {
    assert.equal(new Set(points.map(point => point.properties.iconOffset[0])).size, routeIds.length);
  }
  for (const point of points) {
    const leading = features.find(feature => feature.geometry.type === "LineString" &&
      feature.properties.routeId === point.properties.routeId && feature.properties.journeyState === "drawing");
    assert.ok(leading, "Each marker has a leading active line");
    assert.deepEqual(leading.geometry.coordinates.at(-1), point.geometry.coordinates);
    assert.equal(leading.properties.offset, point.properties.iconOffset[0]);
  }
}

function lengthFor(features, routeId) {
  return features.filter(feature => feature.geometry.type === "LineString" && feature.properties.routeId === routeId)
    .reduce((sum, feature) => {
      const points = feature.geometry.coordinates;
      return sum + points.slice(1).reduce((length, next, index) =>
        length + Math.hypot(next[0] - points[index][0], next[1] - points[index][1]), 0);
    }, 0);
}

async function checkYearProgress(page, filters, controls, story) {
  await controls.getByLabel("السرعة").selectOption("2");
  await button(controls, resume).click();
  await controls.getByRole("slider").fill("99.9");
  await card(story, "event-battle-of-badr").waitFor();
  await page.waitForFunction(() => window.routeFrame.some(feature => feature.properties.journeyState === "completed"));
  await card(story, "event-battle-of-uhud").waitFor();
  await button(controls, finish).click();
  await filters.getByRole("combobox", { name: "عرض الخط الزمني", exact: true }).selectOption("year-snapshot");
  await setYear(filters, 2);
  await button(controls, play).click();
  await card(story, "event-battle-of-badr").waitFor();
  await page.waitForFunction(() => window.routeFrame.length === 0);
  await setYear(filters, 1);
  await button(controls, "إعادة عرض السنة").click();
  await controls.getByRole("slider").fill("99.9");
  await button(controls, resume).waitFor();
  assert.equal(await filters.getByLabel("السنة", { exact: true }).inputValue(), "1");
  if (!bundled) {
    await setYear(filters, 4);
    await button(controls, play).click();
    await story.getByText("لا توجد أحداث مؤرخة تطابق هذه السنة.").waitFor();
    await page.waitForFunction(() => document.querySelector(".map-timeline-year input").value === "5");
  }
}

async function checkFollow(page, controls, slider) {
  const viewport = page.locator(".map-viewport");
  await slider.fill("10");
  const before = await viewport.getAttribute("data-center");
  const follow = controls.getByRole("combobox", { name: "متابعة شخصية", exact: true });
  assert.equal(await follow.inputValue(), "");
  await follow.selectOption(prophetPerson);
  await button(controls, resume).click();
  await page.waitForFunction(center => document.querySelector(".map-viewport").dataset.center !== center, before);
  const zoom = page.locator(".maplibregl-ctrl-zoom-in");
  const beforeZoom = Number(await viewport.getAttribute("data-zoom"));
  await zoom.click();
  await button(controls, "استئناف متابعة الخريطة").waitFor();
  await page.waitForFunction(previous => Number(document.querySelector(".map-viewport").dataset.zoom) > previous, beforeZoom);
  await follow.selectOption("");
  await button(controls, pause).click();
}

async function publicPlayback(page) {
  await chooseDemo(page);
  const controls = controlsFor(page);
  const story = storyFor(page);
  const filters = page.locator(".map-region-filters");
  await filters.locator("summary").click();
  await setYear(filters, 1);
  await filters.locator("summary").click();
  const selector = controls.locator(".map-journey-people");
  await selector.locator("summary").click();
  for (const person of people.filter(person => ![prophetPerson, abuBakrPerson].includes(person.id))) {
    await selector.getByRole("checkbox", { name: person.name.ar, exact: true }).uncheck();
  }
  await selector.locator("summary").click();
  await controls.getByLabel("السرعة").selectOption("0.5");
  const start = button(controls, play);
  if (page.viewportSize().width < 500) await start.tap(); else await start.press("Enter");
  await markers(page, 2);
  await button(controls, pause).click();
  const slider = controls.getByRole("slider");
  await slider.fill("0");
  await page.waitForFunction(() => window.routeFrame.length === 2 &&
    window.routeFrame.every(feature => feature.geometry.type === "Point"));
  await slider.fill("9");
  await page.waitForFunction(() => window.routeFrame.filter(feature => feature.geometry.type === "LineString").length === 2);
  const early = await frame(page);
  assertAligned(early, [prophet, abuBakr]);
  await slider.fill("40");
  await page.waitForFunction(() => window.routeFrame.filter(feature => feature.geometry.type === "LineString").length === 4);
  const later = await frame(page);
  assertAligned(later, [prophet, abuBakr]);
  assert.ok(lengthFor(later, prophet) > lengthFor(early, prophet));
  await screenshot(page, "shared-playback-" + page.viewportSize().width);
  await slider.fill("9");
  await page.waitForFunction(() => window.routeFrame.filter(feature => feature.geometry.type === "LineString").length === 2);
  assert.deepEqual(await frame(page), early);
  assert.equal(await card(story, "event-hijrah-to-medina").count(), 1);
  await story.getByText(/مسار تصوري للتوضيح/).waitFor();

  await story.locator(".map-journey-visibility summary").click();
  const visible = story.getByRole("checkbox", { name: "هجرة النبي ﷺ", exact: true });
  await visible.uncheck();
  await markers(page, 1);
  assertAligned(await frame(page), [abuBakr]);
  await visible.check();
  await markers(page, 2);
  const personVisible = story.getByRole("checkbox", { name: new RegExp("عرض مسارات.*" + prophetName) });
  await personVisible.uncheck();
  await markers(page, 1);
  await personVisible.check();
  await markers(page, 2);
  await story.locator(".map-journey-visibility summary").click();
  await button(card(story, "event-hijrah-to-medina"), "تفاصيل الحدث ومصادره").click();
  const details = page.getByRole("region", { name: "الأحداث", exact: true });
  await details.getByText(/استشهادات الحدث وتاريخه/).waitFor();
  assert.equal(await button(controls, resume).isEnabled(), false);
  await button(details, "إغلاق الأحداث").click();
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "تفاصيل الحدث ومصادره");

  if (page.viewportSize().width === 1440) {
    await checkFollow(page, controls, slider);
    await button(controls, resume).click();
    await slider.scrollIntoViewIfNeeded();
    const box = await slider.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.locator('[data-journey-status="paused"]').waitFor();
    await page.mouse.move(box.x + box.width * 0.65, box.y + box.height / 2);
    await page.mouse.up();
    await page.locator('[data-journey-status="playing"]').waitFor();
    await button(controls, pause).click();
  }
  await filters.locator("summary").click();
  await checkYearProgress(page, filters, controls, story);
  if (!bundled) {
    await page.reload({ waitUntil: "domcontentloaded" });
    const demo = page.getByRole("checkbox", { name: demoLabel, exact: true });
    await demo.waitFor();
    assert.equal(await demo.isChecked(), false);
  }
}

async function reducedPlayback(page) {
  await chooseDemo(page);
  const filters = page.locator(".map-region-filters");
  await filters.locator("summary").click();
  await setYear(filters, 1);
  const controls = controlsFor(page);
  const story = storyFor(page);
  await controls.getByLabel("السرعة").selectOption("0.5");
  await button(controls, play).click();
  await card(story, "event-hijrah-to-medina").waitFor();
  await page.waitForFunction(() => window.routeFrame.filter(feature => feature.geometry.type === "LineString").length === 5);
  await markers(page, 0);
  assert.equal(await controls.getByRole("slider").count(), 0);
  assert.equal(await controls.getByRole("combobox", { name: "متابعة شخصية", exact: true }).count(), 0);
  await button(controls, "الخطوة التالية").press("Enter");
  const stop = story.locator("[data-journey-stop]");
  await stop.waitFor();
  await stop.getByText("مصادر المحطة", { exact: true }).click();
  assert.ok(await stop.locator("details[open]").isVisible());
  await screenshot(page, "reduced-" + page.viewportSize().width);
  await button(controls, finish).click();
  const calendar = filters.getByRole("combobox", { name: "التقويم", exact: true });
  await calendar.selectOption("gregorian");
  await button(controls, play).click();
  await calendar.selectOption("hijri");
  assert.equal(await filters.getByLabel("السنة", { exact: true }).inputValue(), "1");
}

async function adminPreview(page) {
  const records = await openAdminScope(page, "routes", { actions: bundled });
  const temporary = page.getByRole("checkbox", { name: previewLabel, exact: true });
  if (bundled) {
    await button(records, "أدوات المسارات").click();
    await controlsFor(page).waitFor();
    assert.equal(await temporary.count(), 0);
    return;
  }
  await records.getByText("هجرة النبي ﷺ", { exact: true }).click();
  const animation = page.getByRole("checkbox", { name: "السماح بتشغيل المسار في الخط الزمني" });
  assert.equal(await animation.isChecked(), false);
  assert.equal(await temporary.isChecked(), false);
  await temporary.check();
  const filters = page.locator(".admin-journey-filters");
  await filters.locator("summary").click();
  await setYear(filters, 1);
  for (const [index, view] of ["معاينة العمل", "المسودة المحفوظة", "معاينة المنشور"].entries()) {
    await button(page, view).click();
    assert.equal(await temporary.isChecked(), true);
    assert.equal(await animation.isChecked(), false);
    const controls = controlsFor(page);
    await controls.getByLabel("السرعة").selectOption("0.5");
    await button(controls, play).click();
    await markers(page, 2);
    await button(controls, pause).click();
    await controls.getByRole("slider").fill("40");
    await page.waitForFunction(() => window.routeFrame.filter(feature => feature.geometry.type === "LineString").length === 4);
    assertAligned(await frame(page), [prophet, abuBakr]);
    await screenshot(page, "admin-snapshot-" + index);
  }
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator("[data-raster-status=ready]").waitFor();
  await openAdminScope(page, "routes", { actions: true });
  await button(records, "أدوات المسارات").click();
  await temporary.waitFor();
  assert.equal(await temporary.isChecked(), false);
}

try {
  for (const width of [1440, 390, 320]) {
    await open(width, "no-preference", "/", publicPlayback);
    await open(width, "reduce", "/", reducedPlayback);
    console.log(`${bundled ? "Bundled playback" : "Local demo"} passed at ${width}px with and without reduced motion`);
  }
  await open(1440, "no-preference", "/admin", adminPreview);
  console.log(bundled ? "Production admin override is absent" : "Temporary admin playback passed in all three snapshots and reset on reload");
  console.log(`Screenshots: ${evidence}`);
} finally {
  await browser.close();
}
