import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

// UX-10 V04: disposable publication/restore rehearsal for a media
// attribution correction, seeded from the canonical dataset in data/.
// Isolated temporary JSON workspace only: no listener, no network, no
// live storage, never the owner's .studio-data. See SANDBOX_RELEASE.md.
const require = createRequire(import.meta.url);
const { validateDataset } = require(resolve(".tools/tests/src/domain/data-validation.js"));
const { publicationEvidence } = require(resolve(".tools/tests/src/domain/editorial.js"));
const { datasetContentDiff, serializeDataset } = require(resolve(".tools/tests/src/domain/data-transfer.js"));
const { projectHome } = require(resolve(".tools/tests/src/domain/home-curation.js"));
const { mediaUsages } = require(resolve(".tools/tests/src/domain/media-usage.js"));
const { StudioWorkspace } = require(resolve(".tools/tests/src/services/studio/workspace.js"));
const output = process.argv[2];
assert.ok(output, "receipt output path required");
const { readCanonicalDataset } = await import("../../../scripts/canonical-dataset.mjs");
const fixtureSha256 = createHash("sha256").update(JSON.stringify(readCanonicalDataset())).digest("hex");
const seed = validateDataset(readCanonicalDataset());
assert.equal(seed.ok, true);
assert.equal(seed.data.schemaVersion, 7);
const mediaId = "media-badr-modern";
const byId = (snapshot, collection, id) => snapshot.dataset.collections[collection].find(row => row.id === id);
const fingerprint = snapshot => createHash("sha256").update(serializeDataset(snapshot.dataset)).digest("hex");

const temp = await realpath(tmpdir());
const root = await realpath(await mkdtemp(join(temp, "hms-ux10-v04-")));
assert.equal(dirname(root), temp);
assert.match(basename(root), /^hms-ux10-v04-[a-zA-Z0-9]+$/u);
const workspace = new StudioWorkspace(root, seed.data);
const runs = [];
const permittedOperations = ["edit", "review", "publish", "rollback-publication", "rollback"];

async function run(input) {
  assert.ok(permittedOperations.includes(input.operation), `operation outside rehearsal scope: ${input.operation}`);
  const outcome = await workspace.run(input, 7);
  assert.ok("dataset" in outcome);
  runs.push({ operation: input.operation, decision: input.decision ?? null,
    workspaceRevision: outcome.workspaceRevision, draftRevision: outcome.revision });
  return outcome;
}
const editMedia = (base, record) => run({ operation: "edit", baseRevision: base.workspaceRevision,
  changes: [{ kind: "upsert", collection: "media", id: mediaId,
    expectedRevision: byId(base, "media", mediaId).revision, record }] });
const review = (base, targets, decision, details) => run({ operation: "review",
  baseRevision: base.workspaceRevision, reviewer: "مراجع التحقق المحلي", targets, decision, ...details });

