import assert from "node:assert/strict";
import { mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { approveFixture, approveInAdmin, openAdminScope, openEditorSection } from "./editorial-qa.mjs";

const [mode, target, output] = process.argv.slice(2);
const require = createRequire(import.meta.url);
const narrator = "qa-valley-narrator";
const scribe = "qa-valley-scribe";
const founding = "qa-valley-founding-record";
const expansion = "qa-valley-expansion-record";
const place = "qa-valley-unlocated";
const claim = "int-08-valley-family";
const citation = "int-08-valley-alias";
const locator = "INT-08 fictional place alias, section 8";
const unsupported = "مصباح المراجعة القديم";
const corrected = "شُعلة المراجعة";
const sizes = [[1440, 900], [768, 1024], [390, 844], [320, 640]];
const button = (scope, name) => scope.getByRole("button", { name, exact: typeof name === "string" });
const result = (scope, key) => scope.locator(`button[data-discovery-focus="${key}"]:visible`);
const search = page => page.getByRole("searchbox", { name: "البحث في السجلات التاريخية" });
const errors = [];

async function prepare(directory) {
  const root = await realpath(directory);
  assert.match(relative(await realpath(tmpdir()), root), /^studio-int08-[a-f0-9]+$/u);
  const workspace = join(root, ".studio-data");
  await assert.rejects(stat(workspace), { code: "ENOENT" });
  const { makeValleyRoutes, routeMetadata } = require("../.tools/tests/tests/fixtures/route-scenarios.js");
  const { validateDataset } = require("../.tools/tests/src/domain/data-validation.js");
  const { upgradeSnapshot } = require("../.tools/tests/src/domain/data-transfer.js");
  const { StudioWorkspace } = require("../.tools/tests/src/services/studio/workspace.js");
  const fixture = makeValleyRoutes(true).collections;
  fixture.citations.push({ ...routeMetadata(citation), sourceId: fixture.sources[0].id,
    claim: { ar: "يربط الدفتر الخيالي الاسم البديل بالموضع غير المرسوم." }, locator: { kind: "section", value: locator } });
  const merged = {};
  for (const [name, records] of Object.entries(fixture)) {
    const path = join(root, "data", `${name}.json`);
    const base = JSON.parse(await readFile(path, "utf8"));
    const ids = new Set(base.map(row => row.id));
    assert.ok(name === "settings" || records.every(row => !ids.has(row.id)));
    merged[name] = name === "settings" ? base : [...base, ...records.map(row => ({ ...row, editorialStatus: "published" }))];
  }
  const seed = validateDataset({ schemaVersion: 1, collections: merged });
  assert.ok(seed.ok, JSON.stringify(seed.issues));
  for (const [name, rows] of Object.entries(merged)) {
    await writeFile(join(root, "data", `${name}.json`), JSON.stringify(rows, null, 2) + "\n");
  }
  const store = new StudioWorkspace(workspace, seed.data);
  const dataset = upgradeSnapshot(seed.data, 4);
  dataset.collections["relationship-claims"] = [{ ...routeMetadata(claim), kind: "parentage", parentRole: "father",
    fromPersonId: scribe, toPersonId: narrator, confidence: "documented", citationIds: ["qa-valley-citation-narrator"] }];
  const proposal = await store.run({ operation: "preview-import", baseRevision: 0, dataset });
  const draft = await store.run({ operation: "apply-import", baseRevision: 0, dataset, fingerprint: proposal.fingerprint });
  const approved = await approveFixture(draft, await store.read("published"), operation => store.run(operation));
  const published = await store.run({ operation: "publish", baseRevision: approved.workspaceRevision });
  assert.equal(published.dataset.collections["relationship-claims"][0].id, claim);
}

async function open(browser, [width, height], path = "/", { withoutWebGL = false } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, locale: "ar", hasTouch: width <= 390,
    reducedMotion: "reduce", serviceWorkers: "block" });
  page.setDefaultTimeout(15_000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  if (withoutWebGL) await page.addInitScript(() => {
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return kind.startsWith("webgl") ? null : context.call(this, kind, ...args);
    };
  });
  await page.goto(target + path, { waitUntil: "domcontentloaded", timeout: 90_000 });
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  if (width === 320) await page.addStyleTag({ content: "html { font-size: 200% !important }" });
  return page;
}

