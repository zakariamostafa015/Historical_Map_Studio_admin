import assert from "node:assert/strict";
import { test } from "node:test";
import { validateDataset } from "../src/domain/data-validation";
import type { HistoricalDate } from "../src/domain/data-values";
import { journeyTracks, planJourneyYear, sampleJourney, startJourney, tickJourney } from "../src/domain/journey";
import { deriveTimeline, timelineBounds, timelineIndex, type TimelineMode } from "../src/domain/timeline";
import { routeFeatures } from "../src/map/route-features";
import { studioSeed } from "../src/services/studio/seed";
import { makeValleyRoutes, routeMetadata, valleyRouteIds as ids } from "./fixtures/route-scenarios";

const hijri = (year: number) => ({ calendar: "hijri", year } as const);
const date = (year: number): Extract<HistoricalDate, { kind: "point" }> => ({
  kind: "point", calendar: "hijri", certainty: "stated", originalText: null, date: { precision: "year", year },
});

test.skip("the canonical Hijrah journeys are stops-only with cited stops and undrawn gaps [legacy wiped-dataset scope]", () => {
  const before = structuredClone(studioSeed);
  const index = timelineIndex(studioSeed.collections);
  const tracks = journeyTracks(studioSeed.collections);
  const view = deriveTimeline(index, { year: hijri(1) }, "historical-progress", "hijri");
  const plan = planJourneyYear(view, tracks, new Set());
  assert.deepEqual(plan.tracks.map(track => track.route.id),
    ["journey-ruqayya-bint-muhammad-abyssinia", "journey-uthman-ibn-affan-abyssinia",
      "journey-abu-bakr-hijrah", "journey-prophet-hijrah"]);
  // Year 1 AH now also surfaces the enriched Aqaba/Mus'ab/adhan/mosque/
  // mu'akhah events alongside the Abyssinia range and the Hijrah.
  assert.deepEqual(plan.events.map(entry => entry.record.id),
    ["event-abyssinia", "event-musab-in-medina", "event-aqaba-second",
      "event-first-adhan", "event-hijrah-to-medina", "event-muakhah",
      "event-prophets-mosque"]);
  // Two route links plus two documented stop-event links.
  assert.equal(index.links.routesByEvent.get("event-hijrah-to-medina")?.length, 4);
  assert.ok(plan.routes.every(route => route.interpretation === "stops-only" && !route.allowAnimation));
  assert.equal(routeFeatures(studioSeed, plan.routes).features.length, 0);
  for (const track of plan.tracks) {
    // Cited stops alternate with undrawn gaps; no connector is sampled.
    assert.equal(track.stages[0].kind, "stop");
    assert.ok(track.stages.every((stage, i) => i === 0 || stage.kind !== track.stages[i - 1].kind));
    assert.ok(track.stages.filter(stage => stage.kind === "gap").length >= 1);
    const stop = track.stages.at(-1)!;
    assert.equal(stop.kind, "stop");
    assert.ok(stop.citationIds?.length);
    const held = sampleJourney(plan, track.start + stop.start + 1_000).get(track.route.id)!;
    assert.ok(held.currentStop?.id);
    assert.ok(held.currentStop.citationIds.length);
    assert.equal(held.marker, undefined);
    for (const step of plan.steps) {
      assert.equal(sampleJourney(plan, step).get(track.route.id)?.marker, undefined);
    }
  }
  const prophet = plan.tracks.find(track => track.route.id === "journey-prophet-hijrah")!;
  assert.deepEqual(prophet.stages.flatMap(stage => stage.kind === "stop" ? [stage.name] : []),
    ["مكة", "غار ثور", "قباء", "المدينة المنورة"]);
  const abyssinia = plan.tracks.find(track => track.route.id === "journey-uthman-ibn-affan-abyssinia")!;
  const arrival = abyssinia.stages.at(-1)!;
  assert.equal(arrival.kind, "stop");
  assert.equal(arrival.name, "أرض الحبشة");
  // The uncertain endpoint keeps its approximate confidence, never documented.
  assert.equal(arrival.confidence, "approximate");
  assert.ok(arrival.citationIds.includes("sira-abyssinia"));
  assert.deepEqual(sampleJourney(plan, 450), sampleJourney(plan, 450));
  assert.deepEqual(studioSeed, before);
});

