import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildJourneyData, buildTimeline, characterStops, footprintsAlong,
  familyTree, layoutFamilyTree, footprintsThrough, pointThrough, journeyBetween, journeyForEvent, dragBendPoint, pathHandles, pathMidpoint, pathPolyline, splitPathAt, statusLabel, waypointInsertIndex, medallionSizeAtZoom, namePlate, visiblePath, type JourneyData,
} from "../src/journey/model";
import { parseProposalsFile, proposalsToDraftPatch } from "../src/journey/proposals";

function fixture(): JourneyData {
  return buildJourneyData({
    characters: [
      { id: "a", name: { ar: "أ" }, biography: { ar: "" } },
      { id: "b", name: { ar: "ب" }, biography: { ar: "" } },
    ],
    locations: [
      { id: "mecca", name: { ar: "مكة" }, featureType: "city", geometry: { type: "Point", coordinates: [39.8, 21.4] } },
      { id: "medina", name: { ar: "المدينة" }, featureType: "city", geometry: { type: "Point", coordinates: [39.6, 24.5] } },
      { id: "badr", name: { ar: "بدر" }, featureType: "battlefield", geometry: { type: "Point", coordinates: [38.8, 23.8] } },
    ],
    events: [
      { id: "e1", title: { ar: "في مكة" }, summary: { ar: "" }, category: "religious", citationIds: [], mediaIds: [], date: { kind: "point", calendar: "gregorian", certainty: "approximate", date: { precision: "year", year: 610 } } },
      { id: "e2", title: { ar: "الهجرة" }, summary: { ar: "" }, category: "migration", citationIds: [], mediaIds: [], date: { kind: "point", calendar: "hijri", certainty: "stated", date: { precision: "year", year: 1 } } },
      { id: "e3", title: { ar: "حدث آخر في المدينة" }, summary: { ar: "" }, category: "political", citationIds: [], mediaIds: [], date: { kind: "point", calendar: "hijri", certainty: "stated", date: { precision: "year", year: 1, month: 6 } } },
      { id: "e4", title: { ar: "بدر" }, summary: { ar: "" }, category: "battle", citationIds: [], mediaIds: [], date: { kind: "point", calendar: "hijri", certainty: "stated", date: { precision: "year", year: 2 } } },
      { id: "e5", title: { ar: "عودة للمدينة" }, summary: { ar: "" }, category: "other", citationIds: [], mediaIds: [], date: { kind: "point", calendar: "hijri", certainty: "stated", date: { precision: "year", year: 9 } } },
    ],
    "event-participants": [
      { eventId: "e1", personId: "a" }, { eventId: "e2", personId: "a" },
      { eventId: "e3", personId: "a" }, { eventId: "e4", personId: "a" },
      { eventId: "e5", personId: "a" }, { eventId: "e4", personId: "b" },
    ],
    "event-locations": [
      { eventId: "e1", locationId: "mecca", role: "site" },
      { eventId: "e2", locationId: "mecca", role: "origin" },
      { eventId: "e2", locationId: "medina", role: "destination" },
      { eventId: "e3", locationId: "medina", role: "site" },
      { eventId: "e4", locationId: "badr", role: "site" },
      { eventId: "e5", locationId: "medina", role: "destination" },
    ],
    sources: [], citations: [], media: [], regions: [], "relationship-claims": [],
  });
}

test("stops merge consecutive same-place events and use the destination", () => {
  const data = fixture();
  const stops = characterStops(data, "a");
  assert.deepEqual(stops.map((s) => s.placeId), ["mecca", "medina", "badr", "medina"]);
  assert.deepEqual(stops[1].eventIds, ["e2", "e3"]); // merged, no journey between them
});

test("timeline has one step per event — empty months/years do not exist", () => {
  const data = fixture();
  const timeline = buildTimeline(data, ["a", "b"]);
  assert.deepEqual(timeline.map((s) => s.event.id), ["e1", "e2", "e3", "e4", "e5"]);
  // The 7 empty Hijri years between e4 (2H) and e5 (9H) produce no steps.
  assert.equal(timeline.length, 5);
  // A character alone only sees their own events.
  assert.deepEqual(buildTimeline(data, ["b"]).map((s) => s.event.id), ["e4"]);
});

