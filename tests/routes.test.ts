import assert from "node:assert/strict";
import { reviewAndPublish } from "./fixtures/review-publication";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { assembleRoute, editSharedLeg, forkSegment, makeRouteForm, mergeSegments, reverseRoute, splitSegment, vertexPosition } from "../src/admin/route-form";
import { datasetContentDiff, serializeDataset } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import type { Position } from "../src/domain/data-values";
import { overlappingCalendarYears } from "../src/domain/historical-year";
import { readRouteGeoJson, writeRouteGeoJson } from "../src/domain/route-geojson";
import { routePublicationIssues, sharedLegImpacts } from "../src/domain/route-publication";
import { routeIndex, routeLegs, routeMatch } from "../src/domain/routes";
import { routeCrossesOcean } from "../src/domain/route-water";
import type { StudioDataset } from "../src/domain/studio-data";
import { routeFeatures } from "../src/map/route-features";
import { StudioDataError } from "../src/services/studio/data-error";
import type { DraftChange } from "../src/services/studio/protocol";
import { mapOnlySeed } from "./fixtures/map-only-seed";
import { StudioWorkspace } from "../src/services/studio/workspace";
import { makeHijrahStops, makeValleyRoutes, routeMetadata, valleyRouteIds as ids } from "./fixtures/route-scenarios";

function checked(dataset: unknown) {
  const result = validateDataset(dataset);
  if (!result.ok) assert.fail(JSON.stringify(result.issues));
  return result.data;
}

function operations(before: StudioDataset, after: StudioDataset): DraftChange[] {
  return datasetContentDiff(before, after).map(({ collection, id, before, after }) => after ?
    { kind: "upsert", collection, id, expectedRevision: before?.revision ?? null, record: after } :
    { kind: "delete", collection, id, expectedRevision: before!.revision });
}

test("legacy datasets load and two cited Hijrah journeys preserve independently identified undrawn stops", () => {
  const { "shared-route-legs": shared, ...legacy } = mapOnlySeed.collections;
  assert.deepEqual(shared, []);
  assert.deepEqual(checked({ schemaVersion: 1, collections: legacy }).collections["shared-route-legs"], []);
  const { collections } = checked(makeHijrahStops());
  assert.equal(collections.routes.length, 2);
  assert.equal(collections.events.length, 1);
  assert.equal(new Set(collections.routes.map(route => route.personId)).size, 2);
  assert.equal(new Set(collections.routes.flatMap(route => route.participationCitationIds ?? [])).size, 2);
  assert.ok(collections["route-segments"].every(row => row.geometry === null && row.status === "undrawn"));
  assert.ok(collections["route-segments"].some(row => row.startLocationId === "qa-hijrah-mecca" && row.endLocationId === "qa-hijrah-thawr"));
  assert.deepEqual(routeFeatures({ schemaVersion: 1, collections }, collections.routes).features, []);
});

test("public route matches use explicit era links, either calendar, separate dates, and independent shared traces", () => {
  const data = checked(makeValleyRoutes());
  const { collections } = data;
  const [narrator, scribe, back, alternate] = collections.routes;
  const firstEra = collections.regions[0].era!.ar;
  const secondEra = collections.regions[1].era!.ar;
  const year = { calendar: "hijri", year: 6 } as const;
  assert.deepEqual(routeMatch(narrator, collections.regions, { era: firstEra, year }), { time: "source", matches: true });
  assert.equal(routeMatch(narrator, collections.regions, { era: secondEra, year }).matches, false);
  assert.equal(routeMatch(back, collections.regions, { year }).time, "unknown");
  assert.equal(routeMatch(alternate, collections.regions, { year }).matches, false);
  const gregorian = overlappingCalendarYears(year, "gregorian")[0];
  assert.deepEqual(routeMatch(narrator, collections.regions, { year: { calendar: "gregorian", year: gregorian } }),
    { time: "estimated", matches: true });
  const features = routeFeatures(data, collections.routes).features;
  assert.deepEqual(features.map(line => line.properties.confidence), ["documented", "approximate", "disputed"]);
  assert.deepEqual(features[0].geometry.coordinates, features[1].geometry.coordinates.slice().reverse());
  assert.notEqual(features[0].properties.color, features[1].properties.color);
  assert.notEqual(features[0].properties.offset, 0);
  assert.equal(routeLegs(scribe, routeIndex(collections))[0].shared?.id, ids.shared);
});

