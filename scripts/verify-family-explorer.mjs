import assert from "node:assert/strict";
import { mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { performance } from "node:perf_hooks";
import { approveInAdmin, openAdminScope, openEditorSection } from "./editorial-qa.mjs";

const [mode, target, output] = process.argv.slice(2);
const require = createRequire(import.meta.url);
const child = "int-04-child";
const parent = "int-04-parent";
const alternative = "int-04-other-parent";
const disputedChild = "int-04-disputed-child";
const citationId = "int-04-evidence-main";
const alternativeCitation = "int-04-evidence-other";
const sourceId = "int-04-evidence-source";
const name = "صاحبة الشجرة التجريبية";
const parentName = "الوالد التجريبي";
const locator = "دفتر التجربة، ص ١٧، س ٣";
const at = "2026-12-13T12:00:00.000Z";
const metadata = { schemaVersion: 1, createdAt: at, updatedAt: at, revision: 1, editorialStatus: "published" };
const scopes = [[1440, 900], [768, 1024], [390, 844], [320, 640]];
const button = (scope, name) => scope.getByRole("button", { name, exact: true });

async function prepare(directory) {
  const root = await realpath(directory);
  assert.match(relative(await realpath(tmpdir()), root), /^studio-int04-[a-f0-9]+$/u);
  await assert.rejects(stat(join(root, ".studio-data")), { code: "ENOENT" });
  const person = (id, ar) => ({ ...metadata, id, name: { ar }, color: "#50776a", aliases: [], citationIds: [citationId] });
  const values = {
    characters: [person(child, name), person(parent, parentName), person(alternative, "الطرف البديل التجريبي"),
      person(disputedChild, "الطفلة التجريبية ذات الأقوال المتعارضة")],
    sources: [{ ...metadata, id: sourceId, kind: "dataset", title: { ar: "مصدر اختبار القرابة" }, authors: [], rights: "Synthetic fixture" }],
    citations: [
      { ...metadata, id: citationId, sourceId, claim: { ar: "القول الأول في القرابة التجريبية" }, locator: { kind: "page", value: locator } },
      { ...metadata, id: alternativeCitation, sourceId, claim: { ar: "القول البديل في القرابة التجريبية" },
        locator: { kind: "page", value: "دفتر التجربة، ص ١٨، س ٣" } },
    ],
  };
  for (const [collection, records] of Object.entries(values)) {
    const path = join(root, "data", collection + ".json");
    const rows = JSON.parse(await readFile(path, "utf8"));
    assert.ok(records.every(record => !rows.some(row => row.id === record.id)));
    await writeFile(path, JSON.stringify([...rows, ...records], null, 2) + "\n");
  }
}

async function verify(browser) {
  const endpoint = target + "/api/studio-data";
  const read = async kind => {
    const response = await fetch(endpoint + "?snapshot=" + kind);
    assert.equal(response.status, 200);
    return response.json();
  };
  const run = body => fetch(endpoint, { method: "POST", headers: { origin: target, "content-type": "application/json" },
    body: JSON.stringify(body) });
  const initial = await read("draft");
  assert.equal(initial.workspaceRevision, 0);
  assert.equal(initial.writable, true);
  assert.equal(initial.dataset.schemaVersion, 1);
  assert.ok(initial.dataset.collections.characters.some(row => row.id === child && row.name.ar === name));
  assert.equal(initial.dataset.collections.sources.find(row => row.id === sourceId)?.rights, "Synthetic fixture");
  const errors = [];
  const open = async (width, height, path = "/") => {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar", hasTouch: width <= 390,
      reducedMotion: "reduce", serviceWorkers: "block" });
    page.on("pageerror", error => errors.push(error.message));
    page.on("dialog", dialog => dialog.accept());
    await page.goto(target + path, { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    if (path === "/admin") await page.locator(".map-viewport[data-raster-status=ready]").waitFor();
    return page;
  };
  const screenshot = (page, file) => page.screenshot({ path: join(output, file + ".png"), animations: "disabled" });
  const admin = await open(1440, 900, "/admin");
  const navigation = admin.getByRole("navigation", { name: "مساحات الإدارة" });
  const queue = admin.getByRole("region", { name: "المراجعة التحريرية" });
  const family = page => page.locator(".family-explorer:visible");
  const reviewRequest = () => admin.waitForResponse(response => response.url() === endpoint && response.request().method() === "POST" && response.ok());
  const showRecord = async (page, id, label) => {
    const records = await openAdminScope(page, "characters");
    await records.getByRole("searchbox").fill(label);
    await records.getByRole("button", { name: new RegExp(label) }).click();
    const panel = page.locator("#admin-inspector");
    await panel.locator(`form[data-studio-record="${id}"]`).waitFor();
    return panel;
  };
  const modePreview = async (panel, version, visibleParent) => {
    const profile = panel.getByText("معاينة الملف الشخصي", { exact: true });
    if (!await profile.evaluate(element => element.parentElement.open)) await profile.click();
    await panel.getByLabel("نسخة معاينة الملف").selectOption(version);
    const summary = panel.getByText("معاينة شجرة القرابة", { exact: true });
    if (!await summary.evaluate(element => element.parentElement.open)) await summary.click();
    const result = family(panel);
    if (visibleParent) await result.locator(`[data-person-id="${parent}"]`).waitFor();
    else if (visibleParent === false) await result.getByText("لا توجد روابط قرابة موثقة في سجل الشخصية.").waitFor();
    else await result.waitFor();
    return result;
  };
  const stageAndSave = async panel => {
    await button(panel, "إضافة إلى مراجعة التغييرات").click();
    const saved = reviewRequest();
    await button(admin, "حفظ المسودة").click();
    await saved;
  };

  await button(navigation, "المراجعة").click();
  await button(admin, "التصدير والاستيراد").click();
  await button(admin, "معاينة الترقية إلى الإصدار 4").click();
  await admin.getByText("تغييرات السجلات: 0.", { exact: true }).waitFor();
  const upgraded = reviewRequest();
  await button(admin, "تطبيق الاستيراد على المسودة").click();
  await upgraded;
  assert.equal((await read("published")).dataset.schemaVersion, 1);
  assert.equal((await read("draft")).dataset.schemaVersion, 4);

  let panel = await showRecord(admin, child, name);
  let fields = await openEditorSection(panel, "ادعاءات القرابة");
  await button(fields, "إضافة ادعاء قرابة").click();
  let claim = fields.locator('[data-studio-related^="relationship-claims:"]');
  await claim.locator('[data-studio-field~="fromPersonId"] select').selectOption(parent);
  await claim.locator('select[data-studio-field="parentRole"]').selectOption("father");
  await claim.locator('select[data-studio-field="confidence"]').selectOption("documented");
  const claimId = await claim.getAttribute("data-studio-record");
  await stageAndSave(panel);
  const item = queue.locator(`[data-review-record="relationship-claims:${claimId}"][data-review-status]`);
  await item.waitFor();
  await queue.getByLabel("اسم المراجع").fill("مراجع الاختبار");
  if (await item.getAttribute("open") === null) await item.locator(":scope > summary").click();
  await button(item, "إرسال للمراجعة").click();
  await item.getByLabel("ملاحظات المراجعة أو سبب الرفض").fill("أضف موضع الدليل.");
  await button(item, "رفض المراجعة").click();
  await admin.locator('[data-review-status="rejected"]').waitFor();
  console.log("Synthetic unproven claim saved and rejected.");
  const rejected = (await read("draft")).dataset.collections["relationship-claims"].find(row => row.id === claimId);

  panel = await showRecord(admin, child, name);
  fields = await openEditorSection(panel, "ادعاءات القرابة");
  claim = fields.locator(`[data-studio-record="${claimId}"]`);
  if (await claim.getAttribute("open") === null) await claim.locator(":scope > summary").click();
  await claim.getByText(/^استشهادات القرابة/).click();
  await claim.getByText("إرفاق استشهاد", { exact: true }).click();
  await claim.getByRole("searchbox").fill(citationId);
  await claim.locator(`[data-citation-id="${citationId}"]`).check();
  await claim.getByText(locator, { exact: true }).waitFor();
  await modePreview(panel, "working", true);
  await modePreview(panel, "saved", false);
  await modePreview(panel, "published", false);
  await stageAndSave(panel);
  const corrected = await read("draft");
  const correctionRevision = corrected.dataset.collections["relationship-claims"].find(row => row.id === claimId).revision;
  assert.notEqual(correctionRevision, rejected.revision);
  assert.equal((await run({ operation: "review", baseRevision: corrected.workspaceRevision, reviewer: "QA",
    decision: "approve", checklistConfirmed: true,
    targets: [{ collection: "relationship-claims", id: claimId, kind: "upsert", revision: rejected.revision }] })).status, 409);

  panel = await showRecord(admin, parent, parentName);
  fields = await openEditorSection(panel, "ادعاءات القرابة");
  await fields.locator(`[data-studio-record="${claimId}"]`).waitFor();
  const inverse = await modePreview(panel, "saved", null);
  await inverse.getByLabel("اتجاه الشجرة").selectOption("descendants");
  await inverse.locator(`[data-person-id="${child}"]`).waitFor();
  await screenshot(admin, "saved-inverse-preview");
  console.log("Exact citation and inverse saved preview verified.");

  const dispute = (id, personId, citation) => ({ collection: "relationship-claims", id, kind: "upsert", expectedRevision: null,
    record: { ...metadata, id, fromPersonId: personId, toPersonId: disputedChild, kind: "parentage", parentRole: "father",
      disputeId: "int-04-test-dispute", confidence: "disputed", citationIds: [citation] } });
  const additions = await run({ operation: "edit", baseRevision: (await read("draft")).workspaceRevision,
    changes: [dispute("int-04-parent-alternative-one", parent, citationId), dispute("int-04-parent-alternative-two", alternative, alternativeCitation)] });
  assert.equal(additions.status, 200);
  await admin.reload({ waitUntil: "domcontentloaded" });
  await admin.locator(".map-viewport[data-raster-status=ready]").waitFor();
  await button(navigation, "المراجعة").click();
  await button(admin, "التغييرات").click();
  await approveInAdmin(admin);
  const beforeRelease = await open(1440, 900, "/#character=" + child);
  await beforeRelease.getByRole("heading", { name, exact: true }).waitFor();
  assert.equal(await button(beforeRelease, "فتح شجرة القرابة").count(), 0);
  await beforeRelease.close();
  const published = reviewRequest();
  await button(admin, "نشر المسودة").click();
  await published;
  const release = await read("published");
  assert.equal(release.dataset.schemaVersion, 4);
  assert.equal(release.dataset.collections["relationship-claims"].find(row => row.id === claimId).revision, correctionRevision);
  console.log("Reviewed synthetic genealogy published.");

  const familyOpenMs = [];
  for (const [width, height] of scopes) {
    const page = await open(width, height, "/#character=" + child);
    const opener = button(page, "فتح شجرة القرابة");
    await opener.waitFor();
    const started = performance.now();
    if (width <= 390) await opener.tap();
    else await opener.press("Enter");
    const tree = family(page);
    await tree.locator(`[data-person-id="${parent}"]`).waitFor();
    familyOpenMs.push({ width, ms: Math.round(performance.now() - started) });
    assert.equal(new URL(page.url()).hash, "#family=" + child);
    await tree.locator(`.family-branches > [data-person-id="${child}"]`).getByText(name, { exact: true }).waitFor();
    if (width === 1440) {
      await tree.getByLabel("جذر العرض").selectOption(parent);
      assert.equal(await tree.locator(".family-branches > li").count(), 1);
      await tree.getByLabel("جذر العرض").selectOption(child);
      const rootBranch = tree.locator(`[data-person-id="${child}"]`);
      await rootBranch.getByRole("button", { name: "طي فرع " + name }).press("Enter");
      assert.equal(await tree.locator(".family-branches > li").count(), 1);
      await rootBranch.getByRole("button", { name: "توسيع فرع " + name }).press("Enter");
      await tree.locator(`[data-person-id="${parent}"]`).waitFor();
    }
    await button(tree, "عرض قائمة القرابة").press("Enter");
    assert.equal(await tree.locator(".family-branches").getAttribute("data-family-layout"), "list");
    await tree.locator(".family-evidence summary").first().press("Enter");
    await tree.getByText(locator, { exact: true }).waitFor();
    assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await screenshot(page, "family-" + width);
    if (width === 320) {
      await page.locator("html").evaluate(element => { element.style.fontSize = "200%"; });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await screenshot(page, "family-320-enlarged");
      await page.locator("html").evaluate(element => { element.style.fontSize = ""; });
    }
    await button(tree, parentName).press("Enter");
    await page.getByRole("heading", { name: parentName, exact: true }).waitFor();
    await button(page, "رجوع إلى السجل السابق").press("Enter");
    await tree.locator(`[data-person-id="${parent}"]`).waitFor();
    await page.waitForFunction(id => document.activeElement?.getAttribute("data-family-profile") === id, parent);
    assert.equal(await tree.locator(".family-branches").getAttribute("data-family-layout"), "list");
    await button(page, "إغلاق شجرة القرابة").press("Enter");
    await opener.waitFor();
    await page.waitForFunction(() => document.activeElement?.hasAttribute("data-family-opener"));
    const editor = await open(width, height, "/admin");
    const compactPanel = await showRecord(editor, child, name);
    const compactFields = await openEditorSection(compactPanel, "ادعاءات القرابة");
    await compactFields.locator(`[data-studio-record="${claimId}"]`).waitFor();
    await screenshot(editor, "editor-" + width);
    await editor.close();
    await page.close();
  }

  const noMap = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  await noMap.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.startsWith("webgl") ? null : getContext.call(this, kind, ...args);
    };
  });
  await noMap.goto(target + "/#family=" + disputedChild, { waitUntil: "domcontentloaded" });
  const disputePanel = family(noMap);
  await disputePanel.getByText("الأقوال المتعارضة والعلاقات غير المؤكدة").click();
  assert.equal(await disputePanel.locator(".family-branches [data-person-id]").count(), 1);
  await disputePanel.getByText(/الطرف البديل التجريبي.*أب/).waitFor();
  await writeFile(join(output, "disputes-aria.txt"), await disputePanel.ariaSnapshot());
  await screenshot(noMap, "disputes-no-webgl");

  const draftBeforeRestore = await read("draft");
  const restored = reviewRequest();
  await button(admin, "استعادة النشر السابق").click();
  await restored;
  const old = await read("published");
  const kept = await read("draft");
  assert.deepEqual(old.dataset, initial.dataset);
  assert.equal(kept.revision, draftBeforeRestore.revision);
  assert.equal(kept.dataset.collections["relationship-claims"].length, 3);
  assert.deepEqual(errors, []);
  console.log({ browser: browser.version(), correctionRevision, publication: release.revision, restored: old.revision,
    savedDraft: kept.revision, familyOpenMs, errors });
}