test("one-path state machine: only the current segment, future never visible", () => {
  const data = fixture();
  const timeline = buildTimeline(data, ["a"]);
  // First stop: no path (nothing travelled yet), future paths hidden.
  assert.equal(visiblePath(data, "a", timeline[0]), null);
  // Arrival in Medina: path Mecca→Medina visible and stays after arrival.
  const hijrah = visiblePath(data, "a", timeline[1]);
  assert.deepEqual([hijrah?.fromName, hijrah?.toName], ["مكة", "المدينة"]);
  assert.deepEqual(visiblePath(data, "a", timeline[2]), hijrah); // same-place event keeps it
  // Next journey erases the previous path; only Medina→Badr exists now.
  const badr = visiblePath(data, "a", timeline[3]);
  assert.deepEqual([badr?.fromName, badr?.toName], ["المدينة", "بدر"]);
  // And the following journey replaces it again — never two paths at once.
  const back = visiblePath(data, "a", timeline[4]);
  assert.deepEqual([back?.fromName, back?.toName], ["بدر", "المدينة"]);
});

test("same-place events start no journey", () => {
  const data = fixture();
  const timeline = buildTimeline(data, ["a"]);
  assert.equal(journeyBetween(data, "a", timeline[1], timeline[2]), null);
  assert.ok(journeyBetween(data, "a", timeline[2], timeline[3]));
  assert.equal(journeyBetween(data, "a", timeline[3], timeline[2]), null); // backwards: no journey
});

test("footprints are many, small, alternating, and progress-gated", () => {
  const from: [number, number] = [39.8, 21.4];
  const to: [number, number] = [39.6, 24.5];
  assert.equal(footprintsAlong(from, to, 0).length, 0);
  const half = footprintsAlong(from, to, 0.5);
  const full = footprintsAlong(from, to, 1);
  assert.ok(full.length >= 20, `expected many footprints, got ${full.length}`);
  assert.ok(half.length < full.length);
  assert.deepEqual(full.slice(0, 4).map((f) => f.side), [1, -1, 1, -1]);
});

test("name plates and zoom-proportional medallion size", () => {
  assert.deepEqual(namePlate("umar-ibn-al-khattab", "عمر بن الخطاب"), { plateName: "عمر", plateTitle: "بن الخطاب" });
  assert.deepEqual(namePlate("x", "خديجة بنت خويلد"), { plateName: "خديجة", plateTitle: "بنت خويلد" });
  assert.equal(medallionSizeAtZoom(3.2), 41);
  assert.equal(medallionSizeAtZoom(4.35), 45);
  assert.equal(medallionSizeAtZoom(6), 59);
  assert.equal(medallionSizeAtZoom(10), 80);
  assert.ok(medallionSizeAtZoom(5) > 45 && medallionSizeAtZoom(5) < 59);
  const data = buildJourneyData({
    characters: ["gp", "dad", "mom", "me", "wife", "kid", "bro"].map((id) => ({ id, name: { ar: id }, biography: { ar: "" } })),
    locations: [], events: [], "event-participants": [], "event-locations": [],
    sources: [], citations: [], media: [], regions: [],
    "relationship-claims": [
      { fromPersonId: "gp", toPersonId: "dad", kind: "parentage", parentRole: "father" },
      { fromPersonId: "dad", toPersonId: "me", kind: "parentage", parentRole: "father" },
      { fromPersonId: "mom", toPersonId: "me", kind: "parentage", parentRole: "mother" },
      { fromPersonId: "dad", toPersonId: "bro", kind: "parentage", parentRole: "father" },
      { fromPersonId: "me", toPersonId: "wife", kind: "spouse" },
      { fromPersonId: "me", toPersonId: "kid", kind: "parentage", parentRole: "father" },
    ],
  });
  const tree = familyTree(data, "me")!;
  assert.deepEqual(tree.grandparents.map((c) => c.id), ["gp"]);
  assert.deepEqual(tree.parents.map((c) => c.id), ["dad", "mom"]);
  assert.deepEqual(tree.siblings.map((c) => c.id), ["bro"]);
  assert.deepEqual(tree.children.map((c) => c.id), ["kid"]);
});