async function expand(scope, name) {
  const match = typeof name === "string" ? new RegExp(`^${name}$`, "u") : name;
  const summary = scope.locator("summary:visible").filter({ hasText: match });
  if (await summary.evaluate(element => !element.parentElement.open)) await summary.press("Enter");
}

async function atlasSearch(page, query) {
  const control = button(page, "البحث في الأطلس");
  await control.and(page.locator(":enabled")).waitFor();
  if (await control.getAttribute("aria-expanded") !== "true") await control.press("Enter");
  await search(page).fill(query);
}

async function focusIs(locator) {
  await locator.evaluate(element => new Promise((done, fail) => {
    const start = performance.now();
    function check() {
      if (document.activeElement === element) done();
      else if (performance.now() - start > 1800) fail(new Error(`Focus was ${document.activeElement?.outerHTML.slice(0, 200)}`));
      else requestAnimationFrame(check);
    }
    check();
  }));
}

async function traverse(browser, size) {
  const page = await open(browser, size, "/", { withoutWebGL: size[0] === 390 });
  const period = button(page, /^الخط الزمني والأقاليم/);
  await period.and(page.locator(":enabled")).waitFor();
  await period.press("Enter");
  const year = page.getByLabel("السنة", { exact: true });
  await year.fill("6");
  await year.press("Enter");
  const originalYear = await period.getAttribute("aria-label");
  if (size[0] !== 390) await page.locator(".map-viewport[data-raster-status=ready]").waitFor({ timeout: 60_000 });
  const camera = () => page.locator(".map-viewport").getAttribute("data-center");
  const center = await camera();
  await atlasSearch(page, expansion);
  const outside = result(page, `event:${expansion}`);
  await outside.getByText("خارج السنة الحالية").waitFor();
  const only = page.getByLabel("السنة الحالية فقط");
  await only.check();
  await outside.waitFor({ state: "hidden" });
  await only.uncheck();
  await outside.press("Enter");
  assert.equal(await period.getAttribute("aria-label"), originalYear);
  assert.equal(await camera(), center);
  await button(page, /^الانتقال إلى سنة الحدث/).press("Enter");
  await page.waitForFunction(label => document.querySelector(".atlas-period")?.getAttribute("aria-label") !== label, originalYear);
  await page.goBack();
  assert.equal(await period.getAttribute("aria-label"), originalYear);
  await button(page, "إغلاق الأحداث").press("Enter");
  await focusIs(outside);
  await search(page).fill("Foundation narrator");
  const start = result(page, `character:${narrator}`);
  await start.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(output, `atlas-search-${size[0]}.png`), animations: "disabled" });
  await start.press("Enter");
  await button(page, "فتح شجرة القرابة").press("Enter");
  await button(page, "عرض قائمة القرابة").press("Enter");
  await button(page, "قارن هذه الشخصية").press("Enter");
  await page.getByLabel("شخصية للإضافة").selectOption(scribe);
  await button(page, "إضافة إلى المقارنة").press("Enter");
  const shared = page.locator(`[data-comparison-target="events/${founding}"]:visible`);
  await shared.press("Enter");
  await button(page, "عرض الخريطة").press("Enter");
  assert.equal(await camera(), center);
  await page.goBack();
  await expand(page, /^استشهادات الحدث وتاريخه/);
  const evidenceButton = page.locator(".map-history-claims[open] [data-discovery-focus^='citation:']:visible").first();
  await evidenceButton.press("Enter");
  await page.getByRole("heading", { name: "الاستشهاد التاريخي" }).waitFor();
  assert.match(new URL(page.url()).hash, new RegExp(`^#event=${founding}&citation=`));
  if (size[0] === 320) {
    const stage = page.locator(".atlas-panel:visible");
    assert.ok(await stage.evaluate(element => element.scrollWidth <= element.clientWidth + 2));
    await page.getByRole("region", { name: "الاستشهاد التاريخي" }).locator(".historical-evidence").scrollIntoViewIfNeeded();
    await page.screenshot({ path: join(output, "atlas-evidence-320.png"), animations: "disabled" });
  }
  await button(page, "العودة من الاستشهاد").press("Enter");
  await focusIs(evidenceButton);
  await button(page, "رجوع إلى السجل السابق").press("Enter");
  await focusIs(shared);
  assert.match(new URL(page.url()).hash, new RegExp(`${narrator},${scribe}$`));
  await button(page, "رجوع إلى السجل السابق").press("Enter");
  await page.locator("[data-family-layout='list']:visible").waitFor();
  await button(page, "رجوع إلى السجل السابق").press("Enter");
  await focusIs(button(page, "فتح شجرة القرابة"));
  await button(page, "إغلاق الشخصيات").press("Enter");
  await focusIs(start);
  assert.equal(await search(page).inputValue(), "Foundation narrator");
  assert.equal(await period.getAttribute("aria-label"), originalYear);
  assert.equal(await camera(), center);
  console.log(`Atlas ${size.join(" × ")}: query, year, roster, family view, camera and keyboard focus restored.`);
  await page.close();
}

