import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { approveInAdmin, openAdminScope } from "./editorial-qa.mjs";

const [mode, origin, output] = process.argv.slice(2);
assert.ok(mode === "production" || mode === "editor");
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
assert.ok(output, "Supply an evidence directory.");
await mkdir(output, { recursive: true });
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const endpoint = origin + "/api/studio-data";
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const regionId = "hijaz";
const region = snapshot => snapshot.dataset.collections.regions.find(row => row.id === regionId);

async function newPage(width = 1440, height = 900) {
  return browser.newPage({ viewport: { width, height }, locale: "ar", reducedMotion: "reduce",
    serviceWorkers: "block", hasTouch: width <= 390 });
}

async function open(page, path) {
  assert.ok((await page.goto(origin + path, { waitUntil: "domcontentloaded" }))?.ok());
  await page.locator(".map-viewport[data-raster-status=ready]").waitFor();
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
}

async function regionDetails(page) {
  await button(page, "البحث في الأطلس").press("Enter");
  await button(page, "الأقاليم").press("Enter");
  const choice = page.locator(`[data-region-id="${regionId}"]:visible`);
  await choice.press("Enter");
  const details = page.locator(".map-location-details").filter({ has: button(page, "إغلاق تفاصيل الإقليم") });
  await details.waitFor();
  return { choice, details };
}

