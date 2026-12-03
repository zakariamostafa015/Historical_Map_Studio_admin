import assert from "node:assert/strict";
import { openEditorSection, approveInAdmin } from "./editorial-qa.mjs";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/browser/node_modules/playwright"));
const [local = "http://127.0.0.1:3395", production = "http://127.0.0.1:3396", output = ".tools/phase-05-browser"] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const problems = [];
const tileRequests = [];
const tile = await readFile("public/maps/tiles/natural-earth-ii/6/38/28.webp");
const button = (page, name) => page.getByRole("button", { name, exact: true });
const inspector = page => page.locator("#admin-inspector");
const viewport = page => page.locator(".map-viewport");
const canvas = page => page.locator(".maplibregl-canvas");
const ready = page => page.locator('[data-raster-status="ready"]').waitFor();
const camera = page => viewport(page).evaluate(element => [element.dataset.center, element.dataset.zoom, element.dataset.bearing]);
const shown = (page, index) => page.locator(`.map-label-preview [data-sample="${index}"]`);

async function openStyles(page) {
  await button(page, "الخريطة").click();
  await button(page, "الأنماط").click();
  await button(inspector(page), "مظهر الخريطة").waitFor();
}

async function snapshot(page, kind) {
  const response = await page.request.get(`${local}/api/studio-data?snapshot=${kind}`);
  assert.ok(response.ok());
  return response.json();
}

function monitor(page) {
  page.setDefaultTimeout(30_000);
  page.on("pageerror", error => problems.push(error.message));
  page.on("console", message => {
    if (["error", "warning"].includes(message.type()) && !(/\/api\/studio-data$/.test(message.location().url) &&
        /status of 503\b/.test(message.text()))) problems.push(`${message.location().url} ${message.text()}`);
  });
  page.on("request", request => {
    if (/\/maps\/tiles\/|tile\.openstreetmap\.org/.test(request.url())) tileRequests.push(request.url());
  });
  return page.route("https://tile.openstreetmap.org/**", route => route.fulfill({ body: tile, contentType: "image/webp" }));
}

async function pixels(page) {
  return canvas(page).screenshot({ animations: "disabled" });
}

async function verifyChangedPixels(page, original) {
  for (let attempt = 0; attempt < 6; attempt++) {
    if (!(await pixels(page)).equals(original)) return;
  }
  assert.fail("The map pixels did not change.");
}

