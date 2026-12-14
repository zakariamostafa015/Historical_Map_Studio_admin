import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { assembleRoute, editSharedLeg, forkSegment, makeRouteForm } from "../src/admin/route-form";
import { recordDependencies } from "../src/domain/dataset-maintenance";
import { datasetContentDiff, parseDatasetJson, previewImport, serializeDataset, upgradeSnapshot } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import { journeyTracks, planJourneyYear, sampleJourney } from "../src/domain/journey";
import { documentedRouteStops, stopAnchorKey, type StopEvent } from "../src/domain/route-stop-events";
import { routePublicationIssues } from "../src/domain/route-publication";
import { routeIndex } from "../src/domain/routes";
import { deriveTimeline, timelineIndex } from "../src/domain/timeline";
import { StudioWorkspace } from "../src/services/studio/workspace";
import { makeValleyRoutes, routeMetadata, valleyRouteIds as ids } from "./fixtures/route-scenarios";

const eventId = "qa-valley-founding-record";
const citationId = "qa-route-gap";
const collection = "route-stop-event-links" as const;
const link: StopEvent = { ...routeMetadata("documented-valley-stop-event"), routeId: ids.narrator, eventId,
  segmentId: `${ids.narrator}-gap`, locationId: ids.unlocated, stopKind: "end", confidence: "documented", citationIds: [citationId] };

test("v6 is additive and checks specific stop occurrences independently of journey-level event links", () => {
  const seed = makeValleyRoutes();
  for (const version of [1, 2, 3, 4, 5] as const) {
    const legacy = version === 1 ? seed : upgradeSnapshot(seed, version);
    const exported = serializeDataset(legacy);
    assert.equal(JSON.parse(exported).collections[collection], undefined);
    assert.ok(parseDatasetJson(exported).ok);
    const imported = previewImport(legacy, upgradeSnapshot(seed, 6));
    assert.ok(imported.ok && imported.diff.length === 0 && imported.data.schemaVersion === 6);
  }
  const data = upgradeSnapshot(seed, 6);
  data.collections[collection] = [link];
  assert.ok(parseDatasetJson(serializeDataset(data)).ok);
  assert.ok(!validateDataset({ ...data, schemaVersion: 5 }).ok);
  for (const [target, id] of [["events", eventId], ["locations", link.locationId], ["route-segments", link.segmentId],
    ["routes", link.routeId], ["citations", citationId]] as const) {
    assert.ok(recordDependencies(data, target, id).some(use => use.collection === collection && use.id === link.id));
  }
  data.collections[collection] = [link, { ...link, id: "duplicate-stop" }, { ...link, id: "wrong-use", routeId: ids.scribe },
    { ...link, id: "unrelated-time", eventId: "qa-valley-expansion-record" }, { ...link, id: "missing-event", eventId: "missing" }];
  const result = validateDataset(data);
  assert.ok(!result.ok);
  assert.deepEqual(result.issues.filter(issue => issue.collection === collection).map(issue => issue.code).sort(),
    ["disjoint_stop_event_dates", "duplicate_relationship", "invalid_journey_stop", "missing_reference"]);
});

