import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { datasetCompleteness, previewLocationMerge, previewRouteVisibility } from "../src/domain/dataset-maintenance";
import { datasetContentDiff, serializeDataset } from "../src/domain/data-transfer";
import { publicationEvidence } from "../src/domain/editorial";
import { createStudioHttp } from "../src/services/studio/http";
import type { StudioOperation } from "../src/services/studio/protocol";
import { studioSeed } from "../src/services/studio/seed";
import { legacyV1Dataset } from "./fixtures/legacy-dataset";
import { StudioWorkspace } from "../src/services/studio/workspace";

async function workspace(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), "studio-editorial-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return new StudioWorkspace(root, legacyV1Dataset, { now: () => "2026-11-30T12:00:00Z" });
}

async function run(store: StudioWorkspace, input: StudioOperation) {
  const result = await store.run(input);
  assert.ok("dataset" in result);
  return result;
}

const reviewer = "مراجع محلي";

test("publication uses private approvals for the exact saved revision and rejects invalid transitions", async t => {
  const store = await workspace(t);
  const map = studioSeed.collections.maps[0];
  const input = { operation: "edit" as const, baseRevision: 0, changes: [{ kind: "upsert" as const,
    collection: "maps" as const, id: map.id, expectedRevision: map.revision, record: { ...map, label: { ar: "مراجعة أولى" } } }] };
  const saved = await run(store, input);
  const target = { collection: "maps" as const, id: map.id, revision: saved.dataset.collections.maps[0].revision, kind: "upsert" as const };
  const command = { operation: "review" as const, reviewer, targets: [target] };

  await assert.rejects(store.run({ operation: "publish", baseRevision: saved.workspaceRevision }), { code: "unapproved_publication" });
  await assert.rejects(store.run({ ...command, baseRevision: saved.workspaceRevision, decision: "approve", checklistConfirmed: true }),
    { code: "invalid_review_transition" });
  const submitted = await run(store, { ...command, baseRevision: saved.workspaceRevision, decision: "submit" });
  assert.equal(submitted.revision, saved.revision);
  await assert.rejects(store.run({ ...command, baseRevision: submitted.workspaceRevision, decision: "reject" }), { code: "incomplete_review" });
  const rejected = await run(store, { ...command, baseRevision: submitted.workspaceRevision, decision: "reject", notes: "تحقق من الاسم" });
  assert.equal(rejected.reviews?.[0].notes, "تحقق من الاسم");
  await assert.rejects(store.run({ operation: "publish", baseRevision: rejected.workspaceRevision }), { code: "unapproved_publication" });
  const reviewable = await run(store, { ...command, baseRevision: rejected.workspaceRevision, decision: "submit" });
  const concurrent = await Promise.allSettled([
    run(store, { ...command, baseRevision: reviewable.workspaceRevision, decision: "approve", checklistConfirmed: true }),
    run(store, { ...command, baseRevision: reviewable.workspaceRevision, decision: "reject", notes: "قديم" }),
  ]);
  assert.equal(concurrent[1].status, "rejected");
  if (concurrent[1].status === "rejected") assert.equal(concurrent[1].reason.code, "stale_workspace");
  assert.equal(concurrent[0].status, "fulfilled");
  if (concurrent[0].status !== "fulfilled") throw new Error("Review failed");
  const approved = concurrent[0].value;
  const edited = await run(store, { ...input, baseRevision: approved.workspaceRevision, changes: [{ ...input.changes[0],
    expectedRevision: target.revision, record: { ...map, label: { ar: "مراجعة أحدث" } } }] });
  assert.deepEqual(edited.reviews, []);
  await assert.rejects(store.run({ ...command, baseRevision: edited.workspaceRevision, decision: "submit" }), { code: "stale_record" });
  await assert.rejects(store.run({ operation: "publish", baseRevision: edited.workspaceRevision }), { code: "unapproved_publication" });
  assert.equal((await store.read("published")).dataset.collections.maps[0].label.ar, map.label.ar);
  assert.equal((await store.read("published")).reviews, undefined);
  const production = createStudioHttp(studioSeed);
  const url = "http://127.0.0.1:3000/api/studio-data";
  assert.equal((await production.write(new Request(url, { method: "POST", body: JSON.stringify({ ...command, decision: "submit" }) }))).status, 403);
});

