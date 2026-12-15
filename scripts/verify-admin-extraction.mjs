import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { approveInAdmin, openAdminScope, openEditorSection } from "./editorial-qa.mjs";

const [mode, directory, outputArgument, port] = process.argv.slice(2);
assert.ok((mode === "editor" || mode === "isolated") && directory && outputArgument && /^\d{5}$/u.test(port) && Number(port) <= 65535,
  "Usage: verify-admin-extraction <editor|isolated> <disposable copy> <evidence directory> <port>");
const repo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = await realpath(directory);
assert.match(relative(await realpath(tmpdir()), root), /^studio-int10-[a-f0-9]{32}$/u);
const output = resolve(outputArgument);
await mkdir(output, { recursive: true });

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || join(repo, ".tools/phase-01-browser/node_modules/playwright"));
const { StudioWorkspace } = require("../.tools/tests/src/services/studio/workspace.js");
const { studioSeed } = require("../.tools/tests/src/services/studio/seed.js");
const { StudioDataError } = require("../.tools/tests/src/services/studio/data-error.js");
const { canonicalJson, datasetContentDiff, recordContent, serializeDataset } = require("../.tools/tests/src/domain/data-transfer.js");
const isolated = mode === "isolated";
if (!isolated) {
  const files = await readdir(join(root, ".studio-data")).catch(error => {
    if (error.code !== "ENOENT") throw error;
    return [];
  });
  assert.deepEqual(files, [], "Use a fresh disposable loopback editor.");
}
const workspace = isolated ? new StudioWorkspace(await mkdtemp(join(tmpdir(), "studio-int10-port-")), studioSeed) : undefined;
const origin = `http://127.0.0.1:${port}`;
const endpoint = origin + "/api/studio-data";
const nonce = randomUUID();
await writeFile(join(root, "public", `int10-${nonce}.txt`), nonce, { flag: "wx" });
const fixtureEntries = [
  ["extraction-admin-entry.tsx", "src/admin/admin-entry.tsx"],
  ["extraction-atlas-entry.tsx", "src/public/map-shell.tsx"],
];
const originals = new Map();
const id = "hijaz";
const correctedTerm = "تجربة العزل الإضافية";
const reviewer = "مراجع عزل الإدارة";
const button = (scope, label) => scope.getByRole("button", { name: label, exact: true });
const region = snapshot => snapshot.dataset.collections.regions.find(record => record.id === id);
const digest = snapshot => createHash("sha256").update(serializeDataset(snapshot.dataset)).digest("hex");
function contentDigest(snapshot) {
  const { schemaVersion, collections } = JSON.parse(serializeDataset(snapshot.dataset));
  const content = Object.fromEntries(Object.entries(collections).map(([name, rows]) => [name, rows.map(row => recordContent(row))]));
  return createHash("sha256").update(canonicalJson({ schemaVersion, collections: content })).digest("hex");
}
const targetFor = snapshot => ({ collection: "regions", id, revision: region(snapshot).revision, kind: "upsert" });
const capture = (page, label) => page.screenshot({ path: join(output, label + ".png"), animations: "disabled" });
const errors = [];
const network = { admin: [], atlas: [] };
const commands = [];
const historicalReads = [];
const readerReceipts = [];

async function read(kind) {
  if (workspace) return workspace.read(kind);
  const response = await fetch(endpoint + "?snapshot=" + kind, { signal: AbortSignal.timeout(15_000) });
  assert.equal(response.status, 200);
  return response.json();
}

async function expectRejection(operation, status, code) {
  if (workspace) {
    await assert.rejects(() => workspace.run(operation), { status, code });
    return;
  }
  const response = await fetch(endpoint, { method: "POST", headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(operation), signal: AbortSignal.timeout(15_000) });
  assert.equal(response.status, status);
  assert.equal((await response.json()).code, code);
}

async function snapshotWhen(kind, test, label) {
  const deadline = Date.now() + 20_000;
  do {
    const snapshot = await read(kind);
    if (test(snapshot)) return snapshot;
    await delay(100);
  } while (Date.now() < deadline);
  assert.fail(`Timed out waiting for ${label}. Browser errors: ${JSON.stringify(errors)}`);
}

