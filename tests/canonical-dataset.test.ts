import assert from "node:assert/strict";
import { test } from "node:test";
import { validateDataset } from "../src/domain/data-validation";
import { canonicalJson } from "../src/domain/data-transfer";
import { projectHome } from "../src/domain/home-curation";
import { discoveryPeriods } from "../src/domain/historical-period";
import { deriveTimeline, timelineIndex } from "../src/domain/timeline";
import { locationFeatures } from "../src/map/location-features";
import { publicDataset } from "../src/services/studio/public-dataset";
import { studioSeed } from "../src/services/studio/seed";

// The single canonical dataset in data/: what the deployed app shows and
// what every phase extends. No separate demo catalog exists.
const dataset = studioSeed;

test("canonical dataset has cited and connected places in all six periods", () => {
  const index = timelineIndex(dataset.collections);
  assert.equal(dataset.schemaVersion, 7);
  for (const period of discoveryPeriods) {
    const timeline = deriveTimeline(index, { period: period.id }, "historical-progress", "hijri");
    assert.ok(timeline.events.length > 0, period.id);
    assert.ok(timeline.locations.some(place => place.citationIds.length > 0), period.id);
  }
  const meccan = deriveTimeline(index, { period: "meccan" }, "historical-progress", "hijri");
  assert.ok(meccan.locations.some(place => place.id === "location-hira-cave" && place.geometry === null));
  assert.ok(!meccan.locations.some(place => place.id === "location-kufa"));
  const ali = deriveTimeline(index, { period: "ali" }, "historical-progress", "hijri");
  assert.ok(ali.locations.some(place => place.id === "location-kufa" && place.accuracy === "approximate"));
  assert.ok(!ali.events.some(({ record }) => record.id === "event-battle-of-badr"));
  const glyphs = locationFeatures(dataset.collections.locations).points.features.map(feature => feature.properties?.glyph);
  assert.ok(new Set(glyphs).size >= 4);
  assert.ok(dataset.collections.routes.every(route => !route.allowAnimation && route.interpretation === "stops-only"));
  assert.ok(dataset.collections["route-segments"].every(leg => leg.geometry === null));
});

test("canonical dataset preserves the v7 contract and safe v6 read projection", () => {
  for (const capability of [6, 7]) {
    const projected = publicDataset(dataset, capability);
    assert.equal(projected.schemaVersion, capability);
    const checked = validateDataset(JSON.parse(canonicalJson(projected)));
    assert.equal(checked.ok, true);
    if (checked.ok) assert.equal(canonicalJson(checked.data), canonicalJson(projected));
  }
  const home = projectHome(dataset);
  assert.deepEqual(home.issues, []);
  const media = home.items.find(item => item.id === "badr-view")?.artwork.media;
  assert.ok(media?.attribution.includes("Prof. Mortel"));
  assert.equal(media?.offline, false);
  assert.equal(media?.crop, false);
  const withoutPermission = structuredClone(dataset);
  withoutPermission.collections.media[0].allowPublicLink = false;
  assert.equal(projectHome(withoutPermission).items.find(item => item.id === "badr-view")?.artwork.media, undefined);
  // The Badr photo is withheld; the 10 honestly labelled public-domain
  // pattern placeholders remain public.
  assert.equal(publicDataset(withoutPermission, 7).collections.media.length, 10);
});

test("canonical dataset keeps every record from the former seed and catalog", () => {
  const rows = dataset.collections;
  // Counts after the 1 January 2027 Meccan/Medinan enrichment
  // (scripts/enrich-canonical-data.py) on top of the 30 December 2026
  // consolidation; every former record is preserved with its stable ID.
  assert.equal(rows.characters.length, 40);
  assert.equal(rows.events.length, 59);
  assert.equal(rows.citations.length, 347);
  assert.equal(rows.sources.length, 19);
  assert.equal(rows["event-participants"].length, 202);
  // The 19 illustrative QA route vertices from the old seed are the one
  // deliberate drop: waypoints may only exist on drawn legs, and the
  // cumulative catalog made every route stops-only and undrawn.
  assert.equal(rows["route-waypoints"].length, 0);
  assert.ok(rows["event-participants"].some(row => row.id === "assoc-battle-of-uhud-uthman-ibn-affan"));
  assert.ok(rows["event-participants"].some(row => row.id === "ux07-uthman-siege-ali"));
  const abuBakr = rows.characters.find(row => row.id === "abu-bakr-al-siddiq");
  assert.ok(abuBakr?.profile?.biography?.ar.length);
  assert.ok(rows.citations.some(row => row.id === "ux05-abu-bakr-saqifa"));
  assert.ok(rows.citations.some(row => row.id === "evidence-badr-chronology"));
  const badr = rows.events.find(row => row.id === "event-battle-of-badr");
  assert.equal(badr?.date.originalText, "2 AH / 624 CE");
  assert.ok(badr?.citationIds.includes("evidence-badr-chronology"));
  assert.ok(badr?.citationIds.includes("sira-badr"));
});
