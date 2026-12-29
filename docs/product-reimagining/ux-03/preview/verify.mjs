import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [origin, output] = process.argv.slice(2);
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
assert.ok(output, "Choose a local evidence folder.");
const { chromium } = createRequire(import.meta.url)(resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const sizes = [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]];
const report = { browser: browser.version(), node: process.version, screens: [], scenarios: [], failures: [], unexpectedRequests: [] };
await mkdir(output, { recursive: true });

const action = (page, key, value) => page.locator(value === undefined
  ? `[data-action="${key}"]` : `[data-action="${key}"][data-value="${value}"]`).first();
const editorial = (page, key, value) => page.locator(value === undefined
  ? `[data-studio="${key}"]` : `[data-studio="${key}"][data-value="${value}"]`).first();
const heading = (page, title) => page.getByRole("heading", { name: title, exact: true }).first().waitFor();
const shot = async (page, name) => {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => new Promise(requestAnimationFrame));
  await page.screenshot({ path: resolve(output, name + ".png"), animations: "disabled" });
};

async function layout(page, size, surface) {
  const result = await page.evaluate(() => {
    const { width, height } = document.querySelector(".atlas-map canvas")?.getBoundingClientRect() ?? {};
    return { rtl: document.dir === "rtl", overflow: document.documentElement.scrollWidth - innerWidth,
      canvas: width && height ? [Math.round(width), Math.round(height)] : null, terrain: document.body.dataset.terrain ?? null,
      markerProjectionDeltaPx: Number(document.querySelector(".atlas-map")?.dataset.alignment ?? 0) };
  });
  assert.equal(result.rtl, true);
  assert.equal(result.overflow, 0);
  if (surface === "home") {
    assert.ok(result.canvas?.[1] / Number(size.split("x")[1]) > .8);
    assert.ok(result.markerProjectionDeltaPx < 1.5);
  }
  report.screens.push({ size, surface, ...result });
}

