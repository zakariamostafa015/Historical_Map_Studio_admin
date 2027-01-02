import assert from "node:assert/strict";
import { test } from "node:test";
import type { HistoricalDate } from "../src/domain/data-values";
import { historicalDateYears, historicalYearAnchor, historicalYearAtAnchor, parseHistoricalYear, playbackYearAnchor,
  stepHistoricalYear, type HistoricalYear } from "../src/domain/historical-year";
import { deriveTimeline, timelineBounds, timelineIndex, type TimelineFilters, type TimelineMode } from "../src/domain/timeline";
import { routeFeatures } from "../src/map/route-features";
import { studioSeed } from "../src/services/studio/seed";
import { mapOnlySeed } from "./fixtures/map-only-seed";
import { makeValleyRoutes, valleyRouteIds } from "./fixtures/route-scenarios";

const point = (year: number) => ({ year, precision: "year" } as const);
const hijri = (year: number): HistoricalYear => ({ year, calendar: "hijri" });
const dated = (year: number): Extract<HistoricalDate, { kind: "point" }> => ({
  kind: "point", calendar: "hijri", certainty: "stated", originalText: null, date: point(year),
});
const ids = (rows: { record: { id: string } }[]) => rows.map(({ record }) => record.id);

test("timeline calendar spans retain precision and preserve the anchor across calendar switches", () => {
  const from = hijri(1);
  const anchor = historicalYearAnchor(from);
  assert.deepEqual(historicalYearAtAnchor(anchor, "gregorian"), { calendar: "gregorian", year: 622 });
  assert.deepEqual(historicalYearAtAnchor(anchor, "hijri"), from);
  const sourceAnchor = { day: anchor, calendar: "hijri" } as const;
  assert.equal(playbackYearAnchor(sourceAnchor, { calendar: "gregorian", year: 622 }), sourceAnchor);
  assert.equal(playbackYearAnchor(sourceAnchor, { calendar: "gregorian", year: 623 }).calendar, "gregorian");
  assert.equal(stepHistoricalYear(1, -1), -1);
  assert.equal(stepHistoricalYear(-1, 1), 1);
  assert.equal(parseHistoricalYear("−١"), -1);
  assert.equal(parseHistoricalYear("۳"), 3);
  assert.equal(parseHistoricalYear("٠"), undefined);
  assert.equal(parseHistoricalYear("1.5"), undefined);
  assert.deepEqual(historicalDateYears(dated(1), "gregorian"), { first: 622, last: 623 });
  const source = { ...dated(1), date: { year: 1, precision: "month", month: 1 } } as const;
  assert.deepEqual(historicalDateYears(source, "gregorian"), { first: 622, last: 622 });
  assert.deepEqual(historicalDateYears({ ...source, estimatedOverlap: {
    calendar: "gregorian", start: point(621), end: point(622), method: "Fixture projection",
  } }, "gregorian"), { first: 621, last: 622 });
});

test("progress retains independent shared-route traces and snapshot hides earlier records", () => {
  const dataset = makeValleyRoutes();
  const rows = dataset.collections;
  const sharedEvent = rows.events.find(event => event.id === "qa-valley-founding-record")!;
  sharedEvent.date = dated(1);
  rows.events.push({ ...sharedEvent, id: "qa-second-same-year" });
  const range = rows.events.find(event => event.id !== sharedEvent.id && event.id !== "qa-second-same-year")!;
  range.date = { kind: "range", calendar: "hijri", certainty: "approximate", originalText: null, start: point(2), end: point(3) };
  rows.events.push({ ...range, id: "qa-unknown", date: { kind: "unknown", calendar: null, certainty: "unknown", originalText: null } });
  for (const route of rows.routes) {
    if (route.id === valleyRouteIds.narrator || route.id === valleyRouteIds.scribe) route.date = dated(1);
  }
  const before = structuredClone(dataset);
  const index = timelineIndex(rows);
  const view = (year: number, mode: TimelineMode = "historical-progress", filters: TimelineFilters = {}) =>
    deriveTimeline(index, { ...filters, year: hijri(year) }, mode, "hijri");

  const first = view(1);
  assert.deepEqual(ids(first.events), ["qa-second-same-year", sharedEvent.id].sort());
  assert.deepEqual(ids(first.routes), [valleyRouteIds.narrator, valleyRouteIds.scribe]);
  assert.equal(first.events.filter(entry => entry.record.id === sharedEvent.id).length, 1);
  const traces = routeFeatures(dataset, first.routes.map(entry => entry.record), new Set([valleyRouteIds.narrator, valleyRouteIds.scribe]));
  assert.equal(traces.features.length, 2);
  assert.ok(traces.features.every(feature => feature.properties.selected));
  assert.ok(first.locations.some(place => place.id === valleyRouteIds.unlocated && !place.geometry));
  assert.equal(view(2).events.find(row => row.record.id === sharedEvent.id)?.time, "earlier");
  assert.equal(view(2).events.find(row => row.record.id === range.id)?.time, "current");
  assert.equal(view(3, "year-snapshot").events[0].record.id, range.id);
  assert.equal(view(3, "year-snapshot").routes.length, 0);
  assert.equal(view(4, "year-snapshot").events.length, 0);
  assert.equal(view(4, "historical-progress").events.find(row => row.record.id === range.id)?.time, "earlier");
  assert.equal(view(1, "year-snapshot", { category: "battle" }).events.length, 0);
  assert.equal(view(1, "year-snapshot", { category: "battle" }).routes.length, 2);
  const narratorOnly = view(1, "year-snapshot", { personId: "qa-valley-narrator", routeConfidence: "documented" });
  assert.deepEqual(ids(narratorOnly.events), [sharedEvent.id]);
  assert.deepEqual(ids(narratorOnly.routes), [valleyRouteIds.narrator]);
  assert.deepEqual(ids(view(1, "year-snapshot", { routeConfidence: "disputed" }).routes), []);
  assert.deepEqual(ids(first.undatedRoutes), [valleyRouteIds.return]);
  assert.deepEqual(ids(first.undatedEvents), ["qa-unknown"]);
  assert.deepEqual(timelineBounds(index.dates, "hijri"), { first: 1, last: 100 });
  assert.deepEqual(dataset, before);
});