async function verifyProductionFamily(browser) {
  const seed = await (await fetch(target + "/api/studio-data?snapshot=published")).json();
  assert.equal(seed.writable, false);
  assert.equal(seed.dataset.schemaVersion, 1);
  const person = seed.dataset.collections.characters[0];
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar", reducedMotion: "reduce" });
  const page = await context.newPage();
  const started = performance.now();
  await page.goto(target + "/", { waitUntil: "domcontentloaded" });
  await page.locator(".map-viewport[data-raster-status=ready]").waitFor();
  const coldAtlasRasterMs = Math.round(performance.now() - started);
  await button(page, "إعدادات الخريطة").click();
  await page.locator("[data-offline-ready=true]").waitFor({ timeout: 45_000 });
  await context.setOffline(true);
  const reopened = await context.newPage();
  const address = target + "/#family=" + person.id;
  assert.ok((await reopened.goto(address, { waitUntil: "domcontentloaded" }))?.ok());
  await reopened.getByRole("heading", { name: /شجرة القرابة/ }).waitFor();
  await reopened.locator(".family-explorer").getByRole("status").getByText("لا توجد روابط قرابة موثقة في سجل الشخصية.").waitFor();
  assert.equal(reopened.url(), address);
  await reopened.screenshot({ path: join(output, "offline-family.png"), animations: "disabled" });
  console.log({ browser: browser.version(), coldAtlasRasterMs, offlineFamily: true, packagedSnapshotVersion: seed.dataset.schemaVersion });
}

if (mode === "prepare") await prepare(target);
else {
  assert.ok(mode === "verify" || mode === "production");
  assert.match(target, /^http:\/\/127\.0\.0\.1:\d+$/u);
  assert.ok(output);
  await mkdir(output, { recursive: true });
  const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
  const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  try { await (mode === "verify" ? verify(browser) : verifyProductionFamily(browser)); }
  catch (error) {
    for (const [index, page] of browser.contexts().flatMap(context => context.pages()).entries()) {
      await page.screenshot({ path: join(output, `failure-${index + 1}.png`), timeout: 5_000 }).catch(() => {});
    }
    throw error;
  } finally { await browser.close(); }
}
