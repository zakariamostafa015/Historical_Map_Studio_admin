import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { disputedEventId, lateEventId, safeImportDataset,
  seedMixedDraft, studioApi } from "./scenario.mjs";

// UX-11 V02/V03: review and recovery on the canonical dataset. Studio
// runs on a disposable local editor seeded with the mixed-period draft
// (disputed claim without summary evidence, removed media, out-of-date
// source check); decisions happen in the UI by keyboard and touch, the
// correction uses the same workspace edit operation the editor saves
// with, and the visitor runs on the read-only production origin.
const [origin, studioOrigin, output] = process.argv.slice(2);
for (const value of [origin, studioOrigin]) assert.match(value ?? "", /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(output, "output directory required");
await mkdir(output, { recursive: true });
const { chromium } = createRequire(import.meta.url)(
  process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM,
  args: ["--enable-unsafe-swiftshader"] });
const receipt = { origin, studioOrigin, viewports: [], checks: {} };
const shot = (page, name) => page.screenshot({ path: join(output, name + ".png") });

async function openReview(page) {
  await page.goto(studioOrigin + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.getByText(/مساحة عمل محلية/).waitFor();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "المراجعة", exact: true }).first().click();
  await page.waitForTimeout(1200);
  return page.locator("#admin-inspector");
}
async function openCard(panel, collection, id) {
  const card = panel.locator(`[data-review-record="${collection}:${id}"]`).first();
  await card.locator(":scope > summary").click();
  await page_wait(panel, 700);
  await card.scrollIntoViewIfNeeded();
  return card;
}
const page_wait = (panel, ms) => panel.page().waitForTimeout(ms);