test("temporary playback queues same-year journeys per person and leaves other characters independent", () => {
  const dataset = makeValleyRoutes();
  const rows = dataset.collections;
  const narrator = rows.routes.find(route => route.id === ids.narrator)!;
  const scribe = rows.routes.find(route => route.id === ids.scribe)!;
  const alternate = rows.routes.find(route => route.id === ids.alternate)!;
  const day = (day: number): HistoricalDate => ({ ...date(6), date: { precision: "day", year: 6, month: 2, day } });
  narrator.date = day(2);
  alternate.date = day(5);
  assert.equal(journeyTracks(rows).size, 0);
  const before = structuredClone(dataset);
  const index = timelineIndex(rows);
  const view = deriveTimeline(index, { year: hijri(6), personIds: [narrator.personId, scribe.personId] }, "year-snapshot", "hijri");
  const plan = planJourneyYear(view, journeyTracks(rows, true), new Set());
  const first = plan.tracks.find(track => track.route.id === narrator.id)!;
  const other = plan.tracks.find(track => track.route.id === scribe.id)!;
  const then = plan.tracks.find(track => track.route.id === alternate.id)!;
  assert.equal(first.start, 0);
  assert.equal(other.start, 0);
  assert.ok(then.start > first.duration);
  const opening = sampleJourney(plan, 100);
  assert.ok(opening.get(narrator.id)?.marker);
  assert.ok(opening.get(scribe.id)?.marker);
  assert.equal(opening.get(alternate.id)?.status, "upcoming");
  assert.equal(opening.get(alternate.id)?.ends.size, 0);
  const later = sampleJourney(plan, then.start + 100);
  assert.equal(later.get(narrator.id)?.status, "completed");
  assert.equal(later.get(narrator.id)?.marker, undefined);
  assert.ok(later.get(alternate.id)?.marker);
  assert.equal(later.has(ids.return), false);
  assert.deepEqual(dataset, before);
});

test("a drawn route after an unknown gap has its own trace and starts with a separate marker", () => {
  const dataset = makeValleyRoutes();
  const rows = dataset.collections;
  const narrator = rows.routes.find(route => route.id === ids.narrator)!;
  narrator.allowAnimation = true;
  const gap = rows["route-segments"].find(segment => segment.id === `${ids.narrator}-gap`)!;
  const reversed = rows["route-segments"].find(segment => segment.id === `${ids.scribe}-first`)!;
  for (const [offset, template] of [
    { ...gap, startLocationId: ids.unlocated, endLocationId: ids.courtyard },
    reversed,
  ].entries()) {
    const id = `${narrator.id}-resume-${offset}`;
    rows["route-segments"].push({ ...template, ...routeMetadata(id), sequence: narrator.segmentIds.length, routeId: narrator.id });
    narrator.segmentIds.push(id);
  }
  const validated = validateDataset(dataset);
  assert.ok(validated.ok, JSON.stringify(validated.ok ? [] : validated.issues));
  const index = timelineIndex(rows);
  const view = deriveTimeline(index, { year: hijri(6) }, "year-snapshot", "hijri");
  const plan = planJourneyYear(view, journeyTracks(rows), new Set());
  assert.deepEqual(plan.tracks.map(track => track.route.id), [ids.narrator]);
  const firstGap = plan.tracks[0].stages.find(stage => stage.kind === "gap")!;
  const during = sampleJourney(plan, firstGap.start + 100).get(ids.narrator)!;
  assert.equal(during.stage?.kind, "gap");
  assert.equal(during.marker, undefined);
  assert.deepEqual([...during.ends.keys()], [`${ids.narrator}-first`]);
  const resumed = plan.tracks[0].stages.find(stage => stage.kind === "draw" && stage.start > firstGap.end)!;
  const after = sampleJourney(plan, resumed.start).get(ids.narrator)!;
  assert.deepEqual(after.marker?.point, rows["shared-route-legs"][0].geometry?.coordinates.at(-1));
  assert.equal(sampleJourney(plan, plan.duration).get(ids.narrator)?.marker, undefined);
});

test("a continuous run crosses empty years and never restarts an overlapping route", () => {
  const dataset = makeValleyRoutes();
  const rows = dataset.collections;
  const narrator = rows.routes.find(route => route.id === ids.narrator)!;
  narrator.allowAnimation = true;
  narrator.date = { kind: "range", calendar: "hijri", certainty: "approximate", originalText: null,
    start: date(-1).date, end: date(1).date };
  rows.routes.find(route => route.id === ids.alternate)!.allowAnimation = true;
  const index = timelineIndex(rows);
  const tracks = journeyTracks(rows);
  const bounds = timelineBounds(index.dates, "hijri")!;
  const build = (year: number, completed: ReadonlySet<string>, mode: TimelineMode = "historical-progress") =>
    planJourneyYear(deriveTimeline(index, { year: hijri(year) }, mode, "hijri"), tracks, completed);
  const first = startJourney(-1);
  const plan = build(first.year, first.completed);
  const second = tickJourney(first, plan, plan.duration, bounds);
  assert.equal(second.year, 1);
  const overlap = build(second.year, second.completed, "year-snapshot");
  assert.ok(overlap.routes.some(route => route.id === ids.narrator));
  assert.equal(overlap.tracks.length, 0);
  const empty = build(4, second.completed, "year-snapshot");
  assert.equal(empty.events.length, 0);
  assert.equal(empty.tracks.length, 0);
  assert.equal(tickJourney({ ...second, year: 4 }, empty, empty.duration, bounds).year, 5);
  const late = build(61, second.completed);
  assert.ok(late.routes.some(route => route.id === ids.narrator));
  assert.deepEqual(late.tracks.map(track => track.route.id), [ids.alternate]);
  assert.ok(build(61, second.completed, "year-snapshot").routes.every(route => route.id !== ids.narrator));
  const replay = tickJourney(startJourney(bounds.last, true), empty, empty.duration, bounds);
  assert.equal(replay.status, "paused");
  assert.equal(replay.year, bounds.last);
  assert.equal(tickJourney(replay, empty, 1_000, bounds), replay);
});

