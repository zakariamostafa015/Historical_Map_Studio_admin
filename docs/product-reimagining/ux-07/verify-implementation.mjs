import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { openAdminScope, openEditorSection } from "../../../scripts/editorial-qa.mjs";

const [origin, output] = process.argv.slice(2);
assert.match(origin ?? "", /^http:\/\/127\.0\.0\.1:\d+$/u);
assert.ok(output);
const { chromium } = createRequire(import.meta.url)(resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const widths = [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]];
const hijrah = ["prophet-muhammad", "abu-bakr-al-siddiq", "asma-bint-abi-bakr", "ali-ibn-abi-talib"];
const siege = ["uthman-ibn-affan", "ali-ibn-abi-talib", "hasan-ibn-ali"];
const participantId = "ux07-uthman-siege-ali";
const citationId = "ux07-tabari-ali-prayer-during-siege";
const panel = page => page.locator(".character-comparison:visible");
const event = (page, id) => panel(page).locator(`[data-comparison-event="${id}"]`);
const role = page => event(page, "event-uthman-siege").locator(`[data-comparison-role="${participantId}"]`);
const button = (scope, name) => scope.getByRole("button", { name, exact: typeof name === "string" });
const href = ids => origin + "/#compare=" + ids.join(",");
const shot = (page, label, width, height) =>
  page.screenshot({ path: resolve(output, `implemented-${label}-${width}x${height}.png`), animations: "disabled" });
const report = { browser: browser.version(), node: process.version, widths: [], studio: [] };
await mkdir(output, { recursive: true });