test("GeoJSON parts preserve coordinate precision and order and reject invalid or uncut geometry", () => {
  const data = checked(makeValleyRoutes());
  const index = routeIndex(data.collections);
  const route = data.collections.routes.find(row => row.id === ids.narrator)!;
  const json = writeRouteGeoJson(route, index)!;
  assert.deepEqual(readRouteGeoJson(json), { parts: [data.collections["shared-route-legs"][0].geometry!.coordinates] });
  const position = [0.000000000001, 22.90000123456789];
  const parse = (coordinates: unknown) => readRouteGeoJson(JSON.stringify({ type: "Feature", properties: {},
    geometry: { type: "MultiLineString", coordinates } }));
  const parts = [[position, [40, 22]], [[41, 22], [42, 23]]];
  assert.deepEqual(parse(parts), { parts });
  for (const coordinates of [[[[179, 23], [-179, 24]]], [[[40, 91], [41, 24]]], [[[40, 22], [40, 22]]], [[[40, 22, 0], [41, 22, 0]]]]) {
    assert.ok("error" in parse(coordinates));
  }
});

test("a fork preserves shared lineage without mutating the original and editing operations preserve stops", () => {
  const data = checked(makeValleyRoutes());
  const route = data.collections.routes.find(row => row.id === ids.scribe)!;
  const original = data.collections["shared-route-legs"][0];
  const form = makeRouteForm(data, route);
  const fork = forkSegment(form.legs[0], editSharedLeg(data, original), original.revision);
  assert.deepEqual(fork.record.forkedFrom, { id: original.id, revision: original.revision });
  assert.ok(original.citationIds.every(id => fork.record.citationIds.includes(id)));
  assert.deepEqual(fork.vertices.map(vertexPosition), original.geometry!.coordinates.slice().reverse());
  const reversed = reverseRoute({ ...form, legs: [fork] });
  assert.equal(reversed.legs[0].record.startLocationId, ids.archive);
  const midpoint = { ...data.collections.locations.find(row => row.id === ids.archive)!, ...routeMetadata("qa-midpoint"),
    geometry: { type: "Point" as const, coordinates: [40.67, 22.915] as Position }, uncertaintyRadiusMeters: null };
  data.collections.locations.push(midpoint);
  const split = splitSegment(reversed, 0, 1, midpoint)!;
  assert.equal(split.legs[0].record.endLocationId, midpoint.id);
  const merged = mergeSegments(split, 0)!;
  assert.deepEqual(merged.legs[0].vertices.map(vertexPosition), original.geometry!.coordinates);
  const next = checked(assembleRoute(data, merged));
  assert.deepEqual(next.collections["shared-route-legs"], data.collections["shared-route-legs"]);
  assert.equal(next.collections["route-segments"].find(row => row.routeId === ids.scribe)!.status, "drawn");
});

test("drawn geometry checks endpoints while sea legs and explicitly undrawn gaps remain valid", () => {
  const data = checked(makeValleyRoutes());
  const ocean = [{ type: "Polygon" as const, coordinates: [[[40.64, 22.88], [40.7, 22.88], [40.7, 22.97], [40.64, 22.97], [40.64, 22.88]] as Position[]] }];
  const shared = data.collections["shared-route-legs"][0];
  assert.equal(routeCrossesOcean(shared.geometry!.coordinates, ocean), true);
  shared.travelMode = "sea";
  checked(data);
  const route = data.collections.routes[0];
  const gap = data.collections["route-segments"].find(row => row.id === route.segmentIds[1])!;
  gap.startLocationId = ids.archive;
  const invalid = validateDataset(data);
  assert.ok(!invalid.ok && invalid.issues.some(issue => issue.code === "disconnected_segment"));
  gap.startLocationId = ids.courtyard;
  shared.geometry!.coordinates[0] = [41, 23];
  data.collections["route-waypoints"].find(row => row.id === shared.waypointIds[0])!.position = [41, 23];
  const badEndpoint = validateDataset(data);
  assert.ok(!badEndpoint.ok && badEndpoint.issues.some(issue => issue.code === "endpoint_mismatch"));
});

