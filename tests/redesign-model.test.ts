import assert from "node:assert/strict";
import { test } from "node:test";
import {
  TIME_END, dateToIndex, easternDigits, segmentState, territoriesAt, timeLabel, travellerPosition,
  type Place, type Stop,
} from "../src/redesign/model";
import { visitorData } from "../src/redesign/dto";

test("time axis runs al-Bi'tha to Rabi' I 11 AH with Meccan/Medinan labels", () => {
  assert.equal(timeLabel(0).era, "العهد المكي");
  assert.match(timeLabel(0).title, /من البعثة/);
  assert.equal(timeLabel(TIME_END).title, "ربيع الأول ١١ هـ");
  assert.equal(timeLabel(TIME_END).era, "العهد المدني");
  assert.equal(easternDigits(277), "٢٧٧");
});

test("scope: post-11 AH and pre-610 dates are excluded", () => {
  assert.equal(dateToIndex({ calendar: "hijri", kind: "point", date: { year: 40, precision: "year" } }), null);
  assert.equal(dateToIndex({ calendar: "gregorian", kind: "point", date: { year: 644, precision: "year" } }), null);
  assert.ok(dateToIndex({ calendar: "hijri", kind: "point", date: { year: 2, month: 9, precision: "month" } }) !== null);
});

test("territories change with time; Islamic state grows", () => {
  const early = territoriesAt(10).map(t => t.id);
  assert.ok(early.includes("quraysh") && !early.includes("islamic-1"));
  const late = territoriesAt(TIME_END).map(t => t.id);
  assert.ok(late.includes("islamic-3") && late.includes("ghassan") && late.includes("aksum"));
});

test("segment states: done dimmed, current glowing, future dotted", () => {
  assert.equal(segmentState(10, 20, 25), "done");
  assert.equal(segmentState(10, 20, 15), "current");
  assert.equal(segmentState(10, 20, 5), "future");
});

test("traveller dwells at stops then walks between them", () => {
  const places = new Map<string, Place>([
    ["a", { id: "a", name: "أ", type: "city", lng: 39, lat: 21 }],
    ["b", { id: "b", name: "ب", type: "city", lng: 40, lat: 24 }],
  ]);
  const stops: Stop[] = [
    { placeId: "a", index: 0, label: "بداية", approximate: true },
    { placeId: "b", index: 20, label: "وصول", approximate: true },
  ];
  assert.equal(travellerPosition(stops, places, 1)?.moving, false);
  const mid = travellerPosition(stops, places, 14)!;
  assert.equal(mid.moving, true);
  assert.ok(mid.lat > 21 && mid.lat < 24);
  assert.equal(travellerPosition(stops, places, 30)?.stop.label, "وصول");
});

test("visitor DTO is scoped to Meccan/Medinan with real places and stops", () => {
  const data = visitorData();
  assert.ok(data.places.length >= 5);
  assert.ok(data.events.every(e => e.index <= TIME_END));
  assert.ok(!data.events.some(e => e.id === "event-ali-death"));
  assert.ok(data.characters.some(c => c.id === "prophet-muhammad"));
  assert.ok((data.stops["prophet-muhammad"] ?? []).length >= 2);
});
