import assert from "node:assert/strict";
import { reviewAndPublish } from "./fixtures/review-publication";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { reapplyDraftChanges, reviewDraftChanges } from "../src/admin/draft-conflicts";
import { newLocation } from "../src/admin/location-draft";
import { defaultLabelStyle, defaultMapStyle, labelDefaults, neutralRaster, type MapStyle } from "../src/domain/appearance";
import { datasetDiff, parseDatasetJson, serializeDataset } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import type { StudioRecord } from "../src/domain/studio-data";
import { StudioDataError } from "../src/services/studio/data-error";
import { legacyV1Dataset } from "./fixtures/legacy-dataset";
import { StudioWorkspace } from "../src/services/studio/workspace";

const metadata = {
  schemaVersion: 1, revision: 1, editorialStatus: "draft",
  createdAt: "2026-11-23T12:00:00Z", updatedAt: "2026-11-23T12:00:00Z",
} as const;
const historical: MapStyle = {
  ...metadata, id: "historical-style", name: { ar: "تضاريس" }, mapId: "natural-earth-ii",
  raster: { ...neutralRaster, saturation: -0.3 }, overlayTint: { color: "#cca96380", opacity: 0.2 }, seaTint: null,
  region: { fill: "#cccccc", border: "#444444", fillOpacity: 0.1, borderOpacity: 0.4, softBorder: true }, layers: [],
};
const reference: MapStyle = { ...historical, id: "reference-style", mapId: "openstreetmap-standard" };
const labels: StudioRecord<"label-styles"> = { ...metadata, ...labelDefaults, id: "simple-labels", name: { ar: "تسميات" } };
const settings: StudioRecord<"settings"> = {
  ...metadata, id: "studio-settings", defaultMapId: historical.mapId, language: "ar", calendar: "hijri",
  timelineMode: "historical-progress", defaultLabelStyleId: labels.id,
  defaultMapStyleId: historical.id, mapStyleIdsByMode: { reference: reference.id },
};

test("appearance defaults resolve independently and retain legacy JSON compatibility", () => {
  assert.equal(defaultMapStyle(legacyV1Dataset, "historical"), undefined);
  assert.equal(defaultLabelStyle(legacyV1Dataset), undefined);
  const dataset = structuredClone(legacyV1Dataset);
  dataset.collections["map-styles"] = [reference, historical];
  dataset.collections["label-styles"] = [labels];
  dataset.collections.settings = [settings];
  assert.equal(defaultMapStyle(dataset, "historical")?.id, historical.id);
  assert.equal(defaultMapStyle(dataset, "reference")?.id, reference.id);
  assert.equal(defaultLabelStyle(dataset)?.id, labels.id);
  const exported = serializeDataset(dataset);
  const roundTrip = parseDatasetJson(exported);
  assert.ok(roundTrip.ok && serializeDataset(roundTrip.data) === exported);

  dataset.collections.settings = [{ ...settings, mapStyleIdsByMode: { historical: reference.id, reference: "missing" } }];
  dataset.collections["label-styles"] = [{ ...labels, minZoom: 9, maxZoom: 6 }];
  dataset.collections["map-styles"] = [
    { ...historical, raster: { ...neutralRaster, brightnessMin: 0.8, brightnessMax: 0.2 } }, reference,
  ];
  const rejected = validateDataset(dataset);
  assert.ok(!rejected.ok);
  assert.deepEqual(rejected.issues.map(issue => issue.code).sort(),
    ["invalid_range", "invalid_range", "missing_reference", "wrong_basemap"]);
});

test("appearance conflict review reapplies edited fields and preserves concurrent defaults", () => {
  const before = structuredClone(legacyV1Dataset);
  before.collections["map-styles"] = [historical, reference];
  before.collections["label-styles"] = [labels];
  const work = structuredClone(before);
  work.collections["map-styles"][0].raster.hueRotate = 45;
  work.collections.settings = [{ ...settings, mapStyleIdsByMode: { historical: historical.id } }];
  const latest = structuredClone(before);
  latest.collections["map-styles"][0].raster.contrast = 0.3;
  latest.collections.settings = [{ ...settings, defaultLabelStyleId: undefined }];
  const review = reviewDraftChanges(datasetDiff(before, work), latest);
  assert.ok(review.every(change => !change.blocked));
  assert.ok(review[0].fields.includes("raster.hueRotate"));
  assert.equal(review[0].overlapping, false);
  const merged = reapplyDraftChanges(latest, review);
  assert.equal(merged.collections["map-styles"][0].raster.hueRotate, 45);
  assert.equal(merged.collections["map-styles"][0].raster.contrast, 0.3);
  assert.deepEqual(merged.collections.settings[0].mapStyleIdsByMode, { historical: historical.id, reference: reference.id });
  assert.equal(merged.collections.settings[0].defaultLabelStyleId, labels.id);
  latest.collections["map-styles"][0].raster.hueRotate = -30;
  assert.equal(reviewDraftChanges(datasetDiff(before, work), latest)[0].overlapping, true);
});

