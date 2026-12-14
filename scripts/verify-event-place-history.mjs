import assert from "node:assert/strict";
import { mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { approveInAdmin, openAdminScope, openEditorSection } from "./editorial-qa.mjs";

const [mode, target, output] = process.argv.slice(2);
const require = createRequire(import.meta.url);
const founding = "qa-valley-founding-record";
const expansion = "qa-valley-expansion-record";
const place = "qa-valley-unlocated";
const region = "region-22813203-de1c-4b71-83f7-04844cd9075e";
const scribe = "qa-valley-scribe";
const exclusive = "int-06-solo-example";
const citationId = "int-06-link-evidence";
const locator = "INT-06 synthetic event link, section 6";
const widths = [[1440, 900], [768, 1024], [390, 844], [320, 640]];
const button = (scope, name) => scope.getByRole("button", { name, exact: typeof name === "string" });
const link = (page, key) => page.locator(`[data-atlas-record-link="${key}"]:visible`);

async function prepare(directory) {
  const root = await realpath(directory);
  assert.match(relative(await realpath(tmpdir()), root), /^studio-int06-[a-f0-9]+$/u);
  await assert.rejects(stat(join(root, ".studio-data")), { code: "ENOENT" });
  const fixture = JSON.parse(await readFile(new URL("../tests/fixtures/valley-of-the-narrative.json", import.meta.url), "utf8")).collections;
  const event = fixture.events.find(row => row.id === founding);
  event.regionIds = [region];
  fixture.events.push({ ...event, id: exclusive, title: { ar: "سجل فردي تجريبي" } });
  const role = fixture["event-participants"].find(row => row.eventId === founding && row.personId === scribe);
  fixture["event-participants"].push({ ...role, id: "int-06-solo-role", eventId: exclusive });
  const source = fixture.citations.find(row => row.id === "qa-valley-citation-event-location-3");
  fixture.citations.push({ ...source, id: citationId, locator: { kind: "section", value: locator },
    claim: { ar: "يربط المرجع التجريبي سجل التأسيس بسجل التوسع." } },
  { ...source, id: "int-06-place-evidence", locator: { kind: "section", value: "INT-06 synthetic site, section 4" },
    claim: { ar: "الموضع المجهول مرتبط بسجل التأسيس في بيانات الاختبار." } });
  const placeRole = fixture["event-locations"].find(row => row.locationId === place);
  fixture["event-locations"].push({ ...placeRole, id: "int-06-shared-event-place", eventId: founding, citationIds: ["int-06-place-evidence"] });
  for (const [collection, records] of Object.entries(fixture)) {
    if (!records.length) continue;
    const path = join(root, "data", `${collection}.json`);
    const rows = JSON.parse(await readFile(path, "utf8"));
    const ids = new Set(rows.map(row => row.id));
    assert.ok(records.every(row => !ids.has(row.id)));
    await writeFile(path, JSON.stringify([...rows, ...records.map(record => ({ ...record, editorialStatus: "published" }))], null, 2) + "\n");
  }
}

async function openPage(browser, width, height, path, errors, withoutWebGL = false) {
  const page = await browser.newPage({ viewport: { width, height }, locale: "ar", hasTouch: width <= 390,
    reducedMotion: "reduce", serviceWorkers: "block" });
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  if (withoutWebGL) await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.startsWith("webgl") ? null : getContext.call(this, kind, ...args);
    };
  });
  await page.goto(target + path, { waitUntil: "domcontentloaded" });
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
  if (path === "/admin") await page.locator(".map-viewport[data-raster-status=ready]").waitFor({ timeout: 60_000 });
  return page;
}

async function toggleDisclosure(scope, name) {
  const summary = scope.locator("summary").filter({ hasText: name });
  if (!await summary.evaluate(element => element.parentElement.open)) await summary.click();
}

async function openEditor(page, collection, id) {
  const records = await openAdminScope(page, collection);
  await records.getByRole("searchbox").fill(id);
  await records.locator(`[data-result-key="${collection}:${id}"]`).click();
  const form = page.locator(`form[data-studio-record="${id}"]`);
  await form.waitFor();
  return form;
}

async function openAtlasEvents(page) {
  const discovery = button(page, "البحث في الأطلس");
  if (await discovery.getAttribute("aria-expanded") !== "true") await discovery.click();
  await button(page, "الأحداث").click();
}

