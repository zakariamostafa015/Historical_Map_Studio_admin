import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkDataFiles, checkDataSchema, generateDataSchema } from "../scripts/validate-data";
import type { HistoricalDate } from "../src/domain/data-values";
import { datasetContentDiff, datasetDiff, parseDatasetJson, previewImport, serializeDataset } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import { snapshotCollections, v1CollectionNames, type StudioDataset } from "../src/domain/studio-data";
import { basemaps, cameraBounds, terrainDetailZoom } from "../src/map/map-config";
import { studioSeed } from "../src/services/studio/seed";
import { mapOnlySeed } from "./fixtures/map-only-seed";

const at = "2026-11-23T11:39:13Z";
const date: HistoricalDate = { kind: "unknown", calendar: null, originalText: null, certainty: "unknown" };
const name = { ar: "بيانات اختبار", en: "Synthetic test record" };
const metadata = (id: string) => ({ id, schemaVersion: 1 as const, createdAt: at, updatedAt: at, revision: 1 });
const editorial = { editorialStatus: "draft" as const, citationIds: [] };
const uncertain = { ...editorial, confidence: "unknown" as const };

test("content diffs ignore record revisions and storage timestamps while keeping meaningful dates", () => {
  const draft = structuredClone(studioSeed);
  const map = draft.collections.maps.find(record => record.id === "natural-earth-ii")!;
  map.revision = 6;
  map.createdAt = "2026-11-22T11:39:13Z";
  map.updatedAt = "2026-11-24T15:46:43.146Z";
  assert.deepEqual(datasetContentDiff(studioSeed, draft), []);
  assert.deepEqual(datasetDiff(studioSeed, draft).map(change => change.id), [map.id]);

  const source = draft.collections.sources[0];
  source.lastCheckedAt = map.updatedAt;
  assert.deepEqual(datasetContentDiff(studioSeed, draft).map(({ collection, id }) => [collection, id]),
    [["sources", source.id]]);

  map.label.en = "Revised historical map";
  const [change] = datasetContentDiff(studioSeed, draft);
  assert.equal(change.id, map.id);
  assert.equal(change.before?.revision, 1);
  assert.equal(change.after?.revision, 6);
});

function historicalFixture(): StudioDataset {
  const dataset = structuredClone(mapOnlySeed);
  const { collections } = dataset;
  collections.locations.push(
    { ...metadata("test-start"), ...uncertain, name, featureType: "landmark",
      geometry: { type: "Point", coordinates: [40, 22] }, coordinateProvenance: { description: "Synthetic", citationIds: [] },
      accuracy: "approximate", modernReference: null, uncertaintyRadiusMeters: 100, uncertaintyArea: null },
    { ...metadata("test-end"), ...uncertain, name, featureType: "landmark", geometry: null, coordinateProvenance: null,
      accuracy: "unknown", modernReference: { name, centroid: { type: "Point", coordinates: [39, 22] }, citationIds: [] },
      uncertaintyRadiusMeters: null, uncertaintyArea: null },
  );
  collections.regions.push({ ...metadata("test-area"), ...uncertain, name, validDuring: date, alternateNames: [],
    geometry: { type: "Polygon", coordinates: [[[38, 21], [39, 21], [39, 22], [38, 22], [38, 21]]] },
    labelAnchor: null, softBorder: true, minZoom: 3, maxZoom: 8 });
  collections.characters.push({ ...metadata("test-person"), ...editorial, name, color: "#561234", aliases: [] });
  collections.events.push({ ...metadata("test-event"), ...uncertain, title: name, summary: name, category: "test", date });
  collections["event-participants"].push({ ...metadata("test-participant"), ...editorial,
    eventId: "test-event", personId: "test-person", role: "witness" });
  collections.routes.push({ ...metadata("test-route"), ...uncertain, title: name, personId: "test-person", date, sourceIds: [],
    interpretation: "stops-only", visible: true, allowAnimation: false, segmentIds: ["test-leg"] });
  collections["route-segments"].push({ ...metadata("test-leg"), ...uncertain,
    routeId: "test-route", sequence: 0, startLocationId: "test-start", endLocationId: "test-end",
    status: "undrawn", geometry: null, waypointIds: [] });
  collections["route-event-links"].push({ ...metadata("test-link"), ...editorial, routeId: "test-route", eventId: "test-event" });
  return dataset;
}