test("appearance publication versions styles and prevents a mixed historical publication", async t => {
  const root = await mkdtemp(join(tmpdir(), "studio-appearance-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const workspace = new StudioWorkspace(root, legacyV1Dataset);
  const initial = await workspace.read("published");
  await workspace.run({ operation: "edit", baseRevision: 0, changes: [
    { kind: "upsert", collection: "map-styles", id: historical.id, expectedRevision: null, record: historical },
    { kind: "upsert", collection: "label-styles", id: labels.id, expectedRevision: null, record: labels },
    { kind: "upsert", collection: "settings", id: settings.id, expectedRevision: null, record: {
      ...settings, mapStyleIdsByMode: { historical: historical.id },
    } },
  ] });
  assert.deepEqual(await workspace.read("published"), { ...initial, workspaceRevision: 1 });
  const release = await reviewAndPublish(workspace, true);
  const published = await workspace.read("published");
  assert.equal(published.revision, release.workspaceRevision);
  assert.equal(defaultMapStyle(published.dataset, "historical")?.id, historical.id);
  assert.deepEqual(datasetDiff(initial.dataset, published.dataset).map(change => change.collection),
    ["map-styles", "label-styles", "settings"]);

  const source = { ...legacyV1Dataset.collections.sources[0], id: "test-only-source" };
  const style = published.dataset.collections["map-styles"][0];
  await workspace.run({ operation: "edit", baseRevision: release.workspaceRevision, changes: [
    { kind: "upsert", collection: "map-styles", id: style.id, expectedRevision: style.revision, record: {
      ...style, raster: { ...style.raster, contrast: 0.5 },
    } },
    { kind: "upsert", collection: "sources", id: source.id, expectedRevision: null, record: source },
  ] });
  await assert.rejects(workspace.run({ operation: "publish", baseRevision: release.workspaceRevision + 1, appearanceOnly: true }), { code: "mixed_publication" });
  assert.deepEqual(await workspace.read("published"), { ...published, workspaceRevision: release.workspaceRevision + 1 });
});

test("saved locations and map styles publish and roll back together with appearance defaults", async t => {
  const root = await mkdtemp(join(tmpdir(), "studio-location-and-styles-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const workspace = new StudioWorkspace(root, legacyV1Dataset);
  const location = { ...newLocation(), ...metadata, id: "location-test", name: { ar: "موقع اختبار" },
    citationIds: [legacyV1Dataset.collections.citations[0].id] };
  await workspace.run({ operation: "edit", baseRevision: 0, changes: [
    { kind: "upsert", collection: "locations", id: location.id, expectedRevision: null, record: location },
    { kind: "upsert", collection: "map-styles", id: historical.id, expectedRevision: null, record: historical },
    { kind: "upsert", collection: "map-styles", id: reference.id, expectedRevision: null, record: reference },
    { kind: "upsert", collection: "label-styles", id: labels.id, expectedRevision: null, record: labels },
    { kind: "upsert", collection: "settings", id: settings.id, expectedRevision: null, record: settings },
  ] });
  const firstRelease = await reviewAndPublish(workspace);
  const published = await workspace.read("published");
  assert.ok(published.dataset.collections.locations.some(record => record.id === location.id));
  assert.equal(defaultMapStyle(published.dataset, "historical")?.id, historical.id);
  assert.equal(defaultMapStyle(published.dataset, "reference")?.id, reference.id);
  assert.equal(defaultLabelStyle(published.dataset)?.id, labels.id);

  const savedSettings = published.dataset.collections.settings[0];
  const settingsWithLocations = { ...savedSettings, locationAppearance: { defaults: { marker: { size: 18 } } },
    mapStyleIdsByMode: { historical: historical.id, reference: reference.id } };
  await workspace.run({ operation: "edit", baseRevision: firstRelease.workspaceRevision, changes: [
    { kind: "upsert", collection: "settings", id: settings.id, expectedRevision: savedSettings.revision,
      record: { ...settingsWithLocations, calendar: "gregorian" } },
  ] });
  await assert.rejects(workspace.run({ operation: "publish", baseRevision: firstRelease.workspaceRevision + 1 }), (error: unknown) =>
    error instanceof StudioDataError && error.code === "mixed_publication" &&
    error.issues?.length === 1 && error.issues[0].collection === "settings");
  const draftSettings = (await workspace.read("draft")).dataset.collections.settings[0];
  await workspace.run({ operation: "edit", baseRevision: firstRelease.workspaceRevision + 1, changes: [
    { kind: "upsert", collection: "settings", id: settings.id, expectedRevision: draftSettings.revision,
      record: settingsWithLocations },
  ] });
  const secondRelease = await reviewAndPublish(workspace);
  assert.deepEqual((await workspace.read("published")).dataset.collections.settings[0].mapStyleIdsByMode,
    settingsWithLocations.mapStyleIdsByMode);
  const savedDraft = (await workspace.read("draft")).dataset;
  await workspace.run({ operation: "rollback-publication", baseRevision: secondRelease.workspaceRevision, publishedRevision: published.revision });
  assert.deepEqual((await workspace.read("published")).dataset.collections.settings[0].mapStyleIdsByMode, settings.mapStyleIdsByMode);
  assert.deepEqual((await workspace.read("draft")).dataset, savedDraft);
});