for (const [width, height] of sizes) {
  const size = width + "x" + height;
  const touch = width <= 768;
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: width <= 430,
    locale: "ar", reducedMotion: touch ? "reduce" : "no-preference", serviceWorkers: "block" });
  await context.route("**/*", route => {
    const req = route.request();
    if (new URL(req.url()).origin !== origin || req.method() !== "GET") {
      report.unexpectedRequests.push({ url: req.url(), method: req.method() });
      return route.abort();
    }
    return route.continue();
  });
  const page = await context.newPage();
  page.on("pageerror", error => report.failures.push({ size, error: error.message }));
  const open = async path => { assert.ok((await page.goto(origin + path))?.ok()); };
  const activate = async locator => touch ? locator.tap() : locator.click();
  try {
    await open("/");
    await heading(page, "اكتشف التاريخ الإسلامي");
    await page.locator('body[data-terrain="ready"]').waitFor({ timeout: 12_000 });
    await layout(page, size, "home");
    await shot(page, "proposed-home-" + size);
    await activate(page.getByRole("button", { name: "ابدأ المسار", exact: true }));
    await heading(page, "بدء الوحي في حراء");
    await page.waitForFunction(() => JSON.parse(document.querySelector("#atlas-map").dataset.camera).zoom > 5.5);
    const pathCamera = JSON.parse(await page.locator("#atlas-map").getAttribute("data-camera"));
    await shot(page, "proposed-path-" + size);
    await activate(action(page, "remember"));
    await page.getByRole("button", { name: "حُفظ التقدّم" }).waitFor();
    await activate(page.getByRole("button", { name: "افتح السجل", exact: true }));
    await heading(page, "بدء الوحي في حراء");
    await activate(action(page, "evidence", "hira"));
    await heading(page, "بدء الوحي في حراء");
    assert.match(await page.locator(".source").first().innerText(), /كتاب بدء الوحي/);
    if (width === 390 || width === 1440) await shot(page, "proposed-evidence-" + size);
    await page.goBack();
    await page.goBack();
    await page.locator(".progress-steps").waitFor();
    assert.equal(await page.locator(".step-dot[aria-current]").innerText(), "١");
    assert.equal(await page.evaluate(() => document.activeElement.dataset.focus), "story-record");
    await page.waitForFunction(saved => {
      const current = JSON.parse(document.querySelector("#atlas-map").dataset.camera);
      return Math.abs(current.zoom - saved.zoom) < 1e-6
        && current.center.every((coordinate, index) => Math.abs(coordinate - saved.center[index]) < 1e-6);
    }, pathCamera);
    await activate(page.getByRole("button", { name: "الخطوة التالية", exact: true }));
    await heading(page, "خديجة بنت خويلد");
    await activate(page.getByRole("button", { name: "الخطوة التالية", exact: true }));
    await heading(page, "غار ثور");
    await activate(page.getByRole("button", { name: "الخطوة التالية", exact: true }));
    await heading(page, "الهجرة إلى المدينة");
    await activate(page.getByRole("button", { name: "محطات الرحلة", exact: true }).last());
    await heading(page, "غار ثور");
    await activate(action(page, "stop", "1"));
    await heading(page, "المدينة المنورة");
    assert.match(await page.locator(".inline-note").innerText(), /المسار بين المحطات غير مرسوم/);
    if (width === 390 || width === 1440) await shot(page, "proposed-journey-" + size);
    await open("/");
    await heading(page, "اكتشف التاريخ الإسلامي");
    const resume = page.getByRole("button", { name: "تابع الاستكشاف", exact: true });
    assert.ok(await resume.isVisible());
    if (width === 390 || width === 1440) await shot(page, "proposed-resume-" + size);
    await activate(resume);
    await heading(page, "الهجرة إلى المدينة");
    await open("/?case=stale");
    await activate(resume);
    await heading(page, "هذه الوجهة غير متاحة");
    if (width === 390 || width === 1440) await shot(page, "proposed-expired-" + size);
    await open("/");
    const query = page.getByRole("searchbox");
    await query.fill("ابو بَكر");
    await page.locator("#type-filter").selectOption("person");
    assert.equal(await page.locator("#search-results .record-row").count(), 1);
    if (touch) await activate(action(page, "record", "abu-bakr-person"));
    else { await query.focus(); await query.press("ArrowDown"); await query.press("Enter"); }
    await heading(page, "أبو بكر الصديق");
    await page.goBack();
    assert.equal(await query.inputValue(), "ابو بَكر");
    assert.equal(await page.locator("#type-filter").inputValue(), "person");
    if (width === 390 || width === 1440) await shot(page, "proposed-search-" + size);
    await query.fill("");
    await page.locator("#type-filter").selectOption("");
    for (const [period, anchor] of [["meccan", "hira"], ["medinan", "hijra"], ["abu-bakr", "saqifa"], ["umar", "sargh"], ["uthman", "mushaf"], ["ali", "kufa"]]) {
      await page.locator("#period-filter").selectOption(period);
      assert.ok(await action(page, "record", anchor).isVisible(), "Expected searchable " + anchor);
    }
    if (width === 390 || width === 1440) await shot(page, "proposed-era-filter-" + size);
    await query.fill("لا نتيجة مطابقة ٩٩");
    await page.getByText("لا توجد نتائج مطابقة.", { exact: false }).waitFor();
    await page.goto("about:blank");
    await open("/#event=mushaf&citation=0");
    await heading(page, "نسخ المصاحف في عهد عثمان");
    assert.match(await page.locator(".source").innerText(), /4987/);
    await open("/studio");
    await heading(page, "تهيئة الرئيسية");
    await layout(page, size, "studio");
    if (width > 760) await page.frameLocator("#frame").locator('body[data-terrain="ready"]').waitFor();
    await shot(page, "proposed-studio-" + size);
    await activate(editorial(page, "show-blockers"));
    assert.equal(await page.evaluate(() => document.activeElement.id), "eligibility-title");
    await activate(editorial(page, "resolve", "media"));
    assert.equal(await page.locator("#curation-visual").inputValue(), "symbol");
    await page.locator("#curation-featured").selectOption("mushaf");
    await page.locator("#curation-title").fill("من حراء إلى المدينة: خبر الوحي والهجرة وشواهد الأماكن والأشخاص المرتبطين بها");
    await activate(editorial(page, "move-down", "hira"));
    assert.match(await page.locator(".studio-order li").first().innerText(), /خديجة/);
    await page.locator("#blocker-select").selectOption("stale");
    await activate(editorial(page, "save"));
    assert.match(await page.locator("#studio-status").innerText(), /لم تُحفظ/);
    if (width === 390 || width === 1440) {
      await page.locator(".eligibility").scrollIntoViewIfNeeded();
      await shot(page, "proposed-studio-blocker-" + size);
    }
    await activate(editorial(page, "resolve", "stale"));
    assert.match(await page.locator("#curation-title").inputValue(), /شواهد الأماكن/);
    for (const code of ["target", "citation", "dependency"]) {
      await page.locator("#blocker-select").selectOption(code);
      await editorial(page, "resolve", code).waitFor();
      await activate(editorial(page, "review"));
      assert.match(await page.locator("#studio-status").innerText(), /عالج الموانع/);
      await activate(editorial(page, "resolve", code));
    }
    await activate(editorial(page, "save"));
    await activate(editorial(page, "review"));
    assert.match(await page.locator("#studio-status").innerText(), /أُعدّت نسخة المراجعة/);
    if (width <= 760) await activate(editorial(page, "tab", "preview"));
    await page.locator("#preview-scope").selectOption("review");
    const preview = page.frameLocator("#frame");
    await preview.getByRole("heading", { name: /شواهد الأماكن/ }).waitFor();
    await preview.getByRole("button", { name: /نسخ المصاحف في عهد عثمان/ }).waitFor();
    await preview.locator('body[data-terrain="ready"]').waitFor();
    if (width === 390 || width === 1440) {
      await page.evaluate(() => scrollTo(0, 0));
      await shot(page, "proposed-studio-preview-" + size);
    }
    await page.locator("#preview-size").selectOption("desktop");
    assert.equal(await page.locator("#frame").evaluate(frame => frame.contentWindow.innerWidth), 1440);
    if (width === 1440) {
      await preview.locator('body[data-terrain="ready"]').waitFor();
      await shot(page, "proposed-studio-wide-preview-" + size);
    }
    await page.locator("#preview-scope").selectOption("published");
    await preview.getByRole("button", { name: "افتح الاكتشاف" }).waitFor();
    assert.equal(await preview.getByRole("heading", { name: /شواهد الأماكن/ }).count(), 0);
    if (width === 390 || width === 1440) {
      for (const [scenario, message] of [["waiting", "جارٍ تحميل فهرس السجلات"], ["offline", "فهرس البحث غير متاح دون اتصال"], ["error", "تعذّر تحميل الفهرس"]]) {
        await open("/?case=" + scenario);
        await page.getByText(message, { exact: false }).waitFor();
        await shot(page, "proposed-search-" + scenario + "-" + size);
      }
    }
    report.scenarios.push({ size, input: touch ? "touch emulation" : "keyboard and pointer",
      outcomes: ["story/evidence return and focus", "named journey stops", "opt-in resume and stale fallback",
        "Arabic alias and six period filters", "direct citation", "Studio reorder and blockers",
        "private review and separate published comparison"] });
  } catch (error) {
    report.failures.push({ size, error: error.message });
    await shot(page, "failed-" + size);
  } finally {
    await context.close();
  }
}

const response = await browser.newContext();
assert.equal((await response.request.get(origin + "/api/studio-data?snapshot=draft")).status(), 404);
assert.equal((await response.request.post(origin + "/api/studio-data", { data: { operation: "publish" } })).status(), 403);
await response.close();
await browser.close();
await writeFile(resolve(output, "prototype.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
assert.equal(report.failures.length, 0);
assert.equal(report.unexpectedRequests.length, 0);
