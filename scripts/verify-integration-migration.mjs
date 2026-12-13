import assert from "node:assert/strict";
import { mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { approveInAdmin } from "./editorial-qa.mjs";

const bindingCollection = "external-identity-bindings";
const bindingId = "int-02-test-binding";
const sourceId = "int-02-test-legacy-person";
const fixturePeople = ["int-02-test-person-a", "int-02-test-person-b"];
const citationId = "int-02-test-citation";
const reviewSelector = `[data-review-record="${bindingCollection}:${bindingId}"][data-review-status]`;
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const [mode, argument, output, reportFile] = process.argv.slice(2);

async function prepare(directory) {
  const root = await realpath(directory);
  const local = relative(await realpath(tmpdir()), root);
  assert.match(local, /^studio-int02-[a-f0-9]+$/u, "Use a fresh INT-02 copy inside the temporary directory.");
  assert.equal(await stat(join(root, ".studio-data")).catch(error => {
    if (error.code === "ENOENT") return undefined;
    throw error;
  }), undefined, "Synthetic seed preparation requires a fresh copy.");
  const paths = ["characters", "sources", "citations"].map(collection => join(root, "data", `${collection}.json`));
  const [characters, sources, citations] = await Promise.all(paths.map(async path => JSON.parse(await readFile(path, "utf8"))));
  assert.ok(!characters.some(({ id }) => fixturePeople.includes(id)) && !citations.some(({ id }) => id === citationId));
  const at = "2026-12-13T12:00:00.000Z";
  const metadata = { schemaVersion: 1, createdAt: at, updatedAt: at, revision: 1, editorialStatus: "published" };
  for (const id of fixturePeople) characters.push({ ...metadata, id, name: { ar: "اسم تجريبي مشترك", en: "Synthetic namesake" },
    color: "#50776a", citationIds: [], aliases: [] });
  const syntheticSource = "int-02-test-source";
  assert.ok(!sources.some(({ id }) => id === syntheticSource));
  sources.push({ ...metadata, id: syntheticSource, title: { ar: "مصدر تجريبي للمطابقة" }, authors: [], rights: "Synthetic fixture", kind: "dataset" });
  citations.push({ ...metadata, id: citationId, sourceId: syntheticSource, claim: { ar: "المرشح الثاني هو المطابقة التجريبية" },
    locator: { kind: "section", value: "قسم التجربة، السطر ٢" } });
  await Promise.all(paths.map((path, i) => writeFile(path, JSON.stringify([characters, sources, citations][i], null, 2) + "\n")));
}

async function verify(origin) {
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/u);
  assert.ok(output && reportFile, "Supply the evidence directory and rehearsal report.");
  await mkdir(output, { recursive: true });
  const endpoint = origin + "/api/studio-data";
  const read = async kind => {
    const response = await fetch(`${endpoint}?snapshot=${kind}`);
    assert.equal(response.status, 200);
    return response.json();
  };
  const initial = await read("draft");
  const original = await read("published");
  assert.equal(initial.writable, true);
  assert.equal(initial.workspaceRevision, 0);
  assert.ok(fixturePeople.every(id => initial.dataset.collections.characters.some(record => record.id === id)));
  assert.ok(initial.dataset.collections.citations.some(({ id }) => id === citationId));
  const require = createRequire(import.meta.url);
  const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
  const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
  const pageErrors = [];
  const openPage = async (width, height) => {
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width <= 390, locale: "ar",
      reducedMotion: "reduce", serviceWorkers: "block" });
    page.on("pageerror", error => pageErrors.push(error.message));
    page.on("dialog", dialog => dialog.accept());
    await page.goto(`${origin}/admin`, { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    assert.equal(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches), true);
    await page.locator(".map-viewport[data-raster-status=ready]").waitFor();
    await button(page.getByRole("navigation", { name: "مساحات الإدارة" }), "المراجعة").press("Enter");
    return page;
  };
  const exports = page => button(page, "التصدير والاستيراد").press("Enter");
  const changes = page => button(page, "التغييرات").press("Enter");
  const editor = page => page.getByRole("region", { name: "روابط المعرّفات الخارجية" });
  const publishedBinding = snapshot => snapshot.dataset.collections[bindingCollection]?.find(({ id }) => id === bindingId);
  const capture = (page, name) => page.screenshot({ path: join(output, `${name}.png`), animations: "disabled" });
  const review = (page, status) => page.locator(`${reviewSelector}[data-review-status="${status}"]`);

  try {
    for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 640]]) {
      const page = await openPage(width, height);
      await exports(page);
      await page.getByLabel("ملف JSON").setInputFiles(reportFile);
      await button(page, "معاينة الاستيراد").press("Enter");
      const report = page.getByRole("region", { name: "تقرير تجربة الترحيل" });
      await report.waitFor();
      await report.getByLabel("ابحث في التقرير").fill("asma-bint-abi-bakr");
      assert.ok(await report.locator("summary").count() > 1);
      const reportHeading = report.getByRole("heading", { name: "تقرير تجربة الترحيل" });
      await reportHeading.scrollIntoViewIfNeeded();
      await capture(page, `report-${width}`);
      await page.close();
    }
    const page = await openPage(1440, 900);
    const atlas = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "ar", serviceWorkers: "block" });
    atlas.on("pageerror", error => pageErrors.push(error.message));
    async function atlasSnapshot() {
      const request = atlas.waitForResponse(response => response.url() === `${endpoint}?snapshot=published` && response.status() === 200);
      await atlas.goto(origin, { waitUntil: "domcontentloaded" });
      await atlas.locator(".map-viewport[data-raster-status=ready]").waitFor();
      return (await request).json();
    }
    assert.equal((await atlasSnapshot()).dataset.schemaVersion, 1);
    await exports(page);
    await button(page, "معاينة الترقية إلى الإصدار 2").press("Enter");
    await page.getByText("تغييرات السجلات: 0.", { exact: true }).waitFor();
    await capture(page, "upgrade-preview");
    await button(page, "تطبيق الاستيراد على المسودة").press("Enter");
    await button(editor(page), "إنشاء رابط").press("Enter");

    await editor(page).getByLabel("معرّف الرابط").fill(bindingId);
    await editor(page).getByLabel("معرّف المستكشف الأصلي").fill(sourceId);
    const primary = editor(page).getByRole("group", { name: "السجل الأساسي" }).getByLabel("السجل", { exact: true });
    assert.equal(await primary.locator("option", { hasText: "اسم تجريبي مشترك" }).count(), 2);
    await primary.selectOption(fixturePeople[0]);
    await editor(page).getByLabel("سبب اختيار المطابقة").fill("اختيار أولي يحتاج إلى مراجعة");
    await editor(page).getByText("أدلة المطابقة (0)", { exact: true }).press("Enter");
    await editor(page).getByText("إرفاق استشهاد", { exact: true }).press("Enter");
    await editor(page).getByRole("searchbox").fill(citationId);
    await editor(page).locator(`[data-citation-id="${citationId}"]`).check();
    await editor(page).getByText("قسم التجربة، السطر ٢").waitFor();
    await capture(page, "binding-evidence");
    await button(editor(page), "إضافة الرابط إلى التغييرات").press("Enter");
    await exports(page);
    assert.equal(await editor(page).getByText("لا يوجد الرابط في هذه النسخة.").count(), 2);
    await capture(page, "working-saved-published");
    await changes(page);
    await button(page, "حفظ المسودة").press("Enter");
    const queue = page.getByRole("region", { name: "المراجعة التحريرية" });
    await queue.getByLabel("اسم المراجع").fill("مراجع تجريبي");
    await review(page, "draft").locator(":scope > summary").press("Enter");
    await button(review(page, "draft"), "إرسال للمراجعة").press("Enter");
    await review(page, "in-review").getByLabel("ملاحظات المراجعة أو سبب الرفض").fill("الاسم متطابق، لكن الدليل يشير إلى المرشح الثاني.");
    await button(review(page, "in-review"), "رفض المراجعة").press("Enter");
    await review(page, "rejected").getByText("الاسم متطابق، لكن الدليل يشير إلى المرشح الثاني.").waitFor();
    assert.equal(publishedBinding(await read("published")), undefined);
    await capture(page, "rejected-candidate");
    await button(review(page, "rejected"), "فتح السجل للتصحيح").press("Enter");
    await primary.selectOption(fixturePeople[1]);
    await editor(page).getByLabel("سبب اختيار المطابقة").fill("يدعم الموضع المحدد اختيار المرشح الثاني.");
    await button(editor(page), "إضافة الرابط إلى التغييرات").press("Enter");
    await button(page, "حفظ المسودة").press("Enter");
    await review(page, "draft").waitFor();
    await approveInAdmin(page);
    const approved = await read("draft");
    assert.equal(approved.reviews.find(({ status }) => status === "approved").target.revision, publishedBinding(approved).revision);
    assert.equal(publishedBinding(await atlasSnapshot()), undefined);
    await button(page, "نشر المسودة").press("Enter");
    await button(page, "استعادة النشر السابق").waitFor();
    const release = await atlasSnapshot();
    assert.equal(release.dataset.schemaVersion, 2);
    assert.equal(publishedBinding(release).primary.id, fixturePeople[1]);
    await capture(atlas, "atlas-v2");

    await exports(page);
    await editor(page).getByLabel("رابط محفوظ أو قيد العمل").selectOption(bindingId);
    await button(editor(page), "تعديل الرابط المحدد").press("Enter");
    await button(editor(page), "إضافة إلغاء الرابط إلى التغييرات").press("Enter");
    await button(page, "حفظ المسودة").press("Enter");
    await review(page, "draft").waitFor();
    assert.match(await review(page, "draft").getAttribute("data-review-target"), /\/delete$/u);
    await capture(page, "retirement-review");
    await button(page, "استعادة النشر السابق").press("Enter");
    await button(page, "استعادة النشر السابق").waitFor({ state: "hidden" });
    const restored = await atlasSnapshot();
    assert.deepEqual(restored.dataset, original.dataset);
    const saved = await read("draft");
    assert.equal(saved.dataset.schemaVersion, 2);
    assert.equal(publishedBinding(saved), undefined);
    const receipt = { chromium: browser.version(), screenshots: [1440, 768, 390, 320], draft: saved.revision,
      approvedBinding: publishedBinding(approved).revision, published: release.revision, restored: restored.revision,
      restoredVersion: restored.dataset.schemaVersion, pageErrors };
    await writeFile(join(output, "browser.json"), JSON.stringify(receipt, null, 2) + "\n");
    assert.deepEqual(pageErrors, []);
    console.log(JSON.stringify(receipt, null, 2));
  } finally {
    await browser.close();
  }
}

if (mode === "prepare") await prepare(argument);
else if (mode === "verify") await verify(argument);
else throw new Error("Use prepare <disposable path> or verify <editor origin> <evidence dir> <report file>.");
