import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const origin = process.argv[2] ?? "http://127.0.0.1:3000";
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
const bundled = process.argv[3] === "--seed";
const evidence = join(process.env.STUDIO_JOURNEY_EVIDENCE ?? tmpdir(), "studio-phase-11", bundled ? "seed" : "atlas");
await mkdir(evidence, { recursive: true });
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const response = await fetch(origin + "/api/studio-data?snapshot=published");
assert.ok(response.ok);
const snapshot = await response.json();
const { events, routes } = snapshot.dataset.collections;
const prophet = routes.find(route => route.id === "journey-prophet-hijrah");
assert.ok(prophet);
assert.equal(prophet.allowAnimation, bundled);
if (bundled) {
  assert.equal(snapshot.revision, 0);
  assert.equal((await fetch(origin + "/api/studio-data?snapshot=draft")).status, 403);
} else assert.equal(snapshot.revision, 54);

const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const play = "تشغيل الرحلات";
const pause = "إيقاف مؤقت";
const resume = "استئناف";
const finish = "إنهاء العرض";
const replay = "إعادة عرض السنة";
const filterTitle = "السنة";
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

function publicControls(page) {
  const filters = page.locator(".map-region-filters");
  const controls = page.getByRole("region", { name: play });
  const story = page.getByRole("region", { name: "قصة الرحلات" });
  const year = filters.getByLabel(filterTitle, { exact: true });
  const card = id => story.locator(`[data-journey-event="${id}"]`);
  const marker = routeId => page.locator(`[data-journey-route="${routeId}"]`);
  const routeCount = count => page.locator(`.map-viewport[data-route-count="${count}"]`).waitFor();
  const setYear = async value => { await year.fill(String(value)); await year.press("Enter"); };
  return { filters, controls, story, card, marker, routeCount, setYear };
}

async function seedPlayback(page) {
  const { filters, controls, story, card, marker, setYear, routeCount } = publicControls(page);
  await controls.getByLabel("السرعة").selectOption("0.5");
  await button(controls, play).press("Enter");
  const other = "journey-abu-bakr-hijrah";
  await Promise.all([marker(prophet.id).waitFor(), marker(other).waitFor()]);
  await page.waitForFunction(() => Number(document.querySelector(".map-viewport")?.dataset.zoom) > 5);
  assert.notEqual(await marker(prophet.id).getAttribute("style"), await marker(other).getAttribute("style"));
  const hijrah = card("event-hijrah-to-medina");
  await hijrah.waitFor();
  assert.equal(await hijrah.count(), 1);
  await story.getByText(/مسار تصوري للتوضيح/).waitFor();
  await button(controls, pause).click();
  await controls.getByRole("slider").fill("35");
  await screenshot(page, "hijrah-" + page.viewportSize().width);
  await story.locator("summary").click();
  const visible = story.getByRole("checkbox", { name: prophet.title.ar });
  await visible.uncheck();
  await marker(prophet.id).waitFor({ state: "detached" });
  await marker(other).waitFor();
  await visible.check();
  await marker(prophet.id).waitFor();
  await button(hijrah, "تفاصيل الحدث ومصادره").click();
  const details = page.getByRole("region", { name: "الأحداث", exact: true });
  const title = events.find(event => event.id === "event-hijrah-to-medina").title.ar;
  await details.getByRole("heading", { name: title, exact: true }).waitFor();
  await details.getByText(/استشهادات الحدث وتاريخه/).waitFor();
  assert.equal(await controls.getAttribute("data-journey-status"), "paused");
  assert.equal(await button(controls, resume).isEnabled(), false);
  await button(details, "إغلاق الأحداث").click();
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "تفاصيل الحدث ومصادره");
  await controls.getByLabel("السرعة").selectOption("2");
  await button(controls, resume).click();
  await controls.getByRole("slider").fill("99");
  await card("event-battle-of-badr").waitFor();
  await routeCount(2);
  await card("event-battle-of-uhud").waitFor();
  await routeCount(2);
  await controls.getByText("انتهى العرض عند آخر سنة.").waitFor();

  await filters.locator("summary").click();
  await setYear(2);
  await filters.getByLabel("عرض الخط الزمني").selectOption("year-snapshot");
  await routeCount(0);
  await button(controls, play).click();
  await card("event-battle-of-badr").waitFor();
  await routeCount(0);
  await setYear(1);
  await button(controls, replay).click();
  await controls.getByRole("slider").fill("99");
  await button(controls, resume).waitFor();
  await hijrah.waitFor();
  assert.equal(await filters.getByLabel(filterTitle, { exact: true }).inputValue(), "1");
}

