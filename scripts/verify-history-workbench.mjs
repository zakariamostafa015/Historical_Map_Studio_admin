import assert from "node:assert/strict";
import { openEditorSection, approveFixture, approveInAdmin, openAdminScope } from "./editorial-qa.mjs";
import { spawn } from "node:child_process";
import { access, mkdir, readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/browser/node_modules/playwright"));
const scratch = await realpath(process.argv[2]);
assert.equal(dirname(scratch).toLowerCase(), (await realpath(tmpdir())).toLowerCase());
assert.match(basename(scratch), /^studio-phase08-[a-z0-9-]+$/i);
await assert.rejects(access(join(scratch, ".studio-data")), { code: "ENOENT" });
const output = join(scratch, "qa-output");
await mkdir(output, { recursive: true });
const fixture = JSON.parse(await readFile(join(scratch, "tests/fixtures/valley-of-the-narrative.json"), "utf8"));
const tile = await readFile(join(scratch, "public/maps/tiles/natural-earth-ii/6/38/28.webp"));
const reservation = createServer();
await new Promise((resolve, reject) => reservation.once("error", reject).listen(0, "127.0.0.1", resolve));
const { port } = reservation.address();
await new Promise(resolve => reservation.close(resolve));
const origin = "http://127.0.0.1:" + port;
const endpoint = origin + "/api/studio-data";
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "--webpack", "--hostname", "127.0.0.1", "--port", String(port)],
  { cwd: scratch, env: { ...process.env, STUDIO_LOCAL_EDITOR_PORT: String(port) }, stdio: ["ignore", "inherit", "inherit"] });
const errors = [];
const frameworkWarnings = new Set();
const button = (scope, name) => scope.getByRole("button", { name, exact: typeof name === "string" });
const inspector = page => page.locator("#admin-inspector");

async function newPage(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, locale: "ar", reducedMotion: "reduce", hasTouch: width < 500, isMobile: width < 500 });
  page.setDefaultTimeout(35_000);
  page.on("dialog", dialog => dialog.accept());
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "warning" && /\/_next\/static\/css\/app\/global-error\.css\?v=\d+ was preloaded using link preload but not used/.test(message.text())) {
      frameworkWarnings.add("Next.js development preloaded its unused global error stylesheet.");
      return;
    }
    if (["error", "warning"].includes(message.type())) errors.push(message.text());
  });
  await page.route("https://tile.openstreetmap.org/**", route => route.fulfill({ body: tile, contentType: "image/webp" }));
  return page;
}

async function snapshot(kind = "published") {
  const response = await fetch(endpoint + "?snapshot=" + kind);
  assert.equal(response.status, 200);
  return response.json();
}

async function update(operation) {
  const response = await fetch(endpoint, { method: "POST", headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(operation) });
  assert.equal(response.status, 200, await response.clone().text());
  return response.json();
}

async function waitForServer() {
  for (let tries = 0; tries < 100 && server.exitCode === null; tries++) {
    try {
      const ready = await fetch(endpoint, { signal: AbortSignal.timeout(5_000) });
      if (ready.ok) return;
    } catch { /* The cold webpack compilation can take a few seconds. */ }
    await delay(1000);
  }
  throw new Error("The disposable Studio server is unavailable.");
}

async function visit(page, path) {
  const response = await page.goto(origin + path, { waitUntil: "domcontentloaded" });
  assert.ok(response?.ok());
  assert.equal(new URL(page.url()).pathname, path);
  assert.match(await page.title(), /[^\s]/);
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
  await page.locator("[data-raster-status=ready]").waitFor();
  assert.equal(await page.locator("nextjs-portal").evaluateAll(nodes =>
    nodes.some(node => node.shadowRoot?.querySelector("[data-nextjs-dialog-overlay]"))), false);
}

async function action(page, name) {
  const [result] = await Promise.all([
    page.waitForResponse(reply => reply.url() === endpoint && reply.request().method() === "POST"),
    button(inspector(page), name).click(),
  ]);
  assert.ok(result.ok(), await result.text());
}

