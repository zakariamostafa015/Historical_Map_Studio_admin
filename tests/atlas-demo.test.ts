import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { validateDataset } from "../src/domain/data-validation";
import { canonicalJson } from "../src/domain/data-transfer";
import { projectHome } from "../src/domain/home-curation";
import { discoveryPeriods } from "../src/domain/historical-period";
import { deriveTimeline, timelineIndex } from "../src/domain/timeline";
import { locationFeatures } from "../src/map/location-features";
import { assertAtlasDemoOperation } from "../src/services/studio/atlas-demo";
import { publicDataset } from "../src/services/studio/public-dataset";

const path = "docs/product-reimagining/ux-04/data/atlas-demo-v7.json";

function demoDataset() {
  const result = validateDataset(JSON.parse(readFileSync(path, "utf8")));
  if (!result.ok) assert.fail(JSON.stringify(result.issues));
  return result.data;
}

test("historical Atlas fixture has cited and connected places in all six periods", () => {
  const demo = demoDataset();
  const index = timelineIndex(demo.collections);
  assert.equal(demo.schemaVersion, 7);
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
  const glyphs = locationFeatures(demo.collections.locations).points.features.map(feature => feature.properties?.glyph);
  assert.ok(new Set(glyphs).size >= 4);
  assert.ok(demo.collections.routes.every(route => !route.allowAnimation && route.interpretation === "stops-only"));
  assert.ok(demo.collections["route-segments"].every(leg => leg.geometry === null));
});

test("historical Atlas fixture preserves the v7 contract and safe v6 read projection", () => {
  const demo = demoDataset();
  for (const capability of [6, 7]) {
    const projected = publicDataset(demo, capability);
    assert.equal(projected.schemaVersion, capability);
    const checked = validateDataset(JSON.parse(canonicalJson(projected)));
    assert.equal(checked.ok, true);
    if (checked.ok) assert.equal(canonicalJson(checked.data), canonicalJson(projected));
  }
  const home = projectHome(demo);
  assert.deepEqual(home.issues, []);
  const media = home.items.find(item => item.id === "badr-view")?.artwork.media;
  assert.ok(media?.attribution.includes("Prof. Mortel"));
  assert.equal(media?.offline, false);
  assert.equal(media?.crop, false);
  const withoutPermission = structuredClone(demo);
  withoutPermission.collections.media[0].allowPublicLink = false;
  assert.equal(projectHome(withoutPermission).items.find(item => item.id === "badr-view")?.artwork.media, undefined);
  assert.equal(publicDataset(withoutPermission, 7).collections.media.length, 0);
});

test("isolated demo allows revisioned private edits and refuses release and bulk import", () => {
  for (const operation of ["edit", "review", "rollback", "preview-import"] as const) {
    assert.doesNotThrow(() => assertAtlasDemoOperation({ operation }));
  }
  for (const operation of ["publish", "rollback-publication", "apply-import"] as const) {
    assert.throws(() => assertAtlasDemoOperation({ operation }), /private edits and review/);
  }
});