function codes(input: unknown): string[] {
  const result = validateDataset(input);
  assert.equal(result.ok, false);
  return result.ok ? [] : result.issues.map(({ code }) => code);
}

test.skip("canonical data and generated contracts agree with the verified Phase 02 map [legacy wiped-dataset scope]", () => {
  assert.deepEqual(checkDataFiles("data"), studioSeed);
  checkDataSchema(readFileSync("docs/studio-data.schema.json", "utf8"));
  const generated = JSON.parse(generateDataSchema());
  assert.equal(generated.$schema, "https://json-schema.org/draft/2020-12/schema");
  assert.deepEqual(generated.properties.collections.required.sort(), v1CollectionNames.filter(name => name !== "shared-route-legs").sort());
  assert.throws(() => checkDataSchema("{}"), /stale/);
  for (const map of studioSeed.collections.maps) {
    const existing = basemaps[map.mode];
    assert.deepEqual(map.bounds, existing.bounds);
    assert.deepEqual(map.cameraBounds, cameraBounds);
    assert.equal(map.tileTemplate, existing.tiles);
    assert.equal(map.label.ar, existing.label);
    assert.equal(map.attribution, existing.credit);
    assert.equal(map.attributionUrl, existing.creditUrl);
    assert.equal(map.minZoom, existing.minzoom);
    assert.equal(map.maxZoom, existing.maxzoom);
    if (map.mode === "historical") assert.equal(map.nativeDetailZoom, terrainDetailZoom);
  }
  assert.equal(studioSeed.collections.locations.length, 37);
});

test("data files reject unexpected entries, missing files and malformed JSON", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "studio-seed-"));
  t.after(() => rmSync(directory, { recursive: true }));
  assert.throws(() => checkDataFiles(directory), /Could not read schema-version\.json/);
  writeFileSync(join(directory, "schema-version.json"), readFileSync("data/schema-version.json"));
  assert.throws(() => checkDataFiles(directory), /Missing data files/);
  for (const name of snapshotCollections(studioSeed.schemaVersion)) {
    writeFileSync(join(directory, `${name}.json`), readFileSync(`data/${name}.json`));
  }
  writeFileSync(join(directory, "untrusted.json"), "[]");
  assert.throws(() => checkDataFiles(directory), /Unexpected.*untrusted\.json/);
  rmSync(join(directory, "untrusted.json"));
  writeFileSync(join(directory, "locations.json"), "{");
  assert.throws(() => checkDataFiles(directory), /Could not read locations\.json/);
  assert.deepEqual(parseDatasetJson("{"), { ok: false, issues: [
    { collection: null, recordId: null, path: [], code: "invalid_json", message: "The file is not valid JSON." },
  ] });
});

test("validation reports public paths for invalid IDs, geometry, duplicates and broken links", () => {
  const dataset = historicalFixture();
  assert.equal(validateDataset(dataset).ok, true);
  const invalidShape = structuredClone(dataset);
  invalidShape.collections.locations[0].geometry = { type: "Point", coordinates: [22, 100] };
  invalidShape.collections.locations[1].id = "../outside";
  assert.equal(validateDataset(invalidShape).ok, false);
  const wrongReference = dataset.collections["event-participants"][0];
  wrongReference.personId = "missing-person";
  dataset.collections["event-participants"].push({ ...wrongReference, id: "other-participant" });
  dataset.collections.locations.push(structuredClone(dataset.collections.locations[0]));
  dataset.collections.regions.find(region => region.id === "test-area")!.geometry =
    { type: "Polygon", coordinates: [[[38, 21], [39, 22], [39, 21], [38, 22], [38, 21]]] };
  const invalid = validateDataset(dataset);
  assert.equal(invalid.ok, false);
  if (invalid.ok) return;
  assert.ok(invalid.issues.some(({ collection, recordId, path, code }) =>
    collection === "event-participants" && recordId === "test-participant" && path[0] === "personId" && code === "missing_reference"));
  for (const code of ["duplicate_id", "duplicate_relationship", "invalid_geometry"]) assert.ok(invalid.issues.some((issue) => issue.code === code));
});