async function newPage(browser, surface) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "ar",
    reducedMotion: "reduce", serviceWorkers: "block" });
  page.setDefaultTimeout(18_000);
  page.on("pageerror", error => errors.push(`${surface}: ${error.message}`));
  page.on("dialog", dialog => dialog.accept());
  page.on("request", request => {
    const url = new URL(request.url());
    if (url.pathname === "/api/studio-data") {
      network[surface].push(request.method() + " " + url.search);
      if (request.method() === "POST") commands.push(request.postDataJSON()?.operation);
      if (url.searchParams.has("revision")) historicalReads.push(Number(url.searchParams.get("revision")));
    }
  });
  if (workspace) {
    await page.route(endpoint + "**", route => route.abort());
    if (surface === "admin") {
      await page.exposeBinding("int10Editor", async ({ frame }, request) => {
        assert.equal(new URL(frame.url()).origin, origin);
        assert.equal(new URL(frame.url()).pathname, "/admin");
        try {
          if ("operation" in request) {
            commands.push(request.operation.operation);
            return { value: await workspace.run(request.operation) };
          }
          if (request.revision !== undefined) historicalReads.push(request.revision);
          return { value: await workspace.read(request.kind, request.revision) };
        } catch (error) {
          if (!(error instanceof StudioDataError)) throw error;
          const { status, code, message, issues } = error;
          return { status, error: { code, message, issues } };
        }
      });
    } else {
      await page.exposeBinding("int10Published", async ({ frame }) => {
        assert.equal(frame.url(), origin + "/");
        const { revision, dataset } = await workspace.read("published");
        const publication = { revision, dataset };
        readerReceipts.push({ revision, keys: Object.keys(publication) });
        return publication;
      });
    }
  }
  return page;
}

