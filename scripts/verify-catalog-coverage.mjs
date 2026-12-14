import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { cp, mkdir, readdir, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { approveInAdmin, openAdminScope, openEditorSection } from "./editorial-qa.mjs";

const require = createRequire(import.meta.url);
const { canonicalJson, datasetContentDiff, serializeDataset } = require("../.tools/tests/src/domain/data-transfer.js");
const { activeCoverageDecision, revertedReleases, unresolvedCoverageTargets } = require("../.tools/tests/src/domain/catalog-coverage.js");
const { createCatalogCoverage } = require("../.tools/tests/scripts/catalog-coverage.js");
const { legacyCollections } = require("../.tools/tests/src/domain/migration-report.js");
const { snapshotCollections } = require("../.tools/tests/src/domain/studio-data.js");
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const [directory, outputArgument, port = "62550"] = process.argv.slice(2);
assert.ok(directory && outputArgument, "Usage: verify-catalog-coverage <disposable copy> <output directory> [port]");
assert.ok(/^\d{5}$/u.test(port) && Number(port) <= 65535);
const root = await realpath(directory);
assert.match(relative(await realpath(tmpdir()), root), /^studio-int09-[a-f0-9]{32}$/u);
const workspaceFiles = await readdir(join(root, ".studio-data")).catch(error => {
  if (error.code !== "ENOENT") throw error;
  return [];
});
assert.deepEqual(workspaceFiles, [], "Use a disposable copy with an empty workspace.");
const output = resolve(outputArgument);
await mkdir(output, { recursive: true });
await cp(join(root, "data"), join(output, "rehearsal-seed-backup"), { recursive: true, force: false, errorOnExist: true });
const origin = "http://127.0.0.1:" + port;
const endpoint = origin + "/api/studio-data";
const instance = randomUUID();
const instanceFile = "int09-rehearsal-" + instance + ".txt";
await writeFile(join(root, "public", instanceFile), instance, { flag: "wx" });
const server = spawn(process.execPath, [join(root, "node_modules/next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", "--port", port],
  { cwd: root, env: { ...process.env, STUDIO_LOCAL_EDITOR_PORT: port }, stdio: "inherit", windowsHide: true });
const digest = text => createHash("sha256").update(text).digest("hex");
const write = (name, value) => writeFile(join(output, name + ".json"), canonicalJson(value));
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const namesakeLabel = "والد الفهرس التجريبي";
const childLabel = "طفلة الفهرس التجريبية";
const [source, firstCitation, secondCitation, child, parent, namesake, claim] =
  ["work", "parentage-citation", "identity-citation", "child", "parent", "namesake", "parentage"].map(id => "int-09-" + id);
const firstLocator = "دفتر الفهرس الخيالي، ص ١، س ٣";
const secondLocator = "دفتر الفهرس الخيالي، ص ٢، س ١";
const reviewer = "مراجع التحقق المحلي";
const at = "2026-12-14T10:00:00.000Z";
const metadata = id => ({ id, revision: 1, schemaVersion: 1, createdAt: at, updatedAt: at, editorialStatus: "draft" });
const person = (id, ar) => ({ ...metadata(id), name: { ar }, color: "#52796f", aliases: [], citationIds: [secondCitation] });
const synthetic = { schemaVersion: 6, collections: Object.assign(Object.fromEntries(snapshotCollections(6).map(name => [name, []])), {
  sources: [{ ...metadata(source), kind: "dataset", title: { ar: "دفتر الفهرس الخيالي" }, authors: [], rights: "Synthetic QA fixture" }],
  citations: [[firstCitation, firstLocator, "قول في القرابة"], [secondCitation, secondLocator, "تمييز الشخصيتين"]]
    .map(([id, value, ar]) => ({ ...metadata(id), sourceId: source, claim: { ar }, locator: { kind: "page", value } })),
  characters: [person(child, childLabel), person(parent, namesakeLabel), person(namesake, namesakeLabel)],
  "relationship-claims": [{ ...metadata(claim), kind: "parentage", parentRole: "father",
    fromPersonId: parent, toPersonId: child, confidence: "documented", citationIds: [] }],
}) };
const [legacyWork, legacyPerson, legacyClaim, legacyHeld] = ["work", "namesake", "parentage", "held"].map(id => "int-09-legacy-" + id);
const legacyRows = [
  { collection: "persons", id: legacyPerson, label: namesakeLabel, reason: "Two same-name people require identity evidence." },
  { collection: "relationships", id: legacyClaim, label: "قرابة الفهرس التجريبية", reason: "Review the claim-specific locator." },
  { collection: "relationships", id: legacyHeld, label: "قرابة مؤجّلة للتجربة", reason: "No claim-specific citation for this proposed edge." },
  { collection: "sources", id: legacyWork, label: "دفتر الفهرس الخيالي", reason: "One work yields two separately indexed citations." },
];
const files = legacyCollections.map(collection => {
  const records = legacyRows.filter(row => row.collection === collection);
  return { path: "src/data/" + collection + ".json", rows: records.length, sha256: digest(canonicalJson(records)) };
});
const sourceFingerprint = digest(canonicalJson(files));
const ledgerFingerprint = digest(canonicalJson(legacyRows));
const candidate = (collection, id, exists) => ({ target: { collection, id }, basis: "Synthetic candidate for editorial review.", exists });

async function read(kind) {
  const response = await fetch(endpoint + "?snapshot=" + kind, { signal: AbortSignal.timeout(90_000) });
  assert.equal(response.status, 200);
  return response.json();
}
async function operation(body, expected = 200) {
  const response = await fetch(endpoint, { method: "POST", headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
  const payload = await response.json();
  assert.equal(response.status, expected, JSON.stringify(payload).slice(0, 1000));
  return payload;
}
async function buildReport(name, decisions, receipts) {
  const [draft, published] = await Promise.all([read("draft"), read("published")]);
  assert.equal(draft.workspaceRevision, published.workspaceRevision);
  const freeze = ({ revision, dataset }) => ({ revision, schemaVersion: dataset.schemaVersion, sha256: digest(serializeDataset(dataset)) });
  const rows = legacyRows.map(row => {
    const exists = draft.dataset.collections.characters.some(record => record.id === parent);
    return { ...row, sha256: digest(canonicalJson(row)), input: "src/data/" + row.collection + ".json",
      candidates: row.id === legacyPerson ? [candidate("characters", parent, exists), candidate("characters", namesake, exists)] : [],
      approvedTargets: [], citations: row.id === legacyHeld ? [] : [{ id: legacyWork, locator: firstLocator }],
      anchors: [], findings: row.id === legacyHeld ? [{ path: "/sourceIds", detail: "Missing exact citation." }] : [] };
  });
  const journal = { sourceFingerprint, ledgerFingerprint, receipts, decisions: decisions.map(([id, decision]) => {
    const row = rows.find(value => value.id === id);
    return { collection: row.collection, id, sha256: row.sha256, decision };
  }) };
  const report = createCatalogCoverage({ files, sourceFingerprint, ledgerFingerprint, rows,
    target: { workspaceRevision: draft.workspaceRevision, draft: freeze(draft), published: freeze(published) } }, new Set(), journal);
  assert.deepEqual(unresolvedCoverageTargets(report, published.dataset), []);
  await write(name, report);
  const counts = {};
  for (const row of report.rows) {
    const disposition = activeCoverageDecision(row, revertedReleases(report))?.disposition ?? "pending-review";
    counts[disposition] = (counts[disposition] ?? 0) + 1;
  }
  return counts;
}

const browserErrors = [];
async function open(browser, width, height, path) {
  const page = await browser.newPage({ viewport: { width, height }, locale: "ar", reducedMotion: "reduce", serviceWorkers: "block", hasTouch: width <= 390 });
  page.setDefaultTimeout(18_000);
  page.on("pageerror", error => browserErrors.push(error.message));
  page.on("dialog", dialog => dialog.accept());
  await page.goto(origin + path, { waitUntil: "domcontentloaded", timeout: 90_000 });
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  if (path === "/admin") await page.locator(".map-viewport[data-raster-status=ready]").waitFor({ timeout: 90_000 });
  assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
  return page;
}
const capture = (page, name) => page.screenshot({ path: join(output, name + ".png"), animations: "disabled" });
const queueView = page => page.getByRole("region", { name: "مراجعة تغطية الفهرس" });
async function reviewTool(page, tool) {
  await button(page.getByRole("navigation", { name: "مساحات الإدارة" }), "المراجعة").press("Enter");
  await button(page, tool).press("Enter");
}
async function previewFile(page, name) {
  await page.getByLabel("ملف JSON").setInputFiles(join(output, name + ".json"));
  await button(page, "معاينة الاستيراد").press("Enter");
}
function responseFor(page, operation) {
  return page.waitForResponse(response => response.url() === endpoint && response.request().method() === "POST" &&
    response.request().postDataJSON()?.operation === operation && response.ok());
}
async function act(page, label, operation) {
  const response = responseFor(page, operation);
  await button(page, label).press("Enter");
  await response;
}
const claimRecord = snapshot => snapshot.dataset.collections["relationship-claims"]?.find(row => row.id === claim);

async function verify(browser, initial) {
  await write("backup-published", initial);
  await write("synthetic-import", synthetic);
  const before = { operation: "preview-import", baseRevision: 0, dataset: synthetic };
  const preview = await operation(before);
  assert.deepEqual(await operation(before), preview);
  const invalid = structuredClone(synthetic);
  invalid.collections["relationship-claims"][0].fromPersonId = "int-09-missing-endpoint";
  await operation({ ...before, dataset: invalid }, 422);
  const different = structuredClone(synthetic);
  different.collections.sources[0].title.ar += " تجريبي";
  await operation({ ...before, operation: "apply-import", dataset: different, fingerprint: preview.fingerprint }, 409);

  const admin = await open(browser, 1440, 900, "/admin");
  await reviewTool(admin, "التصدير والاستيراد");
  await previewFile(admin, "synthetic-import");
  await act(admin, "تطبيق الاستيراد على المسودة", "apply-import");
  const imported = await read("draft");
  assert.equal(imported.dataset.schemaVersion, 6);
  assert.deepEqual((await read("published")).dataset, initial.dataset);
  await operation({ ...before, operation: "apply-import", fingerprint: preview.fingerprint }, 409);
  const repeated = await operation({ ...before, baseRevision: imported.workspaceRevision });
  assert.deepEqual(repeated.diff, []);
  await operation({ ...before, operation: "apply-import", baseRevision: imported.workspaceRevision, fingerprint: repeated.fingerprint });
  assert.equal((await read("draft")).workspaceRevision, imported.workspaceRevision);
  await operation({ operation: "publish", baseRevision: imported.workspaceRevision }, 422);
  const rejected = claimRecord(imported);
  const target = { collection: "relationship-claims", id: claim, kind: "upsert", revision: rejected.revision };
  await reviewTool(admin, "التغييرات");
  const queue = admin.getByRole("region", { name: "المراجعة التحريرية" });
  const item = queue.locator('[data-review-record="relationship-claims:' + claim + '"][data-review-status]');
  await queue.getByLabel("اسم المراجع").fill(reviewer);
  if (await item.getAttribute("open") === null) await item.locator(":scope > summary").press("Enter");
  await button(item, "إرسال للمراجعة").press("Enter");
  await item.getByLabel("ملاحظات المراجعة أو سبب الرفض").fill("أضف موضع الدليل.");
  await button(item, "رفض المراجعة").press("Enter");
  await item.and(queue.locator('[data-review-status="rejected"]')).waitFor();
  await capture(admin, "rejected-claim");

  const records = await openAdminScope(admin, "characters");
  await records.getByRole("searchbox").fill(childLabel);
  await records.getByRole("button", { name: new RegExp(childLabel) }).press("Enter");
  const inspector = admin.locator("#admin-inspector");
  const fields = await openEditorSection(inspector, "ادعاءات القرابة");
  const form = fields.locator('[data-studio-record="' + claim + '"]');
  if (await form.getAttribute("open") === null) await form.locator(":scope > summary").press("Enter");
  await form.getByText(/^استشهادات القرابة/).click();
  await form.getByText("إرفاق استشهاد", { exact: true }).click();
  await form.getByRole("searchbox").fill(firstCitation);
  await form.locator('[data-citation-id="' + firstCitation + '"]').check();
  await form.getByText(firstLocator, { exact: true }).waitFor();
  const profile = inspector.getByText("معاينة الملف الشخصي", { exact: true });
  if (!await profile.evaluate(element => element.parentElement.open)) await profile.press("Enter");
  const mode = inspector.getByLabel("نسخة معاينة الملف");
  await mode.selectOption("working");
  await inspector.getByText("معاينة شجرة القرابة", { exact: true }).press("Enter");
  const familyParent = inspector.locator('.family-explorer:visible [data-person-id="' + parent + '"]');
  await familyParent.waitFor();
  await capture(admin, "working-preview");
  await mode.selectOption("saved");
  await familyParent.waitFor({ state: "hidden" });
  await mode.selectOption("published");
  await familyParent.waitFor({ state: "hidden" });
  await button(inspector, "إضافة إلى مراجعة التغييرات").press("Enter");
  await act(admin, "حفظ المسودة", "edit");
  const saved = await read("draft");
  const corrected = claimRecord(saved);
  assert.deepEqual(corrected.citationIds, [firstCitation]);
  assert.notEqual(corrected.revision, rejected.revision);
  assert.deepEqual((await read("published")).dataset, initial.dataset);
  await operation({ operation: "review", baseRevision: saved.workspaceRevision, reviewer, decision: "approve",
    checklistConfirmed: true, targets: [target] }, 409);

  const deferred = { revision: saved.workspaceRevision, reviewer, reason: "Claim locator missing.", evidence: ["No supporting locator in fixture."],
    eligibility: "unassessed", disposition: "deferred", targets: [], citations: [],
    revisit: { owner: "مراجع المصادر", condition: "ابحث عن موضع يدعم هذا الادعاء." } };
  const held = [[legacyHeld, deferred]];
  const pre = await buildReport("coverage-before-publish", held, []);
  assert.deepEqual(pre, { "pending-review": 3, deferred: 1 });
  await verifyQueue(browser, "coverage-before-publish");

  await reviewTool(admin, "التصدير والاستيراد");
  await previewFile(admin, "coverage-before-publish");
  await queueView(admin).waitFor();
  await reviewTool(admin, "التغييرات");
  await approveInAdmin(admin);
  await reviewTool(admin, "التصدير والاستيراد");
  await queueView(admin).getByText("تغيّرت مساحة العمل. أنشئ تقرير تغطية جديدًا للمراجعات الحالية.").waitFor();
  await capture(admin, "stale-report");
  await reviewTool(admin, "التغييرات");
  await act(admin, "نشر المسودة", "publish");
  const released = await read("published");
  assert.equal(claimRecord(released).revision, corrected.revision);
  const equivalent = await operation({ operation: "preview-import", baseRevision: released.workspaceRevision, dataset: released.dataset });
  assert.deepEqual(equivalent.diff, []);

  const releasedDecision = (reason, targets, citations) => ({ revision: released.revision, reviewer, reason, evidence: ["Verified synthetic locator and exact local publication."],
    eligibility: "eligible", disposition: "migrated", targets, citations, releaseRevision: released.revision });
  const mapped = (collection, id, role = "primary") => ({ collection, id, role });
  const first = { id: firstCitation, locator: firstLocator };
  const second = { id: secondCitation, locator: secondLocator };
  const decided = [...held, [legacyWork, releasedDecision("One synthetic work supports two separate citations.",
    [mapped("sources", source), mapped("citations", firstCitation, "dependent"), mapped("citations", secondCitation, "dependent")], [first, second])],
  [legacyPerson, releasedDecision("Use the identity located in the second citation; the namesake remains a distinct person.",
    [mapped("characters", parent)], [second])],
  [legacyClaim, releasedDecision("Approved only after exact parentage evidence was attached.", [mapped("relationship-claims", claim)], [first])]];
  const receipts = [{ kind: "publish", revision: released.revision }];
  const after = await buildReport("coverage-after-publish", decided, receipts);
  assert.deepEqual(after, { migrated: 3, deferred: 1 });
  await reviewTool(admin, "التصدير والاستيراد");
  await previewFile(admin, "coverage-after-publish");
  const releasedQueue = queueView(admin);
  await releasedQueue.getByLabel("ابحث في تغطية الفهرس").fill("sources/" + legacyWork);
  await releasedQueue.locator("summary").press("Enter");
  await releasedQueue.getByText(secondLocator, { exact: true }).waitFor();
  await releasedQueue.getByText("رُحّل · مؤهّل · " + released.revision, { exact: false }).waitFor();

  const atlas = await open(browser, 1440, 900, "/#family=" + child);
  const tree = atlas.locator(".family-explorer:visible");
  await tree.locator('[data-person-id="' + parent + '"]').waitFor();
  assert.equal(await tree.locator('[data-person-id="' + namesake + '"]').count(), 0);
  await tree.locator(".family-evidence summary").first().press("Enter");
  await tree.getByText(firstLocator, { exact: true }).waitFor();
  await capture(atlas, "published-family");
  await atlas.close();

  await reviewTool(admin, "التغييرات");
  await act(admin, "استعادة النشر السابق", "rollback-publication");
  const restored = await read("published");
  const kept = await read("draft");
  assert.equal(kept.revision, saved.revision);
  assert.deepEqual(datasetContentDiff(initial.dataset, restored.dataset), []);
  assert.equal(digest(serializeDataset(restored.dataset)), digest(serializeDataset(initial.dataset)));
  assert.equal(claimRecord(kept).revision, corrected.revision);
  const restoredCounts = await buildReport("coverage-after-restore", decided,
    [...receipts, { kind: "restore", revision: restored.revision, revertedRelease: released.revision }]);
  assert.deepEqual(restoredCounts, pre);
  await reviewTool(admin, "التصدير والاستيراد");
  await previewFile(admin, "coverage-after-restore");
  const coverage = queueView(admin);
  await coverage.getByLabel("ابحث في تغطية الفهرس").fill("sources/" + legacyWork);
  await coverage.locator("summary").press("Enter");
  await coverage.getByText(/استُعيدت النسخة السابقة/).waitFor();
  await coverage.getByText(secondLocator, { exact: true }).waitFor();
  await capture(admin, "coverage-restored");
  await admin.getByLabel("المراجعة السابقة").selectOption(String(imported.revision));
  await act(admin, "استعادة إلى مسودة جديدة", "rollback");
  const rolledDraft = await read("draft");
  assert.deepEqual(datasetContentDiff(rolledDraft.dataset, imported.dataset), []);
  assert.equal((await read("published")).revision, restored.revision);
  const reopened = await open(browser, 1440, 900, "/#family=" + child);
  await reopened.getByRole("button", { name: "البحث في الأطلس", exact: true }).and(reopened.locator(":enabled")).waitFor();
  assert.equal(await reopened.locator('[data-person-id="' + parent + '"]').count(), 0);
  await reopened.close();
  await admin.close();
  assert.deepEqual(browserErrors, []);
  await write("rehearsal-results", { browser: browser.version(), browserErrors, initial: initial.revision, imported: imported.revision,
    rejected: rejected.revision, corrected: corrected.revision, draft: saved.revision, publication: released.revision,
    restored: restored.revision, retainedDraft: kept.revision, rolledDraft: rolledDraft.revision,
    beforeFingerprint: digest(serializeDataset(initial.dataset)), restoredFingerprint: digest(serializeDataset(restored.dataset)),
    pre, after, restoredCounts, widths: [1440, 768, 390, 320], previewRecords: preview.diff.length,
    invalidReferenceStatus: 422, stalePreviewStatus: 409, staleApprovalStatus: 409, unsupportedPublicationStatus: 422, repeatChanges: 0 });
}

async function verifyQueue(browser, artifact) {
  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 640]]) {
    const page = await open(browser, width, height, "/admin");
    await reviewTool(page, "التصدير والاستيراد");
    await previewFile(page, artifact);
    const coverage = queueView(page);
    await coverage.waitFor();
    assert.equal(await coverage.getByRole("heading").evaluate(element => document.activeElement === element), true);
    await coverage.getByLabel("موجة الترحيل").selectOption("1");
    await coverage.getByLabel("الأهلية").selectOption("unassessed");
    await coverage.getByLabel("القرار الحالي").selectOption("deferred");
    await coverage.getByLabel("مجموعة المصدر").selectOption("relationships");
    const held = coverage.locator('[data-coverage-key="relationships/' + legacyHeld + '"]');
    await held.locator("summary").press("Enter");
    await held.getByText("مراجع المصادر").waitFor();
    assert.equal(await coverage.locator("[data-coverage-key]").count(), 1);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await capture(page, "coverage-" + width);
    if (width === 320) {
      await page.locator("html").evaluate(element => { element.style.fontSize = "200%"; });
      await held.locator("summary").scrollIntoViewIfNeeded();
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await capture(page, "coverage-320-enlarged");
    }
    if (width === 1440) {
      await coverage.getByLabel("القرار الحالي").selectOption("pending-review");
      await coverage.getByLabel("مجموعة المصدر").selectOption("persons");
      await coverage.getByLabel("ابحث في تغطية الفهرس").fill("persons/" + legacyPerson);
      await coverage.locator("summary").press("Enter");
      const candidateButtons = coverage.getByRole("button", { name: /الشخصيات/ });
      assert.equal(await candidateButtons.count(), 2);
      await candidateButtons.filter({ hasText: new RegExp(parent + "$") }).press("Enter");
      await page.locator('#admin-inspector form[data-studio-record="' + parent + '"]').waitFor();
      await button(page, "العودة إلى المراجعة").press("Enter");
      await candidateButtons.filter({ hasText: new RegExp(parent + "$") }).waitFor();
    }
    await page.close();
  }
}

let browser;
try {
  const deadline = Date.now() + 120_000;
  let initial;
  while (!initial) {
    if (Date.now() > deadline || server.exitCode !== null) throw new Error("Disposable editor did not start.");
    try {
      const identity = await fetch(origin + "/" + instanceFile, { signal: AbortSignal.timeout(10_000) });
      if (!identity.ok || await identity.text() !== instance) throw new Error("Disposable instance token does not match.");
      initial = await read("published");
    } catch { await delay(750); }
  }
  assert.equal(initial.writable, true);
  assert.equal(initial.revision, 0);
  assert.equal(initial.dataset.schemaVersion, 1);
  assert.ok(!initial.dataset.collections.characters.some(record => record.id.startsWith("int-09-")));
  browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  await verify(browser, initial);
} finally {
  await browser?.close();
  server.kill();
}