async function localWorkflow() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "ar", reducedMotion: "reduce" });
  await monitor(page);
  try {
    const initial = await snapshot(page, "published");
    await page.goto(local);
    await ready(page);
    await button(page, "إعدادات الخريطة").click();
    const publicBefore = await pixels(page);
    await button(page, "الخريطة المرجعية").click();
    await ready(page);
    const publicReferenceBefore = await pixels(page);

    await page.goto(`${local}/admin`);
    await ready(page);
    await page.waitForFunction(() => document.title.startsWith("مساحة الإدارة"));
    await button(page, "تحديد المركز ونسخه").click();
    await openStyles(page);
    const initialCamera = await camera(page);
    const original = await pixels(page);
    await inspector(page).getByLabel("إعداد جاهز").selectOption("muted");
    await button(inspector(page), "إنشاء نمط").click();
    await openEditorSection(inspector(page), "ألوان التضاريس والتلوين");
    assert.equal(await inspector(page).getByRole("slider", { name: "التشبّع" }).inputValue(), "-0.3");
    await verifyChangedPixels(page, original);
    const tinted = await pixels(page);
    const requestCount = tileRequests.length;
    await openEditorSection(inspector(page), "ألوان التضاريس والتلوين");
    await inspector(page).getByRole("checkbox", { name: "تلوين الخريطة" }).check();
    await verifyChangedPixels(page, tinted);
    await button(page, "المظهر المنشور").click();
    assert.ok((await pixels(page)).equals(original));
    await button(page, "مظهر العمل").click();
    assert.deepEqual(await camera(page), initialCamera);
    assert.equal(await page.locator(".selected-point").count(), 1);
    assert.equal(tileRequests.length, requestCount);
    await page.screenshot({ path: join(output, "desktop-raster.png") });

    const originalStyle = await inspector(page).getByLabel("الأنماط المتاحة").inputValue();
    await button(inspector(page), "تكرار النمط").click();
    const duplicate = await inspector(page).getByLabel("الأنماط المتاحة").inputValue();
    assert.notEqual(originalStyle, duplicate);
    assert.equal(await inspector(page).getByRole("slider", { name: "التشبّع" }).inputValue(), "-0.3");
    await button(inspector(page), "إعادة ضبط مظهر الخريطة").click();
    assert.equal(await inspector(page).getByRole("slider", { name: "التشبّع" }).inputValue(), "0");
    await inspector(page).getByLabel("الأنماط المتاحة").selectOption(originalStyle);
    await button(inspector(page), "تعيين كنمط افتراضي").click();

    await inspector(page).getByLabel("خريطة الأساس").selectOption("reference");
    await ready(page);
    const referenceBefore = await pixels(page);
    await inspector(page).getByLabel("إعداد جاهز").selectOption("contrast");
    await button(inspector(page), "إنشاء نمط").click();
    await verifyChangedPixels(page, referenceBefore);
    await page.getByRole("link", { name: "© OpenStreetMap contributors" }).waitFor();
    await button(inspector(page), "تعيين كنمط افتراضي").click();
    await button(page, "الخريطة التاريخية").click();
    await ready(page);
    await button(inspector(page), "أنماط التسميات").click();
    await button(inspector(page), "إنشاء نمط").click();
    await openEditorSection(inspector(page), "خط التسميات وظهورها");
    await inspector(page).getByLabel("لغة التسميات").selectOption("en");
    await button(page, "معاينة التسميات عند التكبير 6").click();
    await shown(page, 0).waitFor({ state: "visible" });
    assert.equal(await shown(page, 0).textContent(), "Mecca");
    assert.equal(await shown(page, 1).isVisible(), false);
    await inspector(page).getByLabel("الأولوية").fill("-10");
    await shown(page, 1).waitFor({ state: "visible" });
    assert.equal(await shown(page, 0).isVisible(), false);
    await inspector(page).getByLabel("الحد الأدنى للتكبير").fill("7");
    await shown(page, 1).waitFor({ state: "hidden" });
    await button(page, "معاينة التسميات عند التكبير 9").press("Enter");
    await shown(page, 1).waitFor({ state: "visible" });
    await button(page, "معاينة التسميات عند التكبير 4").click();
    await shown(page, 1).waitFor({ state: "hidden" });
    await inspector(page).getByLabel("الحد الأدنى للتكبير").fill("2");
    await inspector(page).getByLabel("لغة التسميات").selectOption("ar");
    await button(page, "معاينة التسميات عند التكبير 6").click();
    await shown(page, 1).waitFor({ state: "visible" });
    assert.equal(await shown(page, 1).textContent(), "جبل ثور");
    await ready(page);
    await page.screenshot({ path: join(output, "desktop-labels.png") });
    await button(page, "تحديد المركز ونسخه").click();
    assert.equal(await page.locator(".selected-point").count(), 1);
    const collision = await viewport(page).evaluate(element => {
      const obstacles = Array.from(element.querySelectorAll(".selected-point, .maplibregl-ctrl-group, .map-credit"));
      return Array.from(element.querySelectorAll(".map-label-preview span")).filter(label => getComputedStyle(label).visibility === "visible")
        .some(label => obstacles.some(obstacle => {
          const a = label.getBoundingClientRect();
          const b = obstacle.getBoundingClientRect();
          return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
        }));
    });
    assert.equal(collision, false);
    await button(inspector(page), "تعيين كنمط افتراضي").click();

    await page.route("**/api/studio-data", route => route.fulfill({ status: 503, json: { code: "test_failure" } }), { times: 1 });
    await button(inspector(page), "حفظ المسودة").click();
    await page.getByRole("alert").getByText(/تعذّرت العملية/).waitFor();
    assert.equal((await snapshot(page, "draft")).workspaceRevision, initial.workspaceRevision);
    await button(inspector(page), "حفظ المسودة").click();
    await page.getByText("حُفظت المسودة محليًا.", { exact: true }).waitFor();
    assert.deepEqual((await snapshot(page, "published")).dataset, initial.dataset);
    await page.reload();
    await ready(page);
    await openStyles(page);
    assert.equal(await inspector(page).getByLabel("الأنماط المتاحة").inputValue(), originalStyle);
    await openEditorSection(inspector(page), "ألوان التضاريس والتلوين");
    assert.ok(await inspector(page).getByRole("checkbox", { name: "تلوين الخريطة" }).isChecked());
    await button(inspector(page), "مراجعة التغييرات").click();
    page.once("dialog", dialog => dialog.accept());
    await approveInAdmin(page);
    await button(inspector(page), "نشر المسودة").click();
    await page.getByText("نُشرت المسودة محليًا.", { exact: true }).waitFor();
    const published = await snapshot(page, "published");
    assert.ok(published.revision > initial.revision);
    for (const [collection, records] of Object.entries(initial.dataset.collections)) {
      if (!["map-styles", "label-styles", "settings"].includes(collection)) {
        assert.deepEqual(published.dataset.collections[collection], records);
      }
    }
    await page.goto(local);
    await ready(page);
    await button(page, "إعدادات الخريطة").click();
    await verifyChangedPixels(page, publicBefore);
    assert.equal(await page.locator(".map-label-preview [data-sample]").count(), 0);
    await button(page, "الخريطة المرجعية").click();
    await ready(page);
    await verifyChangedPixels(page, publicReferenceBefore);
    console.log("Desktop: live raster and tint, typography, priority and zoom, failed save, reload and local publication passed.");
  } finally {
    await page.close();
  }
}