async function pick(page, section) {
  await openAdminScope(page, section);
}

async function createAndDeleteDraftEvent(page) {
  await openAdminScope(page, "events", { actions: true });
  await button(page.locator("#admin-browser"), "إضافة حدث").click();
  const panel = inspector(page);
  await openEditorSection(panel, "الإعدادات المتقدمة");
  await panel.getByLabel("المعرّف الثابت").fill("qa-valley-temporary");
  await openEditorSection(panel, "بيانات الحدث");
  await panel.getByLabel("العنوان بالعربية").fill("حدث مؤقت · بيانات اختبار خيالية");
  await openEditorSection(panel, "السرد والأدلة");
  await panel.getByLabel("الملخص بالعربية").fill("اختبار مسودة غير مؤرخة.");
  await button(panel, "إضافة إلى مراجعة التغييرات").click();
  await action(page, "حفظ المسودة");
  await panel.getByRole("heading", { name: "عوائق النشر", exact: true }).waitFor();
  assert.equal(await button(panel, "نشر المسودة").isDisabled(), true);
  const draft = await snapshot("draft");
  assert.equal(draft.dataset.collections.events.find(row => row.id === "qa-valley-temporary")?.date.kind, "unknown");
  assert.equal((await snapshot()).dataset.collections.events.length, 0);
  await pick(page, "events");
  await button(page.locator("#admin-browser"), /حدث مؤقت/).click();
  await panel.locator("summary").filter({ hasText: "حذف السجل" }).click();
  await button(panel, "تأكيد حذف السجل من المسودة").click();
  await action(page, "حفظ المسودة");
  assert.equal((await snapshot("draft")).dataset.collections.events.length, 2);
}

async function openEventDirectory(page) {
  await button(page, "البحث في الأطلس").press("Enter");
  const discovery = page.getByRole("region", { name: "البحث في الأطلس", exact: true });
  await button(discovery, "الأحداث").press("Enter");
  return discovery;
}

