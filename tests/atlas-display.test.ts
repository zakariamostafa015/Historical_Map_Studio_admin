import assert from "node:assert/strict";
import { reviewAndPublish } from "./fixtures/review-publication";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import type { AtlasDisplay } from "../src/domain/atlas-display";
import { validateDataset } from "../src/domain/data-validation";
import type { StudioRecord } from "../src/domain/studio-data";
import { mapFeatureRollback } from "../src/services/studio/protocol";
import { legacyV1Dataset } from "./fixtures/legacy-dataset";
import { StudioWorkspace } from "../src/services/studio/workspace";

const at = "2026-11-29T00:00:00.000Z";
const atlasDisplay: AtlasDisplay = {
  title: { ar: "أطلس الاختبار", en: "Test Atlas" },
  initialCamera: { center: [39.5, 23], zoom: 6, bounds: [38.3, 21.1, 40.5, 24.9] },
};
const record: StudioRecord<"settings"> = {
  id: "studio-settings", schemaVersion: 1, editorialStatus: "draft", revision: 1, createdAt: at, updatedAt: at,
  defaultMapId: "natural-earth-ii", language: "ar", calendar: "hijri", timelineMode: "historical-progress", atlasDisplay,
};

test("version 1 atlas camera is optional and rejects inverted bounds or a center outside the opening bounds", () => {
  assert.ok(validateDataset(legacyV1Dataset).ok);
  const dataset = structuredClone(legacyV1Dataset);
  dataset.collections.settings = [structuredClone(record)];
  assert.ok(validateDataset(dataset).ok);
  const camera = dataset.collections.settings[0].atlasDisplay!.initialCamera;
  camera.bounds = [41, 21.1, 40.5, 24.9];
  assert.equal(validateDataset(dataset).ok, false);
  camera.bounds = [38.3, 21.1, 40.5, 24.9];
  camera.center = [42, 25];
  assert.equal(validateDataset(dataset).ok, false);
});

test("atlas display saves privately, publishes, and rolls back without altering the saved draft", async t => {
  const root = await mkdtemp(join(tmpdir(), "studio-atlas-settings-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = new StudioWorkspace(root, legacyV1Dataset);
  await store.run({ operation: "edit", baseRevision: 0, changes: [
    { kind: "upsert", collection: "settings", id: record.id, expectedRevision: null, record },
  ] });
  assert.deepEqual((await store.read("draft")).dataset.collections.settings[0].atlasDisplay, atlasDisplay);
  assert.deepEqual((await store.read("published")).dataset.collections.settings, []);
  const release = await reviewAndPublish(store);
  const published = await store.read("published");
  assert.deepEqual(published.dataset.collections.settings[0].atlasDisplay, atlasDisplay);
  const draft = await store.read("draft");
  assert.equal(mapFeatureRollback(draft.history, published.revision)?.atlas, true);
  await store.run({ operation: "rollback-publication", baseRevision: release.workspaceRevision, publishedRevision: 0 });
  assert.deepEqual((await store.read("published")).dataset.collections.settings, []);
  assert.deepEqual((await store.read("draft")).dataset, draft.dataset);
  await store.run({ operation: "rollback", baseRevision: release.workspaceRevision + 1, draftRevision: 0 });
  assert.deepEqual((await store.read("draft")).dataset.collections.settings, []);
});
