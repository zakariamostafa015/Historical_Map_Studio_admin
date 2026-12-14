import assert from "node:assert/strict";
import { mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { approveInAdmin, openAdminScope, openEditorSection } from "./editorial-qa.mjs";

const [mode, target, output] = process.argv.slice(2);
const require = createRequire(import.meta.url);
const narrator = "qa-valley-narrator";
const scribe = "qa-valley-scribe";
const eventId = "qa-valley-founding-record";
const participant = "qa-valley-participant-1";
const initialCitation = "qa-valley-citation-participant-1";
const correctedCitation = "int-05-role-correction";
const correctedLocator = "Comparison fixture correction, lines 7–9";
const comparisonAddress = "/#compare=" + narrator + "," + scribe;
const scopes = [[1440, 900], [768, 1024], [390, 844], [320, 640]];
const button = (scope, name) => scope.getByRole("button", { name, exact: typeof name === "string" });
const panel = page => page.locator(".character-comparison:visible");
const roleRow = scope => scope.locator(`[data-comparison-role="${participant}"]`);
const eventRow = scope => scope.locator(`[data-comparison-event="${eventId}"]`);

async function prepare(directory) {
  const root = await realpath(directory);
  assert.match(relative(await realpath(tmpdir()), root), /^studio-int05-[a-f0-9]+$/u);
  await assert.rejects(stat(join(root, ".studio-data")), { code: "ENOENT" });
  const fixture = JSON.parse(await readFile(new URL("../tests/fixtures/valley-of-the-narrative.json", import.meta.url), "utf8")).collections;
  const citation = fixture.citations.find(row => row.id === initialCitation);
  fixture.citations.push({ ...citation, id: correctedCitation, locator: { ...citation.locator, value: correctedLocator },
    claim: { ar: "شارك بصفته مسافرًا في بيانات الاختبار الخيالية." } });
  for (const [collection, records] of Object.entries(fixture)) {
    if (!records.length) continue;
    const path = join(root, "data", collection + ".json");
    const rows = JSON.parse(await readFile(path, "utf8"));
    assert.ok(records.every(record => !rows.some(row => row.id === record.id)));
    await writeFile(path, JSON.stringify([...rows, ...records.map(record => ({ ...record, editorialStatus: "published" }))], null, 2) + "\n");
  }
}

async function toggleEvidence(row, locator) {
  const summary = row.getByText("استشهادات الدور", { exact: true });
  if (!await summary.evaluate(element => element.parentElement.open)) await summary.click();
  await row.getByText(locator, { exact: true }).waitFor();
}

async function verify(browser) {
  const endpoint = target + "/api/studio-data";
  const read = async kind => {
    const response = await fetch(endpoint + "?snapshot=" + kind);
    assert.equal(response.status, 200);
    return response.json();
  };
  const initial = await read("draft");
  assert.equal(initial.workspaceRevision, 0);
  assert.equal(initial.writable, true);
  const originalRole = initial.dataset.collections["event-participants"].find(row => row.id === participant);
  assert.equal(originalRole?.role, "narrator");
  const errors = [];
  const open = async (width, height, path, disableWebGL = false) => {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar", hasTouch: width <= 390,
      reducedMotion: "reduce", serviceWorkers: "block" });
    page.on("pageerror", error => errors.push(error.message));
    page.on("dialog", dialog => dialog.accept());
    if (disableWebGL) await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind.startsWith("webgl") ? null : getContext.call(this, kind, ...args);
      };
    });
    await page.goto(target + path, { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    return page;
  };
  const screenshot = (page, name) => page.screenshot({ path: join(output, name + ".png"), animations: "disabled" });
  const showComparison = async (page, version, label) => {
    const preview = page.getByText("معاينة مقارنة الشخصيات", { exact: true });
    if (!await preview.evaluate(element => element.parentElement.open)) await preview.click();
    await page.getByLabel("نسخة معاينة المقارنة").selectOption(version);
    await page.locator(`[data-comparison-preview-mode="${version}"]`).waitFor();
    await roleRow(panel(page)).getByText(label, { exact: true }).waitFor();
  };
  const showEventEditor = async page => {
    const records = await openAdminScope(page, "events");
    await records.getByRole("searchbox").fill(eventId);
    await records.locator(`[data-result-key="events:${eventId}"]`).click();
    const form = page.locator(`form[data-studio-record="${eventId}"]`);
    await form.waitFor();
    return form;
  };

  for (const [width, height] of scopes) {
    const page = await open(width, height, comparisonAddress, width === 390);
    const comparison = panel(page);
    await eventRow(comparison).waitFor();
    assert.equal(await eventRow(comparison).count(), 1);
    assert.equal(await eventRow(comparison).locator("[data-comparison-role]").count(), 2);
    await toggleEvidence(roleRow(comparison), "Participant 1");
    await toggleEvidence(comparison.locator('[data-comparison-role="qa-valley-participant-2"]'), "Participant 2");
    await comparison.getByText("الموضع التاريخي غير معروف.", { exact: true }).waitFor();
    await screenshot(page, "comparison-" + width);
    if (width === 320) {
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      const overflow = await comparison.evaluate(element => element.scrollWidth - element.clientWidth);
      assert.ok(overflow <= 1, "Comparison overflows at 320 px and 200% text");
      const drawer = page.locator(".atlas-panel[data-comparison-open]");
      const scrollBody = drawer.locator(".atlas-discovery .atlas-panel-scroll:visible");
      assert.ok(await scrollBody.evaluate(element => element.clientHeight) >= 130, "Comparison pane needs a usable scroll area");
      await comparison.getByRole("searchbox").focus();
      await drawer.screenshot({
        path: join(output, "comparison-320-enlarged.png"), animations: "disabled",
      });
      await writeFile(join(output, "comparison-320-aria.txt"), await comparison.ariaSnapshot());
    }
    const eventLink = comparison.locator(`[data-comparison-target="events/${eventId}"]`);
    await eventLink.press("Enter");
    await page.getByRole("heading", { name: /تدوين سجل التأسيس/ }).waitFor();
    await button(page, "رجوع إلى السجل السابق").click();
    await eventLink.waitFor();
    await page.waitForFunction(id => document.activeElement?.getAttribute("data-comparison-target") === "events/" + id, eventId);
    assert.ok(page.url().endsWith(comparisonAddress));
    if (width === 390) {
      await button(comparison, /^إزالة راوي الوادي/).press("Enter");
      await comparison.getByText("اختر شخصيتين متاحتين على الأقل لعرض المقارنة.", { exact: true }).waitFor();
      await page.waitForFunction(() => document.activeElement?.getAttribute("aria-label")?.startsWith("إزالة كاتبة السجل"));
      await comparison.getByRole("searchbox", { name: "البحث عن شخصية" }).fill("راوي الوادي");
      await comparison.getByLabel("شخصية للإضافة").selectOption(narrator);
      await button(comparison, "إضافة إلى المقارنة").tap();
      await eventRow(comparison).waitFor();
      assert.ok(page.url().endsWith("/#compare=" + scribe + "," + narrator));
    }
    await page.close();
  }

  const entry = await open(1440, 900, "/");
  const atlasSearch = button(entry, "البحث في الأطلس");
  await atlasSearch.click();
  await button(entry, "مقارنة الشخصيات").click();
  await panel(entry).getByText("اختر شخصيتين متاحتين على الأقل لعرض المقارنة.").waitFor();
  for (const fragment of ["#character=", "#family="]) {
    await entry.goto(target + "/" + fragment + narrator);
    const opener = button(entry, "قارن هذه الشخصية");
    await opener.click();
    await panel(entry).getByText(/1 من 4 شخصيات/).waitFor();
    await button(entry, "رجوع إلى السجل السابق").click();
    await opener.waitFor();
    await entry.waitForFunction(() => !!document.activeElement?.hasAttribute("data-comparison-opener"));
  }
  await entry.close();
  console.log("Public comparison passed four widths, WebGL fallback, deep links, evidence and keyboard return.");

  const publicView = await open(1440, 900, comparisonAddress);
  const admin = await open(1440, 900, "/admin");
  await admin.locator(".map-viewport[data-raster-status=ready]").waitFor();
  const queue = admin.getByRole("region", { name: "المراجعة التحريرية" });
  const request = () => admin.waitForResponse(response => response.url() === endpoint &&
    response.request().method() === "POST" && response.ok());
  const stageAndSave = async form => {
    await button(form, "إضافة إلى مراجعة التغييرات").click();
    const saved = request();
    await button(admin, "حفظ المسودة").click();
    await saved;
  };
  const getFields = async form => {
    const section = await openEditorSection(form, "المشاركون");
    const relation = section.locator(`[data-studio-record="${participant}"]`);
    if (await relation.getAttribute("open") === null) await relation.locator(":scope > summary").click();
    return relation;
  };
  let form = await showEventEditor(admin);
  await showComparison(admin, "published", "راوٍ");
  await toggleEvidence(roleRow(panel(admin)), "Participant 1");
  await button(roleRow(panel(admin)), "فتح السجل المساهم").click();
  let relation = await getFields(form);
  await relation.locator('select[data-studio-field="role"]').selectOption("commander");
  await relation.getByText(/^استشهادات العلاقة/).click();
  await relation.locator(`[data-citation-id="${initialCitation}"]:visible`).click();
  await relation.locator(`[data-citation-id="${initialCitation}"]:visible`).waitFor({ state: "hidden" });
  await showComparison(admin, "working", "قائد");
  await showComparison(admin, "saved", "راوٍ");
  await showComparison(admin, "published", "راوٍ");
  await stageAndSave(form);
  const review = queue.locator(`[data-review-record="event-participants:${participant}"][data-review-status]`);
  await review.waitFor();
  await admin.getByText(/اربط استشهادًا يدعم هذا الادعاء\./u).first().waitFor();
  assert.equal(await button(admin, "نشر المسودة").isDisabled(), true);
  await queue.getByLabel("اسم المراجع").fill("مراجع الاختبار");
  if (await review.getAttribute("open") === null) await review.locator(":scope > summary").click();
  await button(review, "إرسال للمراجعة").click();
  await review.getByLabel("ملاحظات المراجعة أو سبب الرفض").fill("دور تجريبي يفتقر إلى موضع الدليل.");
  await button(review, "رفض المراجعة").click();
  await queue.locator('[data-review-status="rejected"]').waitFor();
  const rejectedRevision = (await read("draft")).dataset.collections["event-participants"].find(row => row.id === participant).revision;
  await roleRow(panel(publicView)).getByText("راوٍ", { exact: true }).waitFor();

  form = await showEventEditor(admin);
  relation = await getFields(form);
  await relation.locator('select[data-studio-field="role"]').selectOption("traveler");
  const citations = relation.locator("[data-evidence-picker]");
  if (await citations.getAttribute("open") === null) await citations.locator(":scope > summary").click();
  await citations.getByText("إرفاق استشهاد", { exact: true }).click();
  await citations.getByRole("searchbox").fill(correctedCitation);
  await citations.locator(`[data-citation-id="${correctedCitation}"]`).check();
  await showComparison(admin, "working", "مسافر");
  await toggleEvidence(roleRow(panel(admin)), correctedLocator);
  await screenshot(admin, "admin-working");
  await showComparison(admin, "saved", "قائد");
  await showComparison(admin, "published", "راوٍ");
  await stageAndSave(form);
  const corrected = await read("draft");
  const correctionRevision = corrected.dataset.collections["event-participants"].find(row => row.id === participant).revision;
  assert.notEqual(correctionRevision, rejectedRevision);
  const stale = await fetch(endpoint, { method: "POST", headers: { origin: target, "content-type": "application/json" },
    body: JSON.stringify({ operation: "review", baseRevision: corrected.workspaceRevision,
      targets: [{ collection: "event-participants", id: participant, kind: "upsert", revision: rejectedRevision }],
      decision: "approve", reviewer: "QA", checklistConfirmed: true }) });
  assert.equal(stale.status, 409);
  await approveInAdmin(admin);
  await publicView.reload({ waitUntil: "domcontentloaded" });
  await roleRow(panel(publicView)).getByText("راوٍ", { exact: true }).waitFor();
  const publication = request();
  await button(admin, "نشر المسودة").click();
  await publication;
  const release = await read("published");
  assert.equal(release.dataset.collections["event-participants"].find(row => row.id === participant).revision, correctionRevision);
  await publicView.reload({ waitUntil: "domcontentloaded" });
  await roleRow(panel(publicView)).getByText("مسافر", { exact: true }).waitFor();
  await toggleEvidence(roleRow(panel(publicView)), correctedLocator);
  await screenshot(publicView, "published-corrected");
  const restore = request();
  await button(admin, "استعادة النشر السابق").click();
  await restore;
  const restored = await read("published");
  const retained = await read("draft");
  const { datasetContentDiff } = require("../.tools/tests/src/domain/data-transfer.js");
  assert.equal(datasetContentDiff(initial.dataset, restored.dataset).length, 0);
  assert.ok(restored.revision > release.revision);
  assert.equal(retained.revision, corrected.revision);
  const retainedRole = retained.dataset.collections["event-participants"].find(row => row.id === participant);
  assert.equal(retainedRole.revision, correctionRevision);
  assert.deepEqual(retainedRole.citationIds, [correctedCitation]);
  await publicView.reload({ waitUntil: "domcontentloaded" });
  await roleRow(panel(publicView)).getByText("راوٍ", { exact: true }).waitFor();
  await toggleEvidence(roleRow(panel(publicView)), "Participant 1");
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ browser: browser.version(), rejectedRevision, correctionRevision,
    draft: corrected.revision, publication: release.revision, restored: restored.revision, errors }, null, 2));
}