async function verifyNavigation(browser, errors) {
  for (const [width, height] of widths) {
    const page = await openPage(browser, width, height, "/", errors, width === 390);
    await button(page, "خيارات الرحلات").click();
    await toggleDisclosure(page.locator(".atlas-journey-options:visible"), "اختيار الشخصيات");
    const people = page.locator(".atlas-journey-options:visible input[type=checkbox]");
    for (const input of await people.all()) {
      const label = await input.evaluate(element => element.labels[0].textContent);
      if (!label.includes("راوي الوادي") && !label.includes("كاتبة السجل")) await input.uncheck();
    }
    assert.equal(await page.locator(".atlas-journey-options:visible .map-journey-people input:checked").count(), 2);
    const period = button(page, /^الخط الزمني والأقاليم/);
    await period.click();
    await page.getByLabel("السنة", { exact: true }).fill("6");
    await button(page, "تطبيق السنة").click();
    await page.getByLabel("عرض الخط الزمني").selectOption("year-snapshot");
    await openAtlasEvents(page);
    await link(page, `events:${exclusive}`).waitFor();
    await page.getByLabel("الأحداث المشتركة فقط").check();
    await link(page, `events:${exclusive}`).waitFor({ state: "hidden" });
    const shared = link(page, `events:${founding}`);
    assert.equal(await shared.count(), 1);
    await shared.press("Enter");
    const details = page.getByRole("region", { name: "الأحداث", exact: true });
    const roles = details.locator("details").filter({ has: page.locator("summary").getByText("استشهادات المشاركة", { exact: true }) });
    await roles.first().waitFor();
    assert.equal(await roles.count(), 2);
    for (const [index, disclosure] of (await roles.all()).entries()) {
      await disclosure.locator("summary").click();
      await disclosure.getByText(`Participant ${index + 1}`, { exact: true }).waitFor();
    }
    await period.click();
    await page.getByLabel("التقويم").selectOption("gregorian");
    await button(page, "البحث في الأطلس").click();
    await details.getByText("مطابقة السنة تقريبية في التقويم الآخر.", { exact: true }).waitFor();
    await page.screenshot({ path: join(output, `snapshot-${width}.png`), animations: "disabled" });
    const placeLink = link(page, `locations:${place}:int-06-shared-event-place`);
    await placeLink.press("Enter");
    const site = page.getByRole("region", { name: "تفاصيل الموقع التاريخي", exact: true });
    await site.getByText("الموضع التاريخي غير معروف.", { exact: true }).waitFor();
    assert.equal(await button(site, "عرض الموقع على الخريطة").count(), 0);
    const regionLink = link(page, `regions:${region}`);
    await regionLink.press("Enter");
    await page.getByText("الفترة المسجّلة", { exact: true }).waitFor();
    await button(page, "إغلاق تفاصيل الإقليم").press("Enter");
    await page.waitForFunction(key => document.activeElement?.dataset.atlasRecordLink === key, `regions:${region}`);
    await button(site, "إغلاق تفاصيل الموقع").press("Enter");
    await page.waitForFunction(key => document.activeElement?.dataset.atlasRecordLink === key, `locations:${place}:int-06-shared-event-place`);
    await period.click();
    await page.getByLabel("التقويم").selectOption("hijri");
    assert.equal(await page.getByLabel("السنة", { exact: true }).inputValue(), "6");
    await page.getByLabel("عرض الخط الزمني").selectOption("historical-progress");
    await button(page, "البحث في الأطلس").click();
    await details.getByRole("heading", { name: /تدوين سجل التأسيس/ }).waitFor();
    await page.screenshot({ path: join(output, `progress-${width}.png`), animations: "disabled" });
    if (width === 320) {
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      await page.screenshot({ path: join(output, "progress-320-enlarged.png"), animations: "disabled" });
      assert.ok(await details.evaluate(element => element.scrollWidth - element.clientWidth <= 1));
      assert.ok(await details.evaluate(element => element.parentElement.clientHeight >= 130));
    }
    await button(details, "إغلاق الأحداث").click();
    assert.ok(await page.getByLabel("الأحداث المشتركة فقط").isChecked());
    await button(page, "المواقع").click();
    await page.getByRole("searchbox", { name: "البحث في المواقع التاريخية" }).fill("موضع السجل المجهول");
    await button(page, /موضع السجل المجهول/).first().click();
    await site.getByText("الموضع التاريخي غير معروف.", { exact: true }).waitFor();
    await page.close();
    console.log(`Atlas ${width} × ${height} passed shared events, calendar, place search, and keyboard return.`);

    const admin = await openPage(browser, width, height, "/admin", errors);
    const form = await openEditor(admin, "locations", place);
    await toggleDisclosure(form, "معاينة تاريخ الموقع");
    const preview = form.locator("details").filter({ has: admin.getByLabel("نسخة معاينة التاريخ") }).last();
    for (const snapshot of ["published", "saved", "working"]) {
      await form.getByLabel("نسخة معاينة التاريخ").selectOption(snapshot);
      await preview.getByRole("heading", { name: "فترات الأقاليم عبر الأحداث" }).waitFor();
    }
    await admin.screenshot({ path: join(output, `admin-place-${width}.png`), animations: "disabled" });
    await admin.close();
    console.log(`Places preview ${width} × ${height} passed all three snapshots.`);
  }
}

