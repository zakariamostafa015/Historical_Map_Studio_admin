import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { conflictingImportDataset, disputedEventId, safeImportDataset,
  seedMixedDraft, studioApi } from "./scenario.mjs";

// UX-11 T01 baseline: mixed-period draft (disputed claim without summary
// evidence, removed media, out-of-date source check) in a disposable
// local editor seeded from data/, protected-import checks, and the
// unchanged visitor on the read-only production origin.
const [origin, studioOrigin, output] = process.argv.slice(2);
for (const value of [origin, studioOrigin]) assert.match(value ?? "", /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(output, "output directory required");
await mkdir(output, { recursive: true });
const { chromium } = createRequire(import.meta.url)(
  process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM,
  args: ["--enable-unsafe-swiftshader"] });
const receipt = { origin, studioOrigin, captures: [], observations: {} };
const shot = async (page, name) => {
  await page.screenshot({ path: join(output, name + ".png") });
  receipt.captures.push(name + ".png");
};
const fingerprint = dataset =>
  createHash("sha256").update(JSON.stringify(dataset)).digest("hex");

try {
  const seeded = await seedMixedDraft(studioOrigin);
  receipt.observations.seeded = { sourceId: seeded.sourceId,
    draftRevision: seeded.saved.revision, workspaceRevision: seeded.saved.workspaceRevision };
  const { snapshot, mutate } = studioApi(studioOrigin);
  const draftBefore = await snapshot("draft");
  const publishedBefore = await snapshot("published");

  // Protected imports: conflicting ID and malformed geometry are refused
  // and leave both snapshots byte-identical.
  const conflict = await mutate({ operation: "preview-import",
    baseRevision: draftBefore.workspaceRevision,
    dataset: conflictingImportDataset(draftBefore.dataset) }, 409);
  receipt.observations.conflictingImport = conflict;
  const malformed = structuredClone(draftBefore.dataset);
  const place = malformed.collections.locations.find(row => row.geometry);
  place.id = "location-ux11-malformed-probe";
  place.geometry = { type: "Point", coordinates: [999, 999] };
  malformed.collections.locations.push(place);
  const malformedResult = await mutate({ operation: "preview-import",
    baseRevision: draftBefore.workspaceRevision, dataset: malformed }, 422);
  receipt.observations.malformedGeometryImport = {
    code: malformedResult.code ?? malformedResult.error?.code ?? null,
    issues: (malformedResult.issues ?? malformedResult.error?.issues ?? []).length };
  const draftAfter = await snapshot("draft");
  const publishedAfter = await snapshot("published");
  assert.equal(fingerprint(draftAfter.dataset), fingerprint(draftBefore.dataset));
  assert.equal(fingerprint(publishedAfter.dataset), fingerprint(publishedBefore.dataset));
  receipt.observations.failedValidationLeavesDataUnchanged = true;

  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    await page.goto(studioOrigin + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.getByText(/مساحة عمل محلية/).waitFor();
    await page.waitForTimeout(1500);
    await page.getByRole("button", { name: "المراجعة", exact: true }).first().click();
    await page.waitForTimeout(1200);
    const panel = page.locator("#admin-inspector");
    receipt.observations[`reviewEntry${width}`] = (await panel.innerText()).slice(0, 900);
    receipt.observations[`dependencySection${width}`] =
      await panel.locator("[data-review-dependencies]").count();
    receipt.observations[`blockedReleaseSummary${width}`] =
      await panel.locator("[data-blocked-release]").count();
    receipt.observations[`recoverySection${width}`] =
      await panel.locator("[data-review-recovery]").count();
    await shot(page, `before-blocked-release-${width}x${height}`);
    const card = panel.locator(`[data-review-record="events:${disputedEventId}"]`).first();
    await card.locator(":scope > summary").click();
    await page.waitForTimeout(800);
    await card.scrollIntoViewIfNeeded();
    receipt.observations[`comparison${width}`] = (await card.innerText()).slice(0, 1200);
    await shot(page, `before-comparison-${width}x${height}`);
    // Import preview in the exports pane (preview only, never applied).
    await page.getByRole("button", { name: "التصدير والاستيراد", exact: true }).first().click();
    await page.waitForTimeout(1000);
    const safe = safeImportDataset(draftBefore.dataset);
    await panel.locator('input[type="file"]').setInputFiles({
      name: "ux11-safe-import.json", mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(safe)) });
    await panel.getByRole("button", { name: "معاينة الاستيراد", exact: true }).click();
    await page.waitForTimeout(1500);
    receipt.observations[`importPreview${width}`] = (await panel.innerText()).slice(0, 1200);
    receipt.observations[`importSummary${width}`] =
      await panel.locator("[data-import-summary]").count();
    receipt.observations[`draftRestoreInExports${width}`] =
      await panel.getByRole("button", { name: "استعادة إلى مسودة جديدة", exact: true }).count();
    await shot(page, `before-import-preview-${width}x${height}`);
    await page.close();
  }

  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const page = await browser.newPage({ viewport: { width, height }, locale: "ar",
      isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(30_000);
    await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
    await page.waitForTimeout(1200);
    const text = await page.locator("body").innerText();
    assert.ok(!text.includes("صياغة قيد المراجعة"), "private draft leaked to visitor");
    receipt.observations[`visitorUnchanged${width}`] = true;
    await shot(page, `before-visitor-${width}x${height}`);
    await page.close();
  }

  await writeFile(join(output, "baseline.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("UX-11 baseline captured:", receipt.captures.join(", "));
} finally {
  await browser.close();
}
