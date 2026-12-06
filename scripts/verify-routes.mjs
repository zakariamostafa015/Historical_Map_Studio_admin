import assert from "node:assert/strict";
import { openEditorSection, approveFixture, approveInAdmin, openAdminScope } from "./editorial-qa.mjs";
import { spawn } from "node:child_process";
import { access, mkdir, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const scratch = await realpath(process.argv[2]);
assert.equal(dirname(scratch).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
assert.match(basename(scratch), /^studio-phase09-[a-z0-9-]+$/i);
await assert.rejects(access(join(scratch, ".studio-data")), { code: "ENOENT" });
const output = join(scratch, "qa-output");
await mkdir(output, { recursive: true });
const { makeValleyRoutes, valleyRouteNames: names, valleyRouteIds: ids } = require(
  resolve(".tools/tests/tests/fixtures/route-scenarios.js"));
const { overlappingCalendarYears } = require(resolve(".tools/tests/src/domain/historical-year.js"));
const socket = createServer();
await new Promise((ready, fail) => socket.once("error", fail).listen(0, "127.0.0.1", ready));
const { port } = socket.address();
await new Promise(ready => socket.close(ready));
const origin = `http://127.0.0.1:${port}`;
const endpoint = `${origin}/api/studio-data`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack", "--hostname", "127.0.0.1", "--port", String(port)],
  { cwd: scratch, env: { ...process.env, STUDIO_LOCAL_EDITOR_PORT: String(port) }, stdio: ["ignore", "inherit", "inherit"] });
const button = (scope, name) => scope.getByRole("button", { name, exact: typeof name === "string" });
const inspector = page => page.locator("#admin-inspector");
const issues = [];
let browser;

async function snapshot(kind = "published") {
  const response = await fetch(`${endpoint}?snapshot=${kind}`);
  assert.ok(response.ok, await response.clone().text());
  return response.json();
}

async function mutate(operation) {
  const response = await fetch(endpoint, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(operation) });
  assert.equal(response.status, 200, await response.clone().text());
  return response.json();
}

async function waitForServer() {
  for (let i = 0; i < 75 && server.exitCode === null; i++) {
    try {
      const response = await fetch(endpoint, { signal: AbortSignal.timeout(6000) });
      if (response.ok) return;
    } catch { /* Wait for the development compilation. */ }
    await delay(1000);
  }
  throw new Error("Disposable route server failed to start.");
}

async function openPage(width, height, path) {
  const page = await browser.newPage({ viewport: { width, height }, locale: "ar", reducedMotion: "reduce",
    isMobile: width < 500, hasTouch: width < 500, acceptDownloads: true });
  page.setDefaultTimeout(40_000);
  page.on("pageerror", error => issues.push(error.message));
  page.on("console", message => {
    if (message.type() === "warning" && /global-error\.css.*was preloaded using link preload but not used/.test(message.text())) return;
    if (["error", "warning"].includes(message.type())) issues.push(message.text());
  });
  const response = await page.goto(origin + path, { waitUntil: "domcontentloaded", timeout: 60_000 });
  assert.ok(response?.ok());
  assert.match(await page.title(), /\S/);
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  await page.locator("[data-raster-status=ready]").waitFor();
  assert.equal(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), true);
  return page;
}

async function pageHealth(page) {
  assert.equal(await page.locator("nextjs-portal").evaluateAll(nodes => nodes.some(node =>
    node.shadowRoot?.querySelector("[data-nextjs-dialog-overlay], [data-nextjs-error-overlay]"))), false);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "horizontal RTL overflow");
}

async function openRoute(page, name) {
  const browserPanel = await openAdminScope(page, "routes");
  await browserPanel.getByText(name, { exact: true }).click();
  await inspector(page).getByRole("heading", { name }).waitFor();
  await openEditorSection(inspector(page), "المحطات والمراحل والهندسة");
}

function geometry(snapshot) {
  return snapshot.dataset.collections["shared-route-legs"].find(row => row.id === ids.shared).geometry.coordinates;
}

