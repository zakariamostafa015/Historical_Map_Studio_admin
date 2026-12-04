import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { approveFixture, approveInAdmin, openAdminScope } from "./editorial-qa.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const { makeValleyRoutes, routeMetadata } = require("../.tools/tests/tests/fixtures/route-scenarios.js");
const { datasetContentDiff } = require("../.tools/tests/src/domain/data-transfer.js");
const { sharedLegImpacts } = require("../.tools/tests/src/domain/route-publication.js");
const [input, output = ".tools/ui-06-evidence/after", mode = "after"] = process.argv.slice(2);
const origin = new URL(input).origin;
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
const endpoint = origin + "/api/studio-data";
const collection = "events";
const eventId = "qa-valley-founding-record";
const editedTitle = "سجل تأسيس الوادي · مراجعة اختبارية";
const deletedCollection = "event-locations";
const aliasId = "qa-ui06-added-alias";
const sharedId = "qa-route-shared";
const button = (scope, name) => scope.getByRole("button", { name, exact: true });

async function snapshot(kind) {
  const response = await fetch(endpoint + "?snapshot=" + kind);
  assert.equal(response.status, 200, await response.clone().text());
  return response.json();
}

async function mutate(command) {
  const response = await fetch(endpoint, {
    method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(command),
  });
  assert.equal(response.status, 200, await response.clone().text());
  return response.json();
}

async function prepare() {
  const initial = await snapshot("draft");
  assert.equal(initial.writable, true);
  if (process.env.STUDIO_UI06_FIXTURE_READY === "1") {
    const publicSnapshot = await snapshot("published");
    assert.equal(initial.dataset.collections.events.find(record => record.id === eventId)?.title.ar, editedTitle);
    const removed = publicSnapshot.dataset.collections[deletedCollection].find(link =>
      link.eventId === eventId && link.locationId === "qa-valley-archive");
    assert.ok(removed);
    return { draft: initial, publicSnapshot, removed };
  }
  assert.equal(initial.workspaceRevision, 0, "Use a fresh disposable editor.");
  const fixture = makeValleyRoutes(true);
  const preview = await mutate({ operation: "preview-import", baseRevision: 0, dataset: fixture });
  const imported = await mutate({ operation: "apply-import", baseRevision: 0, dataset: fixture, fingerprint: preview.fingerprint });
  const approved = await approveFixture(imported, await snapshot("published"), mutate);
  const base = await mutate({ operation: "publish", baseRevision: approved.workspaceRevision });
  const publicSnapshot = await snapshot("published");
  const candidate = structuredClone(base.dataset);

  const event = candidate.collections.events.find(record => record.id === eventId);
  event.title = { ar: editedTitle, en: "Fictional founding record" };
  assert.equal(event.date.kind, "range");
  event.date.start.year -= 1;
  const removed = candidate.collections[deletedCollection].find(link => link.eventId === eventId && link.locationId === "qa-valley-archive");
  const oldAlias = candidate.collections["location-names"].find(alias => alias.locationId === "qa-valley-archive");
  const place = candidate.collections.locations.find(record => record.id === "qa-valley-archive");
  const alias = { ...(oldAlias ?? { ...routeMetadata(aliasId), locationId: place.id, language: "ar", script: "Arab",
    validDuring: event.date, citationIds: place.citationIds }), ...routeMetadata(aliasId), name: "اسم أرشيف الوادي التجريبي" };
  candidate.collections["location-names"].push(alias);
  const leg = candidate.collections["shared-route-legs"].find(record => record.id === sharedId);
  const point = candidate.collections["route-waypoints"].find(record => record.id === leg.waypointIds[1]);
  point.position[0] += .001;
  leg.geometry.coordinates[1] = point.position;
  const upsert = (name, record, revision = record.revision) =>
    ({ kind: "upsert", collection: name, id: record.id, expectedRevision: revision, record });
  const draft = await mutate({ operation: "edit", baseRevision: base.workspaceRevision, changes: [
    upsert(collection, event), upsert("location-names", alias, null),
    upsert("shared-route-legs", leg), upsert("route-waypoints", point),
    { kind: "delete", collection: deletedCollection, id: removed.id, expectedRevision: removed.revision },
  ], sharedLegConfirmations: sharedLegImpacts(base.dataset, candidate) });
  assert.equal((await snapshot("published")).revision, publicSnapshot.revision);
  return { draft, publicSnapshot, removed };
}

