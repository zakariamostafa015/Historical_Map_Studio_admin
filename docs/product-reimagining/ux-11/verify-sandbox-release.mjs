import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

// UX-11 V04: disposable review/recovery rehearsal seeded from the
// canonical dataset in data/. Mixed-period draft (disputed claim
// without summary evidence, removed media, late title, out-of-date
// source check), rejection with reason, correction, stale target,
// denied release, protected imports, positive publish/readback and
// independent restores. Isolated temporary JSON workspace only: no
// listener, no network, no live storage, never the owner's
// .studio-data. See SANDBOX_RELEASE.md.
const require = createRequire(import.meta.url);
const { validateDataset } = require(resolve(".tools/tests/src/domain/data-validation.js"));
const { publicationEvidence } = require(resolve(".tools/tests/src/domain/editorial.js"));
const { datasetContentDiff, serializeDataset } = require(resolve(".tools/tests/src/domain/data-transfer.js"));
const { projectHome } = require(resolve(".tools/tests/src/domain/home-curation.js"));
const { StudioWorkspace } = require(resolve(".tools/tests/src/services/studio/workspace.js"));
const output = process.argv[2];
assert.ok(output, "receipt output path required");
const { readCanonicalDataset } = await import("../../../scripts/canonical-dataset.mjs");
const fixtureSha256 = createHash("sha256").update(JSON.stringify(readCanonicalDataset())).digest("hex");
const seed = validateDataset(readCanonicalDataset());
assert.equal(seed.ok, true);
assert.equal(seed.data.schemaVersion, 7);
const byId = (snapshot, collection, id) => snapshot.dataset.collections[collection].find(row => row.id === id);
const fingerprint = snapshot => createHash("sha256").update(serializeDataset(snapshot.dataset)).digest("hex");

const temp = await realpath(tmpdir());
const root = await realpath(await mkdtemp(join(temp, "hms-ux11-v04-")));
assert.equal(dirname(root), temp);
assert.match(basename(root), /^hms-ux11-v04-[a-zA-Z0-9]+$/u);
const workspace = new StudioWorkspace(root, seed.data);
const runs = [];
const permittedOperations = ["edit", "review", "publish", "rollback-publication", "rollback",
  "preview-import", "apply-import"];

async function run(input) {
  assert.ok(permittedOperations.includes(input.operation), `operation outside rehearsal scope: ${input.operation}`);
  const outcome = await workspace.run(input, 7);
  runs.push({ operation: input.operation, decision: input.decision ?? null,
    workspaceRevision: outcome.workspaceRevision ?? outcome.baseRevision });
  return outcome;
}
const review = (base, targets, decision, details = {}) => run({ operation: "review",
  baseRevision: base.workspaceRevision, reviewer: "مراجع التحقق المحلي", targets, decision, ...details });

