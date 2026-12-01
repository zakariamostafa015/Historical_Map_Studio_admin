import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test, { type TestContext } from "node:test";
import { newLocation, newRecordMetadata } from "../src/admin/location-draft";
import { datasetContentDiff, serializeDataset } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import { resolveLocationAppearance, type HistoricalLocation, type LocationStyleSettings } from "../src/domain/location-appearance";
import type { StudioRecord } from "../src/domain/studio-data";
import { locationFeatures, polygonLabelAnchor } from "../src/map/location-features";
import { StudioDataError } from "../src/services/studio/data-error";
import { locationRollbackTarget } from "../src/services/studio/protocol";
import { mapOnlySeed } from "./fixtures/map-only-seed";
import { reviewAndPublish } from "./fixtures/review-publication";
import { StudioWorkspace } from "../src/services/studio/workspace";

const at = "2026-11-24T12:00:00.000Z";
const styles: LocationStyleSettings = {
  defaults: { marker: { color: "#285445", hovered: { size: 20 } }, label: { minZoom: 5, haloWidth: 3 } },
  byCategory: { city: { marker: { shape: "diamond", hovered: { color: "#21456a" } }, label: { maxZoom: 13 } } },
};
const location: HistoricalLocation = {
  ...newLocation(), ...newRecordMetadata("test-location", at), name: { ar: "مكة المكرمة", en: "Mecca" },
  geometry: { type: "Point", coordinates: [39.826, 21.423] }, uncertaintyRadiusMeters: 120,
  citationIds: [mapOnlySeed.collections.citations[0].id],
  coordinateProvenance: { description: "Disposable coordinate fixture", citationIds: [mapOnlySeed.collections.citations[0].id] },
  accuracy: "approximate", confidence: "approximate", appearance: { marker: { size: 17 }, label: { priority: 25 } },
};
const settings: StudioRecord<"settings"> = {
  ...newRecordMetadata("studio-settings", at), defaultMapId: mapOnlySeed.collections.maps.find(map => map.mode === "historical")!.id,
  language: "ar", calendar: "hijri", timelineMode: "historical-progress", locationAppearance: styles,
};
const basemap = mapOnlySeed.collections.maps.find(map => map.id === "natural-earth-ii")!;