async function desktopEditor() {
  const page = await openPage(1440, 900, "/admin");
  await page.getByRole("region", { name: "خريطة مساحة العمل" }).getByText("Fictional QA Data", { exact: true }).waitFor();
  const dialogs = [];
  let rejectShared = true;
  page.on("dialog", async dialog => {
    dialogs.push(dialog.message());
    if (dialog.message().includes("تؤكد تعديل المراحل") && rejectShared) {
      rejectShared = false;
      await dialog.dismiss();
    } else await dialog.accept();
  });
  await openRoute(page, new RegExp(names.narrator));
  const panel = inspector(page);
  await panel.getByLabel("تحرير مرحلة").selectOption(`${ids.narrator}-first`);
  await button(panel, "تحرير أصل المرحلة المشتركة").click();
  await button(panel, "ملاءمة المسار في الخريطة").click();
  await button(panel, "إضافة وتحريك الرؤوس على الخريطة").click();
  const marker = page.locator(".map-route-vertex").nth(1);
  await marker.waitFor();
  await marker.scrollIntoViewIfNeeded();
  await marker.hover();
  const bounds = await marker.boundingBox();
  assert.ok(bounds);
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 20, y - 10, { steps: 10 });
  await page.mouse.up();
  const toolbar = page.getByLabel("رسم المسار على الخريطة");
  await button(toolbar, "اعتماد والعودة إلى محرر المسار").click();
  assert.notEqual(await panel.getByLabel("خط طول الرأس 2").inputValue(), "40.67");
  await button(panel, "تراجع عن تعديل المسار").click();
  assert.equal(await panel.getByLabel("خط طول الرأس 2").inputValue(), "40.67");
  await panel.getByLabel("خط طول الرأس 2").fill("40.66");
  await panel.getByLabel("خط عرض الرأس 2").fill("22.93");
  assert.equal(await button(page, "معاينة العمل").getAttribute("aria-pressed"), "true");
  await button(panel, "إضافة المسار إلى مراجعة التغييرات").click();
  const workingChanges = panel.getByRole("heading", { name: "تغييرات نسخة العمل", exact: true }).locator("..");
  const sharedImpact = workingChanges.locator(".admin-review-impact").filter({ hasText: "أثر المرحلة المشتركة" });
  await sharedImpact.waitFor();
  const impact = await sharedImpact.innerText();
  for (const text of [names.narrator, names.scribe, "راوي الوادي", "كاتبة السجل"]) assert.ok(impact.includes(text), impact);
  await button(panel, "حفظ المسودة").click();
  assert.deepEqual(geometry(await snapshot("draft"))[1], [40.67, 22.915]);
  assert.ok(dialogs[0].includes(names.narrator) && dialogs[0].includes(names.scribe));
  await button(panel, "حفظ المسودة").click();
  await page.getByText("حُفظت المسودة محليًا.", { exact: true }).waitFor();
  assert.deepEqual(geometry(await snapshot("draft"))[1], [40.66, 22.93]);
  assert.deepEqual(geometry(await snapshot())[1], [40.67, 22.915]);
  await button(page, "المسودة المحفوظة").click();
  assert.equal(await button(page, "المسودة المحفوظة").getAttribute("aria-pressed"), "true");
  await button(page, "معاينة المنشور").click();
  assert.equal(await button(page, "معاينة المنشور").getAttribute("aria-pressed"), "true");
  await approveInAdmin(page);
  await button(panel, "نشر المسودة").click();
  await page.getByText("نُشرت المسودة محليًا.", { exact: true }).waitFor();
  assert.deepEqual(geometry(await snapshot())[1], [40.66, 22.93]);
  await openRoute(page, new RegExp(names.scribe));
  await button(panel, "فصل المرحلة إلى نسخة مستقلة").click();
  await button(panel, "إضافة المسار إلى مراجعة التغييرات").click();
  await button(panel, "حفظ المسودة").click();
  await page.getByText("حُفظت المسودة محليًا.", { exact: true }).waitFor();
  const fork = (await snapshot("draft")).dataset.collections["route-segments"].find(row => row.routeId === ids.scribe);
  assert.equal(fork.status, "drawn");
  assert.equal(fork.forkedFrom.id, ids.shared);
  assert.equal((await snapshot()).dataset.collections["route-segments"].find(row => row.routeId === ids.scribe).status, "shared");
  await pageHealth(page);
  await page.screenshot({ path: join(output, "admin-shared-leg-desktop.png"), fullPage: true });
  return page;
}