test("EA-1 DTO carries sources, citations, media, status, alt names, icon", () => {
  const data = buildJourneyData({
    characters: [], events: [], regions: [], "relationship-claims": [],
    "event-participants": [], "event-locations": [],
    locations: [{ id: "medina", name: { ar: "المدينة المنورة" }, featureType: "city", editorialStatus: "approved", citationIds: ["c1"], geometry: { type: "Point", coordinates: [39.6, 24.5] } }],
    "location-names": [{ locationId: "medina", name: "يثرب" }],
    sources: [{ id: "s1", title: { ar: "الرحيق المختوم" }, editorialStatus: "published" }],
    citations: [{ id: "c1", sourceId: "s1", claim: { ar: "ادعاء" }, locator: { value: "ص ١٠" }, editorialStatus: "approved" }],
    media: [{ id: "m1", title: { ar: "صورة" }, url: "https://x/y.jpg", attribution: "أ", rights: "CC0" }],
  });
  assert.equal(data.sources[0].title, "الرحيق المختوم");
  assert.equal(data.citations[0].sourceTitle, "الرحيق المختوم");
  assert.equal(data.citations[0].locator, "ص ١٠");
  assert.equal(data.media[0].rights, "CC0");
  assert.deepEqual(data.places[0].alternativeNames, ["يثرب"]);
  assert.equal(data.places[0].icon, "mosque");
  assert.equal(statusLabel("in-review"), "قيد المراجعة");
});

test("EA-1 footprints follow admin waypoints", () => {
  const prints = footprintsThrough([[39.8, 21.4], [40.5, 23], [39.6, 24.5]], 1);
  assert.ok(prints.length > 10);
  assert.ok(prints.some((f) => f.coord[0] > 40)); // bows inland via waypoint, not straight over sea
  assert.equal(footprintsThrough([[0, 0], [1, 1]], 0).length, 0);
});

test("EA-3 proposals import as in-review draft records", () => {
  const proposals = parseProposalsFile(JSON.stringify({ proposals: [
    { kind: "event", summary: "حدث", payload: { id: "e9", title: "حدث جديد", story: "", category: "other", date: {}, placeId: "mecca", participantIds: ["a"], citationIds: ["c1"] } },
    { kind: "journey", summary: "مسار", payload: { eventId: "e9", waypoints: [[40, 23]] } },
    { kind: "citation", summary: "استشهاد", payload: { id: "c9", sourceId: "s1", locator: "ص ١", claim: "ادعاء" } },
  ] }));
  const patch = proposalsToDraftPatch(proposals, new Date("2027-01-02T00:00:00Z"));
  assert.equal(patch.editorialStatus, "in-review");
  assert.equal(patch.collections.events[0].editorialStatus, "in-review");
  assert.deepEqual(patch.collections.events[0].citationIds, ["c1"]);
  assert.equal(patch.collections["event-participants"].length, 1);
  assert.equal(patch.journeyWaypoints[0].eventId, "e9");
  assert.throws(() => parseProposalsFile("{}"));
  assert.throws(() => parseProposalsFile(JSON.stringify({ proposals: [{ kind: "hack", payload: {} }] })));
});

test("EA-4 medallion point follows waypoints", () => {
  const mid = pointThrough([[39.8, 21.4], [40.5, 23], [39.6, 24.5]], 0.5);
  assert.ok(mid[0] > 40);
  assert.deepEqual(pointThrough([[0, 0], [2, 0]], 1), [2, 0]);
});

test("path editor edits the existing generated journey, not a new one", () => {
  const data = fixture();
  const hijrah = journeyForEvent(data, "e2");
  assert.deepEqual([hijrah?.fromName, hijrah?.toName], ["مكة", "المدينة"]);
  assert.equal(journeyForEvent(data, "e1"), null); // first stop: no path
  assert.equal(journeyForEvent(data, "e3"), null); // same place: no path to edit
  const points: [number, number][] = [hijrah!.from, [41, 23], hijrah!.to];
  const line = pathPolyline(points);
  assert.deepEqual(line[0], hijrah!.from);
  assert.deepEqual(line[line.length - 1], hijrah!.to);
  assert.ok(line.some((c) => Math.abs(c[0] - 41) < 0.01 && Math.abs(c[1] - 23) < 0.01));
  assert.equal(pathHandles(points).length, 2); // one handle per leg, on the path
  // A click near the second leg inserts there, keeping waypoint order.
  assert.equal(waypointInsertIndex(points, [40.2, 24]), 1);
  assert.equal(waypointInsertIndex(points, [40.4, 22.2]), 0);
});

