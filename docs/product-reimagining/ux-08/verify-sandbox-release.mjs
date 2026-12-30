import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

// UX-08 V04: disposable publication/restore rehearsal for an event
// correction, seeded from the canonical dataset in data/. Isolated
// temporary JSON workspace only: no listener, no network, no live storage,
// never the owner's .studio-data. See SANDBOX_RELEASE.md in this directory.
const require = createRequire(import.meta.url);
const { validateDataset } = require(resolve(".tools/tests/src/domain/data-validation.js"));
const { publicationEvidence } = require(resolve(".tools/tests/src/domain/editorial.js"));
const { datasetContentDiff, serializeDataset } = require(resolve(".tools/tests/src/domain/data-transfer.js"));
const { StudioWorkspace } = require(resolve(".tools/tests/src/services/studio/workspace.js"));
const output = process.argv[2];
assert.ok(output, "receipt output path required");
const { readCanonicalDataset } = await import("../../../scripts/canonical-dataset.mjs");
const fixtureSha256 = createHash("sha256").update(JSON.stringify(readCanonicalDataset())).digest("hex");
const seed = validateDataset(readCanonicalDataset());
assert.equal(seed.ok, true);
assert.equal(seed.data.schemaVersion, 7);
const eventId = "event-ali-death";
const relationId = "hijrah-badr";
const byId = (snapshot, collection, id) => snapshot.dataset.collections[collection].find(row => row.id === id);
const fingerprint = snapshot => createHash("sha256").update(serializeDataset(snapshot.dataset)).digest("hex");

const temp = await realpath(tmpdir());
const root = await realpath(await mkdtemp(join(temp, "hms-ux08-v04-")));
assert.equal(dirname(root), temp);
assert.match(basename(root), /^hms-ux08-v04-[a-zA-Z0-9]+$/u);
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
const editEvent = (base, record) => run({ operation: "edit", baseRevision: base.workspaceRevision,
  changes: [{ kind: "upsert", collection: "events", id: eventId,
    expectedRevision: byId(base, "events", eventId).revision, record }] });
const review = (base, target, decision, details) => run({ operation: "review",
  baseRevision: base.workspaceRevision, reviewer: "مراجع التحقق المحلي", targets: [target], decision, ...details });

try {
  const published0 = await workspace.read("published");
  const baseline = await workspace.read("draft");
  const original = byId(baseline, "events", eventId);
  assert.ok(original?.citationIds.length);
  assert.equal(original.date.calendar, "hijri");
  const publishedFingerprint0 = fingerprint(published0);

  // A broken directed event link is rejected before persistence.
  const relation = byId(baseline, "event-relations", relationId);
  let brokenLinkCode = null;
  try {
    await workspace.run({ operation: "edit", baseRevision: baseline.workspaceRevision,
      changes: [{ kind: "upsert", collection: "event-relations", id: relationId,
        expectedRevision: relation.revision, record: { ...relation, toEventId: "event-does-not-exist" } }] }, 7);
  } catch (error) {
    brokenLinkCode = error.code ?? "rejected";
  }
  assert.ok(brokenLinkCode, "broken event link edit unexpectedly succeeded");
  assert.equal(fingerprint(await workspace.read("draft")), fingerprint(baseline));

  // Missing-evidence event edit is submitted and rejected.
  const missing = await editEvent(baseline, { ...original, citationIds: [], summaryCitationIds: [] });
  const issues = draft => publicationEvidence(datasetContentDiff(published0.dataset, draft.dataset),
    published0.dataset, draft.dataset);
  assert.ok(issues(missing).workbench.length > 0);
  const target = { kind: "upsert", collection: "events", id: eventId, revision: byId(missing, "events", eventId).revision };
  const submitted = await review(missing, target, "submit");
  const rejected = await review(submitted, target, "reject", { notes: "استشهاد الحدث وتاريخه مطلوب." });

  // Cited correction: confidence wording only; source date untouched.
  const corrected = await editEvent(rejected, { ...original, confidence: "approximate" });
  assert.notEqual(byId(corrected, "events", eventId).revision, target.revision);
  assert.deepEqual(byId(corrected, "events", eventId).date, original.date);
  await assert.rejects(review(corrected, target, "submit"), { code: "stale_record" });
  assert.equal(issues(corrected).workbench.length, 0);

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

  const exact = { ...target, revision: byId(corrected, "events", eventId).revision };
  const resubmitted = await review(corrected, exact, "submit");
  const approved = await review(resubmitted, exact, "approve", { checklistConfirmed: true });
  assert.equal(byId(await workspace.read("published"), "events", eventId).confidence, original.confidence);

  // Positive publication in the isolated store, then readback.
  const published = await run({ operation: "publish", baseRevision: approved.workspaceRevision });
  const readback = await workspace.read("published");
  assert.equal(readback.revision, published.workspaceRevision);
  assert.equal(byId(readback, "events", eventId).confidence, "approximate");
  assert.deepEqual(byId(readback, "events", eventId).date, original.date);
  assert.deepEqual(byId(readback, "events", eventId).citationIds, original.citationIds);
  const publishedDiff = datasetContentDiff(published0.dataset, readback.dataset);
  assert.deepEqual(publishedDiff.map(change => `${change.collection}:${change.id}`), [`events:${eventId}`]);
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
    brokenEventLinkRejected: brokenLinkCode,
    missingEvidenceRejected: true, staleTargetBlocked: true,
    publishBeforeApprovalRefused: publishBeforeApprovalCode,
    exactReview: approved.reviews.find(row => row.target.id === eventId).target,
    publishedRevision: readback.revision,
    publishedDiff: publishedDiff.map(change => `${change.collection}:${change.id}`),
    sourceDatePreserved: true,
    publicationRestoredContentMatches: true,
    draftRestoredContentMatches: true,
    canonicalDataset: true,
  }, null, 2) + "\n");
  console.log("UX-08 V04 sandbox release rehearsal passed.");
} finally {
  await rm(root, { recursive: true, force: true });
}
