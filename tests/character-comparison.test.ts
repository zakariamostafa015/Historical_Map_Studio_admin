import assert from "node:assert/strict";
import { test } from "node:test";
import { comparisonHash, comparisonIdsFromHash, comparisonRoster, projectComparison, type ComparisonPeriod } from "../src/domain/character-comparison";
import { upgradeSnapshot } from "../src/domain/data-transfer";
import type { HistoricalDate } from "../src/domain/data-values";
import type { StudioRecord } from "../src/domain/studio-data";
import { legacyV1Dataset } from "./fixtures/legacy-dataset";

const [first, second, third, fourth, fifth, elder, other] = ["qa-first", "qa-second", "qa-third", "qa-fourth", "qa-fifth", "qa-elder", "qa-other"];
const people = [first, second, third, fourth, fifth, elder, other];
const at = "2026-12-13T12:00:00.000Z";
const meta = { schemaVersion: 1, createdAt: at, updatedAt: at, revision: 1, editorialStatus: "published" } as const;
const citationIds = legacyV1Dataset.collections.citations.slice(0, 3).map(row => row.id);
const historical = { confidence: "documented", citationIds: [citationIds[0]] } as const;
const date: HistoricalDate = { kind: "point", calendar: "hijri", date: { precision: "month", year: 5, month: 4 },
  certainty: "approximate", originalText: "في ربيع الآخر" };
const undated: HistoricalDate = { kind: "unknown", certainty: "unknown", calendar: null, originalText: null };
const period = { calendar: "hijri", mode: "historical-progress" } satisfies ComparisonPeriod;
const characters: StudioRecord<"characters">[] = people.map(id => ({ ...meta, id, name: { ar: id }, aliases: [],
  color: "#253840", citationIds: [] }));

function comparisonFixture(version: 1 | 2 | 3 | 4 = 4) {
  const dataset = version === 1 ? structuredClone(legacyV1Dataset) : upgradeSnapshot(legacyV1Dataset, version);
  const rows = dataset.collections;
  rows.characters.push(...characters);
  const event = { ...meta, ...historical, citationIds: [citationIds[0]], id: "qa-event", category: "other",
    title: { ar: "حدث تجريبي" }, summary: { ar: "وصف تجريبي" }, date } satisfies StudioRecord<"events">;
  rows.events.push(event, { ...event, id: "qa-undated-event", date: undated });
  rows["event-participants"].push(...[second, first, first].map((personId, index) => ({
    ...meta, id: "qa-role-" + index, eventId: "qa-event", role: ["scribe", "speaker", "witness"][index],
    personId, citationIds: [citationIds[index]],
  })), { ...meta, id: "qa-undated-role", eventId: "qa-undated-event", personId: second, role: "scribe", citationIds: [citationIds[1]] });
  const place = { ...rows.locations[0], id: "qa-site", geometry: null };
  rows.locations.push(place);
  rows["person-locations"].push(...[first, second].map((personId, index) => ({
    ...meta, confidence: "approximate" as const, id: "qa-stay-" + index,
    personId, locationId: place.id, role: "stay", date: index ? undated : date, citationIds: [citationIds[index]],
  })));
  const endpoints = { startLocationId: rows.locations[0].id, endLocationId: rows.locations[1].id,
    waypointIds: [], geometry: null, citationIds: [citationIds[0]], confidence: "documented" } as const;
  rows["shared-route-legs"].push({ ...meta, ...endpoints, waypointIds: [], citationIds: [citationIds[0]], id: "qa-shared",
    title: { ar: "مرحلة مشتركة" }, status: "undrawn" });
  for (const [index, personId] of [second, first, first].entries()) {
    const id = "qa-route-" + index;
    const link = "qa-leg-" + index;
    rows.routes.push({ ...meta, id, personId, date, confidence: "documented", citationIds: [citationIds[index]], title: { ar: id },
      interpretation: "stops-only", visible: index < 2, allowAnimation: false, sourceIds: [], segmentIds: [link] });
    rows["route-segments"].push({ ...meta, ...endpoints, waypointIds: [], citationIds: [citationIds[index]],
      id: link, routeId: id, sequence: 0, status: "shared", sharedLegId: "qa-shared", sharedDirection: index ? "forward" : "reverse" });
  }
  if (rows["relationship-claims"]) {
    for (const [index, fromPersonId] of [elder, other].entries()) {
      for (const toPersonId of [first, second, third]) {
        rows["relationship-claims"].push({ ...meta, ...historical, id: fromPersonId + "-" + toPersonId,
          fromPersonId, toPersonId, kind: "parentage", citationIds: [citationIds[index]] });
      }
    }
    for (const toPersonId of [first, second, third]) {
      rows["relationship-claims"].push({ ...meta, ...historical, id: fourth + "-" + toPersonId, fromPersonId: fourth,
        toPersonId, kind: "parentage", confidence: "disputed", disputeId: "qa-dispute", citationIds: [citationIds[0]] });
    }
  }
  return dataset;
}