async function inspectProduction() {
  const published = await fetch(endpoint + "?snapshot=published");
  assert.equal(published.status, 200);
  assert.equal(published.headers.get("X-Studio-Public-Snapshot"), "1");
  const seed = await published.json();
  assert.equal(seed.kind, "published");
  assert.equal(seed.writable, false);
  for (const query of ["?snapshot=draft", "?snapshot=draft&revision=0"]) {
    assert.equal((await fetch(endpoint + query)).status, 403);
  }
  assert.equal((await fetch(endpoint, { method: "POST", headers: { origin } })).status, 403);

  const signatures = ["sharedLegConfirmations", "apply-import", "rollback-publication"];
  const adminStyle = ".admin-pending-editors";
  const assetKind = path => {
    if (path.startsWith("/_next/static/")) {
      if (path.endsWith(".js")) return "javascript";
      if (path.endsWith(".css")) return "css";
      if (/\.woff2?$/u.test(path)) return "font";
    }
    if (path.startsWith("/maps/vendor/")) return "worker";
    if (path.startsWith("/maps/tiles/natural-earth-ii/")) return "terrain";
  };
  async function assets(page, path, exercise) {
    const jobs = new Map();
    const requests = [];
    const problems = [];
    const workers = new Set();
    page.on("pageerror", error => problems.push(error.message));
    page.on("worker", worker => workers.add(new URL(worker.url()).pathname));
    page.on("request", request => {
      const url = new URL(request.url());
      if (url.pathname === "/api/studio-data") requests.push(request.method() + " " + url.search);
    });
    page.on("response", response => {
      const { pathname } = new URL(response.url());
      if (response.ok() && assetKind(pathname)) jobs.set(pathname, response.body().catch(() => undefined));
    });
    await open(page, path);
    await exercise(page);
    assert.deepEqual([...new Set(requests)], ["GET ?snapshot=published"]);
    assert.deepEqual(problems, []);
    for (const path of workers) if (assetKind(path) === "worker" && !jobs.has(path)) jobs.set(path, Promise.resolve());
    const resources = await Promise.all([...jobs].map(async ([pathname, body]) => {
      const kind = assetKind(pathname);
      const contents = await body ?? Buffer.from(await (await fetch(origin + pathname)).arrayBuffer());
      const terms = kind === "javascript" || kind === "css" ? contents.toString() : "";
      return { pathname, bytes: contents.length, kind, commandSignatures: signatures.filter(term => terms.includes(term)),
        adminStyle: kind === "css" && terms.includes(adminStyle) };
    }));
    await page.close();
    return resources.sort((a, b) => a.pathname.localeCompare(b.pathname));
  }

  const person = seed.dataset.collections.characters.find(row => row.id === "asma-bint-abi-bakr");
  assert.ok(person);
  const profile = page => page.getByRole("region", { name: "الشخصيات", exact: true })
    .getByRole("heading", { name: person.name.ar, exact: true });
  async function credit(page) {
    const link = page.getByRole("link", { name: "Made with Natural Earth", exact: true });
    await link.waitFor();
    return link.getAttribute("href");
  }

  let atlasCredit;
  let adminCredit;
  const atlas = await assets(await newPage(), `/#character=${person.id}`, async page => {
    await profile(page).waitFor();
    await page.screenshot({ path: join(output, "atlas-profile.png") });
    atlasCredit = await credit(page);
    await open(page, "/");
    const { choice, details } = await regionDetails(page);
    await details.getByText(region(seed).notes.ar, { exact: true }).waitFor();
    await page.screenshot({ path: join(output, "atlas-region.png") });
    await button(details, "إغلاق تفاصيل الإقليم").press("Enter");
    assert.ok(await choice.evaluate(element => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() =>
      resolve(document.activeElement === element))))));
    await button(page, "المواقع").press("Enter");
    await page.getByRole("searchbox", { name: "البحث في المواقع التاريخية" }).waitFor();
    await button(page, "الشخصيات").press("Enter");
    await page.getByRole("searchbox", { name: "البحث في الشخصيات" }).waitFor();
    await page.getByRole("button", { name: /^الخط الزمني والأقاليم/ }).press("Enter");
    const year = page.locator(".atlas-panel").getByLabel("السنة", { exact: true });
    await year.fill("1");
    await year.press("Enter");
    await button(page.getByRole("region", { name: "تشغيل الرحلات" }), "تشغيل الرحلات").press("Enter");
    await button(page, "قصة الرحلات").press("Enter");
    await page.locator(".map-journey-story").waitFor();
  });

  const admin = await assets(await newPage(), "/admin", async page => {
    adminCredit = await credit(page);
    await openAdminScope(page, "regions");
    await page.locator('[data-result-key="regions:hijaz"]').click();
    await page.getByLabel("ملاحظات الإقليم").waitFor();
    await page.screenshot({ path: join(output, "admin-region.png") });
  });
  assert.ok(atlas.length > 0 && admin.length > 0);
  assert.deepEqual(atlas.flatMap(chunk => chunk.commandSignatures), []);
  assert.equal(atlas.some(asset => asset.adminStyle), false);
  assert.equal(admin.some(asset => asset.adminStyle), true);
  for (const signature of signatures) assert.ok(admin.some(chunk => chunk.commandSignatures.includes(signature)));
  assert.match(atlasCredit, /^https:\/\/www\.naturalearthdata\.com\//u);
  assert.equal(atlasCredit, adminCredit);

  const atlasManifest = await readFile(".next/server/app/page_client-reference-manifest.js", "utf8");
  const adminManifest = await readFile(".next/server/app/admin/page_client-reference-manifest.js", "utf8");
  const editorModules = /\/src\/(admin\/|services\/studio\/(?:client|client-transport|editor-port|editing-session)\.ts)/u;
  assert.doesNotMatch(atlasManifest, editorModules);
  assert.match(adminManifest, editorModules);
  assert.doesNotMatch(adminManifest, /\/src\/public\//u);
  const atlasPaths = new Set(atlas.map(item => item.pathname));
  const adminPaths = new Set(admin.map(item => item.pathname));
  const shared = atlas.filter(item => adminPaths.has(item.pathname));
  assert.ok(shared.some(item => item.kind === "worker"), "Both routes should use the staged MapLibre worker.");
  assert.ok(shared.some(item => item.kind === "font"), "Both routes should load the same Arabic fonts.");
  const offlineWorker = await fetch(origin + "/maps/vendor/studio-offline-worker.js");
  assert.equal(offlineWorker.status, 200);
  assert.equal(offlineWorker.headers.get("service-worker-allowed"), "/");
  const offlineWorkerBytes = (await offlineWorker.arrayBuffer()).byteLength;

  const responsive = [];
  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 640]]) {
    for (const [surface, path] of [["atlas", `/#character=${person.id}`], ["admin", "/admin"]]) {
      const page = await newPage(width, height);
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await open(page, path);
      if (surface === "atlas") await profile(page).waitFor();
      const skip = page.getByRole("link", { name: "انتقل إلى المحتوى", exact: true });
      await skip.press("Enter");
      assert.equal(await page.evaluate(() => document.activeElement?.id), "workspace");
      assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches && document.fonts.check("16px " +
        getComputedStyle(document.documentElement).getPropertyValue("--font-plex-arabic").trim().split(",")[0], "الحجاز")));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.equal(await credit(page), atlasCredit);
      assert.deepEqual(errors, []);
      await page.screenshot({ path: join(output, `${surface}-${width}.png`), animations: "disabled" });
      await page.close();
      responsive.push({ surface, width, height, rtl: true, keyboard: true, reducedMotion: true });
    }
  }
  const totals = items => Object.fromEntries(["javascript", "css", "font", "worker", "terrain"].map(kind => {
    const assets = items.filter(item => item.kind === kind);
    return [kind, { files: assets.length, bytes: assets.reduce((sum, asset) => sum + asset.bytes, 0) }];
  }));
  const sizes = { atlas: totals(atlas), admin: totals(admin), shared: totals(shared),
    atlasOnly: totals(atlas.filter(item => !adminPaths.has(item.pathname))),
    adminOnly: totals(admin.filter(item => !atlasPaths.has(item.pathname))) };
  const report = { atlas, admin, sizes, responsive, offlineWorkerBytes, credit: atlasCredit,
    chromium: browser.version(), productionAccess: "published 200, draft/history/write 403", focusReturn: true };
  await writeFile(join(output, "production-assets.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ sizes, responsive, offlineWorkerBytes, chromium: browser.version(), productionAccess: report.productionAccess }, null, 2));
}

async function readSnapshot(kind) {
  const response = await fetch(endpoint + "?snapshot=" + kind);
  assert.equal(response.status, 200);
  return response.json();
}

function run(operation) {
  return fetch(endpoint, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(operation) });
}