test("family tree layout never overlaps, every family shape", () => {
  const mk = (ids: string[], rels: [string, string, string, string?][]) => buildJourneyData({
    characters: ids.map((id) => ({ id, name: { ar: id === "me" ? "شخصية باسم طويل جدًا بن فلان بن فلان" : id }, biography: { ar: "" } })),
    locations: [], events: [], "event-participants": [], "event-locations": [],
    sources: [], citations: [], media: [], regions: [],
    "relationship-claims": rels.map(([fromPersonId, toPersonId, kind, parentRole]) =>
      ({ fromPersonId, toPersonId, kind, parentRole })),
  });
  const check = (data: ReturnType<typeof mk>, label: string) => {
    const layout = layoutFamilyTree(familyTree(data, "me")!);
    for (const node of layout.nodes) {
      assert.ok(node.x - layout.nodeW / 2 >= 0 && node.x + layout.nodeW / 2 <= layout.width,
        `${label}: ${node.person.id} clipped horizontally`);
      assert.ok(node.y - layout.nodeH / 2 >= 0 && node.y + layout.nodeH / 2 <= layout.height,
        `${label}: ${node.person.id} clipped vertically`);
    }
    for (let i = 0; i < layout.nodes.length; i++) {
      for (let j = i + 1; j < layout.nodes.length; j++) {
        const a = layout.nodes[i]; const b = layout.nodes[j];
        const overlap = Math.abs(a.x - b.x) < layout.nodeW && Math.abs(a.y - b.y) < layout.nodeH;
        assert.ok(!overlap, `${label}: ${a.person.id} overlaps ${b.person.id}`);
      }
    }
    return layout;
  };
  // No family at all.
  assert.equal(check(mk(["me"], []), "alone").nodes.length, 1);
  // Single parent, missing other parent.
  check(mk(["me", "dad"], [["dad", "me", "parentage", "father"]]), "single parent");
  // Grandparents both sides + great-grandparents (deep ancestry).
  check(mk(
    ["me", "dad", "mom", "pgf", "pgm", "mgf", "mgm", "ggf", "ggm"],
    [["dad", "me", "parentage", "father"], ["mom", "me", "parentage", "mother"],
     ["pgf", "dad", "parentage", "father"], ["pgm", "dad", "parentage", "mother"],
     ["mgf", "mom", "parentage", "father"], ["mgm", "mom", "parentage", "mother"],
     ["ggf", "pgf", "parentage", "father"], ["ggm", "pgf", "parentage", "mother"]],
  ), "deep ancestry");
  // Many spouses, many children by different mothers, siblings.
  const wives = ["w1", "w2", "w3", "w4"];
  const kids = Array.from({ length: 9 }, (_, i) => `k${i}`);
  const sibs = ["s1", "s2", "s3"];
  const layout = check(mk(
    ["me", "dad", "mom", ...wives, ...kids, ...sibs],
    [["dad", "me", "parentage", "father"], ["mom", "me", "parentage", "mother"],
     ...sibs.map((s): [string, string, string, string] => ["dad", s, "parentage", "father"]),
     ...wives.map((w): [string, string, string] => ["me", w, "spouse"]),
     ...kids.flatMap((k, i): [string, string, string, string][] => [
       ["me", k, "parentage", "father"],
       [wives[i % wives.length], k, "parentage", "mother"],
     ])],
  ), "many spouses/children/siblings");
  assert.equal(layout.groupLabels.length, 4); // children grouped by mother
  assert.ok(layout.width > 900); // grows + scrolls instead of overlapping
});

test("EA-11 bend drag moves one point only; split is explicit", () => {
  // No waypoints: dragging the midpoint creates exactly one point.
  assert.deepEqual(dragBendPoint([], [41, 23]), [[41, 23]]);
  // Existing waypoints: count never changes, only the middle moves.
  const before: [number, number][] = [[40, 22], [41, 23], [40, 24]];
  const after = dragBendPoint(before, [42, 23]);
  assert.equal(after.length, 3);
  assert.deepEqual(after[1], [42, 23]);
  assert.deepEqual([after[0], after[2]], [before[0], before[2]]);
  assert.deepEqual(pathMidpoint([40, 20], [42, 24]), [41, 22]);
  // Explicit split inserts one more, in order.
  const split = splitPathAt([39, 21], [[41, 23]], [39, 25], [40.2, 24]);
  assert.equal(split.length, 2);
  assert.deepEqual(split[1], [40.2, 24]);
});