test("comparison links keep canonical order, cap available people, and tolerate missing and malformed IDs", () => {
  const ids = comparisonIdsFromHash("#compare=qa-gone,qa-second,qa-second,bad%2Cid,qa-first,qa-third,qa-fourth,qa-fifth");
  assert.ok(ids);
  const selected = comparisonRoster(characters, ids);
  assert.deepEqual(selected.people.map(person => person.id), [second, first, third, fourth]);
  assert.equal(selected.unavailable, true);
  assert.equal(selected.overLimit, true);
  assert.equal(comparisonHash([second, first, first, third, fourth, fifth]), "#compare=qa-second,qa-first,qa-third,qa-fourth");
  assert.deepEqual(comparisonIdsFromHash("#compare=../private,%00"), []);
  assert.deepEqual(comparisonIdsFromHash("#compare=" + "a".repeat(4097)), []);
  assert.equal(comparisonIdsFromHash("#character=qa-first"), undefined);
});

test("comparison groups each event and place once with independent evidence, dates and visibility across v1–v4", () => {
  for (const version of [1, 2, 3, 4] as const) {
    const fixture = comparisonFixture(version);
    const result = projectComparison(fixture, [second, first], period);
    assert.deepEqual(result.events.map(row => [row.record.id, row.shared, row.timing.time]), [
      ["qa-event", true, "overview"], ["qa-undated-event", false, "undated"],
    ]);
    assert.deepEqual(result.events[0].participants.map(role => role.citationIds[0]), citationIds);
    assert.equal(result.places[0].record.geometry, null);
    assert.equal(result.places[0].shared, true);
    assert.equal(result.places[0].dated[0].stay.personId, first);
    assert.equal(result.places[0].undated[0].stay.personId, second);
    assert.deepEqual(result.journeys.map(row => row.record.id), ["qa-route-0", "qa-route-1"]);
    assert.deepEqual(result.sharedLegs[0].uses.map(use => use.personId), [second, first]);
    const year = { calendar: "hijri", year: 6 } as const;
    const snapshot = projectComparison(fixture, [second, first], { ...period, mode: "year-snapshot", year });
    assert.deepEqual(snapshot.events.map(row => row.record.id), ["qa-undated-event"]);
    assert.deepEqual(snapshot.places[0].dated, []);
    assert.equal(snapshot.places[0].shared, false);
    assert.deepEqual(snapshot.sharedLegs, []);
    assert.equal(projectComparison(fixture, [second, first], { ...period, year }).events[0].timing.time, "earlier");
    assert.equal(result.ancestry.length, version === 4 ? 2 : 0);
  }
});

test("three-person nearest ancestry retains all ties and excludes disputed edges regardless of collection order", () => {
  const fixture = comparisonFixture();
  const selected = [third, first, second];
  const result = projectComparison(fixture, selected, period);
  assert.deepEqual(result.ancestry.map(row => row.id), [elder, other]);
  assert.deepEqual(result.ancestry[0].paths.map(path => path[0].toPersonId), selected);
  for (const records of Object.values(fixture.collections)) records.reverse();
  assert.deepEqual(projectComparison(fixture, selected, period), result);
  assert.deepEqual(projectComparison(fixture, [third, "qa-absent"], period).ancestry, []);
});

test("direct relations retain evidence and event sites do not become personal places", () => {
  const fixture = comparisonFixture();
  const rows = fixture.collections;
  const claims = rows["relationship-claims"]!;
  claims.push({ ...meta, ...historical, id: "qa-spouses", kind: "spouse",
    fromPersonId: first, toPersonId: second, citationIds: [citationIds[0]] });
  claims.push({ ...meta, ...historical, id: "qa-missing-claim", kind: "spouse",
    fromPersonId: elder, toPersonId: first, citationIds: ["qa-missing-citation"] });
  rows["event-locations"].push({ ...meta, ...historical, id: "qa-event-site",
    eventId: "qa-event", locationId: rows.locations[0].id, role: "site", citationIds: [citationIds[0]] });
  const pair = projectComparison(fixture, [second, first], period);
  assert.deepEqual(pair.direct.map(claim => claim.id), ["qa-spouses"]);
  assert.deepEqual(pair.events[0].sites.map(site => site.association.id), ["qa-event-site"]);
  assert.deepEqual(pair.places.map(place => place.record.id), ["qa-site"]);
  const childAndAncestor = projectComparison(fixture, [elder, first], period);
  assert.deepEqual(childAndAncestor.direct.map(claim => claim.id), [`${elder}-${first}`]);
  assert.deepEqual(childAndAncestor.ancestry.map(row => row.id), [elder]);
  assert.deepEqual(childAndAncestor.sharedAncestors, []);
});
