import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { datasetDiff, parseDatasetJson, serializeDataset } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import { findLocationDuplicates, locationMergeReferences, newRecordMetadata, readLocationPoint, readLocationPolygon, unknownDate } from "../src/admin/location-draft";
import { acceptModernReference, createLocationForm, materializeLocation, setMapCoordinate } from "../src/admin/location-form";
import { reapplyDraftChanges, reviewDraftChanges } from "../src/admin/draft-conflicts";
import { placeSearch } from "../src/services/places/client";
import { offlineCatalog } from "../src/services/places/offline-catalog";
import { createOfflinePlaceProvider } from "../src/services/places/search";
import { StudioEditingSession } from "../src/services/studio/editing-session";
import { mapOnlySeed } from "./fixtures/map-only-seed";
import { StudioWorkspace } from "../src/services/studio/workspace";

test("offline reference search matches Arabic and English aliases and keeps landmarks independent", async () => {
  assert.equal((await placeSearch.search({ name: "مَكَّة الْمُكَرَّمَة", language: "ar" }))[0]?.id, "geonames-104515");
  assert.equal((await placeSearch.search({ name: "Madinah", language: "en", category: "city" }))[0]?.id, "geonames-109223");
  assert.equal((await placeSearch.search({ name: "Quba", category: "mosque" }))[0]?.id, "wikidata-q276569");
  assert.equal((await placeSearch.search({ name: "Thawr Cave", category: "cave" }))[0]?.id, "wikidata-q6025084");
  assert.deepEqual(await placeSearch.search({ name: "Thawr", category: "city" }), []);
  assert.equal(new Set(offlineCatalog.map(row => row.position.join(","))).size, 5);
  const abort = new AbortController();
  abort.abort();
  await assert.rejects(placeSearch.search({ name: "مكة" }, abort.signal), { name: "AbortError" });

  const catalog = Array.from({ length: 5_000 }, (_, index) => ({ ...offlineCatalog[0], id: `test-${index}`, name: {
    ar: `معلم ${index}`, en: `Landmark ${index}`,
  } }));
  const provider = createOfflinePlaceProvider(catalog);
  const query = { name: "Landmark 10", category: "city", limit: 9 };
  const results = await provider.search(query);
  assert.equal(results.length, 9);
  assert.equal(results[0].id, "test-10");
  assert.deepEqual(results, await provider.search(query));
});

test("location coordinates and polygons retain WGS 84 order and reject malformed input", () => {
  assert.deepEqual(readLocationPoint("٣٩٫٨٢٥٦٣", "۲۱٫۴۲۶۶۴"), [39.82563, 21.42664]);
  for (const pair of [["20", "120"], ["0", "0"], ["", "20"], ["1e5", "20"], ["NaN", "22"]]) {
    assert.equal(readLocationPoint(pair[0], pair[1]), undefined);
  }
  const square = { type: "Polygon", coordinates: [[[39, 21], [40, 21], [40, 22], [39, 22], [39, 21]],
    [[39.2, 21.2], [39.4, 21.2], [39.4, 21.4], [39.2, 21.2]]] };
  assert.deepEqual(readLocationPolygon(JSON.stringify(square)), square);
  assert.equal(readLocationPolygon('{"type":"Polygon","coordinates":[[[39,21],[40,22],[39,22],[40,21],[39,21]]]}'), undefined);
  assert.equal(readLocationPolygon('{"type":"Polygon","coordinates":[[[39,21],[40,21],[40,22],[39,22]]]}'), undefined);
});

test("saving a modern reference and aliases is atomic, revision-checked and exportable", async t => {
  const root = await mkdtemp(join(tmpdir(), "studio-location-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const workspace = new StudioWorkspace(root, mapOnlySeed);
  const initial = await workspace.read("draft");
  const form = acceptModernReference(createLocationForm(initial.dataset), offlineCatalog[0]);
  form.record.name = { ar: "مكة", en: "Mecca" };
  form.aliases = [{ ...newRecordMetadata("test-location-alias"), locationId: form.record.id, name: "مكة المكرمة",
    language: "ar", script: "Arab", validDuring: unknownDate, citationIds: [] }];
  const proposal = materializeLocation(initial.dataset, form);
  assert.equal(proposal.collections.locations[0].geometry, null);
  assert.equal(proposal.collections.locations[0].accuracy, "unknown");
  assert.deepEqual(proposal.collections.locations[0].modernReference?.centroid?.coordinates, offlineCatalog[0].position);
  const updated = setMapCoordinate(form, "modern", [39.8, 21.42]);
  const override = materializeLocation(initial.dataset, updated);
  assert.deepEqual(override.collections.locations[0].modernReference?.citationIds, []);
  assert.equal(override.collections.citations.length, initial.dataset.collections.citations.length);

  const approximate = { ...form, shape: "point" as const, radius: "150", point: { longitude: "39.8", latitude: "21.42" },
    record: { ...form.record, accuracy: "approximate" as const, coordinateProvenance: { description: "تحقق تجريبي", citationIds: [] } } };
  const withPoint = materializeLocation(initial.dataset, approximate);
  const edit = createLocationForm(withPoint, withPoint.collections.locations[0]);
  assert.throws(() => materializeLocation(withPoint, { ...edit, shape: "unknown" }), /نصف القطر/);
  assert.equal(materializeLocation(withPoint, { ...edit, shape: "unknown", radius: "" }).collections.locations[0].geometry, null);

  const session = new StudioEditingSession(initial);
  session.edit(proposal);
  const saved = await session.save(async command => {
    assert.deepEqual(command.changes.map(change => change.collection).sort(), ["citations", "location-names", "locations", "sources"]);
    await assert.rejects(workspace.run({ ...command, changes: command.changes.filter(change => change.collection !== "sources") }));
    assert.equal((await workspace.read("draft")).workspaceRevision, initial.workspaceRevision);
    await workspace.run(command);
    await assert.rejects(workspace.run(command));
    return workspace.read("draft");
  });
  assert.deepEqual((await workspace.read("published")).dataset, mapOnlySeed);
  assert.equal(saved.dataset.collections.locations[0].modernReference?.citationIds.length, 1);
  assert.ok(validateDataset(saved.dataset).ok);
  const json = serializeDataset(saved.dataset);
  const parsed = parseDatasetJson(json);
  assert.ok(parsed.ok && serializeDataset(parsed.data) === json);
});

test("duplicate previews keep references and respect concurrent alias edits", () => {
  const first = createLocationForm(mapOnlySeed);
  first.record.name = { ar: "مكة" };
  first.aliases = [{ ...newRecordMetadata("test-alias"), locationId: first.record.id, name: "مكة المكرمة", language: "ar",
    script: "Arab", validDuring: unknownDate, citationIds: [] }];
  const base = materializeLocation(mapOnlySeed, first);
  const second = createLocationForm(base);
  second.record.name = { ar: "مَكّة المكرمة" };
  assert.deepEqual(findLocationDuplicates(base, second.record, []).map(match => match.record.id), [first.record.id]);
  assert.deepEqual(locationMergeReferences(base, first.record.id, second.record.id), [{ collection: "location-names", id: "test-alias" }]);
  assert.equal(base.collections["location-names"].length, 1);
  const next = materializeLocation(base, { ...first, aliases: [] });
  const diff = datasetDiff(base, next);
  assert.deepEqual(reapplyDraftChanges(base, reviewDraftChanges(diff, base)), next);
  const latest = structuredClone(base);
  latest.collections["location-names"][0].name = "اسم مراجع";
  assert.equal(reviewDraftChanges(diff, latest)[0].blocked, true);
});