test("workspace checks the exact shared impact set, preserves draft privacy and restores prior publication", async t => {
  const root = await mkdtemp(join(tmpdir(), "studio-route-workspace-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const fixture = checked(makeValleyRoutes());
  const store = new StudioWorkspace(root, fixture);
  const next = structuredClone(fixture);
  const shared = next.collections["shared-route-legs"][0];
  const revised: Position = [40.66, 22.93];
  shared.geometry!.coordinates[1] = revised;
  next.collections["route-waypoints"].find(row => row.id === shared.waypointIds[1])!.position = revised;
  const changes = operations(fixture, next);
  const command = { operation: "edit" as const, baseRevision: 0, changes };
  const impacts = sharedLegImpacts(fixture, next);
  assert.equal(impacts.length, 1);
  assert.equal(impacts[0].usages.length, 2);
  const errorCode = (code: string) => (error: unknown) => error instanceof StudioDataError && error.code === code;
  await assert.rejects(store.run(command), errorCode("shared_leg_confirmation"));
  await assert.rejects(store.run({ ...command, sharedLegConfirmations: [{ ...impacts[0], usages: impacts[0].usages.slice(0, 1) }] }),
    errorCode("shared_leg_confirmation"));
  assert.equal((await store.read("draft")).revision, 0);
  const saved = await store.run({ ...command, sharedLegConfirmations: impacts });
  assert.ok("dataset" in saved);
  await assert.rejects(store.run({ ...command, sharedLegConfirmations: impacts }), errorCode("stale_workspace"));
  assert.equal(saved.dataset.collections.routes[0].revision, fixture.collections.routes[0].revision);
  assert.notDeepEqual((await store.read("published")).dataset.collections["shared-route-legs"][0].geometry, shared.geometry);
  const published = await reviewAndPublish(store);
  assert.ok("dataset" in published && published.history?.at(-1)?.routePublication);
  assert.deepEqual((await store.read("published")).dataset.collections["shared-route-legs"][0].geometry, shared.geometry);
  await store.run({ operation: "rollback-publication", baseRevision: published.workspaceRevision, publishedRevision: 0 });
  const restored = await store.read("published");
  assert.deepEqual(restored.dataset.collections["shared-route-legs"][0].geometry, fixture.collections["shared-route-legs"][0].geometry);
  assert.deepEqual((await store.read("draft")).dataset.collections["shared-route-legs"][0].geometry, shared.geometry);
  assert.equal(serializeDataset(checked(JSON.parse(serializeDataset(restored.dataset)))), serializeDataset(restored.dataset));
});

test("publication requires independent participation claims and current illustrative approvals", () => {
  const prior = checked(makeValleyRoutes());
  const next = structuredClone(prior);
  const route = next.collections.routes.find(row => row.id === ids.alternate)!;
  const leg = next.collections["route-segments"].find(row => row.routeId === route.id)!;
  route.participationCitationIds = leg.citationIds.slice();
  route.interpretation = "illustrative";
  route.explanation = { ar: "خط تصوري لبيانات الاختبار." };
  leg.explanation = route.explanation;
  route.revision = 3;
  leg.revision = 3;
  const issues = routePublicationIssues(datasetContentDiff(prior, next), next);
  assert.ok(issues.some(issue => issue.path[0] === "participationCitationIds"));
  assert.ok(issues.some(issue => issue.recordId === leg.id && issue.code === "missing_route_review"));
  route.participationCitationIds = ["qa-route-person-narrator"];
  for (const [collection, id] of [["routes", route.id], ["route-segments", leg.id]] as const) {
    next.collections["editorial-reviews"].push({ ...routeMetadata(`review-${id}`), editorialStatus: "approved", citationIds: [],
      collection, recordId: id, recordRevision: 3, reviewer: "مراجع الاختبار", notes: "وصْف حدود التفسير." });
  }
  assert.deepEqual(routePublicationIssues(datasetContentDiff(prior, next), checked(next)), []);
  leg.revision++;
  leg.explanation = { ar: "مراجعة جديدة." };
  assert.ok(routePublicationIssues(datasetContentDiff(prior, next), next).some(issue => issue.recordId === leg.id && issue.code === "missing_route_review"));
});