test("a cited stop gets a step after an undrawn gap, with independent forward and reverse travelers", () => {
  const data = upgradeSnapshot(makeValleyRoutes(), 6);
  const rows = data.collections;
  const route = rows.routes.find(route => route.id === ids.narrator)!;
  const reverse = rows.routes.find(route => route.id === ids.scribe)!;
  route.allowAnimation = true;
  reverse.allowAnimation = true;
  rows[collection] = [link, { ...link, id: "reverse-start", routeId: reverse.id, segmentId: reverse.segmentIds[0],
    locationId: ids.courtyard, stopKind: "start" }];
  const reverseStops = documentedRouteStops(reverse, routeIndex(rows));
  assert.equal(stopAnchorKey(reverseStops[0].anchor), `${reverse.segmentIds[0]}/${ids.courtyard}/start/`);
  assert.ok(validateDataset(data).ok);
  const index = timelineIndex(rows);
  const tracks = journeyTracks(rows);
  const view = deriveTimeline(index, { year: { year: 6, calendar: "hijri" } }, "year-snapshot", "hijri");
  const plan = planJourneyYear(view, tracks, new Set());
  assert.deepEqual(plan.events.map(entry => entry.record.id), [eventId]);
  assert.equal(plan.stopEvents.get(eventId)?.record.date, rows.events.find(event => event.id === eventId)?.date);
  const stage = sampleJourney(plan, 0).get(reverse.id)?.stage;
  assert.ok(stage?.kind === "stop" && stage.events?.[0].id === "reverse-start");
  const forward = plan.tracks.find(track => track.route.id === route.id)!;
  const gap = forward.stages.find(stage => stage.kind === "gap")!;
  const during = sampleJourney(plan, gap.start).get(route.id);
  assert.equal(during?.stage?.kind, "gap");
  assert.equal(during?.marker, undefined);
  const finished = sampleJourney(plan, gap.end).get(route.id);
  assert.ok(finished?.stage?.kind === "stop" && finished.stage.events?.[0].id === link.id);
  assert.equal(finished.marker, undefined);
  assert.ok(plan.steps.includes(gap.end));
  route.allowAnimation = false;
  const textTrack = journeyTracks(rows).get(route.id)!;
  assert.ok(textTrack.stages.some(stage => stage.kind === "stop" && stage.events?.[0].id === link.id));
  assert.ok(textTrack.stages.every(stage => stage.kind !== "draw"));
  assert.ok(!planJourneyYear(deriveTimeline(index, { year: { year: 6, calendar: "hijri" }, category: "unrelated" },
    "year-snapshot", "hijri"), tracks, new Set()).stopEvents.has(eventId));
  rows["event-participants"] = rows["event-participants"].filter(row => row.eventId !== eventId);
  const routeOnly = deriveTimeline(timelineIndex(rows), { year: { year: 6, calendar: "hijri" }, personIds: [route.personId] },
    "year-snapshot", "hijri");
  assert.equal(routeOnly.events.length, 0);
  assert.equal(routeOnly.stopEvents[0]?.record.id, eventId);
  const event = rows.events.find(row => row.id === eventId)!;
  event.date = { kind: "unknown", calendar: null, certainty: "unknown", originalText: "وقت غير معروف" };
  const undated = deriveTimeline(timelineIndex(rows), { year: { year: 6, calendar: "hijri" } }, "year-snapshot", "hijri");
  assert.equal(undated.stopEvents[0]?.time, "undated");
  assert.equal(undated.stopEvents[0]?.record.date, event.date);
});

test("reassigning a journey to another traveler requires editorial review of its retained stop claims", () => {
  const before = upgradeSnapshot(makeValleyRoutes(), 6);
  before.collections[collection] = [link];
  const next = structuredClone(before);
  next.collections.routes.find(route => route.id === ids.narrator)!.personId = "qa-valley-scribe";
  assert.ok(routePublicationIssues(datasetContentDiff(before, next), next).some(issue => issue.path[0] === "personId"));
  next.collections[collection] = [];
  assert.ok(!routePublicationIssues(datasetContentDiff(before, next), next).some(issue => issue.path[0] === "personId"));
});

test("a shared interior stop retains its ID in reverse and requires reattachment after a fork replaces its waypoint", () => {
  const data = upgradeSnapshot(makeValleyRoutes(), 6);
  const rows = data.collections;
  const shared = rows["shared-route-legs"][0];
  const point = rows["route-waypoints"].find(row => row.id === shared.waypointIds[1])!;
  const place = rows.locations.find(row => row.id === ids.unlocated)!;
  place.geometry = { type: "Point", coordinates: point.position };
  place.coordinateProvenance = { description: "Synthetic waypoint coordinates", citationIds: [citationId] };
  point.locationId = place.id;
  point.citationIds = [citationId];
  const reverse = rows.routes.find(row => row.id === ids.scribe)!;
  rows[collection] = [{ ...link, routeId: reverse.id, segmentId: reverse.segmentIds[0], stopKind: "waypoint", waypointId: point.id }];
  assert.ok(validateDataset(data).ok);
  const reverseStops = documentedRouteStops(reverse, routeIndex(rows));
  assert.deepEqual(reverseStops.map(({ anchor }) => anchor.locationId), [ids.courtyard, place.id, ids.archive]);
  const form = makeRouteForm(data, reverse);
  const forked = forkSegment(form.legs[0], editSharedLeg(data, shared), shared.revision);
  const candidate = assembleRoute(data, { ...form, legs: [forked] });
  const invalid = validateDataset(candidate);
  assert.ok(!invalid.ok && invalid.issues.some(issue => issue.code === "invalid_journey_stop"));
  const replacement = forked.vertices.find(vertex => vertex.record.locationId === place.id)!.record.id;
  candidate.collections[collection] = [{ ...link, routeId: reverse.id, segmentId: reverse.segmentIds[0],
    stopKind: "waypoint", waypointId: replacement }];
  assert.ok(validateDataset(candidate).ok);
  assert.equal(data.collections["shared-route-legs"][0].waypointIds[1], point.id);
});

