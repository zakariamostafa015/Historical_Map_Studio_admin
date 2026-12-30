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

test("the canonical Hijrah journeys are stops-only with cited stops and undrawn gaps", () => {
  const before = structuredClone(studioSeed);
  const index = timelineIndex(studioSeed.collections);
  const tracks = journeyTracks(studioSeed.collections);
  const view = deriveTimeline(index, { year: hijri(1) }, "historical-progress", "hijri");
  const plan = planJourneyYear(view, tracks, new Set());
  assert.deepEqual(plan.tracks.map(track => track.route.id),
    ["journey-abu-bakr-hijrah", "journey-prophet-hijrah"]);
  assert.deepEqual(plan.events.map(entry => entry.record.id),
    ["event-abyssinia", "event-hijrah-to-medina"]);
  // Two route links plus two documented stop-event links.
  assert.equal(index.links.routesByEvent.get("event-hijrah-to-medina")?.length, 4);
  assert.ok(plan.routes.every(route => route.interpretation === "stops-only" && !route.allowAnimation));
  assert.equal(routeFeatures(studioSeed, plan.routes).features.length, 0);
  for (const track of plan.tracks) {
    assert.ok(track.stages.slice(0, -1).every(stage => stage.kind === "gap"));
    const stop = track.stages.at(-1)!;
    assert.equal(stop.kind, "stop");
    assert.ok(stop.citationIds?.length);
    const held = sampleJourney(plan, stop.start + 1_000).get(track.route.id)!;
    assert.ok(held.currentStop?.id);
    assert.ok(held.currentStop.citationIds.length);
    assert.equal(held.marker, undefined);
  }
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
