import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

// UX-09 V04: disposable publication/restore rehearsal for a shared-leg
// correction, seeded from the canonical dataset in data/. Isolated
// temporary JSON workspace only: no listener, no network, no live storage,
// never the owner's .studio-data. See SANDBOX_RELEASE.md in this directory.
const require = createRequire(import.meta.url);
const { validateDataset } = require(resolve(".tools/tests/src/domain/data-validation.js"));
const { publicationEvidence } = require(resolve(".tools/tests/src/domain/editorial.js"));
const { datasetContentDiff, serializeDataset } = require(resolve(".tools/tests/src/domain/data-transfer.js"));
const { sharedLegImpacts } = require(resolve(".tools/tests/src/domain/route-publication.js"));
const { StudioWorkspace } = require(resolve(".tools/tests/src/services/studio/workspace.js"));
const output = process.argv[2];
assert.ok(output, "receipt output path required");
const { readCanonicalDataset } = await import("../../../scripts/canonical-dataset.mjs");
const fixtureSha256 = createHash("sha256").update(JSON.stringify(readCanonicalDataset())).digest("hex");
const seed = validateDataset(readCanonicalDataset());
assert.equal(seed.ok, true);
assert.equal(seed.data.schemaVersion, 7);
const legId = "shared-hijrah-mecca-thawr";
const stopLinkId = "stop-journey-prophet-hijrah-arrival";
const byId = (snapshot, collection, id) => snapshot.dataset.collections[collection].find(row => row.id === id);
const fingerprint = snapshot => createHash("sha256").update(serializeDataset(snapshot.dataset)).digest("hex");

const temp = await realpath(tmpdir());
const root = await realpath(await mkdtemp(join(temp, "hms-ux09-v04-")));
assert.equal(dirname(root), temp);
assert.match(basename(root), /^hms-ux09-v04-[a-zA-Z0-9]+$/u);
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
const editLeg = (base, record) => {
  const after = structuredClone(base.dataset);
  after.collections["shared-route-legs"] = after.collections["shared-route-legs"]
    .map(row => row.id === legId ? record : row);
  return run({ operation: "edit", baseRevision: base.workspaceRevision,
    sharedLegConfirmations: sharedLegImpacts(base.dataset, after),
    changes: [{ kind: "upsert", collection: "shared-route-legs", id: legId,
      expectedRevision: byId(base, "shared-route-legs", legId).revision, record }] });
};
const review = (base, target, decision, details) => run({ operation: "review",
  baseRevision: base.workspaceRevision, reviewer: "مراجع التحقق المحلي", targets: [target], decision, ...details });

try {
  const published0 = await workspace.read("published");
  const baseline = await workspace.read("draft");
  const original = byId(baseline, "shared-route-legs", legId);
  assert.ok(original?.citationIds.length);
  assert.equal(original.geometry, null);
  const users = baseline.dataset.collections["route-segments"]
    .filter(segment => segment.sharedLegId === legId).map(segment => segment.routeId);
  assert.deepEqual(users.sort(), ["journey-abu-bakr-hijrah", "journey-prophet-hijrah"]);
  const publishedFingerprint0 = fingerprint(published0);

  // A stop-event link moved to an undocumented stop is rejected first.
  const stopLink = byId(baseline, "route-stop-event-links", stopLinkId);
  let brokenStopCode = null;
  try {
    await workspace.run({ operation: "edit", baseRevision: baseline.workspaceRevision,
      changes: [{ kind: "upsert", collection: "route-stop-event-links", id: stopLinkId,
        expectedRevision: stopLink.revision,
        record: { ...stopLink, locationId: "location-abyssinia" } }] }, 7);
  } catch (error) {
    brokenStopCode = error.code ?? "rejected";
  }
  assert.ok(brokenStopCode, "undocumented stop link edit unexpectedly succeeded");
  assert.equal(fingerprint(await workspace.read("draft")), fingerprint(baseline));

  // Missing-evidence shared-leg edit is submitted and rejected.
  const missing = await editLeg(baseline, { ...original, citationIds: [] });
  const issues = draft => publicationEvidence(datasetContentDiff(published0.dataset, draft.dataset),
    published0.dataset, draft.dataset);
  assert.ok(issues(missing).workbench.length + issues(missing).routes.length > 0);
  const target = { kind: "upsert", collection: "shared-route-legs", id: legId,
    revision: byId(missing, "shared-route-legs", legId).revision };
  const submitted = await review(missing, target, "submit");
  const rejected = await review(submitted, target, "reject", { notes: "استشهاد المرحلة المشتركة مطلوب." });

  // Cited correction: explanation wording only; geometry stays undrawn and
  // endpoints, citations and both using journeys are untouched.
  const corrected = await editLeg(rejected, { ...original,
    explanation: { ar: "محطتان مسمّاتان في السيرة. لم تعتمد هندسة بينهما، فيُعرض الجزء فجوة غير موثّقة جغرافيًا." } });
  assert.notEqual(byId(corrected, "shared-route-legs", legId).revision, target.revision);
  assert.equal(byId(corrected, "shared-route-legs", legId).geometry, null);
  await assert.rejects(review(corrected, target, "submit"), { code: "stale_record" });
  assert.equal(issues(corrected).workbench.length + issues(corrected).routes.length, 0);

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

  const exact = { ...target, revision: byId(corrected, "shared-route-legs", legId).revision };
  // The home guide closure includes this journey, so its curation record
  // is reviewed alongside the shared leg.
  const home = corrected.dataset.collections["home-curations"][0];
  const homeTarget = { kind: "upsert", collection: "home-curations", id: home.id, revision: home.revision };
  const reviewBoth = (base, decision, details) => run({ operation: "review",
    baseRevision: base.workspaceRevision, reviewer: "مراجع التحقق المحلي",
    targets: [exact, homeTarget], decision, ...details });
  const resubmitted = await reviewBoth(corrected, "submit");
  const approved = await reviewBoth(resubmitted, "approve", { checklistConfirmed: true });
  assert.deepEqual(byId(await workspace.read("published"), "shared-route-legs", legId).explanation,
    original.explanation);

  // Positive publication in the isolated store, then readback.
  const published = await run({ operation: "publish", baseRevision: approved.workspaceRevision });
  const readback = await workspace.read("published");
  assert.equal(readback.revision, published.workspaceRevision);
  assert.match(byId(readback, "shared-route-legs", legId).explanation.ar, /فجوة غير موثّقة جغرافيًا/);
  assert.equal(byId(readback, "shared-route-legs", legId).geometry, null);
  assert.deepEqual(byId(readback, "shared-route-legs", legId).citationIds, original.citationIds);
  const publishedDiff = datasetContentDiff(published0.dataset, readback.dataset);
  assert.deepEqual(publishedDiff.map(change => `${change.collection}:${change.id}`),
    [`shared-route-legs:${legId}`]);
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
    sharedLegUsers: users,
    brokenStopLinkRejected: brokenStopCode,
    missingEvidenceRejected: true, staleTargetBlocked: true,
    publishBeforeApprovalRefused: publishBeforeApprovalCode,
    exactReview: approved.reviews.find(row => row.target.id === legId).target,
    publishedRevision: readback.revision,
    publishedDiff: publishedDiff.map(change => `${change.collection}:${change.id}`),
    geometryStayedUndrawn: true,
    publicationRestoredContentMatches: true,
    draftRestoredContentMatches: true,
    canonicalDataset: true,
  }, null, 2) + "\n");
  console.log("UX-09 V04 sandbox release rehearsal passed.");
} finally {
  await rm(root, { recursive: true, force: true });
}