async function reducedPlayback(page) {
  const { filters, controls, story, card, routeCount } = publicControls(page);
  await controls.getByLabel("السرعة").selectOption("0.5");
  const playButton = button(controls, play);
  if (page.viewportSize().width < 500) await playButton.tap();
  else await playButton.press("Enter");
  await card("event-hijrah-to-medina").waitFor();
  await routeCount(2);
  assert.equal(await page.locator(".map-journey-marker").count(), 0);
  await button(controls, "الخطوة التالية").press("Enter");
  await button(controls, resume).waitFor();
  await story.getByRole("status").getByText(/محطة موثّقة/).first().waitFor();
  assert.equal(await controls.getByRole("slider").count(), 0);
  assert.equal(await page.locator(".map-journey-marker").count(), 0);
  await screenshot(page, "reduced-" + page.viewportSize().width);
  await button(controls, finish).click();
  await filters.locator("summary").click();
  const calendar = filters.getByRole("combobox", { name: "التقويم", exact: true });
  await calendar.selectOption("gregorian");
  assert.equal(await filters.getByLabel(filterTitle, { exact: true }).inputValue(), "622");
  await button(controls, play).click();
  await calendar.selectOption("hijri");
  assert.equal(await filters.getByLabel(filterTitle, { exact: true }).inputValue(), "1");
}

async function atlasPlayback(page) {
  const { filters, controls, story, card, setYear, routeCount } = publicControls(page);
  await filters.locator("summary").click();
  await setYear(1);
  await controls.getByLabel("السرعة").selectOption("2");
  await button(controls, play).click();
  await card("event-hijrah-to-medina").waitFor();
  await routeCount(2);
  assert.equal(await page.locator(".map-journey-marker").count(), 0);
  await setYear(4);
  await filters.getByLabel("عرض الخط الزمني").selectOption("year-snapshot");
  await button(controls, play).click();
  await story.getByText("لا توجد أحداث مؤرخة تطابق هذه السنة.").waitFor();
  await filters.getByLabel(filterTitle, { exact: true }).waitFor();
  await page.waitForFunction(() => Array.from(document.querySelectorAll(".map-timeline-year input")).some(input => input.value === "5"));
  await routeCount(0);
  await button(controls, pause).click();
  await screenshot(page, "empty-year-" + page.viewportSize().width);
}

async function adminPreview(page) {
  const records = page.locator("#admin-browser");
  if (!(await records.isVisible())) await button(page, "السجلات").click();
  await button(records, "المسارات").click();
  await records.getByRole("button", { name: prophet.title.ar }).click();
  const animation = page.getByRole("checkbox", { name: "السماح بتشغيل المسار في الخط الزمني" });
  assert.equal(await animation.isChecked(), false);
  await animation.check();
  const filters = page.locator(".admin-journey-filters");
  await filters.locator("summary").click();
  await filters.getByLabel(filterTitle, { exact: true }).fill("1");
  await button(filters, "تطبيق السنة").click();
  const controls = page.getByRole("region", { name: play });
  await controls.getByLabel("السرعة").selectOption("0.5");
  await button(controls, play).click();
  await page.locator(`[data-journey-route="${prophet.id}"]`).waitFor();
  await button(controls, pause).click();
  await screenshot(page, "admin-working");
  for (const view of ["المسودة المحفوظة", "معاينة المنشور"]) {
    await button(page, view).click();
    await button(controls, play).click();
    await page.locator('[data-journey-event="event-hijrah-to-medina"]').waitFor();
    assert.equal(await page.locator(".map-journey-marker").count(), 0);
  }
}

try {
  for (const width of [1440, 390, 320]) {
    if (bundled) {
      await open(width, "no-preference", "/", seedPlayback);
      await open(width, "reduce", "/", reducedPlayback);
    } else await open(width, "no-preference", "/", atlasPlayback);
    console.log(`${bundled ? "Bundled playback" : "Local atlas"} passed at ${width}px`);
  }
  if (!bundled) {
    await open(1440, "no-preference", "/admin", adminPreview);
    console.log("Working, saved and published admin previews passed");
  }
  console.log(`Screenshots: ${evidence}`);
} finally {
  await browser.close();
}