try {
  const published0 = await workspace.read("published");
  const baseline = await workspace.read("draft");
  const publishedFingerprint0 = fingerprint(published0);
  const disputed = byId(baseline, "events", "event-yarmuk");
  const mediaEvent = byId(baseline, "events", "event-battle-of-badr");
  const late = byId(baseline, "events", "event-uthman-siege");
  assert.equal(disputed.confidence, "disputed");
  assert.deepEqual(mediaEvent.mediaIds, ["media-badr-modern"]);
  const cited = new Set(baseline.dataset.collections.citations.map(row => row.sourceId));
  const source = baseline.dataset.collections.sources.find(row => cited.has(row.id));
  const upsert = (collection, record) => ({ kind: "upsert", collection, id: record.id,
    expectedRevision: record.revision, record });

  const mixed = await run({ operation: "edit", baseRevision: 0, changes: [
    upsert("events", { ...disputed,
      title: { ...disputed.title, ar: disputed.title.ar + " · صياغة قيد المراجعة" },
      summaryCitationIds: [] }),
    upsert("events", { ...mediaEvent, mediaIds: [] }),
    upsert("events", { ...late, title: { ...late.title, ar: late.title.ar + " · صياغة قيد المراجعة" } }),
    upsert("sources", { ...source, lastCheckedAt: "2019-01-01T00:00:00.000Z" }),
  ] });
  assert.equal(fingerprint(await workspace.read("published")), publishedFingerprint0);

  const disputedTarget = { kind: "upsert", collection: "events", id: disputed.id,
    revision: byId(mixed, "events", disputed.id).revision };
  const submitted = await review(mixed, [disputedTarget], "submit");
  // Required evidence must be supplied before acceptance.
  await assert.rejects(review(submitted, [disputedTarget], "approve", { checklistConfirmed: true }),
    { code: "invalid_review_evidence" });
  const rejected = await review(submitted, [disputedTarget], "reject",
    { notes: "أعد استشهادات الملخص قبل الاعتماد." });
  assert.equal(rejected.reviews.find(row => row.target.id === disputed.id).status, "rejected");
  await assert.rejects(workspace.run({ operation: "publish",
    baseRevision: rejected.workspaceRevision }, 7), { code: "missing_workbench_evidence" });
  assert.equal(fingerprint(await workspace.read("published")), publishedFingerprint0);

  // Correction restores the summary evidence; the rejected target is stale.
  const current = byId(rejected, "events", disputed.id);
  const corrected = await run({ operation: "edit", baseRevision: rejected.workspaceRevision,
    changes: [upsert("events", { ...current, summaryCitationIds: disputed.summaryCitationIds })] });
  await assert.rejects(review(corrected, [disputedTarget], "submit"), { code: "stale_record" });

  // Protected imports: conflicting ID and malformed geometry leave both
  // snapshots unchanged; a safe preview changes no public record and a
  // wrong fingerprint cannot apply it.
  const conflicting = structuredClone(corrected.dataset);
  conflicting.collections.events[0] = { ...conflicting.collections.events[0],
    title: { ...conflicting.collections.events[0].title, ar: "عنوان متعارض" } };
  await assert.rejects(workspace.run({ operation: "preview-import",
    baseRevision: corrected.workspaceRevision, dataset: conflicting }, 7),
    { code: "invalid_import" });
  const malformed = structuredClone(corrected.dataset);
  const place = malformed.collections.locations.find(row => row.geometry);
  malformed.collections.locations.push({ ...place, id: "location-ux11-malformed-probe",
    geometry: { type: "Point", coordinates: [999, 999] } });
  await assert.rejects(workspace.run({ operation: "preview-import",
    baseRevision: corrected.workspaceRevision, dataset: malformed }, 7),
    { code: "invalid_import" });
  const incoming = structuredClone(corrected.dataset);
  incoming.collections.sources.push({ ...incoming.collections.sources[0],
    id: "source-ux11-import-probe", title: { ar: "مصدر فحص الاستيراد" } });
  const preview = await run({ operation: "preview-import",
    baseRevision: corrected.workspaceRevision, dataset: incoming });
  assert.equal(preview.diff.length, 1);
  assert.equal(fingerprint(await workspace.read("published")), publishedFingerprint0);
  await assert.rejects(workspace.run({ operation: "apply-import",
    baseRevision: corrected.workspaceRevision, fingerprint: "0".repeat(64), dataset: incoming }, 7),
    { code: "stale_preview" });

  // Denied release before approval, then approve every exact target.
  let publishBeforeApprovalCode = null;
  try {
    await workspace.run({ operation: "publish", baseRevision: corrected.workspaceRevision }, 7);
  } catch (error) { publishBeforeApprovalCode = error.code ?? null; }
  assert.equal(publishBeforeApprovalCode, "unapproved_publication");
  assert.equal(fingerprint(await workspace.read("published")), publishedFingerprint0);

  const evidence = publicationEvidence(
    datasetContentDiff(published0.dataset, corrected.dataset), published0.dataset, corrected.dataset);
  const targets = evidence.items.map(({ target }) => target);
  assert.ok(targets.length >= 4);
  const resubmitted = await review(corrected, targets, "submit");
  const approved = await review(resubmitted, targets, "approve",
    { checklistConfirmed: true, notes: "الأدلة والعلاقات مكتملة." });

  const published = await run({ operation: "publish", baseRevision: approved.workspaceRevision });
  const readback = await workspace.read("published");
  assert.equal(readback.revision, published.workspaceRevision);
  assert.match(byId(readback, "events", disputed.id).title.ar, /صياغة قيد المراجعة/);
  assert.deepEqual(byId(readback, "events", disputed.id).summaryCitationIds, disputed.summaryCitationIds);
  assert.deepEqual(byId(readback, "events", mediaEvent.id).mediaIds, []);
  assert.equal(byId(readback, "sources", source.id).lastCheckedAt, "2019-01-01T00:00:00.000Z");
  assert.ok(projectHome(readback.dataset).items.find(item => item.id === "badr-view")?.artwork.media,
    "home artwork survives the event media removal");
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
    mixedDraft: { disputed: disputed.id, removedMediaFrom: mediaEvent.id,
      late: late.id, staleSource: source.id },
    approvalWithoutEvidenceRefused: "invalid_review_evidence",
    rejectionReasonRecorded: true, staleTargetBlocked: true,
    conflictingImportRefused: true, malformedGeometryRefused: true,
    safeImportPreviewDiff: preview.diff.map(change => `${change.collection}:${change.id}`),
    wrongFingerprintRefused: "stale_preview",
    publishBeforeApprovalRefused: publishBeforeApprovalCode,
    approvedTargets: targets.map(target => `${target.collection}:${target.id}@${target.revision}`),
    publishedRevision: readback.revision, publishedDiff,
    homeArtworkSurvivedMediaRemoval: true,
    publicationRestoredContentMatches: true,
    draftRestoredContentMatches: true,
    canonicalDataset: true,
  }, null, 2) + "\n");
  console.log("UX-11 V04 sandbox release rehearsal passed.");
} finally {
  await rm(root, { recursive: true, force: true });
}
