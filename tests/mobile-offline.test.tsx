import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import manifest from "../src/app/manifest";
import { offlineBannerKind } from "../src/public/offline-banner";

// UX-13 V01: mobile quality and offline access. The installable
// identity names only the public atlas, the offline banner state is a
// pure function of connectivity and the saved snapshot, and the
// offline worker keeps its public-only cache boundary (no Admin, no
// draft, no private snapshot) while covering the manifest.

test("manifest identifies the public atlas in Arabic RTL", () => {
  const value = manifest();
  assert.equal(value.lang, "ar");
  assert.equal(value.dir, "rtl");
  assert.equal(value.start_url, "/");
  assert.equal(value.scope, "/");
  assert.equal(value.display, "standalone");
  assert.equal(value.theme_color, "#163832");
  assert.ok(value.name?.includes("الخرائط التاريخية"));
  assert.deepEqual(value.icons?.map(icon => icon.src), ["/icon.svg"]);
  assert.ok(!JSON.stringify(value).includes("admin"));
});

test("offline banner follows connectivity and the saved snapshot", () => {
  assert.equal(offlineBannerKind(false, false), "offline");
  assert.equal(offlineBannerKind(false, true), "offline");
  assert.equal(offlineBannerKind(true, true), "stale");
  assert.equal(offlineBannerKind(true, false), null);
});

test("offline worker caches only the public shell, snapshot and terrain", () => {
  const worker = readFileSync("scripts/studio-offline-worker.js", "utf8");
  // The manifest joins the cached public shell (UX-13).
  assert.ok(worker.includes('path === "/manifest.webmanifest"'));
  // Only the published snapshot is ever requested or served offline.
  assert.ok(worker.includes("snapshot=published&acceptDataset=7"));
  assert.ok(!worker.includes("snapshot=draft"));
  assert.ok(!worker.includes("/admin"));
  // Preparation is accepted only from the public document.
  assert.ok(worker.includes('localPath(event.source.url) !== "/"'));
  // A previous ready cache remains the stale-upgrade fallback.
  assert.ok(worker.includes("keptPrevious"));
  assert.ok(worker.includes("X-Studio-Offline-Snapshot"));
});

test("layout declares cover viewport and theme colour for safe areas", () => {
  const layout = readFileSync("src/app/layout.tsx", "utf8");
  assert.ok(layout.includes('viewportFit: "cover"'));
  assert.ok(layout.includes('themeColor: "#163832"'));
  assert.ok(layout.includes('lang="ar" dir="rtl"'));
});
