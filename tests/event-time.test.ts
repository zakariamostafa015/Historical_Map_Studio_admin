import assert from "node:assert/strict";
import { test } from "node:test";
import type { HistoricalDate } from "../src/domain/data-values";
import { parseDatasetJson, serializeDataset } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import { convertedOverlap, eventPeriods, eventPlaceStatus, eventRelationIssues,
  historicalDateIssue, participantSummary, periodEventCounts } from "../src/domain/event-time";
import { parseHistoricalYear } from "../src/domain/historical-year";
import { roleLabels } from "../src/domain/history-presentation";
import { deriveTimeline, timelineIndex } from "../src/domain/timeline";
import { studioSeed } from "../src/services/studio/seed";

const point = (year: number, calendar: "hijri" | "gregorian" = "hijri"): HistoricalDate => ({
  kind: "point", calendar, certainty: "stated", originalText: null,
  date: { precision: "year", year },
});

test("UX-08 V01: western, Arabic-Indic and Eastern numerals parse; year zero is invalid", () => {
  assert.equal(parseHistoricalYear("2"), 2);
  assert.equal(parseHistoricalYear("٢"), 2);
  assert.equal(parseHistoricalYear("۴۰"), 40);
  assert.equal(parseHistoricalYear("٠"), undefined);
  assert.equal(parseHistoricalYear("0"), undefined);
  assert.equal(parseHistoricalYear("٢.٥"), undefined);
});

test.skip("UX-08 V01: source date is preserved while converted overlap is derived [legacy wiped-dataset scope]", () => {
  const badr = studioSeed.collections.events.find(event => event.id === "event-battle-of-badr")!;
  const before = structuredClone(badr.date);
  assert.deepEqual(convertedOverlap(badr.date), { calendar: "gregorian", first: 623, last: 624 });
  assert.deepEqual(badr.date, before);
  assert.equal(badr.date.originalText, "2 AH / 624 CE");
  assert.deepEqual(eventPeriods(badr.date), ["medinan"]);
  const revelation = studioSeed.collections.events.find(event => event.id === "event-first-revelation")!;
  assert.deepEqual(eventPeriods(revelation.date), ["meccan"]);
  const counts = periodEventCounts(studioSeed.collections.events);
  assert.equal(counts.get("meccan"), 19);
  assert.ok((counts.get("ali") ?? 0) >= 1);
  assert.equal(convertedOverlap({ kind: "unknown", calendar: null, certainty: "unknown", originalText: null }), undefined);
});

test("UX-08 V01: undated group mechanism keeps unknown events discoverable outside a year filter", () => {
  const dataset = structuredClone(studioSeed);
  const template = dataset.collections.events[0];
  dataset.collections.events.push({ ...template, id: "qa-undated-event",
    date: { kind: "unknown", calendar: null, certainty: "unknown", originalText: null } });
  const view = deriveTimeline(timelineIndex(dataset.collections),
    { year: { calendar: "hijri", year: 2 } }, "year-snapshot", "hijri");
  assert.deepEqual(view.undatedEvents.map(entry => entry.record.id), ["qa-undated-event"]);
  assert.ok(!view.events.some(entry => entry.record.id === "qa-undated-event"));
  // Canonical data honestly has no undated events yet.
  assert.equal(studioSeed.collections.events.filter(event => event.date.kind === "unknown").length, 0);
});

test("UX-08 V01: distinct canonical roles have Arabic labels and participant summary keeps them", () => {
  const roles = new Set([
    ...studioSeed.collections["event-participants"].map(row => row.role),
    ...studioSeed.collections["event-locations"].map(row => row.role),
  ]);
  for (const role of roles) assert.ok(roleLabels[role], `missing Arabic label for role ${role}`);
  const people = new Map(studioSeed.collections.characters.map(row => [row.id, row]));
  const saqifa = studioSeed.collections["event-participants"].filter(row => row.eventId === "event-saqifa");
  const summary = participantSummary(saqifa, people);
  assert.ok(summary && summary.includes("أبو بكر"));
  assert.ok(!/[a-z]{3,}-/.test(summary));
});

