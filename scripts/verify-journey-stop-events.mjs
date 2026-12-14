import assert from "node:assert/strict";
import { mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { approveInAdmin, openAdminScope, openEditorSection } from "./editorial-qa.mjs";

const [mode, target, output] = process.argv.slice(2);
const require = createRequire(import.meta.url);
const routeId = "qa-route-narrator";
const eventId = "qa-valley-founding-record";
const citationId = "int-07-valley-stop-event";
const locator = "INT-07 fictional journey stop, section 7";
const collection = "route-stop-event-links";
const stopKey = `${routeId}-gap/qa-valley-unlocated/end/`;
const button = (scope, name) => scope.getByRole("button", { name, exact: typeof name === "string" });
const card = scope => scope.locator(`[data-journey-stop-event="${eventId}"]:visible`);
const story = page => page.locator(".map-journey-story:visible");
const widths = [[1440, 900], [768, 1024], [390, 844], [320, 640]];

async function prepare(directory) {
  const root = await realpath(directory);
  assert.match(relative(await realpath(tmpdir()), root), /^studio-int07-[a-f0-9]+$/u);
  await assert.rejects(stat(join(root, ".studio-data")), { code: "ENOENT" });
  const { makeValleyRoutes, routeMetadata } = require("../.tools/tests/tests/fixtures/route-scenarios.js");
  const { validateDataset } = require("../.tools/tests/src/domain/data-validation.js");
  const fixture = makeValleyRoutes(true);
  const rows = fixture.collections;
  for (const route of rows.routes) route.allowAnimation = [routeId, "qa-route-scribe"].includes(route.id);
  rows.citations.push({ ...routeMetadata(citationId), sourceId: rows.sources[0].id,
    locator: { kind: "section", value: locator }, claim: { ar: "وُثّق سجل التأسيس عند المحطة الخيالية بعد الفجوة." } });
  const merged = {};
  for (const [name, records] of Object.entries(rows)) {
    const path = join(root, "data", `${name}.json`);
    const base = JSON.parse(await readFile(path, "utf8"));
    const ids = new Set(base.map(row => row.id));
    assert.ok(records.every(row => !ids.has(row.id) || name === "settings"));
    merged[name] = name === "settings" ? base : [...base, ...records.map(row => ({ ...row, editorialStatus: "published" }))];
  }
  const validation = validateDataset({ schemaVersion: 1, collections: merged });
  assert.ok(validation.ok, JSON.stringify(validation.issues));
  for (const [name, rows] of Object.entries(merged)) {
    await writeFile(join(root, "data", `${name}.json`), JSON.stringify(rows, null, 2) + "\n");
  }
}

async function openPage(browser, errors, width, height, path, withoutWebGL = false) {
  const page = await browser.newPage({ viewport: { width, height }, locale: "ar", hasTouch: width <= 390,
    reducedMotion: "reduce", serviceWorkers: "block" });
  page.setDefaultTimeout(15_000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  await page.addInitScript(disable => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return disable && kind.startsWith("webgl") ? null : getContext.call(this, kind, ...args);
    };
    const post = Worker.prototype.postMessage;
    window.journeyFeatures = [];
    Worker.prototype.postMessage = function (message, ...args) {
      if (message?.data?.source === "historical-route-lines" && message.data.data?.type === "FeatureCollection") {
        window.journeyFeatures = message.data.data.features;
      }
      return post.call(this, message, ...args);
    };
  }, withoutWebGL);
  await page.goto(target + path, { waitUntil: "domcontentloaded", timeout: 90_000 });
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  return page;
}

async function openSummary(scope, label) {
  const summary = scope.locator("summary").filter({ hasText: label });
  if (!await summary.evaluate(element => element.parentElement.open)) await summary.click();
}

async function editRoute(page) {
  const records = await openAdminScope(page, "routes");
  await records.getByRole("searchbox").fill(routeId);
  await records.locator(`[data-result-key="routes:${routeId}"]`).click();
  const form = page.locator(`#admin-record-editor [data-studio-record="${routeId}"]`);
  await form.waitFor();
  return form;
}