async function aliasWorkflow(browser, read, initial) {
  const admin = await open(browser, sizes[0], "/admin");
  const visitor = await open(browser, sizes[0]);
  const endpoint = target + "/api/studio-data";
  const responseFor = operation => admin.waitForResponse(response => response.url() === endpoint && response.ok() &&
    response.request().method() === "POST" && response.request().postDataJSON().operation === operation);
  const records = admin.locator("#admin-browser");
  const preview = records.locator("details").filter({ has: admin.getByText("معاينة البحث في الأطلس", { exact: true }) }).first();
  const previewMode = preview.getByLabel("نسخة معاينة البحث");
  const previewQuery = preview.getByRole("searchbox", { name: "البحث في نسخة المعاينة" });
  const owner = result(preview, `place:${place}`);
  const form = admin.locator(`form[data-studio-record="${place}"]`);
  async function editLocation() {
    if (await previewMode.isVisible()) await expand(records, "معاينة البحث في الأطلس");
    const browserPanel = await openAdminScope(admin, "locations");
    await browserPanel.getByRole("searchbox").fill(place);
    await browserPanel.locator(`[data-result-key="locations:${place}"]`).press("Enter");
    await form.waitFor();
    return openEditorSection(form, "الأسماء البديلة والفترة والملاحظات");
  }
  async function save() {
    await button(form, "مراجعة وحفظ الموقع").press("Enter");
    const saved = responseFor("edit");
    await button(admin, "حفظ المسودة").press("Enter");
    await saved;
  }
  let section = await editLocation();
  await button(section, "إضافة اسم بديل").press("Enter");
  const alias = section.locator('[data-studio-related^="location-names:"]').last();
  const field = alias.getByLabel("الاسم البديل", { exact: true });
  const id = await alias.getAttribute("data-studio-record");
  await field.fill(unsupported);
  await save();
  const queue = admin.getByRole("region", { name: "المراجعة التحريرية" });
  const item = queue.locator(`[data-review-record="location-names:${id}"][data-review-status]`);
  await item.waitFor();
  assert.ok(await button(admin, "نشر المسودة").isDisabled());
  await queue.getByLabel("اسم المراجع").fill("مراجع اختبار البحث");
  await item.locator(":scope > summary").press("Enter");
  await button(item, "إرسال للمراجعة").press("Enter");
  await item.getByLabel("ملاحظات المراجعة أو سبب الرفض").fill("الاسم البديل يحتاج إلى موضع الاستشهاد.");
  await button(item, "رفض المراجعة").press("Enter");
  await item.and(queue.locator('[data-review-status="rejected"]')).waitFor();
  const rejected = await read("draft");

  section = await editLocation();
  await field.fill(corrected);
  const choices = alias.locator("[data-evidence-picker]");
  await choices.locator(":scope > summary").press("Enter");
  await choices.getByText("إرفاق استشهاد", { exact: true }).press("Enter");
  await choices.getByRole("searchbox").fill(citation);
  await choices.locator(`[data-citation-id="${citation}"]`).check();
  await expand(records, "معاينة البحث في الأطلس");
  await previewQuery.fill("شعلة المراجعة");
  await owner.waitFor();
  await expand(preview, "استشهادات المطابقة");
  await preview.getByText(locator, { exact: true }).waitFor();
  await admin.screenshot({ path: join(output, "admin-working.png"), animations: "disabled" });
  await owner.press("Enter");
  await focusIs(field);
  assert.equal(await field.inputValue(), corrected);
  for (const scope of ["saved", "published"]) {
    await previewMode.selectOption(scope);
    await preview.getByText("لا توجد سجلات مطابقة.", { exact: true }).waitFor();
  }
  await atlasSearch(visitor, "شعلة المراجعة");
  await visitor.getByText("لا توجد سجلات مطابقة.", { exact: true }).waitFor();
  await save();
  const saved = await read("draft");
  const record = saved.dataset.collections["location-names"].find(row => row.id === id);
  const rejectedAlias = rejected.dataset.collections["location-names"].find(row => row.id === id);
  assert.ok(record.revision > rejectedAlias.revision);
  const stale = await fetch(endpoint, { method: "POST", headers: { origin: target, "content-type": "application/json" },
    body: JSON.stringify({ operation: "review", baseRevision: saved.workspaceRevision, reviewer: "QA", decision: "approve",
      checklistConfirmed: true, targets: [{ collection: "location-names", id, kind: "upsert", revision: rejectedAlias.revision }] }) });
  assert.equal(stale.status, 409);
  await approveInAdmin(admin);
  assert.deepEqual((await read("published")).dataset, initial.dataset);
  const published = responseFor("publish");
  await button(admin, "نشر المسودة").press("Enter");
  await published;
  const released = await read("published");
  await visitor.reload();
  await atlasSearch(visitor, "شعلة المراجعة");
  await result(visitor, `place:${place}`).getByText("الموضع التاريخي غير معروف").waitFor();
  await result(visitor, `place:${place}`).press("Enter");
  await visitor.locator(`[data-discovery-focus="citation:${citation}"]:visible`).press("Enter");
  const proof = visitor.getByRole("region", { name: "الاستشهاد التاريخي", exact: true });
  await proof.getByText(locator, { exact: true }).waitFor();
  await visitor.reload();
  await visitor.getByRole("heading", { name: "الاستشهاد التاريخي" }).waitFor();
  await proof.getByText(locator, { exact: true }).waitFor();
  await visitor.screenshot({ path: join(output, "atlas-unlocated-evidence.png"), animations: "disabled" });
  const restored = responseFor("rollback-publication");
  await button(admin, /^استعادة النشر السابق/).press("Enter");
  await restored;
  const after = await read("published");
  assert.deepEqual(after.dataset, initial.dataset);
  assert.deepEqual((await read("draft")).dataset, saved.dataset);
  await visitor.reload();
  await visitor.getByText("السجل أو الاستشهاد المطلوب غير متاح في النسخة المنشورة.").waitFor();
  await atlasSearch(visitor, "شعلة المراجعة");
  await visitor.getByText("لا توجد سجلات مطابقة.", { exact: true }).waitFor();
  console.log(JSON.stringify({ initial: initial.revision, rejectedAlias: rejectedAlias.revision, correctedAlias: record.revision,
    draft: saved.revision, published: released.revision, restored: after.revision, staleApproval: stale.status }));
  await admin.close();
  await visitor.close();
}