async function mobileProposal(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true,
    locale: "ar", reducedMotion: "reduce", acceptDownloads: true });
  await monitor(page);
  const writes = [];
  page.on("request", request => {
    if (request.method() !== "GET" && request.url().includes("/api/studio-data")) writes.push(request.url());
  });
  try {
    await page.goto(`${production}/admin`);
    await ready(page);
    await openStyles(page);
    await button(inspector(page), "أنماط التسميات").tap();
    await button(inspector(page), "إنشاء نمط").tap();
    await openEditorSection(inspector(page), "خط التسميات وظهورها");
    const size = inspector(page).getByRole("slider", { name: "حجم التسميات" });
    const initial = await size.inputValue();
    await size.press("ArrowRight");
    assert.notEqual(await size.inputValue(), initial);
    assert.equal(await page.locator(".admin-map").isVisible(), false);
    await page.screenshot({ path: join(output, `mobile-editor-${width}.png`) });
    await button(inspector(page), "عرض المعاينة على الخريطة").tap();
    await button(page, "العودة إلى الأنماط").waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "العودة إلى الأنماط");
    await button(page, "معاينة التسميات عند التكبير 6").tap();
    await shown(page, 0).waitFor({ state: "visible" });
    await ready(page);
    assert.equal(await canvas(page).count(), 1);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    const credit = page.getByRole("link", { name: "Made with Natural Earth" });
    assert.ok(await credit.evaluate(element => element.getBoundingClientRect().bottom <= innerHeight));
    await page.screenshot({ path: join(output, `mobile-map-${width}.png`) });
    await button(page, "العودة إلى الأنماط").press("Enter");
    await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "عرض المعاينة على الخريطة");
    assert.ok(await button(inspector(page), "حفظ المسودة").isDisabled());
    const download = async () => {
      const [file] = await Promise.all([page.waitForEvent("download"), button(inspector(page), "تنزيل JSON").tap()]);
      return readFile(await file.path(), "utf8");
    };
    const first = await download();
    assert.equal(await download(), first);
    assert.equal(JSON.parse(first).collections["label-styles"][0].size, Number(await size.inputValue()));
    await page.keyboard.press("Escape");
    await inspector(page).waitFor({ state: "hidden" });
    assert.deepEqual(writes, []);
    console.log(`Production ${width} × ${height}: preview focus, same map, keyboard controls and repeatable download passed.`);
  } finally {
    await page.close();
  }
}

try {
  await mkdir(output, { recursive: true });
  if (!process.argv.includes("--production-only")) await localWorkflow();
  await mobileProposal(390, 844);
  await mobileProposal(320, 640);
  assert.deepEqual(problems, []);
} finally {
  await browser.close();
}