test("the workspace blocks uncited publication, reviews exact stop link revisions and restores both snapshot formats", async t => {
  const root = await mkdtemp(join(tmpdir(), "studio-int07-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const seed = makeValleyRoutes();
  const workspace = new StudioWorkspace(root, seed);
  const base = async () => (await workspace.read("draft")).workspaceRevision;
  const edit = async (record: StopEvent, expectedRevision: number | null) => workspace.run({ operation: "edit",
    baseRevision: await base(), changes: [{ collection, id: record.id, kind: "upsert", record, expectedRevision }] });
  await assert.rejects(edit(link, null), { code: "stop_events_require_v6" });
  const proposal = upgradeSnapshot(seed, 6);
  const preview = await workspace.run({ operation: "preview-import", baseRevision: 0, dataset: proposal });
  assert.ok("fingerprint" in preview);
  await workspace.run({ operation: "apply-import", baseRevision: 0, dataset: proposal, fingerprint: preview.fingerprint });
  await edit({ ...link, citationIds: [] }, null);
  const uncited = (await workspace.read("draft")).dataset.collections[collection]![0];
  const review = async (record: StopEvent, decision: "submit" | "approve" | "reject", kind: "upsert" | "delete" = "upsert") => workspace.run({
    operation: "review", baseRevision: await base(), reviewer: "Valley reviewer", notes: "Valley source check", checklistConfirmed: true,
    decision, targets: [{ collection, id: record.id, revision: record.revision, kind }],
  });
  const publish = async () => workspace.run({ operation: "publish", baseRevision: await base() });
  await assert.rejects(publish(), { code: "missing_route_evidence" });
  await review(uncited, "submit");
  await review(uncited, "reject");
  await edit({ ...uncited, citationIds: link.citationIds }, uncited.revision);
  const corrected = (await workspace.read("draft")).dataset.collections[collection]![0];
  await assert.rejects(review(uncited, "approve"), { status: 409 });
  await review(corrected, "submit");
  await review(corrected, "approve");
  assert.deepEqual((await workspace.read("published")).dataset, seed);
  await publish();
  const live = await workspace.read("published");
  assert.deepEqual(live.dataset.collections[collection], [corrected]);
  await workspace.run({ operation: "rollback-publication", baseRevision: await base(), publishedRevision: 0 });
  assert.deepEqual((await workspace.read("published")).dataset, seed);
  assert.deepEqual((await workspace.read("draft")).dataset.collections[collection], [corrected]);
  await review(corrected, "submit");
  await review(corrected, "approve");
  await publish();
  await workspace.run({ operation: "edit", baseRevision: await base(), changes: [
    { collection, kind: "delete", id: corrected.id, expectedRevision: corrected.revision },
  ] });
  await assert.rejects(publish(), { code: "unapproved_publication" });
  await review(corrected, "submit", "delete");
  await review(corrected, "approve", "delete");
  await publish();
  const after = (await workspace.read("published")).dataset.collections;
  assert.deepEqual(after[collection], []);
  assert.deepEqual(after["route-event-links"], seed.collections["route-event-links"]);
  assert.deepEqual(after.events, seed.collections.events);
});
