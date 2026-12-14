import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { recordDependencies } from "../src/domain/dataset-maintenance";
import { datasetContentDiff, parseDatasetJson, previewImport, serializeDataset, upgradeSnapshot } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import { historyLinks, placeHistory, relatedEventClaims } from "../src/domain/history-links";
import { snapshotCollections, type StudioRecord } from "../src/domain/studio-data";
import { evidenceUses, workbenchEvidenceIssues } from "../src/domain/workbench";
import { StudioWorkspace } from "../src/services/studio/workspace";
import { makeValleyRoutes, valleyRouteIds } from "./fixtures/route-scenarios";

const fixture = makeValleyRoutes();
const first = fixture.collections.events.find(event => event.id === "qa-valley-founding-record")!;
const second = fixture.collections.events.find(event => event.id !== first.id)!;
const citationId = fixture.collections.citations[0].id;
const relation: StudioRecord<"event-relations"> = {
  id: "fixture-link", schemaVersion: 1, revision: 1, createdAt: first.createdAt, updatedAt: first.updatedAt,
  editorialStatus: "draft", fromEventId: first.id, toEventId: second.id, citationIds: [citationId], originalText: "لفظ المصدر التجريبي",
};

test("v5 links require explicit upgrade, retain direction and resolve dependencies from both endpoints", () => {
  for (const version of [1, 2, 3, 4] as const) {
    const before = version === 1 ? fixture : upgradeSnapshot(fixture, version);
    const old = JSON.parse(serializeDataset(before));
    assert.deepEqual(Object.keys(old.collections).sort(), snapshotCollections(version).sort());
    assert.ok(parseDatasetJson(serializeDataset(before)).ok);
    const preview = previewImport(before, upgradeSnapshot(fixture, 5));
    assert.ok(preview.ok && preview.data.schemaVersion === 5 && preview.diff.length === 0);
  }
  const dataset = upgradeSnapshot(fixture, 5);
  dataset.collections["event-relations"] = [relation, { ...relation, id: "fixture-reverse", fromEventId: second.id, toEventId: first.id }];
  const serialized = serializeDataset(dataset);
  const imported = previewImport(dataset, fixture);
  assert.ok(imported.ok && imported.diff.length === 0);
  assert.equal(serializeDataset(imported.data), serialized);
  for (const id of [first.id, second.id]) {
    assert.deepEqual(recordDependencies(dataset, "events", id).filter(use => use.collection === "event-relations").map(use => use.id),
      ["fixture-link", "fixture-reverse"]);
    assert.deepEqual(relatedEventClaims(historyLinks(dataset.collections), id), dataset.collections["event-relations"]);
  }
  assert.deepEqual(evidenceUses(dataset, "citations", new Set([citationId])).get(citationId)?.filter(use => use.collection === "event-relations")
    .map(use => use.id), ["fixture-link", "fixture-reverse"]);
  assert.ok(!validateDataset({ ...dataset, schemaVersion: 4 }).ok);
  delete dataset.collections["event-relations"];
  assert.ok(!validateDataset(dataset).ok);
});

test("event relation validation distinguishes self, missing and duplicate endpoints from absent claim evidence", () => {
  const dataset = upgradeSnapshot(fixture, 5);
  dataset.collections["event-relations"] = [relation,
    { ...relation, id: "duplicate" }, { ...relation, id: "orphan", toEventId: "missing-event" },
    { ...relation, id: "self", toEventId: relation.fromEventId }];
  const result = validateDataset(dataset);
  assert.ok(!result.ok);
  assert.deepEqual(result.issues.filter(issue => issue.collection === "event-relations").map(issue => issue.code),
    ["duplicate_relationship", "missing_reference", "self_event_relation"]);
  dataset.collections["event-relations"] = [{ ...relation, citationIds: [] }];
  assert.ok(validateDataset(dataset).ok);
  assert.deepEqual(workbenchEvidenceIssues(datasetContentDiff(fixture, dataset)).map(issue => [issue.recordId, issue.path]),
    [[relation.id, ["citationIds"]]]);
});

test("place history derives region periods only from explicit event links, with independent stays", () => {
  const dataset = structuredClone(fixture);
  const place = dataset.collections.locations.find(row => row.id === valleyRouteIds.unlocated)!;
  const event = dataset.collections.events.find(row => row.id === first.id)!;
  const region = dataset.collections.regions[0];
  event.regionIds = [region.id];
  const template = dataset.collections["event-locations"][0];
  dataset.collections["event-locations"].push({ ...template, id: "first-role", eventId: first.id, locationId: place.id },
    { ...template, id: "second-role", eventId: first.id, locationId: place.id, role: "reported-site" });
  const links = historyLinks(dataset.collections);
  const history = placeHistory(links, place.id, event.id);
  assert.ok(!place.geometry);
  assert.equal(history.events.find(row => row.event.id === event.id)?.roles.length, 2);
  assert.deepEqual(history.periods, [{ region, events: [event] }]);
  assert.deepEqual(placeHistory(links, place.id, "missing-event").periods, []);
  assert.deepEqual(history.stays.map(({ stay }) => stay), dataset.collections["person-locations"].filter(row => row.locationId === place.id));
});

test("retiring a published event link requires its own reviewed deletion", async context => {
  const root = await mkdtemp(join(tmpdir(), "studio-int06-retirement-"));
  context.after(() => rm(root, { recursive: true, force: true }));
  const seed = upgradeSnapshot(fixture, 5);
  seed.collections["event-relations"] = [{ ...relation, editorialStatus: "published" }];
  const workspace = new StudioWorkspace(root, seed);
  const base = async () => (await workspace.read("draft")).workspaceRevision;
  const target = { collection: "event-relations", id: relation.id, revision: relation.revision, kind: "delete" } as const;
  await workspace.run({ operation: "edit", baseRevision: await base(), changes: [
    { ...target, expectedRevision: relation.revision },
  ] });
  await assert.rejects(workspace.run({ operation: "publish", baseRevision: await base() }), { code: "unapproved_publication" });
  assert.deepEqual((await workspace.read("published")).dataset.collections["event-relations"], seed.collections["event-relations"]);
  await workspace.run({ operation: "review", baseRevision: await base(), targets: [target], decision: "submit", reviewer: "Fixture reviewer" });
  await workspace.run({ operation: "review", baseRevision: await base(), targets: [target], decision: "approve", reviewer: "Fixture reviewer",
    checklistConfirmed: true });
  await workspace.run({ operation: "publish", baseRevision: await base() });
  const published = (await workspace.read("published")).dataset;
  assert.deepEqual(published.collections["event-relations"], []);
  assert.deepEqual(published.collections.events, seed.collections.events);
});
