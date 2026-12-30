import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

// UX-13 V04: disposable editorial rehearsal seeded from the canonical
// dataset in data/. A claim loses its summary evidence in the draft;
// approval and release are denied, the correction restores exactly
// that evidence, a further cited correction approves, publishes and
// reads back, and publication/draft restores are independent. The
// offline contract is part of the boundary: only the published
// snapshot may ever be cached, so the rehearsal proves the published
// reader content is what changes at publish and nothing before.
// Isolated temporary JSON workspace only: no listener, no network, no
// live storage, never the owner's .studio-data.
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
const byId = (snapshot, collection, id) =>
  snapshot.dataset.collections[collection].find(row => row.id === id);
const fingerprint = snapshot => createHash("sha256").update(serializeDataset(snapshot.dataset)).digest("hex");

const temp = await realpath(tmpdir());
const root = await realpath(await mkdtemp(join(temp, "hms-ux13-v04-")));
assert.equal(dirname(root), temp);
assert.match(basename(root), /^hms-ux13-v04-[a-zA-Z0-9]+$/u);
const workspace = new StudioWorkspace(root, seed.data);
const runs = [];
const permittedOperations = ["edit", "review", "publish", "rollback-publication", "rollback"];

async function run(input) {
  assert.ok(permittedOperations.includes(input.operation), `operation outside rehearsal scope: ${input.operation}`);
  const outcome = await workspace.run(input, 7);
  runs.push({ operation: input.operation, decision: input.decision ?? null,
    workspaceRevision: outcome.workspaceRevision ?? outcome.baseRevision });
  return outcome;
}
const review = (base, targets, decision, details = {}) => run({ operation: "review",
  baseRevision: base.workspaceRevision, reviewer: "مراجع التحقق المحلي", targets, decision, ...details });
const upsert = (collection, record) => ({ kind: "upsert", collection, id: record.id,
  expectedRevision: record.revision, record });

try {
  const published0 = await workspace.read("published");
  const baseline = await workspace.read("draft");
  const publishedFingerprint0 = fingerprint(published0);
  const yarmuk0 = byId(baseline, "events", "event-yarmuk");
  assert.ok(yarmuk0.summaryCitationIds.length > 0);

  // Unsupported draft change: summary evidence removed. The published
  // snapshot (the only offline-cacheable content) is untouched.
  const stripped = await run({ operation: "edit", baseRevision: 0, changes: [
    upsert("events", { ...yarmuk0, summaryCitationIds: [] })] });
  assert.equal(fingerprint(await workspace.read("published")), publishedFingerprint0);
  assert.deepEqual(datasetContentDiff(published0.dataset, stripped.dataset)
    .map(change => `${change.collection}:${change.id}`), ["events:event-yarmuk"]);

  // Denied release and approval without evidence.
  let publishBeforeApprovalCode = null;
  try {
    await workspace.run({ operation: "publish", baseRevision: stripped.workspaceRevision }, 7);
  } catch (error) { publishBeforeApprovalCode = error.code ?? null; }
  assert.ok(publishBeforeApprovalCode, "release must be denied before correction/approval");
  const strippedYarmuk = byId(stripped, "events", "event-yarmuk");
  const target = { kind: "upsert", collection: "events", id: "event-yarmuk",
    revision: strippedYarmuk.revision };
  const submitted = await review(stripped, [target], "submit");
  await assert.rejects(review(submitted, [target], "approve", { checklistConfirmed: true }),
    { code: "invalid_review_evidence" });
  const rejected = await review(submitted, [target], "reject",
    { notes: "أعد استشهادات الملخص قبل الاعتماد." });
  assert.equal(rejected.reviews.find(row => row.target.id === "event-yarmuk").status, "rejected");
  assert.equal(fingerprint(await workspace.read("published")), publishedFingerprint0);

  // Correction restores exactly the removed evidence; draft returns to
  // the published content and publication never moved.
  const currentYarmuk = byId(rejected, "events", "event-yarmuk");
  const corrected = await run({ operation: "edit", baseRevision: rejected.workspaceRevision,
    changes: [upsert("events", { ...currentYarmuk, summaryCitationIds: yarmuk0.summaryCitationIds })] });
  assert.deepEqual(datasetContentDiff(published0.dataset, corrected.dataset), []);
  assert.equal(fingerprint(await workspace.read("published")), publishedFingerprint0);

  // Positive eligibility: a further cited title correction approves,
  // publishes and reads back exactly.
  const correctedYarmuk = byId(corrected, "events", "event-yarmuk");
  const titled = await run({ operation: "edit", baseRevision: corrected.workspaceRevision,
    changes: [upsert("events", { ...correctedYarmuk,
      title: { ...correctedYarmuk.title, ar: correctedYarmuk.title.ar + " · صياغة مدققة" } })] });
  const evidence = publicationEvidence(
    datasetContentDiff(published0.dataset, titled.dataset), published0.dataset, titled.dataset);
  const targets = evidence.items.map(({ target: item }) => item);
  assert.ok(targets.some(item => item.id === "event-yarmuk"));
  const resubmitted = await review(titled, targets, "submit");
  const approved = await review(resubmitted, targets, "approve",
    { checklistConfirmed: true, notes: "الأدلة والعلاقات مكتملة." });
  const published = await run({ operation: "publish", baseRevision: approved.workspaceRevision });
  const readback = await workspace.read("published");
  assert.equal(readback.revision, published.workspaceRevision);
  assert.match(byId(readback, "events", "event-yarmuk").title.ar, /صياغة مدققة/);
  assert.deepEqual(byId(readback, "events", "event-yarmuk").summaryCitationIds,
    yarmuk0.summaryCitationIds);
  const publishedDiff = datasetContentDiff(published0.dataset, readback.dataset)
    .map(change => `${change.collection}:${change.id}`).sort();
  const draftFingerprintAfterPublish = fingerprint(await workspace.read("draft"));

  // Independent restores: publication first (draft retained), then the
  // draft (restored publication retained).
  const restoredPublication = await run({ operation: "rollback-publication",
    baseRevision: published.workspaceRevision, publishedRevision: 0 });
  assert.deepEqual(datasetContentDiff(published0.dataset,
    (await workspace.read("published")).dataset), []);
  assert.equal(fingerprint(await workspace.read("draft")), draftFingerprintAfterPublish);
  await run({ operation: "rollback",
    baseRevision: restoredPublication.workspaceRevision, draftRevision: 0 });
  assert.deepEqual(datasetContentDiff(baseline.dataset, (await workspace.read("draft")).dataset), []);
  assert.deepEqual(datasetContentDiff(published0.dataset,
    (await workspace.read("published")).dataset), []);

  await writeFile(output, JSON.stringify({
    adapter: "isolated v7 JSON workspace (disposable temporary store, in-process, no listener or network)",
    fixture: "data/ (canonical dataset)", fixtureSha256, runs,
    publishBeforeApprovalRefused: publishBeforeApprovalCode,
    approvalWithoutEvidenceRefused: "invalid_review_evidence",
    rejectionReasonRecorded: true,
    correctionRestoresExactEvidence: true,
    publishedUnchangedUntilPublish: true,
    approvedTargets: targets.map(item => `${item.collection}:${item.id}@${item.revision}`),
    publishedRevision: readback.revision, publishedDiff,
    publicationRestoredContentMatches: true,
    draftRestoredContentMatches: true,
    canonicalDataset: true,
  }, null, 2) + "\n");
  console.log("UX-13 V04 sandbox release rehearsal passed.");
} finally {
  await rm(root, { recursive: true, force: true });
}