test.skip("region periods remain a year snapshot in the canonical dataset [legacy wiped-dataset scope]", () => {
  const index = timelineIndex(makeValleyRoutes().collections);
  const era = index.collections.regions[0].era?.ar;
  assert.equal(deriveTimeline(index, { era, year: hijri(6) }, "historical-progress", "hijri").regions.length, 1);
  assert.equal(deriveTimeline(index, { era, year: hijri(101) }, "historical-progress", "hijri").regions.length, 0);
  const seed = timelineIndex(studioSeed.collections);
  const overview = deriveTimeline(seed, {}, "historical-progress", "hijri");
  assert.deepEqual(overview.regions.map(entry => entry.record.id), ["hijaz", "region-sham"]);
  assert.equal(overview.events.length, 59);
  assert.equal(overview.undatedEvents.length, 0);
  // First bound reaches the Prophet's birth (c. 570 CE) after enrichment.
  assert.deepEqual(timelineBounds(seed.dates, "hijri"), { first: -55, last: 40 });
  const snapshot = deriveTimeline(seed, { year: hijri(1) }, "year-snapshot", "hijri");
  assert.deepEqual(snapshot.events.map(entry => entry.record.id),
    ["event-abyssinia", "event-musab-in-medina", "event-aqaba-second",
      "event-first-adhan", "event-hijrah-to-medina", "event-muakhah",
      "event-prophets-mosque"]);
  assert.deepEqual([snapshot.routes.length, snapshot.locations.length, snapshot.regions.length], [4, 23, 1]);
  assert.equal(snapshot.undatedRegions.length, 0);
  assert.deepEqual(timelineBounds(timelineIndex(mapOnlySeed.collections).dates, "hijri"), { first: -13, last: 23 });
});

test("shared event filtering requires every selected participant and preserves distinct roles and undated entries", () => {
  const { collections } = makeValleyRoutes();
  const shared = collections.events.find(event => event.id === "qa-valley-founding-record")!;
  const solo = collections.events.find(event => event.id === "qa-valley-expansion-record")!;
  shared.date = { kind: "range", calendar: "hijri", certainty: "approximate", originalText: "مدى تجريبي",
    start: { year: -1, month: 12, precision: "month" }, end: { year: 1, month: 1, precision: "month" } };
  solo.date = dated(1);
  const undated = { ...shared, id: "qa-shared-undated", date: { kind: "unknown", calendar: null, certainty: "unknown", originalText: null } } as const;
  collections.events.push(undated);
  const originalRoles = collections["event-participants"].filter(row => row.eventId === shared.id);
  assert.equal(originalRoles.length, 2);
  collections["event-participants"].push({ ...originalRoles[0], id: "qa-extra-role", role: "witness" },
    ...originalRoles.map((row, index) => ({ ...row, eventId: undated.id, id: `qa-undated-role-${index}` })));
  const index = timelineIndex(collections);
  const personIds = originalRoles.map(row => row.personId);
  const any = deriveTimeline(index, { year: hijri(1), personIds }, "year-snapshot", "hijri");
  assert.deepEqual(ids(any.events), [shared.id, solo.id]);
  const sharedEventsOnly = true;
  const filters = { personIds, sharedEventsOnly };
  const snapshot = deriveTimeline(index, { ...filters, year: hijri(1) }, "year-snapshot", "hijri");
  assert.deepEqual(ids(snapshot.events), [shared.id]);
  assert.deepEqual(ids(snapshot.undatedEvents), [undated.id]);
  assert.equal(index.links.participantsByEvent.get(shared.id)?.length, 3);
  assert.equal(deriveTimeline(index, { ...filters, year: hijri(2) }, "year-snapshot", "hijri").events.length, 0);
  assert.equal(deriveTimeline(index, { ...filters, year: hijri(2) }, "historical-progress", "hijri").events[0].time, "earlier");
  const converted = deriveTimeline(index, { ...filters, year: { calendar: "gregorian", year: 622 } }, "year-snapshot", "gregorian");
  assert.equal(converted.events[0].estimated, true);
  assert.deepEqual(converted.events[0].record.date, shared.date);
});