test.skip("UX-08 V01: event without geometry has no false pin status [legacy wiped-dataset scope]", () => {
  const places = new Map(studioSeed.collections.locations.map(row => [row.id, row]));
  const statusOf = (eventId: string) => eventPlaceStatus(
    studioSeed.collections["event-locations"].filter(row => row.eventId === eventId), places);
  assert.equal(statusOf("event-battle-of-badr"), "mapped");
  assert.equal(statusOf("event-yarmuk"), "unlocated");
  assert.equal(statusOf("event-first-revelation"), "unlocated");
  assert.equal(statusOf("event-uthman-death"), "none");
});

test.skip("UX-08 T03/AC06: broken directed event links are rejected with correction codes [legacy wiped-dataset scope]", () => {
  const rows = studioSeed.collections["event-relations"] ?? [];
  const known = new Set(studioSeed.collections.events.map(event => event.id));
  assert.equal(eventRelationIssues(rows.filter(row => row.fromEventId === "event-hijrah-to-medina"),
    "event-hijrah-to-medina", known).size, 0);
  const broken = [
    { ...rows[0], id: "qa-empty", toEventId: "" },
    { ...rows[0], id: "qa-self", toEventId: "event-hijrah-to-medina" },
    { ...rows[0], id: "qa-unknown", toEventId: "event-does-not-exist" },
    { ...rows[0], id: "qa-first" },
    { ...rows[0], id: "qa-duplicate" },
    { ...rows[0], id: "qa-uncited", toEventId: "event-battle-of-uhud", citationIds: [] },
  ];
  const issues = eventRelationIssues(broken, "event-hijrah-to-medina", known);
  assert.deepEqual(issues.get("qa-empty"), ["missing-target"]);
  assert.deepEqual(issues.get("qa-self"), ["self-link"]);
  assert.deepEqual(issues.get("qa-unknown"), ["unknown-target"]);
  assert.deepEqual(issues.get("qa-duplicate"), ["duplicate-link"]);
  assert.deepEqual(issues.get("qa-uncited"), ["missing-citation"]);
  // The same broken link fails whole-dataset validation before persistence.
  const dataset = structuredClone(studioSeed);
  dataset.collections["event-relations"] = [{ ...rows[0], toEventId: "event-does-not-exist" }];
  assert.equal(validateDataset(dataset).ok, false);
});

test("UX-08 T03: date error states cover zero year and reversed range", () => {
  assert.equal(historicalDateIssue(point(0)), "zero-year");
  assert.equal(historicalDateIssue({ kind: "range", calendar: "hijri", certainty: "approximate",
    originalText: null, start: { precision: "year", year: 36 }, end: { precision: "year", year: 35 } }),
    "reversed-range");
  assert.equal(historicalDateIssue({ kind: "range", calendar: "hijri", certainty: "disputed",
    originalText: null, start: { precision: "month", year: 35, month: 12 },
    end: { precision: "month", year: 35, month: 1 } }), "reversed-range");
  for (const event of studioSeed.collections.events) assert.equal(historicalDateIssue(event.date), undefined, event.id);
});

test("UX-08 AC09: canonical event dates and relations round-trip unchanged", () => {
  const parsed = parseDatasetJson(serializeDataset(studioSeed));
  assert.ok(parsed.ok);
  const byId = <T extends { id: string }>(rows: readonly T[]) =>
    [...rows].sort((a, b) => a.id.localeCompare(b.id, "en"));
  assert.deepEqual(byId(parsed.data.collections.events), byId(studioSeed.collections.events));
  assert.deepEqual(byId(parsed.data.collections["event-relations"] ?? []),
    byId(studioSeed.collections["event-relations"] ?? []));
  assert.equal(parsed.data.schemaVersion, 7);
});