async function setYear(scope) {
  const year = scope.getByLabel("السنة", { exact: true });
  await year.fill("6");
  await year.press("Enter");
}

async function pauseAtStart(page, scope = page) {
  const controls = scope.getByRole("region", { name: "تشغيل الرحلات", exact: true });
  await button(controls, "تشغيل الرحلات").click();
  await button(controls, "إيقاف مؤقت").click();
  if (await button(controls, "الخطوة السابقة").isEnabled()) await button(controls, "الخطوة السابقة").press("Enter");
  return controls;
}

async function nextUntil(controls, predicate, limit = 12) {
  const next = button(controls, "الخطوة التالية");
  for (let i = 0; i < limit && await next.isEnabled(); i++) {
    await next.press("Enter");
    if (await predicate()) return true;
  }
  return false;
}

async function publicStory(page) {
  await button(page, /^الخط الزمني والأقاليم/u).click();
  await setYear(page.locator(".atlas-panel .map-timeline-controls:visible"));
  const controls = await pauseAtStart(page);
  await button(controls, "قصة الرحلات").click();
  const panel = story(page);
  await panel.waitFor();
  await panel.getByLabel("الشخصية في القصة").selectOption("qa-valley-narrator");
  return { controls, panel };
}

async function verifyStory(page, width, haveLink, details = false) {
  const { controls, panel } = await publicStory(page);
  assert.equal(await card(panel).count(), 0);
  const gap = panel.locator(".map-journey-notices").getByText(/فجوة غير مرسومة/u);
  assert.ok(await nextUntil(controls, () => gap.isVisible()), "the narrator reached the undrawn gap");
  assert.equal(await card(panel).count(), 0);
  assert.ok(await nextUntil(controls, () => card(panel).isVisible()) === haveLink);
  if (!haveLink) return;
  const event = card(panel);
  await event.getByText(/[٥5].*[٧7].*تقريبي/u).waitFor();
  assert.equal(await panel.locator(`[data-journey-event="${eventId}"]`).count(), 0);
  await openSummary(event, "استشهادات ارتباط الحدث بالمحطة");
  const source = event.getByText(locator, { exact: true });
  await source.scrollIntoViewIfNeeded();
  assert.ok(await source.evaluate(element => {
    const box = element.getBoundingClientRect();
    const pane = element.closest(".atlas-panel-scroll")?.getBoundingClientRect();
    return pane && box.top >= pane.top - 1 && box.bottom <= pane.bottom + 1 &&
      document.documentElement.scrollWidth <= window.innerWidth;
  }));
  assert.equal(await page.evaluate(() => window.journeyFeatures.filter(feature => feature.geometry.type === "Point").length), 0);
  await page.screenshot({ path: join(output, `atlas-${width}.png`), animations: "disabled" });
  if (details) {
    const opener = button(event, "تفاصيل حدث المحطة");
    await opener.press("Enter");
    const close = button(page, "إغلاق الأحداث");
    await close.press("Enter");
    await opener.waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent === "تفاصيل حدث المحطة");
    assert.ok(await button(controls, "استئناف").isVisible());
  }
}