try {
  const seeded = await seedMixedDraft(studioOrigin);
  const { snapshot, mutate } = studioApi(studioOrigin);
  const published0 = await snapshot("published");
  assert.equal(published0.revision, 0);

  // Six viewports, reduced motion: blocked release, named comparison
  // with dependencies and decision effect, safe import preview, and the
  // unified recovery section. No decisions yet, so state is shared.
  for (const [width, height] of [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const panel = await openReview(page);
    assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
    const blocked = panel.locator("[data-blocked-release]");
    await blocked.waitFor();
    assert.match(await blocked.innerText(), /النشر محظور الآن/);
    assert.match(await blocked.innerText(), /بانتظار الاعتماد/);
    assert.match(await blocked.innerText(), /الزائر ما زال يرى النسخة المنشورة 0/);
    await shot(page, `after-blocked-release-${width}x${height}`);
    const card = await openCard(panel, "events", disputedEventId);
    assert.match(await card.innerText(), /الحقول المتغيرة/);
    assert.match(await card.locator("[data-review-dependencies]").innerText(),
      /السجلات المعتمدة على هذا السجل/);
    assert.match(await card.locator("[data-review-effect]").innerText(),
      /لا يتبع أي تعديل لاحق/);
    assert.match(await card.locator("[data-review-effect]").innerText(),
      /الزائر يرى النسخة المنشورة 0/);
    await shot(page, `after-comparison-${width}x${height}`);
    // Recovery is unified in the changes pane, draft restore included.
    const recovery = panel.locator("[data-review-recovery]");
    await recovery.scrollIntoViewIfNeeded();
    assert.match(await recovery.innerText(), /كل استعادة مستقلة/);
    assert.match(await recovery.innerText(), /استعادة المسودة المحفوظة/);
    if (width === 1440 || width === 390) await shot(page, `after-recovery-${width}x${height}`);
    // Safe import preview changes no public record.
    await page.getByRole("button", { name: "التصدير والاستيراد", exact: true }).first().click();
    await page.waitForTimeout(1000);
    const draft = await snapshot("draft");
    await panel.locator('input[type="file"]').setInputFiles({
      name: "ux11-safe-import.json", mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(safeImportDataset(draft.dataset))) });
    await panel.getByRole("button", { name: "معاينة الاستيراد", exact: true }).click();
    await page.waitForTimeout(1500);
    const summary = panel.locator("[data-import-summary]");
    await summary.waitFor();
    assert.match(await summary.innerText(), /معاينة آمنة/);
    assert.match(await summary.innerText(), /لم يتغير أي سجل بعد/);
    assert.equal(await panel.getByRole("button",
      { name: "استعادة إلى مسودة جديدة", exact: true }).count(), 0);
    await shot(page, `after-import-preview-${width}x${height}`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      "horizontal overflow");
    receipt.viewports.push({ width, height, errors });
    await page.close();
  }
  receipt.checks.blockedReleaseSummary = true;
  receipt.checks.comparisonDependenciesAndEffect = true;
  receipt.checks.unifiedRecovery = true;
  receipt.checks.safeImportPreview = true;
  receipt.checks.reducedMotion = true;
  assert.equal((await snapshot("published")).revision, 0);

  // Desktop keyboard: submit the unsupported change, approval stays
  // blocked by missing evidence, reject with a written reason.
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, locale: "ar" });
  page.setDefaultTimeout(30_000);
  let panel = await openReview(page);
  await panel.getByLabel("اسم المراجع").fill("مراجع التحقق");
  let card = await openCard(panel, "events", disputedEventId);
  const submit = card.getByRole("button", { name: "إرسال للمراجعة", exact: true });
  await submit.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  card = panel.locator(`[data-review-record="events:${disputedEventId}"]`).first();
  if (!(await card.locator("[data-review-effect]").isVisible().catch(() => false))) {
    await card.locator(":scope > summary").click();
    await page.waitForTimeout(700);
  }
  assert.match(await card.innerText(), /أدلة مطلوبة للاعتماد/);
  const approve = card.getByRole("button", { name: "اعتماد المراجعة", exact: true });
  assert.equal(await approve.isDisabled(), true, "approval must wait for evidence");
  await card.getByLabel(/ملاحظات المراجعة/).fill("أعد استشهادات الملخص قبل الاعتماد.");
  const reject = card.getByRole("button", { name: "رفض المراجعة", exact: true });
  await reject.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  card = panel.locator(`[data-review-record="events:${disputedEventId}"]`).first();
  if (!(await card.locator("[data-review-effect]").isVisible().catch(() => false))) {
    await card.locator(":scope > summary").click();
    await page.waitForTimeout(700);
  }
  assert.match(await card.innerText(), /سبب الرفض/);
  assert.match(await card.innerText(), /أعد استشهادات الملخص/);
  await card.scrollIntoViewIfNeeded();
  await shot(page, "after-rejected-field-1440x900");
  receipt.checks.rejectUnsupportedWithReason = true;
  receipt.checks.approvalBlockedByEvidence = true;

  // Phone touch sees the same rejected state and recovery path.
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "ar",
    reducedMotion: "reduce", isMobile: true, hasTouch: true });
  phone.setDefaultTimeout(30_000);
  const phonePanel = await openReview(phone);
  const phoneCard = phonePanel.locator(`[data-review-record="events:${disputedEventId}"]`).first();
  await phoneCard.locator(":scope > summary").tap();
  await phone.waitForTimeout(800);
  assert.match(await phoneCard.innerText(), /سبب الرفض/);
  assert.match(await phoneCard.locator("[data-review-effect]").innerText(), /إعادة إرساله/);
  await phoneCard.scrollIntoViewIfNeeded();
  await shot(phone, "after-rejected-field-390x844");
  receipt.checks.touchRejectedState = true;
  await phone.close();

  // Correct through the workspace edit operation, then the old review
  // target is stale and the corrected record resubmits and approves.
  const draftNow = await snapshot("draft");
  const current = draftNow.dataset.collections.events.find(row => row.id === disputedEventId);
  const original = published0.dataset.collections.events.find(row => row.id === disputedEventId);
  const corrected = await mutate({ operation: "edit", baseRevision: draftNow.workspaceRevision,
    changes: [{ kind: "upsert", collection: "events", id: disputedEventId,
      expectedRevision: current.revision,
      record: { ...current, summaryCitationIds: original.summaryCitationIds } }] });
  const stale = await mutate({ operation: "review", baseRevision: corrected.workspaceRevision,
    reviewer: "مراجع التحقق", decision: "submit",
    targets: [{ collection: "events", id: disputedEventId, revision: current.revision, kind: "upsert" }] }, 409);
  assert.equal(stale.code, "stale_record");
  receipt.checks.staleTargetRefused = true;

  panel = await openReview(page);
  await panel.getByLabel("اسم المراجع").fill("مراجع التحقق");
  card = await openCard(panel, "events", disputedEventId);
  await card.getByRole("button", { name: "إرسال للمراجعة", exact: true }).click();
  await page.waitForTimeout(1500);
  card = panel.locator(`[data-review-record="events:${disputedEventId}"]`).first();
  if (!(await card.locator("[data-review-effect]").isVisible().catch(() => false))) {
    await card.locator(":scope > summary").click();
    await page.waitForTimeout(700);
  }
  await card.getByLabel(/راجعت التغيير/).check();
  await card.getByRole("button", { name: "اعتماد المراجعة", exact: true }).click();
  await page.waitForTimeout(1500);
  card = panel.locator(`[data-review-record="events:${disputedEventId}"]`).first();
  assert.match(await card.innerText(), /معتمد|اعتُمد/);
  receipt.checks.correctResubmitApprove = true;
  assert.equal((await snapshot("published")).revision, 0);

  // Stale edit: the workspace moves behind the open UI; submitting
  // another card surfaces the recovery path instead of deciding blind.
  const beforeStale = await snapshot("draft");
  const late = beforeStale.dataset.collections.events.find(row => row.id === lateEventId);
  await mutate({ operation: "edit", baseRevision: beforeStale.workspaceRevision,
    changes: [{ kind: "upsert", collection: "events", id: lateEventId,
      expectedRevision: late.revision,
      record: { ...late, title: { ...late.title, ar: late.title.ar + " · تحديث آخر" } } }] });
  const lateCard = await openCard(panel, "events", lateEventId);
  await lateCard.getByRole("button", { name: "إرسال للمراجعة", exact: true }).click();
  await page.waitForTimeout(1800);
  const loadLatest = panel.getByRole("button", { name: "تحميل أحدث نسخة", exact: true });
  await loadLatest.waitFor();
  assert.match(await page.locator("body").innerText(), /تغيّرت مساحة العمل/);
  assert.match(await panel.innerText(), /حمّل أحدث نسخة لمواصلة العمل/);
  await shot(page, "after-recovery-warning-1440x900");
  await loadLatest.click();
  await page.waitForTimeout(1800);
  receipt.checks.staleEditRecoveryPath = true;
  await page.close();

  // Visitor: unchanged through every private state, unavailable first
  // load with retry, and a failed reconnect refresh that keeps the
  // last publication on screen.
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const visitor = await browser.newPage({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
    visitor.setDefaultTimeout(30_000);
    await visitor.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await visitor.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
    await visitor.waitForTimeout(1200);
    const text = await visitor.locator("body").innerText();
    assert.ok(!text.includes("صياغة قيد المراجعة"), "private draft leaked to visitor");
    await shot(visitor, `after-visitor-${width}x${height}`);
    await visitor.close();
  }
  receipt.checks.visitorUnchanged = true;

  // Block the offline worker here so a refused publication read is a
  // real failure, not a cached offline snapshot succeeding instead.
  const failingContext = await browser.newContext({ viewport: { width: 390, height: 844 },
    locale: "ar", reducedMotion: "reduce", isMobile: true, hasTouch: true,
    serviceWorkers: "block" });
  const failing = await failingContext.newPage();
  failing.setDefaultTimeout(30_000);
  await failing.route("**/api/studio-data?snapshot=published*", route => route.abort());
  await failing.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
  const unavailable = failing.locator('[data-publication-status="unavailable"]');
  await unavailable.waitFor({ timeout: 60_000 });
  assert.match(await unavailable.innerText(), /غير متاحة الآن/);
  await shot(failing, "after-visitor-unavailable-390x844");
  await failing.unroute("**/api/studio-data?snapshot=published*");
  await unavailable.getByRole("button", { name: "إعادة تحميل السجلات", exact: true }).tap();
  await failing.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
  await failing.waitForTimeout(1200);
  receipt.checks.visitorUnavailableRetry = true;
  await failing.route("**/api/studio-data?snapshot=published*", route => route.abort());
  await failing.evaluate(() => window.dispatchEvent(new Event("online")));
  const updateFailed = failing.locator('[data-publication-status="update-failed"]');
  await updateFailed.waitFor({ timeout: 60_000 });
  assert.match(await updateFailed.innerText(), /ما زالت النسخة المنشورة 0 معروضة كما هي/);
  assert.match(await failing.locator("body").innerText(), /بدر|اليرموك|الأطلس/);
  await shot(failing, "after-visitor-update-failed-390x844");
  await failing.unroute("**/api/studio-data?snapshot=published*");
  await updateFailed.getByRole("button", { name: "إعادة محاولة التحديث", exact: true }).tap();
  await failing.waitForTimeout(2000);
  assert.equal(await failing.locator('[data-publication-status="update-failed"]').count(), 0);
  receipt.checks.visitorFailedUpdateKeepsPublication = true;
  await failingContext.close();

  receipt.seededSource = seeded.sourceId;
  await writeFile(join(output, "implementation.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("UX-11 implementation verification passed:", JSON.stringify(receipt.checks));
} finally {
  await browser.close();
}