async function publicMap(width, height) {
  const page = await openPage(width, height, "/");
  await page.getByRole("heading", { name: "بيانات اختبار خيالية" }).waitFor();
  await page.getByText("Fictional QA Data", { exact: true }).waitFor();

  const settings = button(page, "إعدادات الخريطة");
  await settings.click();
  const toggle = button(page, "طبقة المسارات");
  assert.equal(await toggle.getAttribute("aria-pressed"), "false");
  await toggle.click();
  const legend = page.getByRole("region", { name: "إعدادات الخريطة", exact: true }).getByLabel("مفتاح المسارات");
  await legend.waitFor();
  const legendText = await legend.innerText();
  for (const text of ["موثّق", "تقريبي", "مختلف عليه"]) assert.ok(legendText.includes(text), legendText);
  await settings.click();

  const browse = button(page, "البحث في الأطلس");
  const discovery = page.getByRole("region", { name: "البحث في الأطلس", exact: true });
  const details = discovery.getByRole("region", { name: "المسارات", exact: true });
  const closePanel = button(page, "إغلاق اللوحة");
  const narratorRoute = button(discovery, new RegExp(names.narrator));
  await browse.press("Enter");
  await button(discovery, "المسارات").press("Enter");
  await discovery.getByRole("heading", { name: "مسارات غير مؤرخة" }).waitFor();
  await narratorRoute.click();
  await button(details, "مرصد الوادي الخيالي").first().waitFor();
  await page.waitForFunction(name => document.activeElement?.textContent?.trim() === name, names.narrator);
  await details.getByText("محطات معروفة دون خط مرسوم", { exact: false }).waitFor();
  await details.getByText("استشهادات مشاركة الشخصية", { exact: true }).click();
  await details.locator("details[open]").filter({ hasText: "استشهادات مشاركة الشخصية" })
    .getByText("Phase 09 fictional route scenario", { exact: true }).waitFor();
  await button(details, new RegExp("راوي الوادي")).click();
  await page.getByRole("heading", { name: /راوي الوادي/ }).waitFor();
  await button(page, "رجوع إلى السجل السابق").click();
  await button(details, "إظهار المسار على الخريطة").click();
  await page.waitForFunction(() => document.activeElement?.matches(".atlas-stage canvas.maplibregl-canvas"));
  await browse.press("Enter");
  await button(details, "إغلاق المسارات").press("Enter");
  await narratorRoute.waitFor();
  await closePanel.press("Enter");
  await page.waitForFunction(() => document.activeElement?.matches(".atlas-search"));

  const period = button(page, /^الخط الزمني والأقاليم/);
  const periodPanel = page.getByRole("region", { name: "الخط الزمني والأقاليم", exact: true });
  const yearInput = periodPanel.getByLabel("السنة", { exact: true });
  await period.click();
  await periodPanel.getByLabel("العصر").selectOption({ label: "عصر التأسيس التجريبي" });
  await yearInput.fill("6");
  await yearInput.press("Enter");
  await browse.click();
  await button(discovery, new RegExp(names.alternate)).waitFor({ state: "hidden" });
  await button(discovery, new RegExp(names.return)).waitFor();

  const year = overlappingCalendarYears({ year: 6, calendar: "hijri" }, "gregorian")[0];
  await period.click();
  await periodPanel.getByLabel("التقويم").selectOption("gregorian");
  await yearInput.fill(String(year));
  await yearInput.press("Enter");
  await browse.click();
  await narratorRoute.click();
  await details.getByText("مطابقة السنة تقريبية في التقويم الآخر.").waitFor();
  await pageHealth(page);
  await page.screenshot({ path: join(output, `public-routes-${width}.png`), fullPage: true });
  await page.close();
}

async function mobileEditor(width, height) {
  const page = await openPage(width, height, "/admin");
  await openRoute(page, new RegExp(names.alternate));
  const panel = inspector(page);
  await button(panel, "ملاءمة المسار في الخريطة").tap();
  assert.equal(await panel.isVisible(), false);
  await button(page, "فتح محرر المسار").tap();
  await panel.getByRole("heading", { name: names.alternate }).waitFor();
  await openEditorSection(panel, "الروايات البديلة والأدوات المتقدمة");
  const download = page.waitForEvent("download");
  await button(panel, "تنزيل هندسة GeoJSON").tap();
  assert.equal((await download).suggestedFilename(), `${ids.alternate}.geojson`);
  await pageHealth(page);
  await page.screenshot({ path: join(output, `admin-routes-${width}.png`) });
  await page.close();
}