test.skip("a deletion needs review, restoring resets it, and publication rollback restores the record [legacy wiped-dataset scope]", async t => {
  const store = await workspace(t);
  const row = studioSeed.collections["person-locations"][0];
  const target = { collection: "person-locations" as const, id: row.id, revision: row.revision, kind: "delete" as const };
  const change = { collection: target.collection, id: row.id, kind: target.kind, expectedRevision: row.revision };
  const deleted = await run(store, { operation: "edit", baseRevision: 0, changes: [change] });
  const command = { operation: "review" as const, reviewer, targets: [target] };
  const submitted = await run(store, { ...command, baseRevision: deleted.workspaceRevision, decision: "submit" });
  const approved = await run(store, { ...command, baseRevision: submitted.workspaceRevision, decision: "approve", checklistConfirmed: true });
  const restored = await run(store, { operation: "rollback", baseRevision: approved.workspaceRevision, draftRevision: 0 });
  assert.deepEqual(restored.reviews, []);
  const restoredRow = restored.dataset.collections["person-locations"].find(candidate => candidate.id === row.id)!;
  const deletedAgain = await run(store, { operation: "edit", baseRevision: restored.workspaceRevision,
    changes: [{ ...change, expectedRevision: restoredRow.revision }] });
  await assert.rejects(store.run({ operation: "publish", baseRevision: deletedAgain.workspaceRevision }), { code: "unapproved_publication" });
  const resubmitted = await run(store, { ...command, baseRevision: deletedAgain.workspaceRevision, decision: "submit" });
  const reapproved = await run(store, { ...command, baseRevision: resubmitted.workspaceRevision, decision: "approve", checklistConfirmed: true });
  const release = await run(store, { operation: "publish", baseRevision: reapproved.workspaceRevision });
  assert.equal((await store.read("published")).dataset.collections["person-locations"].some(candidate => candidate.id === row.id), false);
  await run(store, { operation: "rollback-publication", baseRevision: release.workspaceRevision, publishedRevision: 0 });
  assert.ok((await store.read("published")).dataset.collections["person-locations"].some(candidate => candidate.id === row.id));
  assert.deepEqual((await store.read("draft")).dataset, release.dataset);
});

test.skip("GIS evidence, location merges and route visibility preserve cited historical facts [legacy wiped-dataset scope]", () => {
  const dataset = structuredClone(studioSeed);
  const place = dataset.collections.locations.find(record => record.id === "location-badr")!;
  const eventLink = dataset.collections["event-locations"].find(row => row.locationId === place.id)!;
  const copy = { ...place, id: "location-badr-copy" };
  eventLink.locationId = copy.id;
  dataset.collections.locations.push(copy);
  const merged = previewLocationMerge(dataset, place.id, copy.id);
  assert.ok(merged?.ok);
  assert.deepEqual(merged.dataset.collections.events, dataset.collections.events);
  assert.equal(merged.dataset.collections["event-locations"].find(row => row.id === eventLink.id)?.locationId, place.id);
  assert.ok(dataset.collections.locations.some(row => row.id === copy.id));
  assert.equal(previewLocationMerge(dataset, place.id, place.id), undefined);
  dataset.collections["event-locations"].push({ ...eventLink, id: "distinct-interpretation", locationId: place.id, confidence: "disputed" });
  const conflict = previewLocationMerge(dataset, place.id, copy.id);
  assert.ok(conflict && !conflict.ok && conflict.issues.some(issue => issue.code === "duplicate_relationship"));

  const waypointSeed = serializeDataset(studioSeed);
  const route = studioSeed.collections.routes[0];
  const visibility = previewRouteVisibility(studioSeed, new Set([route.id]), !route.visible);
  assert.deepEqual(visibility.changes.map(({ collection, id }) => [collection, id]), [["routes", route.id]]);
  assert.equal(serializeDataset(studioSeed), waypointSeed);
  const changed = structuredClone(studioSeed);
  const updatedPlace = changed.collections.locations.find(row => row.id === place.id)!;
  updatedPlace.coordinateProvenance = null;
  const evidence = publicationEvidence(datasetContentDiff(studioSeed, changed), studioSeed, changed);
  assert.ok(evidence.locations.some(issue => issue.recordId === place.id && issue.path[0] === "coordinateProvenance"));
  assert.deepEqual(changed.collections.events, studioSeed.collections.events);
});

test.skip("completeness derives sourced gaps from the canonical dataset [legacy wiped-dataset scope]", () => {
  const sample = structuredClone(studioSeed);
  assert.equal(sample.collections.routes.length, 4);
  assert.equal(sample.collections.events.length, 59);
  // The six pre-enrichment associations keep their order; the 2027-01-01
  // enrichment appended 22 more attested-presence rows.
  assert.deepEqual(sample.collections["person-locations"].slice(0, 6).map(row => [row.id, row.date.kind]), [
    ["association-abu-bakr-medina", "unknown"], ["association-prophet-medina", "point"],
    ["asma-mecca", "point"], ["uthman-abyssinia", "range"], ["ali-kufa", "point"], ["umar-jerusalem", "range"],
  ]);
  assert.equal(sample.collections["person-locations"].length, 28);
  const time = Date.parse("2026-11-30T12:00:00Z");
  // 40 characters, 4 of whom have journeys.
  assert.equal(datasetCompleteness(sample, time).noRoutes.length, 36);
  const route = sample.collections.routes[0];
  const event = sample.collections.events.find(row => row.id === "event-hijrah-to-medina")!;
  assert.equal(route.date.kind, "point");
  assert.equal(event.date.kind, "point");
  if (route.date.kind === "point" && event.date.kind === "point") {
    route.date.date = { precision: "month", year: 1, month: 3 };
    event.date.date = { precision: "month", year: 1, month: 4 };
  }
  const location = sample.collections.locations.find(row => row.id === "location-badr")!;
  location.geometry = null;
  const gaps = datasetCompleteness(sample, time);
  assert.ok(gaps.conflicts.some(gap => gap.id === event.id));
  assert.ok(gaps.unmapped.some(gap => gap.id === location.id));
  assert.ok(gaps.noMappedPlace.some(gap => gap.id === "event-battle-of-badr"));
  assert.ok(gaps.stale.length > 0);
});
