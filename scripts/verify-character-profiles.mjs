import assert from "node:assert/strict";
import { mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { approveInAdmin, openAdminScope, openEditorSection } from "./editorial-qa.mjs";

const [mode, target, output] = process.argv.slice(2);
const personId = "int-03-test-character";
const sourceId = "int-03-test-source";
const citationId = "int-03-test-citation";
const name = "كاتبة السيرة التجريبية";
const alias = "صاحبة النص التجريبي";
const earlier = "النبذة التجريبية السابقة";
const unsourced = "سطر تجريبي قبل إرفاق الدليل";
const corrected = "نصٌّ عربيّ موثّق في تجربة الملف";
const locator = "قسم التجربة، السطر ٣";
const scopes = [[1440, 900], [768, 1024], [390, 844], [320, 640]];
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const require = createRequire(import.meta.url);

async function prepare(directory) {
  const root = await realpath(directory);
  assert.match(relative(await realpath(tmpdir()), root), /^studio-int03-[a-f0-9]+$/u);
  await assert.rejects(stat(join(root, ".studio-data")), { code: "ENOENT" });
  const at = "2026-12-13T12:00:00.000Z";
  const metadata = { schemaVersion: 1, createdAt: at, updatedAt: at, revision: 1, editorialStatus: "published" };
  const values = {
    characters: { ...metadata, id: personId, name: { ar: name, en: "Synthetic profile author" }, color: "#50776a",
      aliases: [{ ar: alias }], citationIds: [citationId], biography: { ar: earlier }, biographyCitationIds: [citationId] },
    sources: { ...metadata, id: sourceId, title: { ar: "مصدر السيرة التجريبية" }, authors: [], rights: "Synthetic fixture", kind: "dataset" },
    citations: { ...metadata, id: citationId, sourceId, claim: { ar: corrected }, locator: { kind: "section", value: locator } },
  };
  await Promise.all(Object.entries(values).map(async ([collection, record]) => {
    const path = join(root, "data", `${collection}.json`);
    const rows = JSON.parse(await readFile(path, "utf8"));
    assert.ok(!rows.some(row => row.id === record.id));
    await writeFile(path, JSON.stringify([...rows, record], null, 2) + "\n");
  }));
}

async function withChromium(run) {
  assert.match(target, /^http:\/\/127\.0\.0\.1:\d+$/u);
  assert.ok(output);
  await mkdir(output, { recursive: true });
  const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
  const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  try { await run(browser); }
  catch (error) {
    for (const [index, page] of browser.contexts().flatMap(context => context.pages()).entries()) {
      await page.screenshot({ path: join(output, `failure-${index + 1}.png`), timeout: 5_000 }).catch(() => {});
    }
    throw error;
  } finally { await browser.close(); }
}

async function verify(browser) {
  const endpoint = target + "/api/studio-data";
  const read = async kind => {
    const response = await fetch(`${endpoint}?snapshot=${kind}`);
    assert.equal(response.status, 200);
    return response.json();
  };
  const person = snapshot => snapshot.dataset.collections.characters.find(row => row.id === personId);
  const initial = await read("draft");
  assert.equal(initial.workspaceRevision, 0);
  assert.equal(initial.writable, true);
  assert.equal(person(initial).biography.ar, earlier);
  const errors = [];
  const screenshot = (page, file) => page.screenshot({ path: join(output, file + ".png"), animations: "disabled" });
  const open = async (width, height, admin = false) => {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width <= 390, locale: "ar",
      reducedMotion: "reduce", serviceWorkers: "block" });
    page.on("pageerror", error => errors.push(error.message));
    page.on("dialog", dialog => dialog.accept());
    await page.goto(target + (admin ? "/admin" : "/"), { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
    if (admin) await page.locator(".map-viewport[data-raster-status=ready]").waitFor();
    return page;
  };
  const admin = await open(1440, 900, true);
  const publicPage = await open(1440, 900);
  const inspector = page => page.locator("#admin-inspector");
  const bio = page => page.getByRole("region", { name: "الشخصيات", exact: true }).locator(".character-profile");
  const readProfile = async (page, words) => {
    const url = `${target}/#character=${personId}`;
    if (page.url() === url) await page.reload({ waitUntil: "domcontentloaded" });
    else await page.goto(url, { waitUntil: "domcontentloaded" });
    const contents = words === corrected ? bio(page).locator(".biography-document") : bio(page);
    await contents.getByText(words, { exact: true }).waitFor();
  };
  const record = async page => {
    const records = await openAdminScope(page, "characters");
    await records.getByRole("searchbox").fill(alias);
    await records.getByRole("button", { name: new RegExp(name) }).click();
    await inspector(page).locator(`form[data-studio-record="${personId}"]`).waitFor();
    return inspector(page);
  };
  const reviewQueue = admin.getByRole("region", { name: "المراجعة التحريرية" });
  const row = reviewQueue.locator(`[data-review-record="characters:${personId}"][data-review-status]`);
  const preview = async (panel, mode, text) => {
    const disclosure = panel.getByText("معاينة الملف الشخصي", { exact: true });
    if (!await disclosure.evaluate(element => element.parentElement.open)) await disclosure.click();
    await panel.getByLabel("نسخة معاينة الملف").selectOption(mode);
    const content = panel.locator(text === earlier ? ".admin-profile-preview" : ".admin-profile-preview .biography-document");
    await content.getByText(text, { exact: true }).waitFor();
  };
  const commit = async panel => {
    await button(panel, "إضافة إلى مراجعة التغييرات").click();
    const saved = admin.waitForResponse(response => response.url() === endpoint && response.request().method() === "POST" && response.ok());
    await button(admin, "حفظ المسودة").click();
    await saved;
    await row.waitFor();
  };

  await readProfile(publicPage, earlier);
  await button(admin.getByRole("navigation", { name: "مساحات الإدارة" }), "المراجعة").click();
  await button(admin, "التصدير والاستيراد").click();
  await button(admin, "معاينة الترقية إلى الإصدار 3").click();
  await admin.getByText("تغييرات السجلات: 0.", { exact: true }).waitFor();
  const upgraded = admin.waitForResponse(response => response.url() === endpoint && response.request().method() === "POST" && response.ok());
  await button(admin, "تطبيق الاستيراد على المسودة").click();
  await upgraded;
  assert.equal((await read("draft")).dataset.schemaVersion, 3);
  assert.equal((await read("published")).dataset.schemaVersion, 1);

  let panel = await record(admin);
  let fields = await openEditorSection(panel, "الملف والسيرة المنسّقة");
  await button(fields.locator('[data-studio-field="ar"]'), "إضافة كتلة").click();
  await fields.getByRole("textbox", { name: "النص 1", exact: true }).fill(unsourced);
  await preview(panel, "working", unsourced);
  await preview(panel, "saved", earlier);
  await preview(panel, "published", earlier);
  await commit(panel);
  const beforeRejection = await read("draft");
  await reviewQueue.getByLabel("اسم المراجع").fill("مراجع الاختبار");
  if (await row.getAttribute("open") === null) await row.locator(":scope > summary").click();
  await button(row, "إرسال للمراجعة").click();
  await row.getByLabel("ملاحظات المراجعة أو سبب الرفض").fill("أضف استشهادًا إلى الفقرة.");
  await button(row, "رفض المراجعة").click();
  await admin.locator('[data-review-status="rejected"]').waitFor();
  await readProfile(publicPage, earlier);

  panel = await record(admin);
  fields = await openEditorSection(panel, "الملف والسيرة المنسّقة");
  const text = fields.getByRole("textbox", { name: "النص 1", exact: true });
  await text.fill(corrected);
  await text.press("End");
  await button(fields, "عريض").click();
  await button(fields, "إدراج استشهاد عند المؤشر").click();
  await fields.locator("summary").filter({ hasText: /^استشهاد 2/ }).click();
  await fields.getByText("إرفاق استشهاد", { exact: true }).click();
  await fields.getByRole("searchbox").fill(citationId);
  await fields.locator(`[data-citation-id="${citationId}"]`).check();
  await preview(panel, "working", corrected);
  await panel.locator(".admin-profile-preview .biography-document").scrollIntoViewIfNeeded();
  await screenshot(admin, "working-preview");
  await commit(panel);
  const correctedDraft = await read("draft");
  const correctionRevision = person(correctedDraft).revision;
  assert.notEqual(correctionRevision, person(beforeRejection).revision);
  const stale = await fetch(endpoint, { method: "POST", headers: { origin: target, "content-type": "application/json" },
    body: JSON.stringify({ operation: "review", baseRevision: correctedDraft.workspaceRevision, decision: "approve", reviewer: "QA",
      checklistConfirmed: true, targets: [{ collection: "characters", id: personId, revision: person(beforeRejection).revision, kind: "upsert" }] }) });
  assert.equal(stale.status, 409);
  panel = await record(admin);
  await preview(panel, "saved", corrected);
  await preview(panel, "published", earlier);
  await button(admin.getByRole("navigation", { name: "مساحات الإدارة" }), "المراجعة").click();
  await button(admin, "التغييرات").click();
  await approveInAdmin(admin);
  await readProfile(publicPage, earlier);
  await button(admin, "نشر المسودة").click();
  await button(admin, "استعادة النشر السابق").waitFor();
  const released = await read("published");
  assert.equal(released.dataset.schemaVersion, 3);
  assert.equal(person(released).revision, correctionRevision);

  for (const [width, height] of scopes) {
    const page = await open(width, height);
    await button(page, "البحث في الأطلس").click();
    await button(page, "الشخصيات").press("Enter");
    const search = page.getByRole("searchbox", { name: "البحث في الشخصيات" });
    await search.fill(alias);
    const result = page.getByRole("button", { name, exact: true });
    if (width <= 390) await result.tap(); else await result.press("Enter");
    assert.equal(new URL(page.url()).hash, `#character=${personId}`);
    const profile = bio(page);
    await profile.locator("strong").filter({ hasText: corrected }).waitFor();
    const marker = profile.getByRole("button", { name: /استشهاد عند المقطع/ });
    await marker.press("Enter");
    const evidence = profile.getByRole("region", { name: "دليل السيرة" });
    await evidence.getByText(locator, { exact: true }).waitFor();
    await writeFile(join(output, `evidence-aria-${width}.txt`), await evidence.ariaSnapshot());
    await screenshot(page, `profile-evidence-${width}`);
    await button(profile, "إغلاق الدليل").press("Enter");
    assert.ok(await marker.evaluate(element => document.activeElement === element));
    await button(page, "إغلاق الشخصيات").press("Enter");
    assert.equal(await search.inputValue(), alias);
    await page.waitForFunction(id => document.activeElement?.getAttribute("data-character-opener") === id, personId);
    if (width === 320) {
      await readProfile(page, corrected);
      await page.locator("html").evaluate(element => { element.style.fontSize = "200%"; });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await screenshot(page, "profile-320-enlarged");
    }
    await page.close();
    if (width !== 1440) {
      const editorPage = await open(width, height, true);
      const editorPanel = await record(editorPage);
      const section = await openEditorSection(editorPanel, "الملف والسيرة المنسّقة");
      const textField = section.getByRole("textbox", { name: "النص 1", exact: true });
      assert.equal(await textField.inputValue(), corrected);
      await textField.scrollIntoViewIfNeeded();
      await screenshot(editorPage, `editor-${width}`);
      await preview(editorPanel, "published", corrected);
      await editorPanel.locator(".admin-profile-preview .biography-document").scrollIntoViewIfNeeded();
      await screenshot(editorPage, `editor-preview-${width}`);
      await editorPage.close();
    }
  }
  const noMap = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "ar", serviceWorkers: "block" });
  await noMap.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type.startsWith("webgl") ? null : getContext.call(this, type, ...args);
    };
  });
  await readProfile(noMap, corrected);
  await noMap.goto(`${target}/#character=missing-int-03-record`);
  await noMap.getByText("الشخصية المطلوبة غير متاحة في النسخة المنشورة.", { exact: true }).waitFor();
  await noMap.getByRole("searchbox", { name: "البحث في الشخصيات" }).waitFor();
  await screenshot(noMap, "missing-profile");

  await button(admin, "استعادة النشر السابق").click();
  await button(admin, "استعادة النشر السابق").waitFor({ state: "hidden" });
  await readProfile(publicPage, earlier);
  const restored = await read("published");
  const finalDraft = await read("draft");
  assert.equal(restored.dataset.schemaVersion, 1);
  assert.equal(finalDraft.dataset.schemaVersion, 3);
  assert.equal(person(finalDraft).revision, correctionRevision);
  assert.deepEqual(errors, []);
  const receipt = { browser: browser.version(), initial: initial.revision, correctionRevision, releaseRevision: released.revision,
    restoredRevision: restored.revision, savedDraftRevision: finalDraft.revision, scopes, errors };
  await writeFile(join(output, "receipt.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log(receipt);
}

async function offline(browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar", reducedMotion: "reduce" });
  const snapshot = await (await fetch(target + "/api/studio-data?snapshot=published")).json();
  const person = snapshot.dataset.collections.characters.find(row => row.biography?.ar) ?? snapshot.dataset.collections.characters[0];
  assert.ok(person && !snapshot.writable);
  const page = await context.newPage();
  const url = `${target}/#character=${person.id}`;
  await page.goto(url, { waitUntil: "domcontentloaded" });
  const heading = view => view.getByRole("region", { name: "الشخصيات", exact: true })
    .getByRole("heading", { name: person.name.ar, exact: true });
  await heading(page).waitFor();
  await button(page, "إعدادات الخريطة").click();
  await page.locator("[data-offline-ready=true]").waitFor({ timeout: 40_000 });
  await context.setOffline(true);
  const reopened = await context.newPage();
  assert.ok((await reopened.goto(url, { waitUntil: "domcontentloaded" }))?.ok());
  await heading(reopened).waitFor();
  assert.equal(new URL(reopened.url()).hash, `#character=${person.id}`);
  await reopened.screenshot({ path: join(output, "offline-profile.png"), animations: "disabled" });
  console.log(`Production offline profile reopened in Chromium ${browser.version()}.`);
}

if (mode === "prepare") await prepare(target);
else if (mode === "verify") await withChromium(verify);
else if (mode === "offline") await withChromium(offline);
else throw new Error("Use prepare, verify or offline.");
