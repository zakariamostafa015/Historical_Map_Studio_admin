import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { openAdminScope, openEditorSection } from "../../../scripts/editorial-qa.mjs";

const [origin, mode = "draft"] = process.argv.slice(2);
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/u);
assert.ok(["draft", "read"].includes(mode));
const output = resolve("docs/evidence/product-reimagining/UX-05/integrated");
await mkdir(output, { recursive: true });
const { chromium } = createRequire(import.meta.url)(resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const receipt = { node: process.version, browser: browser.version(), visitor: [], studio: [], operations: [], errors: [] };
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const id = "abu-bakr-al-siddiq";
const stablePassage = "saqifa-passage";
const citation = "ux05-abu-bakr-saqifa";
const endpoint = origin + "/api/studio-data";
const person = snapshot => snapshot.dataset.collections.characters.find(row => row.id === id);
const fingerprint = snapshot => createHash("sha256").update(JSON.stringify(snapshot.dataset)).digest("hex");
async function snapshot(kind) {
  const response = await fetch(endpoint + "?snapshot=" + kind + "&acceptDataset=7");
  assert.ok(response.ok, `${kind}: ${response.status}`);
  return response.json();
}

async function pageFor([width, height], allowEdits) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: width <= 430,
    isMobile: width <= 430, locale: "ar", reducedMotion: "reduce", serviceWorkers: "block" });
  await context.route("**/*", route => {
    const request = route.request();
    if (new URL(request.url()).origin !== origin) return route.abort();
    if (request.method() === "GET") return route.continue();
    if (!allowEdits || request.method() !== "POST" || request.url() !== endpoint) return route.abort();
    const { operation } = request.postDataJSON();
    if (operation !== "edit" && operation !== "review") return route.abort();
    receipt.operations.push(operation);
    return route.continue();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(18_000);
  page.on("pageerror", error => receipt.errors.push(error.message));
  return page;
}

async function measure(page) {
  const { rtl, excess, reduced } = await page.evaluate(() => ({
    rtl: document.documentElement.dir === "rtl",
    excess: document.documentElement.scrollWidth - innerWidth,
    reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
  }));
  assert.equal(rtl, true);
  assert.equal(excess, 0);
  assert.equal(reduced, true);
}

async function shot(page, name) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(output, name + ".png"), animations: "disabled" });
}

async function record(page, query = "عتيق") {
  const scope = await openAdminScope(page, "characters");
  await scope.getByRole("searchbox").fill(query);
  await scope.getByRole("button", { name: /أبو بكر الصديق/u }).click();
  const panel = page.locator("#admin-inspector");
  await panel.locator(`form[data-studio-record="${id}"]`).waitFor();
  return panel;
}