async function verify(browser) {
  const read = async kind => {
    const response = await fetch(`${target}/api/studio-data?snapshot=${kind}`);
    assert.equal(response.status, 200);
    return response.json();
  };
  const initial = await read("published");
  assert.equal(initial.writable, true);
  assert.ok(initial.dataset.collections["relationship-claims"].some(row => row.id === claim));
  assert.ok(!(await read("draft")).dataset.collections["location-names"].some(row => row.name === corrected || row.name === unsupported));
  for (const size of sizes) await traverse(browser, size);
  const direct = await open(browser, sizes[0], `/#family=${narrator}&claim=${claim}`);
  await direct.locator(".family-explorer > details[open]").waitFor();
  await direct.goto(`${target}/#event=retired-int-08-event`);
  await direct.getByText("السجل أو الاستشهاد المطلوب غير متاح في النسخة المنشورة.").waitFor();
  await direct.close();
  await aliasWorkflow(browser, read, initial);
  await verifyAdminOwners(browser);
}

async function verifyAdminOwners(browser) {
  for (const size of sizes) {
    const admin = await open(browser, size, "/admin");
    await admin.locator(`.admin-layout[data-compact="${size[0] < 960}"]`).waitFor();
    const records = await openAdminScope(admin, "characters");
    await expand(records, "معاينة البحث في الأطلس");
    await records.getByLabel("نسخة معاينة البحث").selectOption("published");
    await records.getByRole("searchbox", { name: "البحث في نسخة المعاينة" }).fill("Foundation narrator");
    const match = result(records, `character:${narrator}`);
    await match.press("Enter");
    await focusIs(admin.locator(`[data-studio-record="${narrator}"] [data-studio-index="0"] input`).first());
    await admin.screenshot({ path: join(output, `admin-owner-${size[0]}.png`), animations: "disabled" });
    console.log(`Admin ${size.join(" × ")}: the published match focused the owning alias field.`);
    await admin.close();
  }
}