async function verifyEditorial(browser, errors, read, initial) {
  const endpoint = target + "/api/studio-data";
  const admin = await openPage(browser, errors, 1440, 900, "/admin");
  const post = operation => admin.waitForResponse(response => response.url() === endpoint && response.ok() &&
    response.request().method() === "POST" && response.request().postDataJSON().operation === operation);
  async function save(form) {
    await button(form, "إضافة المسار إلى مراجعة التغييرات").click();
    const saved = post("edit");
    await button(admin, "حفظ المسودة").click();
    await saved;
  }
  const title = "أحداث محطات الرحلة";
  let form = await editRoute(admin);
  let section = await openEditorSection(form, title);
  await button(section, "فتح الاستيراد والترقية").click();
  await button(admin, "معاينة الترقية إلى الإصدار 6").click();
  const upgraded = post("apply-import");
  await button(admin, "تطبيق الاستيراد على المسودة").click();
  await upgraded;
  assert.equal((await read("draft")).dataset.schemaVersion, 6);
  assert.equal((await read("published")).dataset.schemaVersion, 1);

  form = await editRoute(admin);
  section = await openEditorSection(form, title);
  await button(section, "ربط حدث بمحطة").click();
  let editor = section.locator(`[data-studio-related^="${collection}:"]`);
  const id = await editor.getAttribute("data-studio-record");
  await editor.getByLabel("المحطة الموثّقة").selectOption(stopKey);
  await editor.getByLabel("حدث المحطة").selectOption(eventId);
  await save(form);
  const queue = admin.getByRole("region", { name: "المراجعة التحريرية" });
  const item = queue.locator(`[data-review-record="${collection}:${id}"][data-review-status]`);
  await item.waitFor();
  assert.ok(await button(admin, "نشر المسودة").isDisabled());
  await queue.getByLabel("اسم المراجع").fill("مراجع الاختبار");
  if (await item.getAttribute("open") === null) await item.locator(":scope > summary").click();
  await button(item, "إرسال للمراجعة").click();
  await item.getByLabel("ملاحظات المراجعة أو سبب الرفض").fill("يفتقر ارتباط المحطة إلى الاستشهاد.");
  await button(item, "رفض المراجعة").click();
  await queue.locator('[data-review-status="rejected"]').waitFor();
  const rejected = (await read("draft")).dataset.collections[collection][0];

  form = await editRoute(admin);
  section = await openEditorSection(form, title);
  editor = section.locator(`[data-studio-record="${id}"]`);
  if (await editor.getAttribute("open") === null) await editor.locator(":scope > summary").click();
  const choices = editor.locator("[data-evidence-picker]");
  if (await choices.getAttribute("open") === null) await choices.locator(":scope > summary").click();
  await choices.getByText("إرفاق استشهاد", { exact: true }).click();
  await choices.getByRole("searchbox").fill(citationId);
  await choices.locator(`[data-citation-id="${citationId}"]`).check();

  const preview = admin.getByRole("region", { name: "خريطة مساحة العمل" });
  await openSummary(preview, "الخط الزمني لمعاينة الرحلات");
  await setYear(preview);
  const versions = preview.getByRole("group", { name: "معاينة المسارات" });
  for (const [label, expected] of [["معاينة العمل", true], ["المسودة المحفوظة", false], ["معاينة المنشور", false]]) {
    await button(versions, label).click();
    const controls = await pauseAtStart(admin, preview);
    const panel = story(admin);
    const person = panel.getByLabel("الشخصية في القصة");
    if (await person.isVisible()) await person.selectOption("qa-valley-narrator");
    assert.equal(await nextUntil(controls, () => card(panel).isVisible()), expected, label);
    if (expected) {
      await openSummary(card(panel), "استشهادات ارتباط الحدث بالمحطة");
      await card(panel).getByText(locator, { exact: true }).waitFor();
      await admin.screenshot({ path: join(output, "admin-working.png"), animations: "disabled" });
    }
  }
  await save(form);
  const corrected = await read("draft");
  const sent = corrected.dataset.collections[collection][0];
  const stale = await fetch(endpoint, { method: "POST", headers: { origin: target, "content-type": "application/json" },
    body: JSON.stringify({ operation: "review", baseRevision: corrected.workspaceRevision, reviewer: "QA",
      targets: [{ collection, id, kind: "upsert", revision: rejected.revision }], decision: "approve", checklistConfirmed: true }) });
  assert.equal(stale.status, 409);
  await approveInAdmin(admin);
  assert.deepEqual((await read("published")).dataset, initial.dataset);
  const publication = post("publish");
  await button(admin, "نشر المسودة").click();
  await publication;
  const released = await read("published");
  assert.deepEqual(released.dataset.collections[collection], [sent]);
  assert.deepEqual(released.dataset.collections.events, initial.dataset.collections.events);
  for (const [width, height] of widths) {
    const page = await openPage(browser, errors, width, height, "/", width === 390);
    if (width === 320) await page.addStyleTag({ content: "html { font-size: 200% !important }" });
    await verifyStory(page, width, true, width === 1440);
    console.log(`Atlas ${width} × ${height} verified the undrawn gap and the cited text step.`);
    await page.close();
  }
  const animated = await openPage(browser, errors, 1440, 900, "/");
  await animated.emulateMedia({ reducedMotion: "no-preference" });
  const playback = await publicStory(animated);
  await button(playback.controls, "استئناف").click();
  await animated.waitForFunction(() => new Set(window.journeyFeatures
    .filter(feature => feature.geometry.type === "Point").map(feature => feature.properties.personId)).size >= 2);
  await animated.screenshot({ path: join(output, "atlas-progressive.png"), animations: "disabled" });
  await card(playback.panel).waitFor({ timeout: 38_000 });
  await card(playback.panel).getByText("استشهادات ارتباط الحدث بالمحطة", { exact: true }).focus();
  await button(playback.controls, "استئناف").waitFor();
  await animated.close();
  const restore = post("rollback-publication");
  await button(admin, "استعادة النشر السابق").click();
  await restore;
  const restored = await read("published");
  assert.deepEqual(restored.dataset, initial.dataset);
  assert.deepEqual((await read("draft")).dataset.collections[collection], [sent]);
  const restoredPage = await openPage(browser, errors, 1440, 900, "/");
  await verifyStory(restoredPage, 1440, false);
  await restoredPage.close();
  console.log(JSON.stringify({ linkId: id, rejectedRevision: rejected.revision, correctedRevision: sent.revision,
    savedDraft: corrected.revision, publication: released.revision, restored: restored.revision }));
}