try {
  const published = await snapshot("published");
  if (mode === "draft") {
    assert.equal(published.dataset.schemaVersion, 7);
    assert.ok(person(published).profile.biography.ar.some(block => block.id === stablePassage));
    const draft = await snapshot("draft");
    assert.equal(draft.workspaceRevision, 0);
    assert.equal(draft.writable, true);
    assert.deepEqual(person(draft).profile, person(published).profile);
  } else {
    assert.equal(published.dataset.schemaVersion, 7);
    assert.equal(published.writable, false);
  }
  receipt.baseline = { revision: published.revision, fingerprint: fingerprint(published) };

  for (const size of [[320, 640], [375, 812], [390, 844], [430, 932], [768, 1024], [1440, 900]]) {
    const name = size.join("x");
    const page = await pageFor(size, false);
    try {
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      if (mode === "draft") await page.locator(".atlas-demo-notice").waitFor();
      await button(page, "البحث في الأطلس").click();
      await button(page.getByRole("group", { name: "نوع السجل" }), "الشخصيات").click();
      const search = page.getByRole("searchbox", { name: "البحث في الشخصيات" });
      const directory = page.getByRole("region", { name: "دليل الشخصيات" });
      await search.fill(mode === "draft" ? "عتيق" : "Abu Bakr");
      const row = directory.locator(`[data-character-opener="${id}"]`);
      await row.waitFor();
      if (mode === "draft") await row.getByText(/مطابق عبر الاسم البديل/u).waitFor();
      await measure(page);
      const credit = page.locator(".atlas-stage .map-credit");
      await credit.waitFor();
      await page.waitForFunction(() => {
        const attribution = document.querySelector(".atlas-stage .map-credit");
        if (!attribution) return false;
        const box = attribution.getBoundingClientRect();
        return attribution.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
      });
      await shot(page, `${mode}-directory-${name}`);
      await search.press("Enter");
      const profile = page.getByRole("region", { name: "الشخصيات", exact: true });
      await profile.getByRole("heading", { name: /^أبو بكر الصديق$/u }).waitFor();
      if (mode === "draft") {
        await profile.getByRole("heading", { name: "اجتماع سقيفة بني ساعدة" }).waitFor();
        await shot(page, `draft-profile-${name}`);
        const passage = profile.locator(`[data-biography-block="${stablePassage}"]`);
        const opener = passage.getByRole("button", { name: /استشهاد عند المقطع/u });
        if (size[0] <= 430) await opener.tap();
        else await opener.press("Enter");
        const dialog = page.getByRole("dialog", { name: "دليل السيرة" });
        await dialog.getByText("ج ٣، ص ٢١٩–٢٢٠", { exact: true }).waitFor();
        await measure(page);
        await shot(page, `draft-evidence-${name}`);
        if (size[0] <= 430) await button(dialog, "العودة إلى المقطع").tap();
        else await page.keyboard.press("Escape");
        assert.equal(await opener.evaluate(element => document.activeElement === element), true);
        const link = profile.locator('[data-atlas-record-link="events:event-saqifa"]');
        await link.press("Enter");
        await page.getByRole("region", { name: "الأحداث", exact: true }).waitFor();
        await page.goBack();
        await link.waitFor();
        await page.waitForFunction(() => document.activeElement?.getAttribute("data-atlas-record-link") === "events:event-saqifa");
        await button(profile, "English").click();
        await profile.getByText(/In an account from Aisha/u).waitFor();
        await button(profile, "العربية").click();
      } else {
        await profile.getByText("لا توجد سيرة منشورة لهذه الشخصية.").waitFor();
        await shot(page, `read-profile-${name}`);
      }
      await button(profile, "إغلاق الشخصيات").click();
      await search.waitFor();
      assert.equal(await search.inputValue(), mode === "draft" ? "عتيق" : "Abu Bakr");
      if (mode === "draft") {
        await search.fill("");
        await directory.getByText("تصفية النتائج", { exact: true }).click();
        await directory.getByLabel("بدون موضع على الخريطة").check();
        await directory.locator('[data-character-opener="saad-ibn-ubada"]').click();
        await profile.getByRole("heading", { name: "ذكر سعد في خبر السقيفة" }).waitFor();
        if (size[0] === 390 || size[0] === 1440) await shot(page, `draft-unmapped-${name}`);
      }
      receipt.visitor.push({ size: name, rtl: true, overflow: 0, passageFocusReturn: mode === "draft", relatedEventBack: mode === "draft" });
    } catch (error) {
      await shot(page, `issue-${mode}-${name}`);
      throw error;
    } finally { await page.context().close(); }
  }

  if (mode === "read") for (const size of [[390, 844], [1440, 900]]) {
    const page = await pageFor(size, false);
    try {
      await page.goto(origin + "/admin", { waitUntil: "domcontentloaded" });
      await button(page.getByRole("navigation", { name: "مساحات الإدارة" }), "السجلات").click();
      const panel = await record(page, "أبو بكر");
      await openEditorSection(panel, "الملف والسيرة المنسّقة");
      await panel.getByText(/رقِّ المسودة إلى الإصدار 3/u).waitFor();
      await measure(page);
      await shot(page, `read-editor-${size.join("x")}`);
      receipt.studio.push({ size: size.join("x"), readOnly: true, legacyVersionGate: true });
    } finally { await page.context().close(); }
  }

  if (mode === "read") {
    const page = await pageFor([390, 844], false);
    let attempts = 0;
    let failFirstRequest;
    const pendingFailure = new Promise(complete => { failFirstRequest = complete; });
    const seedRequest = endpoint + "?snapshot=published&acceptDataset=7";
    await page.route(seedRequest, async route => {
      attempts++;
      if (attempts > 1) return route.continue();
      await pendingFailure;
      return route.fulfill({ status: 503, json: { code: "data_error", message: "Test: publication unavailable" } });
    });
    try {
      const started = page.waitForRequest(seedRequest);
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      await started;
      const openSearch = button(page, "البحث في الأطلس");
      assert.ok(await openSearch.isDisabled());
      failFirstRequest();
      await page.getByRole("alert").getByText("تعذّر تحميل السجلات التاريخية.").waitFor();
      await shot(page, "read-retry-390x844");
      await button(page, "إعادة تحميل السجلات").click();
      await openSearch.click();
      await button(page.getByRole("group", { name: "نوع السجل" }), "الشخصيات").click();
      await page.getByRole("searchbox", { name: "البحث في الشخصيات" }).fill("لا توجد شخصية بهذا الاسم التجريبي");
      await page.getByText("لا توجد نتائج مطابقة.").waitFor();
      await shot(page, "read-no-results-390x844");
      await button(page, "مسح البحث والتصفية").click();
      await page.locator(`[data-character-opener="${id}"]`).waitFor();
      assert.equal(attempts, 2);
      receipt.recovery = { pendingSearchDisabled: true, failedReadRetried: true, noResultsCleared: true };
    } finally {
      failFirstRequest();
      await page.context().close();
    }
  }

  if (mode === "draft") for (const size of [[390, 844], [1440, 900]]) {
    const name = size.join("x");
    const allowEdits = size[0] === 1440;
    const page = await pageFor(size, allowEdits);
    try {
      await page.goto(origin + "/admin", { waitUntil: "domcontentloaded" });
      const navigation = page.getByRole("navigation", { name: "مساحات الإدارة" });
      await button(navigation, "السجلات").click();
      let panel = await record(page);
      let fields = await openEditorSection(panel, "الملف والسيرة المنسّقة");
      const openBlock = async () => {
        const candidates = fields.locator('[data-studio-field="ar"] > details');
        const active = candidates.nth(3);
        if (await active.getAttribute("open") === null) await active.locator(":scope > summary").click();
        return active;
      };
      let editor = await openBlock();
      await editor.scrollIntoViewIfNeeded();
      await measure(page);
      await shot(page, `studio-editor-${name}`);
      const preview = panel.locator(".admin-character-preview");
      const scope = preview.getByLabel("نسخة معاينة الملف");
      const highlighted = () => preview.locator(`[data-biography-block="${stablePassage}"][data-biography-selected]:visible`);
      await button(editor, "معاينة هذا المقطع").click();
      await highlighted().waitFor();
      await shot(page, `studio-working-passage-${name}`);
      await scope.selectOption("published");
      await highlighted().waitFor();
      await scope.selectOption("saved");
      await highlighted().waitFor();
      await button(preview, "العودة إلى المقطع في المحرر").click();
      const citationChoice = editor.locator(`[data-citation-id="${citation}"]`);
      await editor.locator("[data-evidence-picker] > summary").click();
      await citationChoice.click();
      await editor.getByText("أرفق استشهادًا يدعم كل فقرة أو بند في هذا المقطع.").waitFor();
      await shot(page, `studio-missing-evidence-${name}`);
      if (allowEdits) {
        await editor.getByText("إرفاق استشهاد", { exact: true }).click();
        await editor.getByRole("searchbox").fill(citation);
        await citationChoice.click();
        await button(editor, "عريض").click();
        await button(panel, "إضافة إلى مراجعة التغييرات").click();
        const savedResponse = page.waitForResponse(response => response.url() === endpoint && response.request().method() === "POST" && response.ok());
        await button(page, "حفظ المسودة").click();
        await savedResponse;
        const saved = await snapshot("draft");
        assert.ok(saved.revision > published.revision);
        assert.equal(person(saved).profile.biography.ar.find(row => row.id === stablePassage).content[0].bold, true);
        assert.equal(fingerprint(await snapshot("published")), receipt.baseline.fingerprint);
        const review = page.getByRole("region", { name: "المراجعة التحريرية" });
        const target = review.locator(`[data-review-record="characters:${id}"][data-review-status]`);
        await review.getByLabel("اسم المراجع").fill("مراجع التحقق المحلي");
        if (await target.getAttribute("open") === null) await target.locator(":scope > summary").click();
        await button(target, "إرسال للمراجعة").click();
        await target.getByLabel("راجعت التغيير ومصادره وعلاقاته").check();
        await button(target, "اعتماد المراجعة").click();
        await review.locator(`[data-review-record="characters:${id}"][data-review-status="approved"]`).waitFor();
        assert.equal(await button(page, "نشر المسودة").isDisabled(), true);
        await shot(page, "studio-approved-review-1440x900");
        receipt.privateReview = { saved: saved.revision, approvedRecordRevision: person(saved).revision, releaseDisabled: true };
        panel = await record(page);
        fields = await openEditorSection(panel, "الملف والسيرة المنسّقة");
        editor = await openBlock();
        await button(editor, "معاينة هذا المقطع").click();
        await scope.selectOption("saved");
        await highlighted().locator("strong").waitFor();
        await shot(page, "studio-saved-passage-1440x900");
        await scope.selectOption("published");
        assert.equal(await highlighted().locator("strong").count(), 0);
        await shot(page, "studio-published-passage-1440x900");
      }
      receipt.studio.push({ size: name, matchedPassage: true, workingSavedPublished: true, missingEvidence: true });
    } catch (error) {
      await shot(page, `issue-studio-${name}`);
      throw error;
    } finally { await page.context().close(); }
  }
  assert.equal(fingerprint(await snapshot("published")), receipt.baseline.fingerprint);
  assert.deepEqual(receipt.errors, []);
} finally {
  await browser.close();
  await writeFile(resolve(output, `browser-${mode}.json`), JSON.stringify(receipt, null, 2) + "\n");
}
