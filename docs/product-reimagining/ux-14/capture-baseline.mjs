import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// UX-14 T01: freeze the handoff baseline before any change. Inventory of
// the one canonical dataset in data/ (per-file hashes, collection
// counts, six-period reconciliation, audit findings) plus matched
// before captures of the visitor and Studio tasks. Research holds,
// fictional test fixtures and actual release permissions are recorded
// separately; nothing here authorizes a release.
const [origin, studioOrigin, output] = process.argv.slice(2);
for (const value of [origin, studioOrigin]) assert.match(value ?? "", /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(output, "output directory required");
await mkdir(output, { recursive: true });
const require = createRequire(import.meta.url);
const { validateDataset } = require(resolve(".tools/tests/src/domain/data-validation.js"));
const { periodAudits, catalogAudit } = require(resolve(".tools/tests/src/domain/catalog-audit.js"));
const { readCanonicalDataset } = await import("../../../scripts/canonical-dataset.mjs");

const dataset = readCanonicalDataset();
const checked = validateDataset(dataset);
assert.equal(checked.ok, true, "canonical dataset must validate");
assert.equal(checked.data.schemaVersion, 7);

const files = {};
for (const entry of (await readdir("data")).sort()) {
  if (!entry.endsWith(".json")) continue;
  const bytes = await readFile(join("data", entry));
  files[entry] = { bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex") };
}
const counts = Object.fromEntries(Object.entries(checked.data.collections)
  .map(([name, rows]) => [name, rows.length]));
const periods = periodAudits(checked.data).map(period => ({
  period: period.period, label: period.label, window: [period.first, period.last],
  events: period.eventIds.length, people: period.peopleIds.length,
  places: period.placeIds.length, journeys: period.journeyIds.length,
  citations: period.citationIds.length, sources: period.sourceIds.length,
  disputed: period.disputedEventIds, approximate: period.approximateEventIds,
  unlocated: period.unlocatedEventIds,
  eventsWithoutParticipants: period.eventsWithoutParticipants,
  eventsWithoutPlaces: period.eventsWithoutPlaces,
}));
assert.equal(periods.length, 6);
for (const period of periods) assert.ok(period.events > 0, `${period.period} has events`);
const audit = catalogAudit(checked.data);
const findings = { ...Object.fromEntries(Object.entries(audit)
  .filter(([name, value]) => Array.isArray(value) && name !== "totals" && name !== "editorialStatuses")
  .map(([name, value]) => [name, value.length])),
  preciseLocatorCount: audit.preciseLocatorCount, undrawnLegs: audit.undrawnLegs,
  linkedPaths: audit.linkedPaths,
  editorialStatuses: Object.fromEntries(audit.editorialStatuses.map(row => [row.status, row.count])) };

const { chromium } = require(
  process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM,
  args: ["--enable-unsafe-swiftshader"] });
try {
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    for (const [name, url] of [["visitor", origin + "/"], ["admin", studioOrigin + "/admin"]]) {
      const context = await browser.newContext({ viewport: { width, height }, locale: "ar",
        reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500,
        serviceWorkers: "block" });
      const page = await context.newPage();
      page.setDefaultTimeout(30_000);
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 90_000 });
      if (name === "visitor") await page.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
      else await page.getByText(/مساحة عمل محلية/).waitFor();
      await page.waitForTimeout(1800);
      assert.deepEqual(errors, []);
      await page.screenshot({ path: join(output, `before-${name}-${width}x${height}.png`) });
      await context.close();
    }
  }
} finally {
  await browser.close();
}

await writeFile(join(output, "baseline.json"), JSON.stringify({
  phase: "UX-14-T01",
  dataset: "data/ (the one canonical dataset, schema v7)",
  datasetSha256: createHash("sha256").update(JSON.stringify(dataset)).digest("hex"),
  files, counts, periods, findings,
  researchHolds: [
    "Yarmuk participants and Uthman's death place: no existing citation supports adding either.",
    "No caliphate-period journeys; 16 empty Hijri years (4, 8-10, 26-34, 37-39); no undated events.",
    "20 broad locators await edition-level verification; one rights-reviewed media asset only.",
    "Phase-09 QA source and its 3 citations remain in data/ pending an owner yes/no.",
  ],
  fictionalTests: "Synthetic records live only in tests/fixtures/; the 40-person UX-06 tree was a design study, never merged.",
  releasePermissions: "None granted by this baseline. Live publication always requires separate explicit owner approval; sandbox rehearsal runs only in a disposable store seeded from data/.",
  limitations: "Headless Chromium emulation only; physical phones, real software keyboards, assistive technology and the hosted Vercel environment are unverified.",
}, null, 2) + "\n");
console.log("UX-14 baseline captured:", JSON.stringify(counts));