test("dates preserve source precision and reject impossible Gregorian dates and inverted ranges", () => {
  const dataset = historicalFixture();
  const event = dataset.collections.events[0];
  event.date = { kind: "point", calendar: "hijri", originalText: "٣٠ رمضان ١ هـ", certainty: "stated",
    date: { precision: "day", year: 1, month: 9, day: 30 },
    estimatedOverlap: { calendar: "gregorian", start: { precision: "year", year: 623 },
      end: { precision: "year", year: 624 }, method: "Synthetic test estimate" } };
  const restored = parseDatasetJson(serializeDataset(dataset));
  assert.ok(restored.ok);
  assert.deepEqual(restored.data.collections.events[0].date, event.date);
  event.date.calendar = "gregorian";
  event.date.date = { precision: "day", year: 1900, month: 2, day: 29 };
  assert.ok(codes(dataset).includes("invalid_date"));
  assert.ok(codes(dataset).includes("invalid_calendar"));
  event.date = { kind: "range", calendar: "gregorian", originalText: null, certainty: "approximate",
    start: { precision: "year", year: 2 }, end: { precision: "month", year: 1, month: 12 } };
  assert.ok(codes(dataset).includes("invalid_range"));
  event.date.end.year = 0;
  assert.equal(validateDataset(dataset).ok, false);
});

test("drawn route legs must match ordered waypoints and known-stop gaps stay undrawn", () => {
  const dataset = historicalFixture();
  const leg = dataset.collections["route-segments"][0];
  leg.geometry = { type: "LineString", coordinates: [[40, 22], [39, 22]] };
  assert.ok(codes(dataset).includes("unexpected_geometry"));
  const route = dataset.collections.routes[0];
  route.interpretation = "approximate";
  route.allowAnimation = true;
  leg.status = "drawn";
  leg.waypointIds = ["test-waypoint-a", "test-waypoint-b"];
  dataset.collections["route-waypoints"].push(
    { ...metadata("test-waypoint-a"), ...uncertain, segmentId: leg.id, sequence: 0, position: [40, 22] },
    { ...metadata("test-waypoint-b"), ...uncertain, segmentId: leg.id, sequence: 1, position: [39, 22] },
  );
  assert.equal(validateDataset(dataset).ok, true);
  leg.waypointIds.reverse();
  assert.ok(codes(dataset).includes("invalid_sequence"));
});

test("imports merge new IDs, preserve ordered arrays, and report duplicate or conflicting IDs", () => {
  const first = historicalFixture();
  const exportBefore = serializeDataset(first);
  first.collections.maps.reverse();
  first.collections.locations.reverse();
  assert.equal(serializeDataset(first), exportBefore);
  const trusted = previewImport(studioSeed, first);
  assert.equal(trusted.ok && trusted.diff.length, 9);
  const noChanges = previewImport(first, JSON.parse(exportBefore));
  assert.ok(noChanges.ok && noChanges.diff.length === 0);
  const other = structuredClone(first);
  other.collections.maps[0].maxZoom = 17;
  const conflict = previewImport(first, other);
  assert.ok(!conflict.ok && conflict.issues[0].code === "conflicting_id");
  other.collections.maps.push(other.collections.maps[0]);
  const duplicate = previewImport(first, other);
  assert.ok(!duplicate.ok && duplicate.issues.some(({ code }) => code === "duplicate_id"));
  const unsupported = previewImport(studioSeed, { ...other, schemaVersion: 8 });
  assert.ok(!unsupported.ok && unsupported.issues[0].code === "unsupported_schema_version");
});
