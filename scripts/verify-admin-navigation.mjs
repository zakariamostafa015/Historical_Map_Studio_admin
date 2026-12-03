import { openEditorSection } from "./editorial-qa.mjs";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const { makeValleyRoutes, valleyRouteIds: ids } = require(resolve(".tools/tests/tests/fixtures/route-scenarios.js"));
const origin = new URL(process.argv[2] || "http://127.0.0.1:3442").origin;
const output = process.argv[3] || ".tools/ui-04-evidence/navigation";
assert.equal(new URL(origin).hostname, "127.0.0.1");
const endpoint = origin + "/api/studio-data";
const initial = await fetch(endpoint + "?snapshot=draft").then(response => response.json());
assert.equal(initial.writable, true, "Use a fresh disposable loopback editor");
const seeded = process.argv.includes("--seeded");
if (!seeded) assert.equal(initial.workspaceRevision, 0, "The verification fixture requires a fresh workspace");
else assert.ok(initial.dataset.collections.routes.some(route => route.id === ids.narrator));
const dataset = makeValleyRoutes(true);
async function post(body) {
  const response = await fetch(endpoint, { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) });
  assert.equal(response.status, 200, await response.clone().text());
  return response.json();
}
if (!seeded) {
  const preview = await post({ operation: "preview-import", baseRevision: 0, dataset });
  await post({ operation: "apply-import", baseRevision: 0, dataset, fingerprint: preview.fingerprint });
}
await mkdir(output, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const nav = page => page.getByRole("navigation", { name: "مساحات الإدارة" });
const picker = page => page.locator("#admin-browser");
const editor = page => page.locator("#admin-inspector");
const search = page => picker(page).getByRole("searchbox");
const scope = page => picker(page).getByLabel("المجموعة");
const result = (page, collection, id) => picker(page).locator('[data-result-key="' + collection + ":" + id + '"]');
const target = (page, collection, id) => editor(page).locator('[data-studio-related="' + collection + ":" + id + '"]');
const position = page => page.locator(".map-viewport").evaluate(element => [element.dataset.center, element.dataset.zoom, element.dataset.bearing]);

async function browse(page) {
  if (!await picker(page).isVisible()) {
    const back = page.getByRole("button", { name: /^(العودة إلى|إظهار) نتائج البحث$/ });
    if (await back.isVisible()) await back.click();
    else await button(nav(page), "السجلات").click();
  }
  await search(page).waitFor();
}
async function select(page, collection, id) {
  await browse(page);
  await scope(page).selectOption(collection);
  await search(page).fill(id);
  await result(page, collection, id).click();
}
async function open(page) {
  await page.goto(origin + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.locator('[data-raster-status="ready"]').waitFor();
  assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
}
async function assertFocus(page, locator) {
  await locator.waitFor();
  await locator.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  assert.equal(await locator.evaluate(element => document.activeElement === element), true);
}
async function screenshot(page, name) {
  await page.screenshot({ path: join(output, name + ".png") });
}

async function desktop() {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "ar", reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await open(page);
    await search(page).waitFor();
    assert.equal(await scope(page).inputValue(), "");
    assert.equal(await picker(page).locator("optgroup option").count(), 21);
    await screenshot(page, "records-1440");
    await scope(page).selectOption("locations");
    await search(page).fill("Valley scribe");
    await picker(page).getByText("لا توجد سجلات مطابقة.").waitFor();
    await screenshot(page, "no-match-1440");
    await button(picker(page), "البحث في كل السجلات").click();
    await result(page, "characters", "qa-valley-scribe").waitFor();
    await search(page).fill("كاتبة الوادي");
    await result(page, "characters", "qa-valley-scribe").waitFor();
    await search(page).fill("ساحة الوادي");
    await result(page, "locations", ids.courtyard).waitFor();

    const participant = dataset.collections["event-participants"][0];
    assert.ok(participant);
    await select(page, "event-participants", participant.id);
    await assertFocus(page, target(page, "event-participants", participant.id));
    assert.match(await result(page, "event-participants", participant.id).innerText(), /يفتح في/);
    await openEditorSection(editor(page), "بيانات الحدث");
    const eventTitle = editor(page).getByLabel("العنوان بالعربية");
    await eventTitle.fill("مسودة اختبار الحدث");

    const list = await picker(page).boundingBox();
    const form = await editor(page).boundingBox();
    const map = await page.locator(".map-viewport").boundingBox();
    assert.ok(list.width >= 288 && form.width >= 416 && map.width >= 384);
    await button(editor(page), "توسيع المحرر").click();
    assert.ok((await editor(page).boundingBox()).width > form.width);
    assert.ok((await page.locator(".map-viewport").boundingBox()).width >= 384);
    await button(page, "إظهار نتائج البحث").click();
    assert.equal((await editor(page).boundingBox()).width, form.width);
    const divider = page.locator('[role="separator"][aria-controls="admin-browser"]');
    const initialSize = Number(await divider.getAttribute("aria-valuenow"));
    await divider.press("ArrowRight");
    assert.ok(Number(await divider.getAttribute("aria-valuenow")) < initialSize);
    const handle = await divider.boundingBox();
    await page.mouse.move(handle.x + handle.width / 2, handle.y + 100);
    await page.mouse.down();
    await page.mouse.move(handle.x + handle.width / 2 - 16, handle.y + 100);
    await page.mouse.up();
    assert.ok(Number(await divider.getAttribute("aria-valuenow")) >= initialSize);
    await screenshot(page, "related-three-panes-1440");

    await select(page, "characters", "qa-valley-scribe");
    const personName = editor(page).getByLabel("الاسم بالعربية");
    await personName.fill("مسودة اختبار الشخصية");
    const camera = await position(page);
    await page.locator(".admin-map canvas").evaluate(element => { element.dataset.testInstance = "same"; });
    for (const width of [1343, 1344, 960, 959, 768, 390, 320, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.waitForFunction(() => document.documentElement.scrollWidth === innerWidth);
      assert.equal(await personName.inputValue(), "مسودة اختبار الشخصية");
    }
    await button(nav(page), "المراجعة").click();
    await button(nav(page), "الخريطة").click();
    assert.deepEqual(await position(page), camera);
    assert.equal(await page.locator(".admin-map canvas").getAttribute("data-test-instance"), "same");
    await button(nav(page), "السجلات").click();
    assert.equal(await personName.inputValue(), "مسودة اختبار الشخصية");
    await picker(page).getByText("عوامل التصفية", { exact: true }).click();
    await picker(page).getByRole("checkbox", { name: "المسودات فقط" }).check();
    await button(nav(page), "المراجعة").click();
    await button(nav(page), "السجلات").click();
    assert.equal(await scope(page).inputValue(), "characters");
    assert.equal(await search(page).inputValue(), "qa-valley-scribe");
    assert.equal(await picker(page).getByRole("checkbox", { name: "المسودات فقط" }).isChecked(), true);
    await picker(page).getByRole("checkbox", { name: "المسودات فقط" }).uncheck();

    await page.locator(".admin-pending-editors summary").click();
    await button(page.locator(".admin-pending-editors"), "مسودة اختبار الحدث").click();
    assert.equal(await eventTitle.inputValue(), "مسودة اختبار الحدث");
    await button(editor(page), "إضافة إلى مراجعة التغييرات").click();
    await editor(page).getByRole("heading", { name: "التغييرات", exact: true }).waitFor();
    assert.equal(await button(editor(page), "حفظ المسودة").isEnabled(), true);
    await button(page.locator(".admin-pending-editors"), "مسودة اختبار الشخصية").click();
    assert.equal(await personName.inputValue(), "مسودة اختبار الشخصية");
    await button(editor(page), "إضافة إلى مراجعة التغييرات").click();
    await editor(page).getByRole("heading", { name: "التغييرات", exact: true }).waitFor();
    const comparison = editor(page).locator("ul.admin-stack");
    await comparison.getByText(participant.eventId, { exact: true }).first().waitFor();
    await comparison.getByText("qa-valley-scribe", { exact: true }).first().waitFor();

    const sharedPoint = dataset.collections["route-waypoints"].find(point => point.sharedLegId === ids.shared);
    assert.ok(sharedPoint);
    await select(page, "route-waypoints", sharedPoint.id);
    await assertFocus(page, target(page, "route-waypoints", sharedPoint.id));
    await button(editor(page), "إضافة وتحريك الرؤوس على الخريطة").first().click();
    await button(page, "استخدام مركز الخريطة للمسار").waitFor();
    await button(nav(page), "المراجعة").click();
    assert.equal(await button(page, "استخدام مركز الخريطة للمسار").count(), 0);
    await button(nav(page), "الخريطة").click();
    await button(page, "استئناف التحديد على الخريطة").click();
    await button(page, "استخدام مركز الخريطة للمسار").waitFor();
    await button(page, "اعتماد والعودة إلى محرر المسار").click();
    await editor(page).getByRole("heading", { name: "تفاصيل السجل" }).waitFor();
    await select(page, "routes", ids.narrator);
    await select(page, "shared-route-legs", ids.shared);
    await assertFocus(page, target(page, "shared-route-legs", ids.shared));
    const legTitle = editor(page).getByLabel("اسم المرحلة المشتركة بالعربية");
    await legTitle.fill("التعديل الأول على المرحلة المشتركة");
    await select(page, "routes", ids.scribe);
    await select(page, "shared-route-legs", ids.shared);
    await legTitle.fill("التعديل الثاني على المرحلة المشتركة");
    const pending = page.locator(".admin-pending-editors");
    if (!await pending.evaluate(element => element.open)) await pending.locator("summary").click();
    const resume = id => button(pending, dataset.collections.routes.find(route => route.id === id).title.ar);
    await resume(ids.narrator).click();
    const stage = button(editor(page), "إضافة المسار إلى مراجعة التغييرات");
    await stage.click();
    await editor(page).getByRole("heading", { name: "التغييرات", exact: true }).waitFor();
    await resume(ids.scribe).click();
    await stage.click();
    await page.getByRole("alert").filter({ hasText: "تغيّرت بيانات مرتبطة بهذا المحرر أثناء العمل" }).waitFor();
    assert.equal(await legTitle.inputValue(), "التعديل الثاني على المرحلة المشتركة");
    await screenshot(page, "resumed-overlap-1440");
    assert.deepEqual(errors, []);
    console.log("Desktop: 21 scopes, English and Arabic search, related focus, pointer and keyboard resize, breakpoints, camera identity, draft resume, independent staging, and shared waypoint drawing passed.");
  } finally { await page.close(); }
}

async function compact(width, height) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 500, hasTouch: true, locale: "ar", reducedMotion: "reduce" });
  try {
    await open(page);
    const camera = await position(page);
    await screenshot(page, "entry-" + width);
    await button(nav(page), "السجلات").tap();
    await search(page).waitFor();
    assert.ok((await search(page).boundingBox()).y < height / 2);
    await screenshot(page, "records-" + width);
    await scope(page).selectOption("event-locations");
    const row = dataset.collections["event-locations"][0];
    await search(page).fill(row.id);
    await result(page, "event-locations", row.id).tap();
    await assertFocus(page, target(page, "event-locations", row.id));
    assert.equal(await page.locator(".admin-map").isVisible(), false);
    await screenshot(page, "related-" + width);
    await page.keyboard.press("Escape");
    await assertFocus(page, result(page, "event-locations", row.id));
    assert.equal(await search(page).inputValue(), row.id);
    assert.equal(await scope(page).inputValue(), "event-locations");
    await page.keyboard.press("Escape");
    await assertFocus(page, button(nav(page), "الخريطة"));
    await page.waitForFunction(() => document.documentElement.scrollWidth === innerWidth);
    assert.deepEqual(await position(page), camera);
    if (width === 390) {
      await button(nav(page), "السجلات").tap();
      await scope(page).selectOption("");
      await search(page).clear();
      await picker(page).getByRole("list", { name: "نتائج البحث" }).waitFor();
      const body = picker(page).locator(".admin-panel-body");
      const selectedRow = await body.evaluate(element => {
        element.scrollTop = 515;
        const { top, bottom } = element.getBoundingClientRect();
        const candidates = [...element.querySelectorAll(".admin-result")].filter(row => {
          const bounds = row.getBoundingClientRect();
          return /^(characters|locations|routes|events|sources|citations|media):/.test(row.dataset.resultKey) &&
            bounds.top > top + 95 && bounds.bottom < bottom - 5;
        });
        return { offset: element.scrollTop, key: candidates[0]?.dataset.resultKey };
      });
      assert.ok(selectedRow.offset > 0 && selectedRow.key);
      const [collection, id] = selectedRow.key.split(":");
      await result(page, collection, id).tap();
      await editor(page).getByRole("heading", { name: "تفاصيل السجل", exact: true }).waitFor();
      await page.keyboard.press("Escape");
      await assertFocus(page, result(page, collection, id));
      assert.equal(await body.evaluate(element => element.scrollTop), selectedRow.offset);
    }
    if (width === 320) {
      await page.addStyleTag({ content: "html { font-size: 200% }" });
      await button(nav(page), "السجلات").tap();
      await page.waitForFunction(() => document.documentElement.scrollWidth === innerWidth);
      await screenshot(page, "records-enlarged-320");
    }
    console.log("Touch " + width + " × " + height + ": search, related focus, Escape, map return and RTL reflow passed.");
  } finally { await page.close(); }
}

try {
  await desktop();
  for (const [width, height] of [[768, 1024], [390, 844], [320, 640]]) await compact(width, height);
} finally { await browser.close(); }
