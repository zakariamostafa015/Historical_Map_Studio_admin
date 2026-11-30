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

test("the starter journeys play as two offset routes with one sourced year-level card", () => {
  const before = structuredClone(studioSeed);
  const index = timelineIndex(studioSeed.collections);
  const tracks = journeyTracks(studioSeed.collections);
  const view = deriveTimeline(index, { year: hijri(1) }, "historical-progress", "hijri");
  const plan = planJourneyYear(view, tracks, new Set());
  assert.equal(plan.tracks.length, 2);
  assert.equal(plan.events.length, 1);
  assert.equal(plan.events[0].record.id, "event-hijrah-to-medina");
  assert.equal(index.links.routesByEvent.get(plan.events[0].record.id)?.length, 2);
  const lines = routeFeatures(studioSeed, plan.routes).features;
  assert.ok(lines.every(line => line.properties.confidence === "illustrative"));
  assert.equal(new Set(lines.map(line => line.properties.color)).size, 2);
  assert.deepEqual(new Set(lines.filter(line => String(line.id).endsWith("leg-1")).map(line => line.properties.offset)), new Set([-3, 3]));
  const samples = sampleJourney(plan, 450);
  for (const [id, sample] of samples) {
    assert.ok(sample.marker);
    assert.equal(sample.ends.size, 1);
    assert.ok(sample.ends.get(`${id}-leg-1`)?.point);
  }
  assert.deepEqual(studioSeed, before);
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