async function reviewPanel(page) {
  await page.goto(origin + "/admin", { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.locator(".admin-workspace-status").filter({ hasText: "مساحة عمل محلية" }).waitFor({ timeout: 90000 });
  const nav = page.getByRole("navigation", { name: "مساحات الإدارة" });
  await button(nav, "المراجعة").press("Enter");
  const panel = page.locator("#admin-inspector");
  await panel.getByRole("region", { name: "المراجعة التحريرية" }).waitFor({ timeout: 90000 });
  await page.evaluate(() => document.fonts.ready);
  return panel;
}

async function capture(page, panel, target, width, height) {
  const summary = target.locator(":scope > summary");
  assert.equal(await summary.isVisible(), true);
  await page.screenshot({ path: resolve(output, "overview-" + width + ".png"), animations: "disabled" });
  await summary.click();
  if (mode === "before") {
    await target.getByText("بيانات السجل في هذه المراجعة", { exact: true }).click();
  } else {
    await target.getByRole("heading", { name: "الحقول المتغيرة" }).waitFor();
  }
  // Align the selected record with the top of the scrollable inspector in both builds.
  await summary.evaluate(element => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: resolve(output, "comparison-" + width + ".png"), animations: "disabled" });
  const citationLabel = mode === "before" ? "قائمة تحقق المصادر" : "الادعاءات ومصادرها";
  await target.getByRole("heading", { name: citationLabel }).evaluate(element => element.scrollIntoView({ block: "start" }));
  await page.screenshot({ path: resolve(output, "evidence-" + width + ".png"), animations: "disabled" });

  if (mode === "before") return;
  const field = target.getByRole("heading", { name: "التاريخ", exact: true }).locator("..");
  await field.getByText("النسخة المنشورة · " + before.revision, { exact: true }).waitFor();
  await field.getByText("المسودة المحفوظة · " + saved.revision, { exact: true }).waitFor();
  const values = field.locator(".admin-review-values");
  const columns = await values.evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length);
  if (width === 1440) assert.equal(columns, 2);
  if (width <= 390) {
    assert.equal(columns, 1);
    await field.getByRole("heading", { name: "التاريخ" }).evaluate(element => element.scrollIntoView({ block: "start" }));
    await page.screenshot({ path: resolve(output, "date-pair-" + width + ".png"), animations: "disabled" });
  }
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
  await page.screenshot({ path: resolve(output, "enlarged-" + width + ".png"), animations: "disabled" });
  await writeFile(resolve(output, "review-tree-" + width + ".yaml"), await panel.ariaSnapshot());
  console.log(width + " × " + height + " comparison, keyboard entry, RTL and enlarged text");
}

async function expectNotice(page, text) {
  await page.getByText(text, { exact: true }).waitFor();
}

async function confirm(page, action, expected, accept = true) {
  const dialog = page.waitForEvent("dialog");
  const performing = action();
  const shown = await dialog;
  const message = shown.message();
  await (accept ? shown.accept() : shown.dismiss());
  await performing;
  for (const value of expected) assert.ok(message.includes(String(value)), message);
}

async function changeEvent(update) {
  const current = await snapshot("draft");
  const record = current.dataset.collections.events.find(item => item.id === eventId);
  update(record);
  return mutate({ operation: "edit", baseRevision: current.workspaceRevision, changes: [
    { kind: "upsert", collection, id: record.id, expectedRevision: record.revision, record },
  ] });
}

async function browseFromReview(page, collection, options) {
  const navigation = page.getByRole("navigation", { name: "مساحات الإدارة" });
  const records = button(navigation, "السجلات");
  if (await records.getAttribute("aria-pressed") !== "true") await records.click();
  return openAdminScope(page, collection, options);
}

