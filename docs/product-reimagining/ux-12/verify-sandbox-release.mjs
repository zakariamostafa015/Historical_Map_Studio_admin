import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";

// UX-12 V04: disposable catalog-audit rehearsal seeded from the
// canonical dataset in data/. One claim per period loses its summary
// evidence; approval and release are denied, each correction changes
// only its intended draft record, the corrected claims approve and
// publish with readback, and publication/draft restores are
// independent. Isolated temporary JSON workspace only: no listener, no
// network, no live storage, never the owner's .studio-data.
const require = createRequire(import.meta.url);
const { validateDataset } = require(resolve(".tools/tests/src/domain/data-validation.js"));
const { catalogAudit, periodAudits } = require(resolve(".tools/tests/src/domain/catalog-audit.js"));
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
const periodClaims = [
  ["meccan", "event-first-revelation"], ["medinan", "event-battle-of-badr"],
  ["abu-bakr", "event-saqifa"], ["umar", "event-yarmuk"],
  ["uthman", "event-alexandria-accounts"], ["ali", "event-ali-death"],
];
const byId = (snapshot, collection, id) => snapshot.dataset.collections[collection].find(row => row.id === id);
const fingerprint = snapshot => createHash("sha256").update(serializeDataset(snapshot.dataset)).digest("hex");

const temp = await realpath(tmpdir());
const root = await realpath(await mkdtemp(join(temp, "hms-ux12-v04-")));
assert.equal(dirname(root), temp);
assert.match(basename(root), /^hms-ux12-v04-[a-zA-Z0-9]+$/u);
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
  // Audit of the untouched seed: six periods, explicit gaps, no
  // duplicates, no missing endpoints, private labels surfaced.
  const audit = catalogAudit(baseline.dataset);
  assert.equal(periodAudits(baseline.dataset).length, 6);
  assert.deepEqual(audit.duplicateIds, []);
  assert.deepEqual(audit.missingEndpoints, []);
  assert.deepEqual(audit.eventsWithoutParticipants.map(row => row.id), ["event-yarmuk"]);
  assert.deepEqual(audit.periodsWithoutJourneys, ["abu-bakr", "umar", "uthman", "ali"]);
  assert.ok(audit.privateLabels.length > 0);

  const originals = periodClaims.map(([period, eventId]) => {
    const event = byId(baseline, "events", eventId);
    assert.ok(event.summaryCitationIds.length > 0, eventId);
    return { period, eventId, summaryCitationIds: event.summaryCitationIds };
  });
  const seeded = await run({ operation: "edit", baseRevision: 0, changes: originals.map(row =>
    upsert("events", { ...byId(baseline, "events", row.eventId), summaryCitationIds: [] })) });
  assert.equal(fingerprint(await workspace.read("published")), publishedFingerprint0);
  const seededDiff = datasetContentDiff(published0.dataset, seeded.dataset)
    .map(change => `${change.collection}:${change.id}`).sort();
  assert.deepEqual(seededDiff, originals.map(row => `events:${row.eventId}`).sort());

  // Denied release and approval without evidence (disputed Umar claim).
  let publishBeforeApprovalCode = null;
  try {
    await workspace.run({ operation: "publish", baseRevision: seeded.workspaceRevision }, 7);
  } catch (error) { publishBeforeApprovalCode = error.code ?? null; }
  assert.ok(publishBeforeApprovalCode, "release must be denied before correction/approval");
  const yarmukTarget = { kind: "upsert", collection: "events", id: "event-yarmuk",
    revision: byId(seeded, "events", "event-yarmuk").revision };
  const submitted = await review(seeded, [yarmukTarget], "submit");
  await assert.rejects(review(submitted, [yarmukTarget], "approve", { checklistConfirmed: true }),
    { code: "invalid_review_evidence" });
  const rejected = await review(submitted, [yarmukTarget], "reject",
    { notes: "أعد استشهادات الملخص قبل الاعتماد." });
  assert.equal(rejected.reviews.find(row => row.target.id === "event-yarmuk").status, "rejected");
  assert.equal(fingerprint(await workspace.read("published")), publishedFingerprint0);

  // Correct one claim per period; each step shrinks the draft diff by
  // exactly that record and leaves publication untouched. Dependent
  // Badr media stays attached through its correction.
  let current = rejected;
  for (const row of originals) {
    const event = byId(current, "events", row.eventId);
    current = await run({ operation: "edit", baseRevision: current.workspaceRevision,
      changes: [upsert("events", { ...event, summaryCitationIds: row.summaryCitationIds })] });
    const diff = datasetContentDiff(published0.dataset, current.dataset)
      .map(change => `${change.collection}:${change.id}`);
    assert.ok(!diff.includes(`events:${row.eventId}`), row.period);
    assert.equal(fingerprint(await workspace.read("published")), publishedFingerprint0);
  }
  assert.deepEqual(datasetContentDiff(published0.dataset, current.dataset), []);
  assert.deepEqual(byId(current, "events", "event-battle-of-badr").mediaIds, ["media-badr-modern"]);

  // Positive eligibility: a further cited title correction on the
  // disputed claim approves, publishes and reads back exactly.
  const yarmuk = byId(current, "events", "event-yarmuk");
  const corrected = await run({ operation: "edit", baseRevision: current.workspaceRevision,
    changes: [upsert("events", { ...yarmuk,
      title: { ...yarmuk.title, ar: yarmuk.title.ar + " · صياغة مدققة" } })] });
  const evidence = publicationEvidence(
    datasetContentDiff(published0.dataset, corrected.dataset), published0.dataset, corrected.dataset);
  const targets = evidence.items.map(({ target }) => target);
  assert.ok(targets.some(target => target.id === "event-yarmuk"));
  const resubmitted = await review(corrected, targets, "submit");
  const approved = await review(resubmitted, targets, "approve",
    { checklistConfirmed: true, notes: "الأدلة والعلاقات مكتملة بعد التدقيق." });
  const published = await run({ operation: "publish", baseRevision: approved.workspaceRevision });
  const readback = await workspace.read("published");
  assert.equal(readback.revision, published.workspaceRevision);
  assert.match(byId(readback, "events", "event-yarmuk").title.ar, /صياغة مدققة/);
  assert.deepEqual(byId(readback, "events", "event-yarmuk").summaryCitationIds,
    originals.find(row => row.eventId === "event-yarmuk").summaryCitationIds);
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
    periodClaims: originals.map(row => `${row.period}:${row.eventId}`),
    auditGaps: {
      eventsWithoutParticipants: audit.eventsWithoutParticipants.map(row => row.id),
      periodsWithoutJourneys: audit.periodsWithoutJourneys,
      privateLabels: audit.privateLabels.map(row => `${row.collection}:${row.id}`),
      emptyHijriYears: audit.emptyHijriYears,
      linkedPaths: audit.linkedPaths,
    },
    publishBeforeApprovalRefused: publishBeforeApprovalCode,
    approvalWithoutEvidenceRefused: "invalid_review_evidence",
    rejectionReasonRecorded: true,
    correctionsChangeOnlyIntendedDraft: true,
    dependentMediaRetained: true,
    approvedTargets: targets.map(target => `${target.collection}:${target.id}@${target.revision}`),
    publishedRevision: readback.revision, publishedDiff,
    publicationRestoredContentMatches: true,
    draftRestoredContentMatches: true,
    canonicalDataset: true,
  }, null, 2) + "\n");
  console.log("UX-12 V04 sandbox release rehearsal passed.");
} finally {
  await rm(root, { recursive: true, force: true });
}