async function publicationWorkspace(t: TestContext) {
  const root = await mkdtemp(join(tmpdir(), "studio-location-publication-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return new StudioWorkspace(root, mapOnlySeed, { now: () => at });
}

function saveBasemap(record: StudioRecord<"maps">, expectedRevision: number) {
  return { kind: "upsert", collection: "maps", id: record.id, expectedRevision, record } as const;
}

const renameBasemap = { ...basemap, label: { ...basemap.label, en: "Temporary test label" } };
const addLocation = { kind: "upsert", collection: "locations", id: location.id, expectedRevision: null, record: location } as const;

test("location styles inherit individual fields and validate inherited zoom ranges", () => {
  const { marker, label } = resolveLocationAppearance(styles, "city", location.appearance);
  assert.equal(marker.color, "#285445");
  assert.equal(marker.shape, "diamond");
  assert.equal(marker.size, 17);
  assert.deepEqual([marker.hovered.size, marker.hovered.color], [20, "#21456a"]);
  assert.deepEqual([label.minZoom, label.maxZoom, label.haloWidth, label.priority], [5, 13, 3, 25]);
  const dataset = structuredClone(mapOnlySeed);
  assert.ok(validateDataset(dataset).ok);
  dataset.collections.settings = [settings];
  dataset.collections.locations = [location];
  assert.ok(validateDataset(dataset).ok);
  dataset.collections.locations = [{ ...location, appearance: { label: { minZoom: 14 } } }];
  const invalidRange = validateDataset(dataset);
  assert.ok(!invalidRange.ok && invalidRange.issues.some(issue => issue.code === "invalid_range" && issue.recordId === location.id));
  dataset.collections.locations = [{ ...location, appearance: { marker: { opacity: 1.01 } } }];
  assert.equal(validateDataset(dataset).ok, false);
});

test("location features retain coordinates, uncertainty, stable IDs and hole-safe anchors at scale", () => {
  const polygon = {
    type: "Polygon", coordinates: [
      [[0, 0], [8, 0], [8, 8], [0, 8], [0, 0]],
      [[1, 1], [1, 7], [7, 7], [7, 1], [1, 1]],
    ],
  } satisfies NonNullable<HistoricalLocation["geometry"]>;
  const [x, y] = polygonLabelAnchor(polygon)!;
  assert.ok(x > 0 && x < 8 && y > 0 && y < 8);
  assert.ok(!(x >= 1 && x <= 7 && y >= 1 && y <= 7));
  const unknown = { ...newLocation(), id: "unknown", name: { ar: "غير معروف" },
    modernReference: { name: { ar: "مرجع" }, centroid: location.geometry as NonNullable<HistoricalLocation["modernReference"]>["centroid"], citationIds: [] } };
  const records = Array.from({ length: 5_000 }, (_, index) => ({ ...location, id: `test-${index}` }));
  const data = locationFeatures([...records, unknown, { ...location, id: "area", geometry: polygon }], styles);
  assert.equal(data.points.features.length, 5_000);
  assert.equal(data.points.features[0].id, "test-0");
  assert.deepEqual(data.points.features[0].geometry, location.geometry);
  assert.equal(data.points.features[0].properties?.meaning, "approximate");
  assert.equal(data.areas.features[0].id, "area");
  assert.equal(data.uncertainty.features.length, 5_000);
  assert.equal(data.labels.length, 5_001);
  assert.equal(locationFeatures([location], styles, false).labels.length, 0);
  assert.equal(locationFeatures([{ ...location, appearance: { marker: { visible: false } } }], styles, false).points.features.length, 0);
});

test("location publication checks evidence scope and rollback leaves the saved draft intact", async t => {
  const store = await publicationWorkspace(t);
  const citation = { ...mapOnlySeed.collections.citations[0], ...newRecordMetadata("test-citation", at) };
  const unrelated = { ...mapOnlySeed.collections.sources[0], ...newRecordMetadata("unrelated-source", at) };
  const evidence = { ...mapOnlySeed.collections.sources[0], ...newRecordMetadata("location-source", at) };
  const draft = await store.run({ operation: "edit", baseRevision: 0, changes: [
    { kind: "upsert", collection: "locations", id: location.id, expectedRevision: null, record: { ...location, citationIds: [citation.id] } },
    { kind: "upsert", collection: "settings", id: settings.id, expectedRevision: null, record: settings },
    { kind: "upsert", collection: "citations", id: citation.id, expectedRevision: null, record: { ...citation, sourceId: evidence.id } },
    { kind: "upsert", collection: "sources", id: evidence.id, expectedRevision: null, record: evidence },
    { kind: "upsert", collection: "sources", id: unrelated.id, expectedRevision: null, record: unrelated },
  ] });
  assert.ok("dataset" in draft);
  assert.equal((await store.read("published")).dataset.collections.locations.length, 0);
  await assert.rejects(store.run({ operation: "publish", baseRevision: 1 }), { code: "mixed_publication" });
  const extra = draft.dataset.collections.sources.find(row => row.id === unrelated.id)!;
  await store.run({ operation: "edit", baseRevision: 1, changes: [
    { kind: "delete", collection: "sources", id: extra.id, expectedRevision: extra.revision },
  ] });
  await assert.rejects(store.run({ operation: "publish", baseRevision: 1 }), { code: "stale_workspace" });
  const release = await reviewAndPublish(store);
  const published = await store.read("published");
  assert.equal(published.dataset.collections.locations[0].id, location.id);
  assert.equal(published.dataset.collections.citations.find(row => row.id === citation.id)?.sourceId, evidence.id);
  const saved = await store.read("draft");
  assert.equal(locationRollbackTarget(saved.history, published.revision), 0);
  await assert.rejects(store.run({ operation: "rollback-publication", baseRevision: 2, publishedRevision: 0 }), { code: "stale_workspace" });
  await store.run({ operation: "rollback-publication", baseRevision: release.workspaceRevision, publishedRevision: 0 });
  assert.equal(serializeDataset((await store.read("published")).dataset), serializeDataset(mapOnlySeed));
  assert.equal(serializeDataset((await store.read("draft")).dataset), serializeDataset(saved.dataset));
  assert.equal((await store.read("draft")).history?.at(-1)?.operation, "rollback-publication");
  await assert.rejects(store.run({ operation: "rollback-publication", baseRevision: release.workspaceRevision + 1, publishedRevision: 0 }), { code: "invalid_rollback" });
});

test("saving and reverting a basemap edit leaves no content to publish and retains the revisions", async t => {
  const store = await publicationWorkspace(t);
  await store.run({ operation: "edit", baseRevision: 0, changes: [saveBasemap(renameBasemap, basemap.revision)] });
  const renamed = (await store.read("draft")).dataset.collections.maps.find(map => map.id === basemap.id)!;
  await assert.rejects(store.run({ operation: "edit", baseRevision: 1,
    changes: [saveBasemap(basemap, basemap.revision)] }), { code: "stale_record" });
  await store.run({ operation: "edit", baseRevision: 1, changes: [saveBasemap(basemap, renamed.revision)] });
  const reverted = await store.read("draft");
  assert.deepEqual(datasetContentDiff(mapOnlySeed, reverted.dataset), []);
  assert.ok(reverted.dataset.collections.maps.find(map => map.id === basemap.id)!.revision > renamed.revision);
  assert.deepEqual(reverted.history?.map(entry => [entry.operation, entry.changedRecords]), [["edit", 1], ["edit", 1]]);
  assert.deepEqual(await store.run({ operation: "publish", baseRevision: 2 }), reverted);
  assert.equal((await store.read("published")).revision, 0);

  await store.run({ operation: "rollback", baseRevision: 2, draftRevision: 1 });
  const restored = await store.read("draft");
  assert.deepEqual(restored.dataset.collections.maps.find(map => map.id === basemap.id)?.label, renameBasemap.label);
  assert.equal(restored.history?.at(-1)?.operation, "rollback");
  assert.equal((await store.read("published")).revision, 0);
});

test("a real basemap edit still blocks location publication", async t => {
  const store = await publicationWorkspace(t);
  await store.run({ operation: "edit", baseRevision: 0, changes: [addLocation, saveBasemap(renameBasemap, basemap.revision)] });
  const draft = await store.read("draft");
  await assert.rejects(store.run({ operation: "publish", baseRevision: 1 }), (error: unknown) =>
    error instanceof StudioDataError && error.code === "mixed_publication" &&
    error.issues?.some(issue => issue.collection === "maps" && issue.recordId === basemap.id) === true);
  assert.deepEqual(await store.read("draft"), draft);
  assert.equal((await store.read("published")).revision, 0);
});

test("location publication and rollback accept metadata-only basemap differences", async t => {
  const store = await publicationWorkspace(t);
  await store.run({ operation: "edit", baseRevision: 0, changes: [saveBasemap(renameBasemap, basemap.revision)] });
  const renamed = (await store.read("draft")).dataset.collections.maps.find(map => map.id === basemap.id)!;
  await store.run({ operation: "edit", baseRevision: 1, changes: [saveBasemap(basemap, renamed.revision), addLocation] });
  const saved = await store.read("draft");
  const savedMap = saved.dataset.collections.maps.find(map => map.id === basemap.id)!;
  assert.ok(savedMap.revision > basemap.revision);
  assert.notEqual(savedMap.updatedAt, basemap.updatedAt);

  const release = await reviewAndPublish(store);
  const published = await store.read("published");
  assert.deepEqual(published.dataset, saved.dataset);
  assert.deepEqual(published.dataset.collections.locations.map(record => record.id), [location.id]);
  const history = (await store.read("draft")).history!;
  assert.deepEqual(history.slice(0, -3), saved.history);
  assert.equal(history.at(-1)?.changedRecords, 1);
  assert.equal(locationRollbackTarget(history, published.revision), 0);

  await store.run({ operation: "rollback-publication", baseRevision: release.workspaceRevision, publishedRevision: 0 });
  const restored = await store.read("published");
  assert.deepEqual(datasetContentDiff(mapOnlySeed, restored.dataset), []);
  assert.ok(restored.dataset.collections.maps.find(map => map.id === basemap.id)!.revision > savedMap.revision);
  assert.deepEqual((await store.read("draft")).dataset, saved.dataset);
});