try {
  const published0 = await workspace.read("published");
  const baseline = await workspace.read("draft");
  const original = byId(baseline, "media", mediaId);
  assert.ok(original?.attribution.includes("Prof. Mortel"));
  const uses = mediaUsages(baseline.dataset, mediaId)
    .map(use => use.kind === "record" ? `${use.collection}:${use.id}` : `home:${use.itemId}`);
  assert.deepEqual(uses, ["events:event-battle-of-badr", "locations:location-badr", "home:badr-view"]);
  const publishedFingerprint0 = fingerprint(published0);
  const issues = draft => publicationEvidence(datasetContentDiff(published0.dataset, draft.dataset),
    published0.dataset, draft.dataset);

  // Withdrawing public-link permission denies home embedding (the
  // illustrated fallback shows instead) and blocks approval. The schema
  // itself refuses an empty rights-proof citation list.
  const unproven = await editMedia(baseline, { ...original, allowPublicLink: false });
  assert.ok(projectHome(unproven.dataset).issues.some(issue => issue.code === "media_embed_denied"));
  assert.equal(projectHome(unproven.dataset).items.find(item => item.id === "badr-view")?.artwork.media, undefined);
  assert.ok(issues(unproven).curation.length + issues(unproven).workbench.length > 0);
  const unprovenTarget = { kind: "upsert", collection: "media", id: mediaId,
    revision: byId(unproven, "media", mediaId).revision };
  const submitted = await review(unproven, [unprovenTarget], "submit");
  const rejected = await review(submitted, [unprovenTarget], "reject",
    { notes: "إذن الرابط العام مطلوب لتضمين الصورة قبل الاعتماد." });

  // Correction: restore the withdrawn permission and clarify the home
  // artwork alt text (a contemporary view, not the battle scene).
  // Rights, URL, source, attribution and every dependent use stay as
  // published; only the curation alt wording changes.
  const restored = await editMedia(rejected, { ...original });
  const homeBefore = byId(restored, "home-curations", restored.dataset.collections["home-curations"][0].id);
  const homeAfter = structuredClone(homeBefore);
  const badrItem = homeAfter.items.find(item => item.id === "badr-view");
  badrItem.visual.alt.ar += "، صورة معاصرة لا تمثل مشهد الغزوة";
  const corrected = await run({ operation: "edit", baseRevision: restored.workspaceRevision,
    changes: [{ kind: "upsert", collection: "home-curations", id: homeBefore.id,
      expectedRevision: homeBefore.revision, record: homeAfter }] });
  assert.notEqual(byId(corrected, "media", mediaId).revision, unprovenTarget.revision);
  assert.equal(issues(corrected).curation.length + issues(corrected).workbench.length, 0);
  await assert.rejects(review(corrected, [unprovenTarget], "submit"), { code: "stale_record" });

  // Denied release: publication before approval changes nothing.
  let publishBeforeApprovalCode = null;
  try {
    await workspace.run({ operation: "publish", baseRevision: corrected.workspaceRevision }, 7);
  } catch (error) {
    publishBeforeApprovalCode = error.code ?? null;
  }
  assert.ok(publishBeforeApprovalCode, "publish before approval unexpectedly succeeded");
  const stillPublished = await workspace.read("published");
  assert.equal(stillPublished.revision, published0.revision);
  assert.equal(fingerprint(stillPublished), publishedFingerprint0);

  // The home artwork closure includes this asset, so the curation record
  // is reviewed alongside the media record.
  const home = corrected.dataset.collections["home-curations"][0];
  const homeTarget = { kind: "upsert", collection: "home-curations", id: home.id, revision: home.revision };
  // The media record is back to its published content, so only the
  // curation record is a review target.
  const resubmitted = await review(corrected, [homeTarget], "submit");
  const approved = await review(resubmitted, [homeTarget], "approve", { checklistConfirmed: true });
  assert.deepEqual(byId(await workspace.read("published"), "media", mediaId).attribution, original.attribution);

  // Positive publication in the isolated store, then readback.
  const published = await run({ operation: "publish", baseRevision: approved.workspaceRevision });
  const readback = await workspace.read("published");
  assert.equal(readback.revision, published.workspaceRevision);
  assert.equal(byId(readback, "media", mediaId).attribution, original.attribution);
  assert.match(byId(readback, "home-curations", home.id).items
    .find(item => item.id === "badr-view").visual.alt.ar, /صورة معاصرة لا تمثل مشهد الغزوة/);
  assert.equal(byId(readback, "media", mediaId).url, original.url);
  assert.deepEqual(mediaUsages(readback.dataset, mediaId)
    .map(use => use.kind === "record" ? `${use.collection}:${use.id}` : `home:${use.itemId}`), uses);
  const artwork = projectHome(readback.dataset).items.find(item => item.id === "badr-view")?.artwork;
  assert.match(artwork?.media?.attribution ?? "", /Prof\. Mortel/);
  const publishedDiff = datasetContentDiff(published0.dataset, readback.dataset);
  assert.deepEqual(publishedDiff.map(change => `${change.collection}:${change.id}`),
    [`home-curations:${home.id}`]);
  const draftFingerprintAfterPublish = fingerprint(await workspace.read("draft"));

  // Restore publication independently; the saved draft is retained.
  const restoredPublication = await run({ operation: "rollback-publication",
    baseRevision: published.workspaceRevision, publishedRevision: 0 });
  const publishedRestored = await workspace.read("published");
  assert.equal(publishedRestored.revision, restoredPublication.workspaceRevision);
  assert.deepEqual(datasetContentDiff(published0.dataset, publishedRestored.dataset), []);
  assert.equal(fingerprint(await workspace.read("draft")), draftFingerprintAfterPublish);

  // Restore draft independently; the restored publication is retained.
  const restoredDraft = await run({ operation: "rollback",
    baseRevision: restoredPublication.workspaceRevision, draftRevision: 0 });
  const draftRestored = await workspace.read("draft");
  assert.equal(draftRestored.revision, restoredDraft.workspaceRevision);
  assert.deepEqual(datasetContentDiff(baseline.dataset, draftRestored.dataset), []);
  assert.deepEqual(datasetContentDiff(published0.dataset, (await workspace.read("published")).dataset), []);

  await writeFile(output, JSON.stringify({
    adapter: "isolated v7 JSON workspace (disposable temporary store, in-process, no listener or network)",
    fixture: "data/ (canonical dataset)", fixtureSha256, runs,
    mediaUses: uses,
    withdrawnPermissionDeniedEmbed: true, missingEvidenceRejected: true, staleTargetBlocked: true,
    publishBeforeApprovalRefused: publishBeforeApprovalCode,
    exactReview: approved.reviews.find(row => row.target.id === home.id).target,
    publishedRevision: readback.revision,
    publishedDiff: publishedDiff.map(change => `${change.collection}:${change.id}`),
    dependentUsesPreserved: true,
    publicationRestoredContentMatches: true,
    draftRestoredContentMatches: true,
    canonicalDataset: true,
  }, null, 2) + "\n");
  console.log("UX-10 V04 sandbox release rehearsal passed.");
} finally {
  await rm(root, { recursive: true, force: true });
}
