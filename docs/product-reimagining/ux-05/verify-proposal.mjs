import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { openAdminScope, openEditorSection } from "../../../scripts/editorial-qa.mjs";

const origin = process.argv[2] ?? "http://127.0.0.1:4215";
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/u);
const output = resolve("docs/evidence/product-reimagining/UX-05");
const proposal = pathToFileURL(resolve("docs/product-reimagining/ux-05/proposal.html")).href;
const require = createRequire(import.meta.url);
const { chromium } = require(resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const snapshot = await (await fetch(origin + "/api/studio-data?snapshot=published")).json();
assert.equal(snapshot.writable, false);
assert.equal(snapshot.dataset.schemaVersion, 1);
const receipt = { node: process.version, playwright: require(resolve(".tools/phase-01-browser/node_modules/playwright/package.json")).version,
  browser: browser.version(), publicRevision: snapshot.revision, datasetVersion: snapshot.dataset.schemaVersion,
  people: snapshot.dataset.collections.characters.length, baseline: [], proposal: [], errors: [] };
const widths = [[1440, 900], [390, 844], [320, 640], [375, 812], [430, 932], [768, 1024]];
const button = (view, name) => view.getByRole("button", { name, exact: true });
const isPrimaryWidth = width => width === 390 || width === 1440;
await mkdir(output, { recursive: true });

async function capture(page, name, width) {
  if (width && !isPrimaryWidth(width)) return;
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(output, name + ".png"), animations: "disabled" });
}

async function layout(page, requireFit = true) {
  const measure = await page.evaluate(() => ({
    direction: document.documentElement.dir,
    width: innerWidth,
    overflow: document.documentElement.scrollWidth - innerWidth,
    reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
  }));
  assert.equal(measure.direction, "rtl");
  assert.equal(measure.reducedMotion, true);
  if (requireFit) assert.equal(measure.overflow, 0);
  return measure;
}

async function baseline(page, size, width) {
  await page.goto(origin, { waitUntil: "domcontentloaded" });
  await button(page, "البحث في الأطلس").click();
  await button(page.getByRole("group", { name: "نوع السجل" }), "الشخصيات").click();
  const person = page.locator('[data-character-opener="abu-bakr-al-siddiq"]:visible').first();
  await person.waitFor();
  const directory = await layout(page, false);
  await capture(page, "baseline-directory-" + size, width);
  await person.click();
  const biography = page.locator(".character-profile").first();
  await biography.getByText("لا توجد سيرة منشورة لهذه الشخصية.").waitFor();
  const profile = await layout(page, false);
  await capture(page, "baseline-profile-" + size, width);
  if (isPrimaryWidth(width)) {
    await page.goto(origin + "/admin", { waitUntil: "domcontentloaded" });
    await button(page.getByRole("navigation", { name: "مساحات الإدارة" }), "السجلات").click();
    const records = await openAdminScope(page, "characters");
    await records.getByRole("button", { name: /أبو بكر الصديق/u }).first().click();
    const panel = page.locator("#admin-inspector");
    await openEditorSection(panel, "الملف والسيرة المنسّقة");
    await panel.getByText(/رقِّ المسودة إلى الإصدار 3/).waitFor();
    await capture(page, "baseline-editor-" + size);
  }
  receipt.baseline.push({ size, directory, profile, biography: "absent from v1 fixture", actions: "GET only" });
}