async function open(width, height) {
  const context = await browser.newContext({ viewport: { width, height }, locale: "ar", hasTouch: width < 500,
    reducedMotion: "reduce", serviceWorkers: "block" });
  await context.route("**/*", route => {
    const request = route.request();
    return request.method() === "GET" && new URL(request.url()).origin === origin ? route.continue() : route.abort();
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.setDefaultTimeout(12_000);
  return { context, page, errors };
}

function manage(page) {
  return button(panel(page), /إدارة القائمة/).click();
}

async function add(page, id, touch) {
  await manage(page);
  const dialog = page.getByRole("dialog", { name: "إدارة قائمة المقارنة" });
  await dialog.getByLabel("شخصية للإضافة").selectOption(id);
  const add = button(dialog, "إضافة إلى المقارنة");
  if (touch) await add.tap();
  else await add.press("Enter");
}

async function scope(page, key, name) {
  await button(page.getByRole("group", { name: "نسخة معاينة المقارنة" }), name).click();
  await page.locator(`[data-comparison-preview-mode="${key}"]`).waitFor();
}

try {
  for (const [width, height] of widths) {
    const { context, page, errors } = await open(width, height);
    const matched = width === 1440 || width === 390;
    await page.goto(href(hijrah.slice(0, 2)));
    const hijrahEvent = event(page, "event-hijrah-to-medina");
    await hijrahEvent.waitFor();
    if (matched) await shot(page, "two", width, height);
    for (const id of hijrah.slice(2)) await add(page, id, width < 500);
    assert.equal(await hijrahEvent.locator(".comparison-matrix > li").count(), 4);
    assert.equal(await hijrahEvent.locator("[data-no-role]").count(), 1);
    await hijrahEvent.getByText("مساندة", { exact: true }).waitFor();
    await page.evaluate(() => document.fonts.ready);
    await shot(page, "four", width, height);
    await panel(page).getByRole("navigation", { name: "أقسام المقارنة" }).getByRole("button", { name: "الأماكن", exact: true }).click();
    const sticky = panel(page).locator(".comparison-roster");
    await sticky.waitFor();
    const viewport = await page.locator(".atlas-detail-scroll:visible").boundingBox();
    const frame = await sticky.boundingBox();
    assert.ok(frame.y >= viewport.y - 1 && frame.y + frame.height <= viewport.y + viewport.height);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await manage(page);
    const dialog = page.getByRole("dialog", { name: "إدارة قائمة المقارنة" });
    assert.ok(await button(dialog, "إضافة إلى المقارنة").isDisabled());
    await button(dialog, "استبدال علي بن أبي طالب").click();
    await dialog.getByRole("searchbox").fill("عمر");
    await dialog.getByLabel("شخصية للاستبدال").selectOption("umar-ibn-al-khattab");
    await button(dialog, "استبدال في المقارنة").click();
    assert.equal(page.url(), href(hijrah.slice(0, 3).concat("umar-ibn-al-khattab")));
    if (matched) {
      const link = hijrahEvent.locator('[data-comparison-target="events/event-hijrah-to-medina"]');
      await link.press("Enter");
      await page.getByRole("heading", { name: "الهجرة إلى المدينة", exact: true }).waitFor();
      await button(page, "رجوع إلى السجل السابق").first().click();
      await link.waitFor();
      await page.waitForFunction(() => document.activeElement?.getAttribute("data-comparison-target") === "events/event-hijrah-to-medina");
      await page.goto(href(["uthman-ibn-affan", "ruqayya-bint-muhammad"]));
      const evidence = button(panel(page).locator('[data-comparison-claim="uthman-ruqayya"]'), "شاهد الصلة");
      await evidence.click();
      await page.getByRole("dialog", { name: "الشواهد والمصادر" }).getByText(/٣٢١/).first().waitFor();
      await shot(page, "evidence", width, height);
      await page.keyboard.press("Escape");
      assert.ok(await evidence.evaluate(element => element === document.activeElement));
      await page.goto(href(["abu-bakr-al-siddiq", "umar-ibn-al-khattab", "saad-ibn-ubada"]));
      await event(page, "event-saqifa").getByText(/بلا إحداثيات/).first().waitFor();
    }
    if (width === 320) {
      await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
      assert.ok(await panel(page).evaluate(element => element.scrollWidth <= element.clientWidth + 1));
      await manage(page);
      assert.ok(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
      await shot(page, "reflow", width, height);
    }
    assert.deepEqual(errors, []);
    report.widths.push({ width, height, cap: true, replacement: true, errors });
    await context.close();
  }

  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const { context, page, errors } = await open(width, height);
    const get = async () => {
      const reply = await context.request.get(origin + "/api/studio-data?snapshot=published&acceptDataset=7");
      assert.equal(reply.status(), 200);
      return reply.json();
    };
    const initial = await get();
    assert.equal(initial.dataset.schemaVersion, 7);
    await page.goto(href(siege));
    await role(page).getByText("مشارك", { exact: true }).waitFor();
    await page.goto(origin + "/admin");
    await page.locator('#admin-browser .admin-discovery[aria-busy="false"]').waitFor({ state: "attached" });
    const records = await openAdminScope(page, "events");
    await records.getByRole("searchbox").fill("event-uthman-siege");
    await records.locator('[data-result-key="events:event-uthman-siege"]').click();
    const form = page.locator('form[data-studio-record="event-uthman-siege"]');
    const preview = form.getByText("معاينة مقارنة الشخصيات", { exact: true });
    await preview.click();
    await role(page).waitFor();
    await button(role(page), "فتح السجل المساهم").click();
    const participants = await openEditorSection(form, "المشاركون");
    const field = participants.locator(`[data-studio-record="${participantId}"]`);
    if (await field.getAttribute("open") === null) await field.locator(":scope > summary").click();
    const citation = field.locator(`[data-citation-id="${citationId}"]:visible`);
    if (!(await citation.count())) await field.getByText(/^استشهادات العلاقة/).click();
    await citation.click();
    await role(page).getByText("لا يوجد استشهاد مسجّل بموضع محدد.", { exact: true }).waitFor();
    await page.getByText("تعديلات غير محفوظة في نسخة العمل.", { exact: true }).waitFor();
    await role(page).scrollIntoViewIfNeeded();
    await shot(page, "studio-working", width, height);
    for (const [key, name] of [["saved", "المسودة المحفوظة"], ["published", "النسخة المنشورة"]]) {
      await scope(page, key, name);
      await button(role(page), "استشهادات الدور").click();
      await page.getByRole("dialog", { name: "الشواهد والمصادر" }).getByText(/٤٢٣/).first().waitFor();
      await page.keyboard.press("Escape");
    }
    const trigger = button(role(page), "استشهادات الدور");
    await trigger.click();
    await button(page.getByRole("dialog", { name: "الشواهد والمصادر" }), "فتح الاستشهاد").click();
    await page.locator(`form[data-studio-record="${citationId}"]`).waitFor();
    await button(page, "العودة إلى السجل السابق").click();
    await page.locator('[data-comparison-preview-mode="published"]').waitFor();
    await page.waitForFunction(() => document.activeElement?.closest('[data-comparison-role="ux07-uthman-siege-ali"]') &&
      document.activeElement.textContent === "استشهادات الدور");
    assert.deepEqual(await get(), initial);
    assert.deepEqual(errors, []);
    report.studio.push({ width, height, workingMissing: true, savedAndPublishedEvidence: true, citationReturn: true,
      unchangedPublishedRevision: initial.revision });
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(resolve(output, "implementation.json"), JSON.stringify(report, null, 2) + "\n");
}
