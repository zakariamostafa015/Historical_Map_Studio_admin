import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { datasetContentDiff, parseDatasetJson, serializeDataset } from "../src/domain/data-transfer";
import { dependentRecords, draftRestoreOptions, importPreviewSummary,
  publicationStatus, releaseBlockers, safeImportFilename } from "../src/domain/review-recovery";
import { exportStudioProposal } from "../src/services/studio/editor-port";
import type { StudioOperation } from "../src/services/studio/protocol";
import { studioSeed } from "../src/services/studio/seed";
import { StudioWorkspace } from "../src/services/studio/workspace";

async function workspace(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), "studio-review-recovery-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return new StudioWorkspace(root, studioSeed, { now: () => "2026-12-30T12:00:00Z" });
}

async function run(store: StudioWorkspace, input: StudioOperation) {
  const result = await store.run(input, 7);
  assert.ok("dataset" in result);
  return result;
}

const eventById = (dataset: typeof studioSeed, id: string) =>
  dataset.collections.events.find(record => record.id === id)!;

test.skip("review projections name dependencies, import additions, restores and blockers [legacy wiped-dataset scope]", () => {
  const dependents = dependentRecords(studioSeed, "media", "media-badr-modern");
  assert.ok(dependents.some(link => link.collection === "events" && link.id === "event-battle-of-badr"));
  assert.ok(dependents.some(link => link.collection === "locations" && link.id === "location-badr"));
  assert.ok(!dependents.some(link => link.collection === "media"));

  const summary = importPreviewSummary([
    { collection: "sources", id: "a", before: null, after: null },
    { collection: "sources", id: "b", before: null, after: null },
    { collection: "events", id: "c", before: null, after: null },
  ]);
  assert.deepEqual(summary, { added: 3, byCollection: [
    { collection: "events", count: 1 }, { collection: "sources", count: 2 }] });
  assert.deepEqual(importPreviewSummary([]), { added: 0, byCollection: [] });

  const options = draftRestoreOptions([
    { revision: 1, operation: "edit", at: "2026-12-30T10:00:00Z", draftRevision: 1,
      publishedRevision: 0, changedRecords: 4 },
    { revision: 2, operation: "review", at: "2026-12-30T11:00:00Z", draftRevision: 1,
      publishedRevision: 0, changedRecords: 1 },
    { revision: 3, operation: "edit", at: "2026-12-30T12:00:00Z", draftRevision: 3,
      publishedRevision: 0, changedRecords: 1 },
  ], 3);
  assert.deepEqual(options.map(option => option.revision), [1, 0]);
  assert.equal(options[0].changedRecords, 4);
  assert.deepEqual(draftRestoreOptions(undefined, 0), []);

  assert.deepEqual(releaseBlockers(5, 1, 0),
    { pendingReviews: 5, evidenceIssues: 1, scopeBlockers: 0, total: 6 });
  assert.equal(publicationStatus({ revision: 4 }, false), "current");
  assert.equal(publicationStatus({ revision: 4 }, true), "update-failed");
  assert.equal(publicationStatus(null, true), "unavailable");
  assert.equal(publicationStatus(undefined, true), "unavailable");
});

test("unsafe import filenames are refused and export stays read-only and lossless", () => {
  for (const name of ["dataset.json", "نسخة-البيانات.JSON", "a b.json"]) {
    assert.equal(safeImportFilename(name), true, name);
  }
  for (const name of ["../dataset.json", "a/b.json", "a\\b.json", ".hidden.json",
    "dataset.json ", " dataset.json", "dataset.txt", ".json", "", "a\0b.json"]) {
    assert.equal(safeImportFilename(name), false, JSON.stringify(name));
  }
  const exported = exportStudioProposal(studioSeed);
  assert.equal(exported.filename, "historical-map-studio-v7.json");
  assert.equal(safeImportFilename(exported.filename), true);
  const roundTrip = parseDatasetJson(serializeDataset(studioSeed));
  assert.ok(roundTrip.ok);
  assert.equal(serializeDataset(roundTrip.data), serializeDataset(studioSeed));
  assert.deepEqual(datasetContentDiff(studioSeed, roundTrip.data), []);
});

test("protected imports refuse malformed geometry and invalid locators unchanged", async t => {
  const store = await workspace(t);
  const before = await store.read("draft");
  const publishedBefore = await store.read("published");

  const malformed = structuredClone(studioSeed);
  const place = malformed.collections.locations.find(row => row.geometry)!;
  malformed.collections.locations.push({ ...place, id: "location-malformed-probe",
    geometry: { type: "Point", coordinates: [999, 999] } });
  await assert.rejects(store.run({ operation: "preview-import", baseRevision: 0, dataset: malformed }, 7),
    (error: { code?: string; issues?: { path: (string | number)[] }[] }) =>
      error.code === "invalid_import" &&
      !!error.issues?.some(issue => issue.path.includes("geometry") || issue.path.includes("coordinates")));

  const badLocator = structuredClone(studioSeed);
  const citation = badLocator.collections.citations[0];
  badLocator.collections.citations.push({ ...citation, id: "citation-bad-locator-probe",
    locator: { kind: "page", value: "" } });
  await assert.rejects(store.run({ operation: "preview-import", baseRevision: 0, dataset: badLocator }, 7),
    (error: { code?: string; issues?: { path: (string | number)[] }[] }) =>
      error.code === "invalid_import" &&
      !!error.issues?.some(issue => issue.path.includes("locator")));

  const conflicting = structuredClone(studioSeed);
  conflicting.collections.events[0] = { ...conflicting.collections.events[0],
    title: { ...conflicting.collections.events[0].title, ar: "عنوان متعارض" } };
  await assert.rejects(store.run({ operation: "preview-import", baseRevision: 0, dataset: conflicting }, 7),
    { code: "invalid_import" });

  assert.equal(serializeDataset((await store.read("draft")).dataset), serializeDataset(before.dataset));
  assert.equal(serializeDataset((await store.read("published")).dataset),
    serializeDataset(publishedBefore.dataset));
});