async function importRoute(page) {
  const browserPanel = await openAdminScope(page, "routes", { actions: true });
  await button(browserPanel, "إضافة مسار").click();
  const panel = inspector(page);
  const title = "مسار GeoJSON في اختبار المتصفح";
  await panel.getByLabel("عنوان المسار بالعربية").fill(title);
  await panel.getByLabel("سياق الرحلة بالعربية").fill("مسار اصطناعي للتحقق من الاستيراد.");
  await panel.getByLabel("شخصية المسار").selectOption("qa-valley-narrator");
  await openEditorSection(panel, "الأدلة وطريقة العرض");
  await panel.getByLabel("تفسير المسار").selectOption("approximate");
  await openEditorSection(panel, "الروايات البديلة والأدوات المتقدمة");
  await panel.getByText("استيراد GeoJSON", { exact: true }).click();
  const coordinates = [[40.62, 22.9], [40.66, 22.91234], [40.72, 22.94]];
  await panel.getByLabel("ملف GeoJSON").setInputFiles({
    name: "route.geojson", mimeType: "application/geo+json", buffer: Buffer.from(JSON.stringify({ type: "LineString", coordinates })),
  });
  await panel.getByLabel("بداية الجزء 1").selectOption(ids.archive);
  await panel.getByLabel("نهاية الجزء 1").selectOption(ids.courtyard);
  await button(panel, "إضافة الأجزاء بالترتيب المعروض").click();
  await openEditorSection(panel, "المحطات والمراحل والهندسة");
  assert.equal(await panel.getByLabel("خط عرض الرأس 2").inputValue(), "22.91234");
  await button(panel, "إضافة المسار إلى مراجعة التغييرات").click();
  await button(panel, "حفظ المسودة").click();
  await page.getByText("حُفظت المسودة محليًا.", { exact: true }).waitFor();
  const { collections } = (await snapshot("draft")).dataset;
  const route = collections.routes.find(row => row.title.ar === title);
  assert.ok(route);
  assert.deepEqual(collections["route-segments"].find(row => row.routeId === route.id).geometry.coordinates, coordinates);
  assert.equal((await snapshot()).dataset.collections.routes.some(row => row.id === route.id), false);
  assert.equal(await button(panel, "نشر المسودة").isDisabled(), true);
}

async function verifyWorkshop() {
  browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  if (!process.argv.includes("--editor-only")) {
    for (const [width, height] of [[1440, 900], [390, 844], [320, 640]]) await publicMap(width, height);
  }
  for (const [width, height] of [[390, 844], [320, 640]]) await mobileEditor(width, height);
  const desktop = await desktopEditor();
  await button(inspector(desktop), "استعادة النشر السابق").click();
  await desktop.getByText("استُعيدت النسخة المنشورة السابقة.", { exact: true }).waitFor();
  assert.deepEqual(geometry(await snapshot())[1], [40.67, 22.915]);
  assert.deepEqual(geometry(await snapshot("draft"))[1], [40.66, 22.93]);
  await importRoute(desktop);
  assert.deepEqual(issues, []);
  const draft = await snapshot("draft");
  const published = await snapshot();
  await writeFile(join(output, "fictional-browser.json"), JSON.stringify({ origin, browser: browser.version(), viewports: [1440, 390, 320],
    workspace: draft.workspaceRevision, draft: draft.revision, published: published.revision, issues }, null, 2) + "\n");
  console.log(`Phase 09 browser checks passed in Chromium ${browser.version()}. Screenshots at ${output}.`);
}

try {
  await waitForServer();
  const fixture = makeValleyRoutes(true);
  const preview = await mutate({ operation: "preview-import", baseRevision: 0, dataset: fixture });
  const imported = await mutate({ operation: "apply-import", baseRevision: 0, dataset: fixture, fingerprint: preview.fingerprint });
  const approved = await approveFixture(imported, await snapshot(), mutate);
  await mutate({ operation: "publish", baseRevision: approved.workspaceRevision });
  console.log(`Fictional QA Data at ${origin}`);
  if (process.argv.includes("--manual")) await new Promise(ready => process.once("SIGINT", ready));
  else await verifyWorkshop();
} catch (error) {
  const pages = browser?.contexts().flatMap(context => context.pages()) ?? [];
  await Promise.allSettled(pages.map((page, index) => page.screenshot({ path: join(output, `failure-${index + 1}.png`), timeout: 7000 })));
  if (issues.length) console.error(issues);
  throw error;
} finally {
  await browser?.close();
  server.kill();
}