test("marker and trace end share one sampled position, in both shared directions", () => {
  const dataset = makeValleyRoutes();
  const rows = dataset.collections;
  const index = timelineIndex(rows);
  const view = deriveTimeline(index, { year: hijri(6) }, "year-snapshot", "hijri");
  const plan = planJourneyYear(view, journeyTracks(rows, true), new Set());
  const narrator = plan.tracks.find(track => track.route.id === ids.narrator)!;
  const scribe = plan.tracks.find(track => track.route.id === ids.scribe)!;
  const drawOf = (track: typeof narrator) => track.stages.find(stage => stage.kind === "draw")!;
  const mid = (track: typeof narrator) => {
    const draw = drawOf(track);
    return sampleJourney(plan, track.start + (draw.start + draw.end) / 2).get(track.route.id)!;
  };
  const forward = mid(narrator);
  const reverse = mid(scribe);
  assert.ok(forward.marker && reverse.marker);
  // The trace end point is the marker point, not a second interpolation.
  assert.deepEqual(forward.ends.get(forward.marker.segmentId)?.point, forward.marker.point);
  assert.deepEqual(reverse.ends.get(reverse.marker.segmentId)?.point, reverse.marker.point);
  // Reversed usage travels the same vertices backwards.
  const shared = rows["shared-route-legs"][0].geometry!.coordinates;
  assert.ok(forward.marker.point[0] > shared[0][0] && forward.marker.point[0] < shared.at(-1)![0]);
  assert.ok(reverse.marker.point[0] > shared[0][0] && reverse.marker.point[0] < shared.at(-1)![0]);
  const earlyReverse = sampleJourney(plan, scribe.start + drawOf(scribe).start + 10).get(ids.scribe)!;
  assert.ok(earlyReverse.marker!.point[0] > reverse.marker.point[0]);
});

test("a zero-length drawn leg still presents its documented stop without motion", () => {
  const dataset = makeValleyRoutes();
  const rows = dataset.collections;
  const narrator = rows.routes.find(route => route.id === ids.narrator)!;
  narrator.allowAnimation = true;
  const archive = rows.locations.find(location => location.id === ids.archive)!;
  const point = archive.geometry?.type === "Point" ? archive.geometry.coordinates : undefined;
  assert.ok(point);
  const id = `${ids.narrator}-zero`;
  rows["route-segments"].push({ ...routeMetadata(id), routeId: narrator.id, startLocationId: ids.archive,
    endLocationId: ids.archive, sequence: narrator.segmentIds.length, status: "drawn",
    geometry: { type: "LineString", coordinates: [point, point] }, waypointIds: [],
    citationIds: narrator.citationIds, confidence: "documented", travelMode: "land" });
  narrator.segmentIds.push(id);
  const index = timelineIndex(rows);
  const view = deriveTimeline(index, { year: hijri(6) }, "year-snapshot", "hijri");
  const plan = planJourneyYear(view, journeyTracks(rows), new Set());
  const track = plan.tracks.find(candidate => candidate.route.id === ids.narrator)!;
  assert.equal(track.stages.some(stage => stage.kind === "draw" && stage.segmentId === id), false);
  const stop = track.stages.find(stage => stage.kind === "stop" && stage.segmentId === id);
  assert.ok(stop && stop.kind === "stop");
  const held = sampleJourney(plan, track.start + stop.start + 100).get(ids.narrator)!;
  assert.equal(held.currentStop?.id, ids.archive);
  assert.deepEqual(held.marker?.point, point);
  assert.equal(held.marker?.stopped, true);
});

test("a paused cursor never advances, so backgrounding and reduced motion retain the stage", () => {
  const dataset = makeValleyRoutes();
  const rows = dataset.collections;
  rows.routes.find(route => route.id === ids.narrator)!.allowAnimation = true;
  const index = timelineIndex(rows);
  const bounds = timelineBounds(index.dates, "hijri")!;
  const plan = planJourneyYear(deriveTimeline(index, { year: hijri(6) }, "year-snapshot", "hijri"),
    journeyTracks(rows), new Set());
  const paused = { ...startJourney(6), status: "paused" as const, elapsed: 500 };
  assert.equal(tickJourney(paused, plan, 60_000, bounds), paused);
  assert.deepEqual(sampleJourney(plan, paused.elapsed), sampleJourney(plan, paused.elapsed));
});