async function inspectEditor() {
  const initial = await readSnapshot("draft");
  assert.equal(initial.writable, true);
  assert.equal(initial.workspaceRevision, 0, "Use a fresh disposable loopback editor.");
  const before = await readSnapshot("published");
  const original = region(initial);
  assert.ok(original.citationIds.length);
  const newNote = "اختبار محلي لعزل المسودة · " + original.notes.ar;
  const admin = await newPage();
  admin.on("dialog", dialog => void dialog.accept());
  const atlas = await newPage();
  await open(admin, "/admin");

  async function editRegion() {
    const records = await openAdminScope(admin, "regions");
    await records.getByRole("searchbox").fill(regionId);
    await records.locator('[data-result-key="regions:hijaz"]').press("Enter");
    const notes = admin.getByLabel("ملاحظات الإقليم");
    await notes.waitFor();
    return notes;
  }

  await (await editRegion()).fill(newNote);
  await openAdminScope(admin, "locations");
  await admin.locator(".admin-pending-editors").waitFor();
  assert.equal(region(await readSnapshot("draft")).notes.ar, original.notes.ar);
  assert.equal(await (await editRegion()).inputValue(), newNote);
  await admin.screenshot({ path: join(output, "admin-working.png") });
  await button(admin, "مراجعة وحفظ الإقليم").press("Enter");
  const save = button(admin, "حفظ المسودة");
  const savedResponse = admin.waitForResponse(response => response.url() === endpoint && response.request().method() === "POST");
  await save.press("Enter");
  assert.equal((await savedResponse).status(), 200);
  const saved = await readSnapshot("draft");
  assert.ok(saved.revision > initial.revision);
  assert.equal(region(saved).notes.ar, newNote);

  const stale = await run({ operation: "edit", baseRevision: initial.workspaceRevision, changes: [
    { kind: "upsert", collection: "regions", id: regionId, expectedRevision: original.revision, record: original },
  ] });
  assert.equal(stale.status, 409);
  assert.equal((await stale.json()).code, "stale_workspace");
  const staleReview = await run({ operation: "review", baseRevision: saved.workspaceRevision, decision: "submit",
    reviewer: "مراجع التحقق المحلي", targets: [{ collection: "regions", id: regionId, revision: original.revision, kind: "upsert" }],
  });
  assert.equal(staleReview.status, 409);
  assert.equal((await staleReview.json()).code, "stale_record");

  await open(atlas, "/");
  const priorDetails = (await regionDetails(atlas)).details;
  await priorDetails.getByText(original.notes.ar, { exact: true }).waitFor();
  assert.equal(await priorDetails.getByText(newNote, { exact: true }).count(), 0);
  await atlas.screenshot({ path: join(output, "atlas-before-publication.png") });
  await approveInAdmin(admin);
  const approved = await readSnapshot("draft");
  assert.ok(approved.reviews.some(({ target, status }) =>
    target.id === regionId && target.revision === region(saved).revision && status === "approved"));
  const publishedResponse = admin.waitForResponse(response => response.url() === endpoint && response.request().method() === "POST");
  await button(admin, "نشر المسودة").press("Enter");
  assert.equal((await publishedResponse).status(), 200);
  const published = await readSnapshot("published");
  assert.ok(published.revision > before.revision);
  assert.equal(region(published).notes.ar, newNote);
  await open(atlas, "/");
  await (await regionDetails(atlas)).details.getByText(newNote, { exact: true }).waitFor();
  await atlas.screenshot({ path: join(output, "atlas-after-publication.png") });
  console.log(JSON.stringify({
    initialDraft: initial.revision, savedDraft: saved.revision, reviewedRegion: region(saved).revision,
    approvalWorkspace: approved.workspaceRevision, initialPublication: before.revision, publication: published.revision,
    parkedForm: true, staleSave: 409, staleReview: 409,
  }, null, 2));
}

try {
  if (mode === "production") await inspectProduction();
  else await inspectEditor();
} catch (error) {
  await writeFile(join(output, `${mode}-error.txt`), String(error.stack ?? error));
  throw error;
} finally {
  await browser.close();
}