async function verifyPublic(page, width) {
  await visit(page, "/");
  const discovery = await openEventDirectory(page);
  const list = discovery.getByRole("region", { name: "الأحداث", exact: true });
  await button(discovery, "الشخصيات").press("Enter");
  await discovery.getByRole("searchbox").fill("كاتبة الوادي");
  await button(discovery, /^كاتبة السجل/).waitFor();
  await button(discovery, "الأحداث").press("Enter");
  await discovery.getByRole("searchbox").fill("التأسيس");
  const founding = button(discovery, /تدوين سجل التأسيس/);
  await founding.press("Enter");
  await list.getByRole("heading", { name: /تدوين سجل التأسيس/ }).waitFor();
  await page.waitForFunction(() => document.activeElement?.matches(".map-location-details h2"));
  assert.match(await list.textContent(), /5 – 7 هـ.*تقريبي/s);
  assert.equal(await button(list, /راوي الوادي/).count(), 1);
  assert.equal(await button(list, /كاتبة السجل/).count(), 1);
  assert.equal(await button(list, /أرشيف الوادي/).count(), 1);
  assert.equal(await button(list, /ساحة الوادي/).count(), 1);
  await list.locator("summary").filter({ hasText: "استشهادات الملخص" }).click();
  await list.getByText("Foundation event summary", { exact: true }).waitFor();
  assert.equal(await list.locator("strong").filter({ hasText: "نص تجريبي" }).count(), 1);
  assert.equal(await list.getByRole("link", { name: "دليل الاختبار" }).getAttribute("href"), "https://example.test/valley");
  assert.equal(await list.getByRole("link", { name: /بطاقة سجل الاختبار/ }).count(), 0);
  await button(list, /كاتبة السجل/).press("Enter");
  const people = page.getByRole("region", { name: "الشخصيات", exact: true });
  await people.getByRole("heading", { name: /كاتبة السجل/ }).waitFor();
  assert.equal(await button(people, /تدوين سجل التأسيس/).count(), 1);
  assert.equal(await button(people, /ظهور سجل التوسع/).count(), 1);
  await button(people, /ظهور سجل التوسع/).press("Enter");
  await list.getByRole("heading", { name: /ظهور سجل التوسع/ }).waitFor();
  assert.match(await list.textContent(), /60 – 62 هـ.*مختلف عليه/s);
  await button(list, /موضع السجل المجهول/).click();
  const location = page.getByRole("region", { name: "تفاصيل الموقع التاريخي" });
  await location.getByText("الموضع التاريخي غير معروف.").waitFor();
  assert.equal(await button(location, "عرض الموقع على الخريطة").count(), 0);
  await button(location, "إغلاق تفاصيل الموقع").click();
  await list.getByRole("heading", { name: /ظهور سجل التوسع/ }).waitFor();
  async function selectYear(year) {
    await button(page, /^الخط الزمني والأقاليم/).click();
    const input = page.getByRole("region", { name: "الخط الزمني والأقاليم", exact: true }).getByLabel("السنة", { exact: true });
    await input.fill(String(year));
    await input.press("Enter");
    await button(page, "البحث في الأطلس").click();
  }
  await selectYear(61);
  await button(list, /عصر التوسع التجريبي/).click();
  const expansionRegion = page.getByRole("region", { name: "اسم ثالث" });
  await expansionRegion.getByRole("heading", { name: "اسم ثالث", exact: true }).waitFor();
  assert.equal(await button(expansionRegion, /ظهور سجل التوسع/).count(), 1);
  await button(expansionRegion, "إغلاق تفاصيل الإقليم").click();
  await button(list, "إغلاق الأحداث").press("Enter");
  await page.waitForFunction(() => document.activeElement?.textContent?.includes("تدوين سجل التأسيس"));
  await button(discovery, "إغلاق اللوحة").press("Enter");
  await page.waitForFunction(() => document.activeElement?.matches(".atlas-search"));
  await openEventDirectory(page);
  await founding.press("Enter");
  await selectYear(6);
  await button(list, /عصر التأسيس التجريبي/).click();
  const foundationRegion = page.getByRole("region", { name: "اسم ثاني" });
  await foundationRegion.getByRole("heading", { name: "اسم ثاني", exact: true }).waitFor();
  assert.equal(await button(foundationRegion, /تدوين سجل التأسيس/).count(), 1);
  await button(foundationRegion, "إغلاق تفاصيل الإقليم").click();
  await list.getByRole("heading", { name: /تدوين سجل التأسيس/ }).waitFor();
  await page.screenshot({ path: join(output, "public-" + width + ".png"), fullPage: true });
  assert.equal(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  console.log("Public history passed at " + width + " px.");
}

async function editCharacter(page, width) {
  await visit(page, "/admin");
  await pick(page, "characters");
  const picker = page.locator("#admin-browser");
  await picker.getByRole("searchbox").fill("كاتبة الوادي");
  await button(picker, /كاتبة السجل/).click();
  const panel = inspector(page);
  await openEditorSection(panel, "معرّف المستكشف واللون");
  await panel.getByLabel("لون الشخصية").fill(width === 390 ? "#674539" : "#67453a");
  await button(panel, "إضافة إلى مراجعة التغييرات").click();
  await action(page, "حفظ المسودة");
  assert.equal((await snapshot()).dataset.collections.characters[1].color, "#935740");
  await page.screenshot({ path: join(output, "admin-" + width + ".png"), fullPage: true });
  console.log("Character search, editing and draft privacy passed at " + width + " px.");
}

async function correctCitation(page) {
  await visit(page, "/admin");
  await pick(page, "citations");
  const picker = page.locator("#admin-browser");
  await picker.getByRole("searchbox").fill("qa-valley-citation-foundation-summary");
  await button(picker, /ملخص المشاركة التجريبية/).click();
  const panel = inspector(page);
  await button(panel, "إنشاء بديل").click();
  await openEditorSection(panel, "الإعدادات المتقدمة");
  await panel.getByLabel("المعرّف الثابت").fill("qa-valley-citation-browser-replacement");
  await openEditorSection(panel, "المصدر والادعاء والموضع");
  await panel.getByLabel("الموضع المحدد").fill("Foundation event summary, corrected");
  await openEditorSection(panel, "روابط الاستشهاد البديل");
  await panel.locator("summary").filter({ hasText: "الادعاءات التي ستستخدم الاستشهاد البديل" }).click();
  await panel.getByRole("checkbox", { name: /تدوين سجل التأسيس.*ملخص الحدث/ }).check();
  await button(panel, "إضافة إلى مراجعة التغييرات").click();
  await action(page, "حفظ المسودة");
  await approveInAdmin(page);
  await action(page, "نشر المسودة");
  const published = (await snapshot()).dataset.collections;
  assert.deepEqual(published.events.find(row => row.id === "qa-valley-founding-record").summaryCitationIds,
    ["qa-valley-citation-browser-replacement"]);
  assert.equal(published.citations.find(row => row.id === "qa-valley-citation-foundation-summary").locator.value,
    "Foundation event summary");
  const visitor = await newPage(1440, 900);
  async function verifyPublishedLocator(locator) {
    await visit(visitor, "/");
    const discovery = await openEventDirectory(visitor);
    await button(discovery, /تدوين سجل التأسيس/).click();
    const event = discovery.getByRole("region", { name: "الأحداث", exact: true });
    await event.locator("summary").filter({ hasText: "استشهادات الملخص" }).click();
    await event.getByText(locator, { exact: true }).waitFor();
  }
  try {
    await verifyPublishedLocator("Foundation event summary, corrected");
    await action(page, "استعادة النشر السابق");
    await verifyPublishedLocator("Foundation event summary");
  } finally {
    await visitor.close();
  }
  assert.equal((await snapshot("draft")).dataset.collections.citations.some(row => row.id === "qa-valley-citation-browser-replacement"), true);
  assert.equal((await snapshot()).dataset.collections.citations.some(row => row.id === "qa-valley-citation-browser-replacement"), false);
}

let browser;
try {
  await waitForServer();
  const fresh = await snapshot("draft");
  assert.equal(fresh.workspaceRevision, 0);
  assert.equal(fresh.dataset.collections.characters.length, 0);
  assert.equal(fresh.dataset.collections.events.length, 0);
  browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  const desktop = await newPage(1440, 900);
  const editorOnly = process.argv.includes("--editor-only");
  if (!editorOnly) {
    await visit(desktop, "/");
    const discovery = await openEventDirectory(desktop);
    await discovery.getByText("لا توجد سجلات منشورة في هذا القسم.").waitFor();
  }
  const preview = await update({ operation: "preview-import", baseRevision: 0, dataset: fixture });
  await update({ operation: "apply-import", baseRevision: 0, dataset: fixture, fingerprint: preview.fingerprint });
  await visit(desktop, "/admin");
  await createAndDeleteDraftEvent(desktop);
  const approval = await approveFixture(await snapshot("draft"), await snapshot(), update);
  await update({ operation: "publish", baseRevision: approval.workspaceRevision });
  if (!editorOnly) await verifyPublic(desktop, 1440);
  for (const [width, height] of [[768, 1024], [390, 844], [320, 640]]) {
    const mobile = await newPage(width, height);
    if (!editorOnly) await verifyPublic(mobile, width);
    await editCharacter(mobile, width);
    await mobile.close();
  }
  await correctCitation(desktop);
  assert.deepEqual(errors, []);
  for (const warning of frameworkWarnings) console.log(warning);
  console.log("Chromium " + browser.version() + " checked authoring, evidence correction, publication and rollback.");
  console.log("Browser evidence " + output);
} catch (error) {
  const active = browser?.contexts().flatMap(context => context.pages()).at(-1);
  if (active) await active.screenshot({ path: join(output, "verification-failure.png"), fullPage: true }).catch(() => {});
  throw error;
} finally {
  await browser?.close();
  server.kill();
}