async function open(page, path) {
  assert.ok((await page.goto(origin + path, { waitUntil: "domcontentloaded", timeout: 90_000 }))?.ok());
  await page.locator(".map-viewport[data-raster-status=ready]").waitFor({ timeout: 90_000 });
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
  const credit = page.getByRole("link", { name: "Made with Natural Earth", exact: true });
  assert.match(await credit.getAttribute("href"), /^https:\/\/www\.naturalearthdata\.com\//u);
}

async function verify(browser, initial, initialDraft) {
  const original = region(initial);
  const locator = initial.dataset.collections.citations.find(citation => citation.id === original.citationIds[0]).locator.value;
  const correctedName = `${original.name.ar} · ${correctedTerm}`;
  const admin = await newPage(browser, "admin");
  const atlas = await newPage(browser, "atlas");
  await open(admin, "/admin");
  if (workspace) assert.equal(await admin.evaluate(() => typeof window.int10Published), "undefined");

  async function showPublic(name) {
    await open(atlas, "/");
    if (workspace) assert.equal(await atlas.evaluate(() => typeof window.int10Editor), "undefined");
    await button(atlas, "البحث في الأطلس").press("Enter");
    await button(atlas, "الأقاليم").press("Enter");
    await atlas.locator(`[data-region-id="${id}"]:visible`).press("Enter");
    const details = atlas.locator(".map-location-details").filter({ has: button(atlas, "إغلاق تفاصيل الإقليم") });
    const heading = details.getByRole("heading", { name, exact: true });
    await heading.waitFor();
    assert.ok(await heading.evaluate(element => element === document.activeElement));
    await details.getByText(locator, { exact: true }).first().waitFor();
  }

  async function editRegion() {
    const records = await openAdminScope(admin, "regions");
    await records.getByRole("searchbox").fill(id);
    await records.locator(`[data-result-key="regions:${id}"]`).press("Enter");
    const form = admin.locator(`[data-studio-record="${id}"]`);
    await form.getByLabel("اسم الإقليم بالعربية").waitFor();
    return form;
  }
  async function save(name) {
    await button(admin, "مراجعة وحفظ الإقليم").press("Enter");
    await button(admin, "حفظ المسودة").press("Enter");
    return snapshotWhen("draft", value => region(value).name.ar === name, "saved region");
  }
  async function reviewTool(label) {
    await button(admin.getByRole("navigation", { name: "مساحات الإدارة" }), "المراجعة").press("Enter");
    await button(admin, label).press("Enter");
  }

  const upsert = record => ({ kind: "upsert", collection: "regions", id, expectedRevision: original.revision, record });
  await expectRejection({ operation: "edit", baseRevision: initialDraft.workspaceRevision,
    changes: [upsert({ ...original, citationIds: ["int10-missing-citation"] })] }, 422, "invalid_dataset");
  const rejectedName = `${original.name.ar} · صياغة الاختبار الأولى`;
  let form = await editRegion();
  await form.getByLabel("اسم الإقليم بالعربية").fill(rejectedName);
  const first = await save(rejectedName);
  await expectRejection({ operation: "edit", baseRevision: initialDraft.workspaceRevision, changes: [upsert(original)] }, 409, "stale_workspace");
  await expectRejection({ operation: "publish", baseRevision: first.workspaceRevision }, 422, "unapproved_publication");
  const queue = admin.getByRole("region", { name: "المراجعة التحريرية" });
  const item = queue.locator(`[data-review-record="regions:${id}"][data-review-status]`);
  await queue.getByLabel("اسم المراجع").fill(reviewer);
  await item.locator(":scope > summary").press("Enter");
  await button(item, "إرسال للمراجعة").press("Enter");
  await item.getByLabel("ملاحظات المراجعة أو سبب الرفض").fill("صياغة تجريبية تحتاج إلى تصحيح.");
  await button(item, "رفض المراجعة").press("Enter");
  await item.and(queue.locator('[data-review-status="rejected"]')).waitFor();
  const rejected = await read("draft");

  form = await editRegion();
  const evidence = await openEditorSection(form, "أدلة الإقليم والحدود");
  await evidence.getByText(/^استشهادات الإقليم/).press("Enter");
  await evidence.getByText(locator, { exact: true }).first().waitFor();
  await openEditorSection(form, "هوية الإقليم وفترته");
  await form.getByLabel("اسم الإقليم بالعربية").fill(correctedName);
  const previewSummary = admin.getByText("معاينة البحث في الأطلس", { exact: true });
  // Opening Records parks the unsaved region. Discovery still receives that working form.
  await openAdminScope(admin, "regions");
  await previewSummary.press("Enter");
  const preview = admin.locator("details").filter({ has: previewSummary }).first();
  const scope = preview.getByLabel("نسخة معاينة البحث");
  const result = preview.locator(`[data-discovery-focus="region:${id}"]`);
  await scope.selectOption("working");
  await preview.getByRole("searchbox", { name: "البحث في نسخة المعاينة" }).fill(correctedTerm);
  await result.waitFor();
  await capture(admin, "working-preview");
  for (const kind of ["saved", "published"]) {
    await scope.selectOption(kind);
    await preview.getByText("لا توجد سجلات مطابقة.", { exact: true }).waitFor();
  }
  await showPublic(original.name.ar);
  await capture(atlas, "before-publication");
  await previewSummary.press("Enter");
  await scope.waitFor({ state: "hidden" });
  await editRegion();
  const saved = await save(correctedName);
  const restoredRegion = await editRegion();
  const advanced = await openEditorSection(restoredRegion, "إعدادات الإقليم المتقدمة");
  await advanced.getByText("استعادة نسخة سابقة من الإقليم", { exact: true }).press("Enter");
  await advanced.getByLabel("مراجعة المسودة").selectOption(String(first.revision));
  await button(advanced, "معاينة المراجعة السابقة").press("Enter");
  await advanced.getByText(rejectedName, { exact: true }).waitFor();
  await capture(admin, "historical-draft-read");
  assert.deepEqual(historicalReads, [first.revision]);

  await expectRejection({ operation: "review", baseRevision: saved.workspaceRevision, reviewer,
    decision: "approve", checklistConfirmed: true, targets: [targetFor(first)] }, 409, "stale_record");
  await reviewTool("التغييرات");
  await approveInAdmin(admin);
  const approved = await read("draft");
  assert.ok(approved.reviews.some(({ target, status }) => target.id === id && target.revision === region(saved).revision && status === "approved"));
  assert.equal(digest(await read("published")), digest(initial));
  await button(admin, "نشر المسودة").press("Enter");
  const released = await snapshotWhen("published", value => region(value).name.ar === correctedName, "publication");
  assert.equal(released.reviews, undefined);
  assert.equal(released.history, undefined);
  await showPublic(correctedName);
  await capture(atlas, "after-publication");

  await admin.getByRole("button", { name: /^استعادة النشر السابق(?: للخريطة)?$/u }).press("Enter");
  const restored = await snapshotWhen("published", value => value.revision > released.revision, "public restore");
  const retained = await read("draft");
  assert.equal(contentDigest(restored), contentDigest(initial));
  assert.ok(region(restored).revision > region(released).revision, "A restored record receives a new revision.");
  assert.equal(digest(retained), digest(saved));
  await showPublic(original.name.ar);
  await reviewTool("التصدير والاستيراد");
  await admin.getByLabel("المراجعة السابقة").selectOption(String(first.revision));
  await button(admin, "استعادة إلى مسودة جديدة").press("Enter");
  const rolledDraft = await snapshotWhen("draft", value => value.revision > retained.revision, "draft restore");
  assert.deepEqual(datasetContentDiff(first.dataset, rolledDraft.dataset), []);
  assert.equal(rolledDraft.dataset.schemaVersion, first.dataset.schemaVersion);
  assert.equal((await read("published")).revision, restored.revision);
  assert.equal(digest(await read("published")), digest(restored));
  await capture(admin, "draft-restore");

  assert.deepEqual(errors, []);
  if (workspace) {
    assert.deepEqual(network, { admin: [], atlas: [] });
    assert.deepEqual([...new Set(readerReceipts.map(receipt => receipt.revision))], [initial.revision, released.revision, restored.revision]);
    assert.ok(readerReceipts.every(({ keys }) => keys.join() === "revision,dataset"));
  } else assert.deepEqual([...new Set(network.atlas)], ["GET ?snapshot=published"]);
  for (const operation of ["edit", "review", "publish", "rollback-publication", "rollback"]) assert.ok(commands.includes(operation), operation);
  return { mode, chromium: browser.version(), historicalReads, readerReceipts, network, commands, errors,
    failures: { invalidCitation: 422, unapprovedPublication: 422, staleWorkspace: 409, staleApproval: 409 },
    revisions: { firstDraft: first.revision, rejectedWorkspace: rejected.workspaceRevision, correctedRecord: region(saved).revision,
      approvedWorkspace: approved.workspaceRevision, released: released.revision, restored: restored.revision, rolledDraft: rolledDraft.revision },
    content: { initialPublic: contentDigest(initial), restoredPublic: contentDigest(restored), savedDraftRetained: true, draftContentRestored: true } };
}

let server;
let browser;
const next = join(root, "node_modules/next/dist/bin/next");
const serverOptions = { cwd: root, env: { ...process.env, STUDIO_LOCAL_EDITOR_PORT: isolated ? "" : port },
  stdio: "inherit", windowsHide: true };
try {
  if (isolated) {
    for (const [fixture, entry] of fixtureEntries) {
      const path = join(root, entry);
      originals.set(path, await readFile(path));
      await writeFile(path, await readFile(join(repo, "tests/fixtures", fixture)));
    }
    const configPath = join(root, "next.config.ts");
    const config = await readFile(configPath, "utf8");
    const separateBuild = config.replace("const nextConfig: NextConfig = {", 'const nextConfig: NextConfig = {\n  distDir: ".next-int10-isolated",');
    assert.notEqual(config, separateBuild, "The fixture build must have a separate output directory.");
    originals.set(configPath, config);
    for (const file of ["tsconfig.json", "next-env.d.ts"]) {
      const path = join(root, file);
      originals.set(path, await readFile(path));
    }
    await writeFile(configPath, separateBuild);
    const build = spawn(process.execPath, [next, "build"], serverOptions);
    const [exitCode] = await once(build, "exit");
    assert.equal(exitCode, 0, "The isolated entry points must build successfully.");
  }
  server = spawn(process.execPath, [next, isolated ? "start" : "dev", "--hostname", "127.0.0.1", "--port", port], serverOptions);
  let ready = false;
  for (let turn = 0; turn < 60 && !ready; turn++) {
    assert.equal(server.exitCode, null, "The disposable server stopped before startup.");
    const marker = await fetch(`${origin}/int10-${nonce}.txt`, { signal: AbortSignal.timeout(1_000) }).catch(() => undefined);
    ready = marker?.ok && (await marker.text()) === nonce;
    if (!ready) await delay(500);
  }
  assert.ok(ready, "The disposable server did not serve its unique marker.");
  const initialDraft = await read("draft");
  const initial = await read("published");
  assert.equal(initialDraft.workspaceRevision, 0);
  assert.equal(initialDraft.writable, true);
  assert.equal(digest(initialDraft), digest(initial));
  if (isolated) assert.equal((await fetch(endpoint + "?snapshot=draft")).status, 403);
  browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  const result = await verify(browser, initial, initialDraft);
  await writeFile(join(output, "results.json"), JSON.stringify(result, null, 2) + "\n");
} finally {
  try {
    await browser?.close();
  } finally {
    server?.kill();
    for (const [path, original] of originals) await writeFile(path, original);
  }
}