async function verifyEditorial(browser, errors, read, initial) {
  const endpoint = target + "/api/studio-data";
  const admin = await openPage(browser, 1440, 900, "/admin", errors);
  const publicPage = await openPage(browser, 1440, 900, "/", errors);
  const post = operation => admin.waitForResponse(response => response.url() === endpoint && response.ok() &&
    response.request().method() === "POST" && response.request().postDataJSON().operation === operation);
  async function visitEvent(page, id) {
    await page.reload({ waitUntil: "domcontentloaded" });
    await openAtlasEvents(page);
    await link(page, `events:${id}`).click();
    const details = page.getByRole("region", { name: "الأحداث", exact: true });
    await details.waitFor();
    return details;
  }
  async function stageAndSave(form) {
    await button(form, "إضافة إلى مراجعة التغييرات").click();
    const saved = post("edit");
    await button(admin, "حفظ المسودة").click();
    await saved;
  }
  let form = await openEditor(admin, "events", founding);
  let section = await openEditorSection(form, "روابط الأحداث");
  await button(section, "فتح استيراد روابط الأحداث والترقية").click();
  await button(admin, "معاينة الترقية إلى الإصدار 5").click();
  const upgraded = post("apply-import");
  await button(admin, "تطبيق الاستيراد على المسودة").click();
  await upgraded;
  assert.equal((await read("draft")).dataset.schemaVersion, 5);
  assert.equal((await read("published")).dataset.schemaVersion, 1);

  form = await openEditor(admin, "events", founding);
  section = await openEditorSection(form, "روابط الأحداث");
  await button(section, "إضافة رابط حدث").click();
  let editor = section.locator("[data-studio-related^='event-relations:']");
  await editor.getByLabel("الحدث المشار إليه").selectOption(expansion);
  const id = await editor.getAttribute("data-studio-record");
  await editor.getByLabel("لفظ المصدر").fill("لفظ أولي خيالي");
  await toggleDisclosure(form, "معاينة روابط الحدث");
  const version = form.getByLabel("نسخة معاينة التاريخ");
  const preview = form.locator(".admin-profile-preview:visible");
  await preview.getByRole("heading", { name: "الأحداث المرتبطة" }).waitFor();
  await version.selectOption("saved");
  await preview.getByRole("heading", { name: "الأحداث المرتبطة" }).waitFor({ state: "hidden" });
  await version.selectOption("published");
  assert.equal(await preview.getByRole("heading", { name: "الأحداث المرتبطة" }).count(), 0);
  await stageAndSave(form);
  const queue = admin.getByRole("region", { name: "المراجعة التحريرية" });
  const item = queue.locator(`[data-review-record="event-relations:${id}"][data-review-status]`);
  await item.waitFor();
  assert.ok(await button(admin, "نشر المسودة").isDisabled());
  await queue.getByLabel("اسم المراجع").fill("مراجع الاختبار");
  if (await item.getAttribute("open") === null) await item.locator(":scope > summary").click();
  await button(item, "إرسال للمراجعة").click();
  await item.getByLabel("ملاحظات المراجعة أو سبب الرفض").fill("رابط خيالي يفتقر إلى الاستشهاد.");
  await button(item, "رفض المراجعة").click();
  await queue.locator('[data-review-status="rejected"]').waitFor();
  const rejected = (await read("draft")).dataset.collections["event-relations"][0];
  let live = await visitEvent(publicPage, founding);
  assert.equal(await live.getByRole("heading", { name: "الأحداث المرتبطة" }).count(), 0);

  form = await openEditor(admin, "events", founding);
  section = await openEditorSection(form, "روابط الأحداث");
  editor = section.locator(`[data-studio-record="${id}"]`);
  if (await editor.getAttribute("open") === null) await editor.locator(":scope > summary").click();
  await editor.getByLabel("لفظ المصدر").fill("لفظ الرابط التجريبي المصحّح");
  const citations = editor.locator("[data-evidence-picker]");
  if (await citations.getAttribute("open") === null) await citations.locator(":scope > summary").click();
  await citations.getByText("إرفاق استشهاد", { exact: true }).click();
  await citations.getByRole("searchbox").fill(citationId);
  await citations.locator(`[data-citation-id="${citationId}"]`).check();
  await toggleDisclosure(form, "معاينة روابط الحدث");
  await toggleDisclosure(preview, "استشهادات الرابط إلى هذا الحدث");
  await preview.getByText(locator, { exact: true }).waitFor();
  await form.getByLabel("حدث المعاينة").selectOption(expansion);
  await toggleDisclosure(preview, "استشهادات الرابط من هذا الحدث");
  await preview.getByText(locator, { exact: true }).waitFor();
  await admin.screenshot({ path: join(output, "admin-working-incoming.png"), animations: "disabled" });
  await version.selectOption("saved");
  await toggleDisclosure(preview, "استشهادات الرابط من هذا الحدث");
  await preview.getByText("لفظ أولي خيالي", { exact: true }).waitFor();
  await stageAndSave(form);
  const corrected = await read("draft");
  const sent = corrected.dataset.collections["event-relations"][0];
  const stale = await fetch(endpoint, { method: "POST", headers: { origin: target, "content-type": "application/json" },
    body: JSON.stringify({ operation: "review", baseRevision: corrected.workspaceRevision, reviewer: "QA",
      targets: [{ collection: "event-relations", id, kind: "upsert", revision: rejected.revision }],
      decision: "approve", checklistConfirmed: true }) });
  assert.equal(stale.status, 409);
  await approveInAdmin(admin);
  assert.equal((await read("published")).dataset.schemaVersion, 1);
  const publication = post("publish");
  await button(admin, "نشر المسودة").click();
  await publication;
  const released = await read("published");
  assert.equal(released.dataset.collections["event-relations"][0].revision, sent.revision);
  live = await visitEvent(publicPage, founding);
  await toggleDisclosure(live, "استشهادات الرابط إلى هذا الحدث");
  await live.getByText(locator, { exact: true }).waitFor();
  await link(publicPage, `events:${expansion}`).click();
  await toggleDisclosure(live, "استشهادات الرابط من هذا الحدث");
  await live.getByText(locator, { exact: true }).waitFor();
  await publicPage.screenshot({ path: join(output, "published-incoming.png"), animations: "disabled" });
  await button(live, "رجوع إلى السجل السابق").press("Enter");
  await publicPage.waitForFunction(key => document.activeElement?.dataset.atlasRecordLink === key, `events:${expansion}`);

  const restore = post("rollback-publication");
  await button(admin, "استعادة النشر السابق").click();
  await restore;
  const restored = await read("published");
  assert.deepEqual(restored.dataset, initial.dataset);
  assert.deepEqual((await read("draft")).dataset.collections["event-relations"], [sent]);
  live = await visitEvent(publicPage, founding);
  assert.equal(await live.getByRole("heading", { name: "الأحداث المرتبطة" }).count(), 0);
  console.log(JSON.stringify({ linkId: id, rejectedRevision: rejected.revision, correctedRevision: sent.revision,
    savedDraft: corrected.revision, publication: released.revision, restored: restored.revision }));
}

