import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

// UX-07 V04 positive checkpoint: disposable publication and restore rehearsal.
// Scope: one isolated temporary JSON workspace seeded from the archived v7
// Atlas fixture. No listener, no network, no live storage. The operation
// allowlist below is the whole grant; anything else is refused before it
// reaches the workspace. See SANDBOX_RELEASE.md in this directory.

const require = createRequire(import.meta.url);
const { validateDataset } = require(resolve(".tools/tests/src/domain/data-validation.js"));
const { projectComparison } = require(resolve(".tools/tests/src/domain/character-comparison.js"));
const { publicationEvidence } = require(resolve(".tools/tests/src/domain/editorial.js"));
const { datasetContentDiff, serializeDataset } = require(resolve(".tools/tests/src/domain/data-transfer.js"));
const { StudioWorkspace } = require(resolve(".tools/tests/src/services/studio/workspace.js"));
const { assertAtlasDemoOperation } = require(resolve(".tools/tests/src/services/studio/atlas-demo.js"));
const output = process.argv[2];
assert.ok(output, "receipt output path required");
const fixturePath = "docs/product-reimagining/ux-04/data/atlas-demo-v7.json";
const fixtureBytes = await readFile(fixturePath);
const fixtureSha256 = createHash("sha256").update(fixtureBytes).digest("hex");
const seed = validateDataset(JSON.parse(fixtureBytes.toString("utf8")));
assert.equal(seed.ok, true);
assert.equal(seed.data.schemaVersion, 7);
const roleId = "ux07-uthman-siege-ali";
const collection = "event-participants";
const roster = ["uthman-ibn-affan", "ali-ibn-abi-talib", "hasan-ibn-ali"];
const period = { mode: "historical-progress", calendar: "hijri" };
const byId = snapshot => snapshot.dataset.collections[collection].find(row => row.id === roleId);
const siegeRole = snapshot => projectComparison(snapshot.dataset, roster, period)
  .events.find(row => row.record.id === "event-uthman-siege")
  .participants.find(row => row.id === roleId).role;
const fingerprint = snapshot => createHash("sha256").update(serializeDataset(snapshot.dataset)).digest("hex");

const temp = await realpath(tmpdir());
const root = await realpath(await mkdtemp(join(temp, "hms-ux07-v04-")));
assert.equal(dirname(root), temp);
assert.match(basename(root), /^hms-ux07-v04-[a-zA-Z0-9]+$/u);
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

function edit(base, record) {
  return run({ operation: "edit", baseRevision: base.workspaceRevision,
    changes: [{ kind: "upsert", collection, id: roleId, expectedRevision: byId(base).revision, record }] });
}

function review(base, target, decision, details) {
  return run({ operation: "review", baseRevision: base.workspaceRevision,
    reviewer: "مراجع التحقق المحلي", targets: [target], decision, ...details });
}

try {
  const published0 = await workspace.read("published");
  const baseline = await workspace.read("draft");
  const original = byId(baseline);
  assert.ok(original?.citationIds.length);
  const originalRole = original.role;
  assert.notEqual(originalRole, "associated");
  const publishedFingerprint0 = fingerprint(published0);

  // Missing-evidence edit is submitted and rejected (same as private review).
  const missing = await edit(baseline, { ...original, citationIds: [] });
  const issues = draft => publicationEvidence(datasetContentDiff(published0.dataset, draft.dataset), published0.dataset, draft.dataset);
  assert.ok(issues(missing).workbench.some(issue => issue.recordId === roleId && issue.code === "missing_workbench_evidence"));
  const target = { kind: "upsert", collection, id: roleId, revision: byId(missing).revision };
  const submitted = await review(missing, target, "submit");
  const rejected = await review(submitted, target, "reject", { notes: "موضع الاستشهاد مطلوب لهذا الدور." });

  // Cited correction; the stale target is refused, the exact revision approved.
  const corrected = await edit(rejected, { ...original, role: "associated" });
  assert.notEqual(byId(corrected).revision, target.revision);
  await assert.rejects(review(corrected, target, "submit"), { code: "stale_record" });
  assert.equal(issues(corrected).workbench.length, 0);

  // Publication before approval must be refused and change nothing.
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

  const exact = { ...target, revision: byId(corrected).revision };
  const resubmitted = await review(corrected, exact, "submit");
  const approved = await review(resubmitted, exact, "approve", { checklistConfirmed: true });
  assert.equal(approved.reviews.find(row => row.target.id === roleId).status, "approved");
  assert.equal(siegeRole(approved), "associated");
  assert.equal(siegeRole(await workspace.read("published")), originalRole);

  // The ordinary demo adapter still denies release outside this rehearsal.
  assert.throws(() => assertAtlasDemoOperation({ operation: "publish" }), { code: "read_only" });
  assert.throws(() => assertAtlasDemoOperation({ operation: "rollback-publication" }), { code: "read_only" });

  // Positive publication in the isolated store, then readback.
  const published = await run({ operation: "publish", baseRevision: approved.workspaceRevision });
  const readback = await workspace.read("published");
  assert.equal(readback.revision, published.workspaceRevision);
  assert.equal(siegeRole(readback), "associated");
  assert.equal(byId(readback).role, "associated");
  assert.deepEqual(byId(readback).citationIds, original.citationIds);
  const publishedDiff = datasetContentDiff(published0.dataset, readback.dataset);
  assert.deepEqual(publishedDiff.map(change => `${change.collection}:${change.id}`), [`${collection}:${roleId}`]);
  const draftAfterPublish = await workspace.read("draft");
  const draftFingerprintAfterPublish = fingerprint(draftAfterPublish);

  // Restore publication from revision 0; the saved draft is retained.
  const restoredPublication = await run({ operation: "rollback-publication",
    baseRevision: published.workspaceRevision, publishedRevision: 0 });
  const publishedRestored = await workspace.read("published");
  assert.equal(publishedRestored.revision, restoredPublication.workspaceRevision);
  assert.deepEqual(datasetContentDiff(published0.dataset, publishedRestored.dataset), []);
  assert.equal(siegeRole(publishedRestored), originalRole);
  assert.equal(fingerprint(await workspace.read("draft")), draftFingerprintAfterPublish);

  // Restore draft from revision 0; the restored publication is retained.
  const restoredDraft = await run({ operation: "rollback",
    baseRevision: restoredPublication.workspaceRevision, draftRevision: 0 });
  const draftRestored = await workspace.read("draft");
  assert.equal(draftRestored.revision, restoredDraft.workspaceRevision);
  assert.deepEqual(datasetContentDiff(baseline.dataset, draftRestored.dataset), []);
  assert.deepEqual(datasetContentDiff(published0.dataset, (await workspace.read("published")).dataset), []);

  await writeFile(output, JSON.stringify({
    adapter: "isolated v7 JSON workspace (disposable temporary store, in-process, no listener or network)",
    fixture: fixturePath, fixtureSha256, runs,
    missingEvidenceRejected: true, staleTargetBlocked: true,
    publishBeforeApprovalRefused: publishBeforeApprovalCode,
    exactReview: approved.reviews.find(row => row.target.id === roleId).target,
    publishedRevision: readback.revision,
    publishedDiff: publishedDiff.map(change => `${change.collection}:${change.id}`),
    publicationRestoredContentMatches: true,
    draftRestoredContentMatches: true,
    demoReleaseStillDenied: true,
  }, null, 2) + "\n");
  console.log("UX-07 V04 sandbox release rehearsal passed.");
} finally {
  await rm(root, { recursive: true, force: true });
}