async function verifyOwnerLinks(browser, errors, link) {
  for (const [width, height] of widths) {
    const admin = await openPage(browser, errors, width, height, "/admin");
    await admin.locator(".map-viewport[data-raster-status=ready]").waitFor({ timeout: 60_000 });
    const records = await openAdminScope(admin, "events");
    await records.getByRole("searchbox").fill(link.eventId);
    await records.locator(`[data-result-key="events:${link.eventId}"]`).click();
    const event = admin.locator(`form[data-studio-record="${link.eventId}"]`);
    const references = await openEditorSection(event, "ارتباطات الحدث بمحطات الرحلات");
    await button(references, /رحلة الراوي التجريبية/u).press("Enter");
    const editor = admin.locator(`#admin-record-editor [data-studio-related="${collection}:${link.id}"]`);
    await editor.getByLabel("المحطة الموثّقة").waitFor();
    assert.equal(await editor.getByLabel("المحطة الموثّقة").inputValue(), stopKey);
    await admin.screenshot({ path: join(output, `admin-owner-${width}.png`), animations: "disabled" });
    await admin.close();
    console.log(`Admin ${width} × ${height} reached the saved stop association from its Event record.`);
  }
}

if (mode === "prepare") await prepare(target);
else {
  assert.match(target, /^http:\/\/127\.0\.0\.1:\d+$/u);
  assert.ok(["verify", "verify-owners"].includes(mode) && output);
  const read = async kind => {
    const response = await fetch(`${target}/api/studio-data?snapshot=${kind}`);
    assert.equal(response.status, 200);
    return response.json();
  };
  const initial = await read("draft");
  assert.equal(initial.writable, true);
  if (mode === "verify") assert.equal(initial.workspaceRevision, 0);
  assert.ok(initial.dataset.collections.citations.some(row => row.id === citationId && row.locator.value === locator));
  await mkdir(output, { recursive: true });
  const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
  const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  const errors = [];
  try {
    if (mode === "verify") await verifyEditorial(browser, errors, read, initial);
    const [link] = (await read("draft")).dataset.collections[collection];
    assert.equal(link?.citationIds[0], citationId);
    await verifyOwnerLinks(browser, errors, link);
    assert.deepEqual(errors, []);
    console.log(`Chromium ${browser.version()} passed the ${mode === "verify" ? "journey stop editorial workflow and" : "journey stop"} owner links.`);
  } catch (error) {
    for (const [index, page] of browser.contexts().flatMap(context => context.pages()).entries()) {
      await page.screenshot({ path: join(output, `failure-${index + 1}.png`), timeout: 5_000 }).catch(() => {});
    }
    throw error;
  } finally { await browser.close(); }
}