if (mode === "prepare") await prepare(target);
else {
  assert.match(target, /^http:\/\/127\.0\.0\.1:\d+$/u);
  assert.ok(mode === "verify" && output);
  const read = async kind => {
    const response = await fetch(`${target}/api/studio-data?snapshot=${kind}`);
    assert.equal(response.status, 200);
    return response.json();
  };
  const initial = await read("draft");
  assert.equal(initial.writable, true);
  assert.equal(initial.workspaceRevision, 0);
  assert.ok(initial.dataset.collections.citations.some(row => row.id === citationId && row.locator.value === locator));
  await mkdir(output, { recursive: true });
  const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
  const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  const errors = [];
  try {
    await verifyNavigation(browser, errors);
    console.log("Passed Atlas and Places preview navigation at all four RTL widths.");
    await verifyEditorial(browser, errors, read, initial);
    assert.deepEqual(errors, []);
    console.log(`Chromium ${browser.version()}. Event links passed review, publication, and restore with zero page errors.`);
  } catch (error) {
    for (const [index, page] of browser.contexts().flatMap(context => context.pages()).entries()) {
      await page.screenshot({ path: join(output, `failure-${index + 1}.png`), timeout: 5_000 }).catch(() => {});
    }
    throw error;
  } finally { await browser.close(); }
}
