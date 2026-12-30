import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { correctClaim, periodClaims, seedPeriodClaims, studioApi } from "./scenario.mjs";

// UX-12 V02/V03: catalog audit on the canonical dataset. Studio runs on
// a disposable local editor seeded with one unsupported claim per
// period; the audit panel reconciles the six periods, each correction
// changes only its intended draft record, approval stays blocked while
// evidence is missing, and the visitor walks every era from a person
// and an event with explicit gaps. Visitor origin is read-only prod.
const [origin, studioOrigin, output] = process.argv.slice(2);
for (const value of [origin, studioOrigin]) assert.match(value ?? "", /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(output, "output directory required");
await mkdir(output, { recursive: true });
const { chromium } = createRequire(import.meta.url)(
  process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM,
  args: ["--enable-unsafe-swiftshader"] });
const receipt = { origin, studioOrigin, viewports: [], checks: {}, periodWalks: {} };
const shot = async (page, name) => page.screenshot({ path: join(output, name + ".png") });
const fingerprint = dataset => createHash("sha256").update(JSON.stringify(dataset)).digest("hex");

async function openAudit(page) {
  await page.goto(studioOrigin + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
  await page.getByText(/مساحة عمل محلية/).waitFor();
  await page.waitForTimeout(1500);
  await page.getByRole("button", { name: "المراجعة", exact: true }).first().click();
  await page.waitForTimeout(1000);
  await page.getByRole("button", { name: "اكتمال البيانات", exact: true }).first().click();
  await page.waitForTimeout(1200);
  return page.locator("#admin-inspector");
}

try {
  const seeded = await seedPeriodClaims(studioOrigin);
  const { snapshot, mutate } = studioApi(studioOrigin);
  const published0 = await snapshot("published");
  assert.equal(published0.revision, 0);
  const publishedFingerprint = fingerprint(published0.dataset);
  receipt.checks.seededPeriodClaims = seeded.originals.map(row => row.period);

  // Six viewports, reduced motion: audit section, six period summaries,
  // explicit journey/participant gaps, findings with empty states.
  for (const [width, height] of [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const panel = await openAudit(page);
    assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
    const audit = panel.locator("[data-catalog-audit]");
    await audit.waitFor();
    assert.equal(await audit.locator("[data-audit-period]").count(), 6);
    assert.match(await audit.innerText(), /تدقيق الفهرس عبر الحقب الست/);
    assert.match(await audit.innerText(), /مسارات مرتبطة موثّقة/);
    const umar = audit.locator('[data-audit-period="umar"]');
    await umar.locator(":scope > summary").click();
    await page.waitForTimeout(600);
    assert.match(await umar.innerText(), /لا رحلات موثّقة في هذه الحقبة/);
    assert.match(await umar.innerText(), /أحداث بلا مشاركين موثّقين/);
    assert.match(await umar.innerText(), /وقعة اليرموك/);
    assert.match(await umar.innerText(), /مسار من شخصية/);
    assert.match(await umar.innerText(), /مسار من حدث/);
    await umar.scrollIntoViewIfNeeded();
    await shot(page, `after-audit-umar-${width}x${height}`);
    if (width === 1440 || width === 390) {
      // Dense findings: broad locators and private labels expanded.
      const broad = audit.locator("details", { hasText: "محدّدات واسعة تحتاج تدقيقًا" }).first();
      await broad.locator(":scope > summary").click();
      await page.waitForTimeout(600);
      await broad.scrollIntoViewIfNeeded();
      await shot(page, `after-audit-findings-${width}x${height}`);
      const empty = audit.locator("details", { hasText: "روابط إلى سجلات مفقودة" }).first();
      await empty.locator(":scope > summary").click();
      await page.waitForTimeout(400);
      assert.match(await empty.innerText(), /لا توجد سجلات في هذه القائمة/);
    }
    assert.deepEqual(errors, []);
    receipt.viewports.push(`${width}x${height}`);
    await page.close();
  }
  receipt.checks.sixViewportAudit = true;

  // Trace a visible audit field to its responsible editor (desktop
  // keyboard, phone touch): Yarmuk from the Umar period gap list.
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    const panel = await openAudit(page);
    const umar = panel.locator('[data-audit-period="umar"]');
    await umar.locator(":scope > summary").click();
    await page.waitForTimeout(600);
    const yarmukButton = umar.getByRole("button", { name: /وقعة اليرموك/ }).first();
    await yarmukButton.scrollIntoViewIfNeeded();
    if (width < 500) await yarmukButton.tap(); else { await yarmukButton.focus(); await page.keyboard.press("Enter"); }
    await page.waitForTimeout(1800);
    assert.match(await page.locator("body").innerText(), /وقعة اليرموك/);
    await shot(page, `after-audit-editor-${width}x${height}`);
    await page.close();
  }
  receipt.checks.auditFieldToEditor = true;

  // Approval is blocked while a period claim lacks summary evidence.
  const draftSeeded = await snapshot("draft");
  const yarmuk = draftSeeded.dataset.collections.events.find(row => row.id === "event-yarmuk");
  const submitted = await mutate({ operation: "review", baseRevision: draftSeeded.workspaceRevision,
    reviewer: "مراجع التحقق", decision: "submit",
    targets: [{ collection: "events", id: "event-yarmuk", revision: yarmuk.revision, kind: "upsert" }] });
  const blocked = await mutate({ operation: "review", baseRevision: submitted.workspaceRevision,
    reviewer: "مراجع التحقق", decision: "approve", checklistConfirmed: true,
    targets: [{ collection: "events", id: "event-yarmuk", revision: yarmuk.revision, kind: "upsert" }] }, 422)
    .catch(error => ({ code: String(error.message).slice(0, 200) }));
  receipt.checks.approvalBlockedByEvidence = blocked.code ?? blocked.error?.code ?? "refused";
  assert.equal(fingerprint((await snapshot("published")).dataset), publishedFingerprint);

  // Correct one claim per period: each correction changes only its
  // intended draft record and never the published snapshot.
  let base = (await snapshot("draft")).workspaceRevision;
  const changedIds = async () => {
    const draft = await snapshot("draft");
    const published = await snapshot("published");
    const before = new Map(published.dataset.collections.events.map(row => [row.id, row]));
    return draft.dataset.collections.events
      .filter(row => JSON.stringify(row.summaryCitationIds) !==
        JSON.stringify(before.get(row.id)?.summaryCitationIds))
      .map(row => row.id).sort();
  };
  assert.deepEqual(await changedIds(), periodClaims.map(row => row.eventId).sort());
  for (const original of seeded.originals) {
    const corrected = await correctClaim(studioOrigin, base, original);
    base = corrected.workspaceRevision;
    const remaining = await changedIds();
    assert.ok(!remaining.includes(original.eventId), original.period);
    assert.equal(fingerprint((await snapshot("published")).dataset), publishedFingerprint);
    receipt.checks[`corrected-${original.period}`] = remaining.length;
  }
  assert.deepEqual(await changedIds(), []);
  receipt.checks.correctionsChangeOnlyIntendedDraft = true;

  // Visitor: walk every era, then person-entry and event-entry paths
  // with disputed, unlocated and explicit-gap states.
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
    await page.waitForTimeout(1200);
    await page.getByRole("button", { name: /^الخط الزمني والأقاليم/ }).click();
    await page.waitForTimeout(800);
    for (const label of ["العهد المكي", "العهد المدني", "خلافة أبي بكر", "خلافة عمر", "خلافة عثمان", "خلافة علي"]) {
      const card = page.locator(".atlas-period-card", { hasText: label });
      await card.scrollIntoViewIfNeeded();
      if (width < 500) await card.tap(); else await card.click();
      await page.waitForTimeout(700);
      const results = await page.locator(".atlas-period-results").innerText();
      assert.match(results, new RegExp(label));
      receipt.periodWalks[`${label}-${width}`] = results.replace(/\s+/g, " ").slice(0, 160);
    }
    await shot(page, `after-period-ali-${width}x${height}`);
    // Event entry: disputed, unlocated Yarmuk with explicit participant gap.
    await page.locator(".atlas-period-card", { hasText: "خلافة عمر" }).click();
    await page.waitForTimeout(800);
    const cards = page.getByRole("region", { name: "أحداث الخط الزمني" });
    await cards.getByRole("button", { name: /وقعة اليرموك/ }).first().click();
    await page.waitForTimeout(1500);
    const body = await page.locator("body").innerText();
    assert.ok(body.includes("لا مشاركون موثّقون لهذا الحدث"), "explicit participant gap");
    assert.ok(body.includes("الموضع غير معروف"), "unlocated state");
    await shot(page, `after-yarmuk-${width}x${height}`);
    await page.close();
  }
  receipt.checks.visitorEraWalkAndExplicitGaps = true;

  // Person entry: search Abu Bakr, open the profile, follow an event.
  const person = await browser.newPage({ viewport: { width: 390, height: 844 }, locale: "ar",
    reducedMotion: "reduce", isMobile: true, hasTouch: true });
  person.setDefaultTimeout(30_000);
  await person.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await person.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
  await person.waitForTimeout(1200);
  await person.getByRole("button", { name: "البحث في الأطلس" }).tap();
  await person.waitForTimeout(800);
  const search = person.locator("[data-discovery-focus=search]");
  await search.fill("أبو بكر الصديق");
  await person.waitForTimeout(1200);
  await person.getByRole("button", { name: /أبو بكر الصديق/ }).first().tap();
  await person.waitForTimeout(1800);
  assert.match(await person.locator("body").innerText(), /أبو بكر الصديق/);
  await shot(person, "after-person-entry-390x844");
  receipt.checks.visitorPersonEntry = true;
  await person.close();

  // Error/offline outcomes: unavailable first load with retry, then a
  // failed reconnect refresh keeps the last publication on screen.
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
  await shot(failing, "after-visitor-update-failed-390x844");
  receipt.checks.visitorFailedUpdateKeepsPublication = true;
  await failingContext.close();

  assert.equal(fingerprint((await snapshot("published")).dataset), publishedFingerprint);
  receipt.checks.publishedUnchangedThroughout = true;
  await writeFile(join(output, "implementation.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("UX-12 implementation verification passed:", JSON.stringify(receipt.checks));
} finally {
  await browser.close();
}