async function verifyActions(browser, initialDraft, originalPublic) {
  const context = await browser.newContext({ viewport: { width: 320, height: 640 }, locale: "ar",
    hasTouch: true, isMobile: true, reducedMotion: "reduce" });
  try {
    const page = await context.newPage();
    const panel = await reviewPanel(page);
    const queue = panel.getByRole("region", { name: "المراجعة التحريرية" });
    const event = queue.locator('[data-review-record="events:' + eventId + '"]');
    const originalTarget = await event.getAttribute("data-review-target");
    const publish = button(panel, "نشر المسودة");
    assert.equal(await publish.isDisabled(), true);
    await event.locator(":scope > summary").press("Enter");
    assert.equal(await button(event, "إرسال للمراجعة").isDisabled(), true);
    await queue.getByLabel("اسم المراجع").fill("مراجع الاختبار المحلي");
    await button(event, "إرسال للمراجعة").press("Enter");
    await event.locator("input[type=checkbox]").waitFor();
    assert.equal(await button(event, "اعتماد المراجعة").isDisabled(), true);
    assert.equal(await button(event, "رفض المراجعة").isDisabled(), true);
    await event.getByLabel("ملاحظات المراجعة أو سبب الرفض").fill("يرجى مراجعة السنة في المصدر.");
    await button(event, "رفض المراجعة").click();
    await event.getByText("يرجى مراجعة السنة في المصدر.", { exact: true }).waitFor();
    await page.screenshot({ path: resolve(output, "rejected-320.png"), animations: "disabled" });
    await button(event, "إرسال للمراجعة").click();
    await event.getByLabel("راجعت التغيير ومصادره وعلاقاته").check();
    await button(event, "اعتماد المراجعة").click();
    await queue.locator('[data-review-target="' + originalTarget + '"][data-review-status="approved"]').waitFor();
    await page.waitForFunction(() => document.activeElement?.tagName === "SUMMARY");
    assert.deepEqual(await snapshot("published").then(value => value.dataset), originalPublic.dataset);

    const citationIds = initialDraft.dataset.collections.events.find(item => item.id === eventId).summaryCitationIds;
    await changeEvent(record => {
      record.summary = { ar: "ملخص اختبار يحتاج إلى دليل." };
      record.summaryCitationIds = [];
    });
    await reviewPanel(page);
    assert.notEqual(await event.getAttribute("data-review-target"), originalTarget);
    assert.equal(await event.getAttribute("data-review-status"), "draft");
    assert.equal(await publish.isDisabled(), true);
    assert.equal(await panel.locator(".admin-review-counts dd").last().innerText(), "1");
    const follow = panel.locator(".admin-review-publication").getByRole("button", { name: "انتقال إلى الحقل" });
    await follow.press("Enter");
    await page.waitForFunction(() => {
      const element = document.activeElement;
      return !!element?.closest("#admin-record-editor [data-studio-field~=summaryCitationIds]");
    });
    await button(panel, "العودة إلى المراجعة").press("Enter");
    await follow.waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "انتقال إلى الحقل");
    await page.screenshot({ path: resolve(output, "blocker-320.png"), animations: "disabled" });
    await changeEvent(record => { record.summaryCitationIds = citationIds; });

    await reviewPanel(page);
    await approveInAdmin(page);
    const approved = await snapshot("draft");
    await confirm(page, () => publish.click(), [approved.revision, originalPublic.revision, "ستبقى المسودة"]);
    await expectNotice(page, "نُشرت المسودة محليًا.");
    const published = await snapshot("published");
    assert.ok(published.revision > originalPublic.revision);
    assert.deepEqual(published.dataset, approved.dataset);
    assert.equal((await snapshot("draft")).revision, approved.revision);

    const restorePublication = panel.getByRole("button", { name: /^استعادة النشر السابق/ });
    await confirm(page, () => restorePublication.click(), [originalPublic.revision, published.revision, approved.revision], false);
    assert.equal((await snapshot("published")).revision, published.revision);
    await confirm(page, () => restorePublication.click(), [originalPublic.revision, published.revision, approved.revision]);
    await expectNotice(page, "استُعيدت النسخة المنشورة السابقة.");
    const restoredPublic = await snapshot("published");
    assert.deepEqual(datasetContentDiff(originalPublic.dataset, restoredPublic.dataset), []);
    assert.deepEqual((await snapshot("draft")).dataset, approved.dataset);

    await button(page, "التصدير والاستيراد").click();
    await panel.getByLabel("المراجعة السابقة").selectOption(String(initialDraft.revision));
    await confirm(page, () => button(panel, "استعادة إلى مسودة جديدة").click(), [initialDraft.revision, approved.revision, "سجل الاستعادة"]);
    await expectNotice(page, "استُعيدت المراجعة إلى مسودة جديدة.");
    const restoredDraft = await snapshot("draft");
    assert.ok(restoredDraft.revision > approved.revision);
    assert.deepEqual(datasetContentDiff(restoredDraft.dataset, initialDraft.dataset), []);
    assert.equal((await snapshot("published")).revision, restoredPublic.revision);

    const fixtureCopy = { ...restoredDraft.dataset.collections.locations.find(row => row.id === "qa-valley-courtyard"),
      ...routeMetadata("qa-ui06-merge-copy") };
    const importedDataset = { schemaVersion: 1,
      collections: Object.fromEntries(Object.keys(restoredDraft.dataset.collections).map(name => [name, []])) };
    importedDataset.collections.locations.push(fixtureCopy);
    const file = panel.locator('input[type="file"]');
    await file.setInputFiles({ name: "invalid.json", mimeType: "application/json", buffer: Buffer.from("{") });
    await button(panel, "معاينة الاستيراد").click();
    await expectNotice(page, "ملف JSON غير صالح.");
    await file.setInputFiles({ name: "fictional-merge.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(importedDataset)) });
    await button(panel, "معاينة الاستيراد").click();
    await panel.getByText(/ستُضاف السجلات الجديدة إلى المسودة المحفوظة/).waitFor();
    assert.equal((await snapshot("draft")).revision, restoredDraft.revision);
    await button(panel, "تطبيق الاستيراد على المسودة").click();
    await expectNotice(page, "أُضيفت السجلات إلى المسودة المحفوظة للمراجعة.");
    const imported = await snapshot("draft");
    assert.ok(imported.dataset.collections.locations.some(row => row.id === fixtureCopy.id));
    assert.equal((await snapshot("published")).revision, restoredPublic.revision);

    await button(page, "اكتمال البيانات").click();
    await panel.getByText(/مواقع بلا هندسة تاريخية/).click();
    const gap = imported.dataset.collections.locations.find(row => row.id === "qa-valley-unlocated");
    await button(panel, gap.name.ar).click();
    await panel.locator('[data-studio-record="qa-valley-unlocated"]').waitFor();
    await button(panel, "العودة إلى المراجعة").click();
    await panel.getByRole("region", { name: "اكتمال البيانات" }).waitFor();

    const records = await browseFromReview(page, "locations");
    await records.getByRole("searchbox").fill("qa-valley-courtyard");
    await records.locator('[data-result-key="locations:qa-valley-courtyard"]').click();
    const duplicates = panel.getByText(/مواقع متشابهة/);
    await duplicates.click();
    const merge = panel.getByText("معاينة دمج مع " + fixtureCopy.name.ar, { exact: true }).locator("..");
    await merge.locator(":scope > summary").click();
    await button(merge, "معاينة الدمج مع الاحتفاظ بالموقع الحالي").click();
    await merge.getByText(/التأكيد ينقل الروابط/).waitFor();
    assert.equal((await snapshot("draft")).revision, imported.revision);
    await confirm(page, () => button(merge, "تأكيد الدمج وإضافته إلى التغييرات").click(), [imported.revision, "نسخة العمل"]);
    await panel.getByRole("heading", { name: "تغييرات نسخة العمل" }).waitFor();
    await confirm(page, () => button(panel, "تجاهل التعديلات").click(), [imported.revision]);
    await expectNotice(page, "أُهملت التعديلات غير المحفوظة.");
    assert.equal((await snapshot("draft")).revision, imported.revision);

    const routeRecords = await browseFromReview(page, "routes", { actions: true });
    await button(routeRecords, "أدوات المسارات").click();
    await panel.getByText("تعديل ظهور عدة مسارات", { exact: true }).click();
    await panel.getByLabel("إظهار المسارات المحددة").uncheck();
    await panel.getByLabel("رحلة الراوي التجريبية", { exact: true }).check();
    await button(panel, "معاينة تعديل الظهور").click();
    await panel.getByText(/كان ظاهرًا، وسيصبح مخفيًا/).waitFor();
    await button(panel, "إضافة تعديل الظهور إلى التغييرات").click();
    await panel.getByRole("heading", { name: "تغييرات نسخة العمل" }).waitFor();
    assert.equal((await snapshot("draft")).revision, imported.revision);
    await confirm(page, () => button(panel, "تجاهل التعديلات").click(), [imported.revision]);
    await expectNotice(page, "أُهملت التعديلات غير المحفوظة.");

    const locationRecords = await browseFromReview(page, "locations");
    await locationRecords.getByRole("searchbox").fill(fixtureCopy.id);
    await locationRecords.locator('[data-result-key="locations:' + fixtureCopy.id + '"]').click();
    await panel.getByLabel("اسم الموقع بالعربية", { exact: true }).fill("تعديل نسخة تعارض");
    await button(panel, "مراجعة وحفظ الموقع").click();
    const current = await snapshot("draft");
    const record = current.dataset.collections.locations.find(row => row.id === fixtureCopy.id);
    const concurrent = await mutate({ operation: "edit", baseRevision: current.workspaceRevision, changes: [
      { kind: "delete", collection: "locations", id: record.id, expectedRevision: record.revision },
    ] });
    await button(panel, "حفظ المسودة").click();
    await button(panel, "تحميل أحدث نسخة").click();
    await panel.getByRole("heading", { name: "مراجعة أحدث نسخة" }).waitFor();
    assert.equal(await button(panel, "إعادة تطبيق تعديلاتي").isDisabled(), true);
    assert.equal(await button(panel, "تنزيل JSON").isEnabled(), true);
    await page.screenshot({ path: resolve(output, "blocked-conflict-320.png"), animations: "disabled" });
    await confirm(page, () => button(panel, "تجاهل التعديلات").click(), [concurrent.revision]);
    await expectNotice(page, "أُهملت التعديلات غير المحفوظة.");
    assert.equal((await snapshot("draft")).revision, concurrent.revision);
    assert.equal((await snapshot("published")).revision, restoredPublic.revision);
    console.log("Rejection, edit invalidation, linked blockers, publication, both restores, completeness, import, merge, bulk visibility and blocked stale recovery passed.");
  } finally {
    await context.close();
  }
}

await mkdir(output, { recursive: true });
const { draft: saved, publicSnapshot: before, removed } = await prepare();
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
try {
  if (mode !== "workflow") for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 640]]) {
    const context = await browser.newContext({ viewport: { width, height }, locale: "ar",
      hasTouch: width <= 390, isMobile: width <= 390, reducedMotion: width < 1000 ? "reduce" : "no-preference" });
    try {
      const page = await context.newPage();
      const panel = await reviewPanel(page);
      const queue = panel.getByRole("region", { name: "المراجعة التحريرية" });
      const target = queue.locator("[data-review-status]").filter({ has: page.getByText(editedTitle, { exact: true }) });
      if (mode !== "before") {
        const overview = panel.getByRole("region", { name: "ملخص التغييرات" });
        assert.deepEqual(await overview.locator(".admin-review-counts dd").allTextContents(), ["1", "3", "1", "5", "0"]);
        await panel.getByText("الأحداث المرتبطة بهذه الرحلات", { exact: true }).waitFor();
        const impact = panel.locator(".admin-review-impact").filter({ hasText: "أثر المرحلة المشتركة" });
        assert.match(await impact.innerText(), /راوي الوادي/);
        assert.match(await impact.innerText(), /كاتبة السجل/);
        assert.match(await impact.innerText(), /سجل تأسيس الوادي/);
        const deletion = queue.locator('[data-review-record="event-locations:' + removed.id + '"]').locator("..");
        await deletion.getByText("أثر حذف السجل", { exact: true }).waitFor();
        assert.ok((await deletion.innerText()).includes(before.dataset.collections.events.find(record => record.id === eventId).title.ar));
      }
      await capture(page, panel, target, width, height);
    } finally {
      await context.close();
    }
  }
  if (mode === "workflow") await verifyActions(browser, saved, before);
} finally {
  await browser.close();
}