async function production(browser) {
  const seed = await (await fetch(target + "/api/studio-data?snapshot=published")).json();
  const ids = seed.dataset.collections.characters.slice(0, 2).map(person => person.id);
  assert.equal(seed.writable, false);
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar", reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(target, { waitUntil: "domcontentloaded" });
  await button(page, "إعدادات الخريطة").click();
  await page.locator("[data-offline-ready=true]").waitFor({ timeout: 60_000 });
  await context.setOffline(true);
  const reopened = await context.newPage();
  assert.ok((await reopened.goto(target + "/#compare=" + ids.join(","), { waitUntil: "domcontentloaded" }))?.ok());
  await panel(reopened).getByRole("heading", { name: "الأحداث" }).waitFor();
  await reopened.screenshot({ path: join(output, "comparison-offline.png"), animations: "disabled" });
  console.log(JSON.stringify({ browser: browser.version(), offlineComparison: true, schemaVersion: seed.dataset.schemaVersion }));
}

async function verifySurfaces(browser) {
  const initial = await (await fetch(target + "/api/studio-data?snapshot=published")).json();
  assert.equal(initial.writable, true);
  const route = initial.dataset.collections.routes.find(record => record.visible);
  assert.ok(route);
  const cases = [
    ["events", eventId, null],
    ["characters", narrator, scribe],
    ["routes", route.id, scribe],
    ["events", eventId, null],
  ];
  for (const [[width, height], [collection, id, add]] of scopes.map((scope, index) => [scope, cases[index]])) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar", hasTouch: width <= 390, reducedMotion: "reduce" });
    await page.goto(target + "/admin", { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    await page.locator(".map-viewport[data-raster-status=ready]").waitFor();
    const records = await openAdminScope(page, collection);
    await records.getByRole("searchbox").fill(id);
    await records.locator(`[data-result-key="${collection}:${id}"]`).click();
    const editor = page.locator(`#admin-inspector [data-studio-record="${id}"]`).first();
    await editor.getByText("معاينة مقارنة الشخصيات", { exact: true }).click();
    const comparison = panel(page);
    const addControl = comparison.getByLabel("شخصية للإضافة");
    if (add) {
      await addControl.selectOption(add);
      await button(comparison, "إضافة إلى المقارنة").click();
    }
    const count = comparison.getByText(/2 من 4 شخصيات/);
    await count.waitFor();
    for (const snapshot of ["saved", "published", "working"]) {
      await editor.getByLabel("نسخة معاينة المقارنة").selectOption(snapshot);
      await editor.locator(`[data-comparison-preview-mode="${snapshot}"]`).waitFor();
      await count.waitFor();
    }
    await page.screenshot({ path: join(output, "admin-comparison-" + width + ".png"), animations: "disabled" });
    await page.close();
  }

  const atlas = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "ar", reducedMotion: "reduce" });
  await atlas.goto(target + comparisonAddress, { waitUntil: "domcontentloaded" });
  await eventRow(panel(atlas)).waitFor();
  await button(atlas, /^الخط الزمني والأقاليم/).click();
  await atlas.getByLabel("السنة", { exact: true }).fill("8");
  await button(atlas, "تطبيق السنة").click();
  await atlas.getByLabel("عرض الخط الزمني").selectOption("year-snapshot");
  await button(atlas, "البحث في الأطلس").click();
  await panel(atlas).getByText(/عرض سنة محددة.*٨/).waitFor();
  await eventRow(panel(atlas)).waitFor({ state: "hidden" });
  await button(atlas, /^الخط الزمني والأقاليم/).click();
  await atlas.getByLabel("عرض الخط الزمني").selectOption("historical-progress");
  await button(atlas, "البحث في الأطلس").click();
  await eventRow(panel(atlas)).waitFor();
  assert.ok(atlas.url().endsWith(comparisonAddress));
  await atlas.close();
  console.log("Comparison preview passed in the owning editors at four widths. Atlas year modes kept the roster.");
}

if (mode === "prepare") await prepare(target);
else {
  assert.ok(["verify", "production", "surfaces"].includes(mode));
  assert.match(target, /^http:\/\/127\.0\.0\.1:\d+$/u);
  assert.ok(output);
  await mkdir(output, { recursive: true });
  const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
  const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  try {
    await ({ verify, production, surfaces: verifySurfaces }[mode])(browser);
  } catch (error) {
    const pages = browser.contexts().flatMap(context => context.pages());
    for (const [index, page] of pages.entries()) {
      await page.screenshot({ path: join(output, `failure-${index + 1}.png`), timeout: 5_000 }).catch(() => {});
    }
    throw error;
  } finally {
    await browser.close();
  }
}