async function navigation(browser) {
  for (const size of sizes) await traverse(browser, size);
  await verifyAdminOwners(browser);
}

async function offline(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "ar", reducedMotion: "reduce" });
  const page = await context.newPage();
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(target, { waitUntil: "domcontentloaded" });
  await atlasSearch(page, "Badr");
  await page.locator(".studio-discovery-results:visible").waitFor();
  await page.locator('[data-offline-ready="true"]').waitFor({ state: "attached", timeout: 60_000 });
  await context.setOffline(true);
  const reopened = await context.newPage();
  reopened.on("pageerror", error => errors.push(error.message));
  await reopened.goto(target, { waitUntil: "domcontentloaded" });
  await atlasSearch(reopened, "Badr");
  await reopened.locator(".studio-discovery-results:visible").waitFor();
  await reopened.screenshot({ path: join(output, "atlas-offline-search.png"), animations: "disabled" });
  console.log("A fresh offline tab searched the cached published snapshot.");
  await context.close();
}

async function cold(browser) {
  const runs = [];
  for (let run = 0; run < 3; run++) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar", isMobile: true, hasTouch: true });
    try {
      const page = await context.newPage();
      const protocol = await context.newCDPSession(page);
      await protocol.send("Network.enable");
      await protocol.send("Network.emulateNetworkConditions", { offline: false, latency: 80, downloadThroughput: 1_250_000, uploadThroughput: 250_000 });
      await protocol.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await page.goto(target, { waitUntil: "domcontentloaded" });
      await page.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
      const metrics = await page.evaluate(() => {
        const entries = performance.getEntriesByType("resource");
        const tiles = entries.filter(entry => new URL(entry.name).pathname.includes("/maps/tiles/"));
        const scripts = entries.filter(entry => /\.(?:js|mjs)$/.test(new URL(entry.name).pathname));
        return { readyMs: Math.round(performance.now()), tiles: tiles.length,
          tileBytes: tiles.reduce((sum, entry) => sum + entry.encodedBodySize, 0),
          jsTransfer: scripts.reduce((sum, entry) => sum + entry.transferSize, 0) };
      });
      const start = Date.now();
      await atlasSearch(page, "Badr");
      await page.locator(".studio-discovery-results:visible").waitFor();
      runs.push({ ...metrics, firstSearchMs: Date.now() - start });
    } finally { await context.close(); }
  }
  const median = Object.fromEntries(Object.keys(runs[0]).map(key => [key, runs.map(run => run[key]).sort((a, b) => a - b)[1]]));
  await writeFile(join(output, "cold-atlas.json"), JSON.stringify({ browser: browser.version(), runs, median }, null, 2) + "\n");
  console.log(JSON.stringify({ runs, median }));
}

if (mode === "prepare") await prepare(target);
else {
  assert.ok(["verify", "navigation", "offline", "cold"].includes(mode));
  assert.match(target, /^http:\/\/127\.0\.0\.1:\d+$/u);
  await mkdir(output, { recursive: true });
  const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
  const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  try {
    await { verify, navigation, offline, cold }[mode](browser);
    assert.deepEqual(errors, []);
    console.log(`Chromium ${browser.version()}: zero uncaught page errors.`);
  } finally { await browser.close(); }
}