async function mockup(page, size, width) {
  const touch = width <= 430;
  const activate = (control, options) => touch ? control.tap(options) : control.click(options);
  await page.goto(proposal);
  const directory = await layout(page);
  await capture(page, "proposal-directory-" + size);
  const query = page.getByLabel("البحث في الشخصيات");
  await query.fill("عتيق");
  const row = page.locator('[data-person="abu"]');
  assert.equal(await page.locator(".person-row").count(), 1);
  assert.match(await row.innerText(), /مطابق عبر الاسم البديل/u);
  await activate(row);
  const profile = await layout(page);
  await capture(page, "proposal-profile-" + size);

  const marker = button(page, "مصدر مقطع اجتماع سقيفة بني ساعدة");
  await activate(marker);
  const dialog = page.getByRole("dialog", { name: "دليل المقطع" });
  await dialog.getByText("ج ٣، ص ٢١٩–٢٢٠", { exact: true }).waitFor();
  const evidence = await layout(page);
  await capture(page, "proposal-evidence-" + size, width);
  if (touch) await activate(button(dialog, "العودة إلى المقطع"));
  else await page.keyboard.press("Escape");
  assert.ok(await marker.evaluate(element => document.activeElement === element));
  const eventLink = button(page, "اجتماع سقيفة بني ساعدة");
  await activate(eventLink);
  await activate(button(page, "العودة إلى الملف"));
  assert.ok(await eventLink.evaluate(element => document.activeElement === element));
  await page.goBack();
  await page.goBack();
  await page.goBack();
  assert.equal(await query.inputValue(), "عتيق");
  assert.ok(await row.evaluate(element => document.activeElement === element));

  await query.fill("");
  await activate(page.getByText("تصفية النتائج", { exact: true }));
  await page.getByLabel("بدون موضع على الخريطة").check();
  await activate(page.locator('[data-person="asma"]'));
  await page.locator("#profile-entry").getByText("بدون موضع على الخريطة").waitFor();
  await page.getByRole("heading", { name: "الزاد عند المغادرة", exact: true }).waitFor();
  await capture(page, "proposal-unmapped-" + size, width);
  await activate(button(page.getByRole("navigation", { name: "مساحات المعاينة" }), "الاستوديو"));
  const editor = await layout(page);
  await capture(page, "proposal-editor-" + size, width);

  const citationField = page.getByLabel("الموضع المحدد في المصدر");
  const initialValue = await citationField.inputValue();
  await citationField.fill("");
  assert.equal(await citationField.getAttribute("aria-invalid"), "true");
  assert.equal(await button(page, "حفظ المسودة").isEnabled(), false);
  await activate(button(page, "معاينة هذا المقطع"));
  await page.getByText("الموضع المحدد مفقود في هذه النسخة.").waitFor();
  await capture(page, "proposal-blocker-" + size, width);
  await activate(button(page, "المنشورة"));
  await page.locator("#scope-label").getByText("النسخة المنشورة · المراجعة ٣").waitFor();
  assert.equal(await page.locator("#preview-error").isVisible(), false);
  if (width <= 950) await activate(button(page, "العودة إلى الحقل"));
  await citationField.fill(initialValue);
  assert.equal(await citationField.getAttribute("aria-invalid"), "false");
  await activate(button(page, "حفظ المسودة"));
  await page.getByText(/حُفظت المسودة في هذه المعاينة/u).waitFor();
  await page.locator("#passage").fill("تعديل تجريبي ملغى");
  await activate(button(page, "إلغاء التعديلات"));
  assert.doesNotMatch(await page.locator("#passage").inputValue(), /تعديل تجريبي ملغى/u);
  await activate(button(page, "معاينة هذا المقطع"));
  await activate(button(page, "المسودة المحفوظة"));
  await page.locator("#scope-label").getByText("المسودة المحفوظة · المراجعة ٥").waitFor();
  await capture(page, "proposal-passage-preview-" + size, width);
  await activate(button(page, "مراجعة التغييرات"));
  await page.getByText("الهدف · مقطع اجتماع السقيفة · مراجعة المسودة ٥").waitFor();
  await activate(button(page, "العودة إلى التحرير"));

  if (isPrimaryWidth(width)) {
    if (width <= 950) await activate(button(page, "العودة إلى الحقل"));
    await activate(page.getByText("الوسائط والحقوق", { exact: true }));
    await page.getByLabel("طريقة العرض في المعاينة").selectOption("restricted");
    await activate(button(page, "معاينة هذا المقطع"));
    await page.locator("#preview-media").getByText("وسيط مقيّد بالرابط · شارة اسمية في الملف").waitFor();
    await capture(page, "proposal-restricted-" + size);
    await page.getByLabel("حالة العرض").selectOption("conflict");
    await activate(button(page, "مراجعة التغييرات"));
    await page.getByText("توجد مراجعة أحدث. احتُفظ بتغييراتك للمقارنة.").waitFor();
    await capture(page, "proposal-conflict-" + size);
    await activate(button(page, "العودة إلى التحرير"));
    await activate(button(page.getByRole("navigation", { name: "مساحات المعاينة" }), "الشخصيات"));
    await page.getByLabel("حالة العرض").selectOption("loading");
    await page.getByText("جارٍ تحميل دليل الشخصيات…").waitFor();
    await capture(page, "proposal-directory-loading-" + size);
    await page.getByLabel("حالة العرض").selectOption("empty");
    await page.getByText("لا توجد شخصيات منشورة.").waitFor();
    await page.getByLabel("حالة العرض").selectOption("offline");
    await page.getByText(/دون اتصال · السجلات المتاحة/u).waitFor();
    await capture(page, "proposal-directory-offline-" + size);
    await page.getByLabel("حالة العرض").selectOption("error");
    await page.getByText("تعذّر تحميل دليل الشخصيات.").waitFor();
    await capture(page, "proposal-directory-error-" + size);
    await activate(button(page, "إعادة المحاولة"));
    await page.locator('[data-person="asma"]').waitFor();
  }
  receipt.proposal.push({ size, input: touch ? "touch emulation" : "mouse and keyboard",
    directory, profile, evidence, editor, alias: true, evidenceFocusReturn: true, eventReturn: true,
    unpublishedBlocker: true, publishedScopeUnaffected: true, savedScopeAndCancel: true });
}

try {
  for (const [width, height] of widths) {
    const size = width + "x" + height;
    const context = await browser.newContext({ viewport: { width, height }, locale: "ar", reducedMotion: "reduce",
      hasTouch: width <= 430, serviceWorkers: "block" });
    await context.route("**/*", route => {
      const request = route.request();
      const url = new URL(request.url());
      return request.method() === "GET" && (url.origin === origin || url.protocol === "file:")
        ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(9000);
    page.on("pageerror", error => receipt.errors.push({ size, message: error.message }));
    try {
      await baseline(page, size, width);
      await mockup(page, size, width);
    } catch (error) {
      await capture(page, "failure-" + size).catch(() => {});
      throw error;
    } finally {
      await context.close();
    }
  }
  assert.deepEqual(receipt.errors, []);
} finally {
  await browser.close();
  await writeFile(resolve(output, "browser.json"), JSON.stringify(receipt, null, 2) + "\n");
}