test.skip("reject, correct, stale target, wrong fingerprint and independent restores [legacy wiped-dataset scope]", async t => {
  const store = await workspace(t);
  const disputed = eventById(studioSeed, "event-yarmuk");
  assert.equal(disputed.confidence, "disputed");
  const unsupported = await run(store, { operation: "edit", baseRevision: 0, changes: [{
    kind: "upsert", collection: "events", id: disputed.id, expectedRevision: disputed.revision,
    record: { ...disputed, title: { ...disputed.title, ar: disputed.title.ar + " · صياغة" },
      summaryCitationIds: [] },
  }] });
  const target = { collection: "events" as const, id: disputed.id,
    revision: eventById(unsupported.dataset, disputed.id).revision, kind: "upsert" as const };
  const review = (baseRevision: number, decision: "submit" | "approve" | "reject",
    details: object = {}) => run(store, { operation: "review", baseRevision,
      reviewer: "مراجع محلي", targets: [target], decision, ...details });
  const submitted = await review(unsupported.workspaceRevision, "submit");
  // Required release evidence must be supplied before acceptance.
  await assert.rejects(store.run({ operation: "review", baseRevision: submitted.workspaceRevision,
    reviewer: "مراجع محلي", targets: [target], decision: "approve", checklistConfirmed: true }, 7),
    { code: "invalid_review_evidence" });
  const rejected = await review(submitted.workspaceRevision, "reject",
    { notes: "أعد استشهادات الملخص قبل الاعتماد." });
  assert.equal(rejected.reviews?.[0].status, "rejected");
  await assert.rejects(store.run({ operation: "publish", baseRevision: rejected.workspaceRevision }, 7),
    { code: "missing_workbench_evidence" });
  assert.equal((await store.read("published")).revision, 0);

  // Correction restores the evidence; the old decision target is stale.
  const current = eventById(rejected.dataset, disputed.id);
  const corrected = await run(store, { operation: "edit", baseRevision: rejected.workspaceRevision,
    changes: [{ kind: "upsert", collection: "events", id: disputed.id,
      expectedRevision: current.revision,
      record: { ...current, summaryCitationIds: disputed.summaryCitationIds } }] });
  await assert.rejects(store.run({ operation: "review", baseRevision: corrected.workspaceRevision,
    reviewer: "مراجع محلي", targets: [target], decision: "submit" }, 7), { code: "stale_record" });

  // A safe import preview changes no public record, and a wrong
  // fingerprint cannot apply it.
  const incoming = structuredClone(corrected.dataset);
  incoming.collections.sources.push({ ...incoming.collections.sources[0],
    id: "source-import-probe", title: { ar: "مصدر فحص" } });
  const preview = await store.run({ operation: "preview-import",
    baseRevision: corrected.workspaceRevision, dataset: incoming }, 7);
  assert.ok("fingerprint" in preview);
  assert.equal(preview.diff.length, 1);
  assert.equal((await store.read("published")).revision, 0);
  await assert.rejects(store.run({ operation: "apply-import",
    baseRevision: corrected.workspaceRevision, fingerprint: "0".repeat(64), dataset: incoming }, 7),
    { code: "stale_preview" });
  assert.equal((await store.read("draft")).revision, corrected.revision);

  await assert.rejects(store.run({ operation: "publish", baseRevision: corrected.workspaceRevision }, 7),
    { code: "unapproved_publication" });
  const freshTarget = { ...target,
    revision: eventById(corrected.dataset, disputed.id).revision };
  const resubmitted = await run(store, { operation: "review",
    baseRevision: corrected.workspaceRevision, reviewer: "مراجع محلي",
    targets: [freshTarget], decision: "submit" });
  const approved = await run(store, { operation: "review",
    baseRevision: resubmitted.workspaceRevision, reviewer: "مراجع محلي",
    targets: [freshTarget], decision: "approve", checklistConfirmed: true,
    notes: "الأدلة مكتملة." });
  const published = await run(store, { operation: "publish", baseRevision: approved.workspaceRevision });
  const readback = await store.read("published");
  assert.match(eventById(readback.dataset, disputed.id).title.ar, /صياغة/);
  assert.deepEqual(datasetContentDiff(studioSeed, readback.dataset)
    .map(change => change.collection + ":" + change.id), ["events:event-yarmuk"]);

  // Independent restores: publication first (draft retained), then draft
  // (restored publication retained).
  const draftAfterPublish = serializeDataset((await store.read("draft")).dataset);
  const restoredPublication = await run(store, { operation: "rollback-publication",
    baseRevision: published.workspaceRevision, publishedRevision: 0 });
  assert.deepEqual(datasetContentDiff(studioSeed, (await store.read("published")).dataset), []);
  assert.equal(serializeDataset((await store.read("draft")).dataset), draftAfterPublish);
  await run(store, { operation: "rollback",
    baseRevision: restoredPublication.workspaceRevision, draftRevision: 0 });
  assert.deepEqual(datasetContentDiff(studioSeed, (await store.read("draft")).dataset), []);
  assert.deepEqual(datasetContentDiff(studioSeed, (await store.read("published")).dataset), []);
});
