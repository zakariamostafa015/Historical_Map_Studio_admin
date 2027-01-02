import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyMediaReplacement, mediaDisplay, mediaReplacementImpact, mediaUsages,
} from "../src/domain/media-usage";
import { dashboardCounts, studioNextTask } from "../src/domain/studio-tasks";
import { validateDataset } from "../src/domain/data-validation";
import { projectHome } from "../src/domain/home-curation";
import { studioSeed } from "../src/services/studio/seed";
import { curationFixture } from "./fixtures/ux03-curation";

// UX-10 V01: unified Studio counts/next task and cross-feature media
// usage, rights fallbacks and replacement impact. Canonical assertions
// use the one dataset in data/; denied/missing cases use the synthetic
// fixture only.

test.skip("canonical media reconciles every dependent use across features [legacy wiped-dataset scope]", () => {
  const uses = mediaUsages(studioSeed, "media-badr-modern");
  assert.deepEqual(uses.map(use => use.kind === "record" ? `${use.collection}:${use.id}` : `home:${use.itemId}`),
    ["events:event-battle-of-badr", "locations:location-badr", "home:badr-view"]);
  const home = uses.find(use => use.kind === "home");
  assert.equal(home?.kind === "home" && home.fallbackIcon, "flag");
  const asset = studioSeed.collections.media[0];
  const display = mediaDisplay(studioSeed, asset);
  assert.equal(display.publicLink, true);
  assert.equal(display.embed, true);
  assert.equal(display.crop, false);
  assert.equal(display.offline, false);
  assert.ok(display.issues.includes("crop-denied"));
  assert.ok(display.issues.includes("offline-denied"));
});

test("denied rights, missing credit and invalid crop fail closed to fallbacks", () => {
  const dataset = curationFixture();
  const denied = dataset.collections.media.find(row => row.id === "ux03-private-media")!;
  const deniedDisplay = mediaDisplay(dataset, denied);
  assert.equal(deniedDisplay.publicLink, false);
  assert.equal(deniedDisplay.embed, false);
  assert.ok(deniedDisplay.issues.includes("public-link-denied"));
  assert.ok(deniedDisplay.issues.includes("embed-denied"));

  const broken = structuredClone(dataset);
  const asset = broken.collections.media.find(row => row.id === "ux03-image")!;
  asset.attribution = " ";
  asset.rights = "";
  const brokenDisplay = mediaDisplay(broken, asset);
  assert.ok(brokenDisplay.issues.includes("missing-attribution"));
  assert.ok(brokenDisplay.issues.includes("missing-rights"));
  // Home artwork falls back to the illustrated icon, never the image.
  const featured = projectHome(broken).items.find(item => item.id === "ux03-featured");
  assert.equal(featured?.artwork.media, undefined);
  assert.equal(featured?.artwork.icon, "user");

  const noProof = structuredClone(dataset);
  const proofAsset = noProof.collections.media.find(row => row.id === "ux03-image")!;
  assert.equal(proofAsset.schemaVersion, 2);
  if (proofAsset.schemaVersion === 2) proofAsset.homeUse.citationIds = [];
  assert.ok(mediaDisplay(noProof, proofAsset).issues.includes("missing-rights-proof"));
  assert.equal(mediaDisplay(noProof, proofAsset).embed, false);
});

test("replacement impact lists dependent uses and lost rights before staging", () => {
  const dataset = curationFixture();
  dataset.collections.characters[0].mediaIds = ["ux03-image"];
  const impact = mediaReplacementImpact(dataset, "ux03-image", "ux03-private-media");
  assert.ok(impact);
  assert.deepEqual(impact.uses.map(use => use.kind), ["record", "home"]);
  assert.deepEqual(impact.lostRights, ["publicLink", "embed"]);
  assert.equal(impact.homeFallsBack, true);
  assert.equal(mediaReplacementImpact(dataset, "ux03-image", "ux03-image"), undefined);
  assert.equal(mediaReplacementImpact(dataset, "ux03-image", "missing"), undefined);

  const replaced = applyMediaReplacement(dataset, "ux03-image", "ux03-private-media");
  assert.deepEqual(replaced.collections.characters[0].mediaIds, ["ux03-private-media"]);
  assert.equal(mediaUsages(replaced, "ux03-image").length, 0);
  const homeUse = mediaUsages(replaced, "ux03-private-media").find(use => use.kind === "home");
  assert.equal(homeUse?.kind === "home" && homeUse.alt, "صورة اصطناعية لاختبار العرض");
  assert.equal(homeUse?.kind === "home" && homeUse.fallbackIcon, "user");
  // The replaced asset stays in the library and the result still validates.
  assert.ok(replaced.collections.media.some(row => row.id === "ux03-image"));
  assert.equal(validateDataset(replaced).ok, true);
  // Original dataset is untouched (preserved unsaved values).
  assert.deepEqual(dataset.collections.characters[0].mediaIds, ["ux03-image"]);
});

test.skip("dashboard counts name the working scope and next task follows real state [legacy wiped-dataset scope]", () => {
  const counts = Object.fromEntries(dashboardCounts(studioSeed).map(row => [row.collection, row.count]));
  assert.deepEqual(counts, { characters: 40, events: 59, locations: 37, regions: 2,
    routes: 4, sources: 19, citations: 347, media: 11 });
  const base = { loadError: false, conflict: false, parkedEditors: 0, validationIssues: 0,
    pendingReviews: 0, unsavedChanges: false, savedUnpublished: 0, writable: true };
  assert.equal(studioNextTask(base), "browse-records");
  assert.equal(studioNextTask({ ...base, savedUnpublished: 2 }), "publish-review");
  assert.equal(studioNextTask({ ...base, savedUnpublished: 2, writable: false }), "browse-records");
  assert.equal(studioNextTask({ ...base, unsavedChanges: true, savedUnpublished: 2 }), "save-draft");
  assert.equal(studioNextTask({ ...base, pendingReviews: 1, unsavedChanges: true }), "review");
  assert.equal(studioNextTask({ ...base, validationIssues: 1, pendingReviews: 1 }), "fix-issues");
  assert.equal(studioNextTask({ ...base, parkedEditors: 1, validationIssues: 1 }), "resume-parked");
  assert.equal(studioNextTask({ ...base, conflict: true, parkedEditors: 1 }), "resolve-conflict");
  assert.equal(studioNextTask({ ...base, loadError: true, conflict: true }), "reload");
});
