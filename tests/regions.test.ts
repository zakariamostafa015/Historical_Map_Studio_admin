import assert from "node:assert/strict";
import { reviewAndPublish } from "./fixtures/review-publication";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createRegionForm, materializeRegion, moveRegionPoint, newRegionPeriod, ringCanClose } from "../src/admin/region-form";
import { parseDatasetJson, previewImport, serializeDataset } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import type { HistoricalDate } from "../src/domain/data-values";
import { matchingHistoricalYear, overlappingCalendarYears, validHistoricalYear } from "../src/domain/historical-year";
import { approximateHistoricalName, resolveHistoricalName } from "../src/domain/historical-names";
import { displayRegionBoundary, matchingRegions, regionEras, supportedRegionBoundary, type Region } from "../src/domain/regions";
import { v1CollectionNames } from "../src/domain/studio-data";
import { regionFeatures } from "../src/map/region-features";
import { createStudioHttp } from "../src/services/studio/http";
import { mapFeatureRollback, type StudioSnapshot } from "../src/services/studio/protocol";
import { studioSeed } from "../src/services/studio/seed";
import { legacyV1Dataset } from "./fixtures/legacy-dataset";
import { StudioWorkspace } from "../src/services/studio/workspace";

const at = "2026-11-25T00:00:00Z";
const recorded: Extract<HistoricalDate, { kind: "range" }> = {
  kind: "range", calendar: "hijri", originalText: "synthetic span", certainty: "approximate",
  start: { precision: "month", year: 1, month: 2 }, end: { precision: "day", year: 3, month: 2, day: 12 },
};
const synthetic: Region = {
  id: "qa-region", schemaVersion: 1, revision: 1, createdAt: at, updatedAt: at, editorialStatus: "draft",
  name: { ar: "إقليم اختباري", en: "QA Region" }, era: { ar: "فترة اختبار أ" }, validDuring: recorded,
  alternateNames: [], geometry: { type: "Polygon", coordinates: [[[37, 21], [38, 21], [38, 22], [37, 21]]] },
  labelAnchor: { type: "Point", coordinates: [37.5, 21.3] }, minZoom: 2, maxZoom: 7, softBorder: true,
  confidence: "approximate", citationIds: ["natural-earth-raster"],
  boundaryEvidence: { explanation: { ar: "هندسة اصطناعية للاختبار فقط" }, citationIds: ["natural-earth-raster"] },
};

const valleyAlias: Region["alternateNames"][number] = {
  name: { ar: "اسم ثاني", en: "Second name" },
  validDuring: { kind: "range", calendar: "hijri", originalText: null, certainty: "approximate",
    start: { precision: "year", year: 5 }, end: { precision: "year", year: 7 } },
  citationIds: ["natural-earth-raster"],
};

test("the Valley label uses its approximate, cited 5–7 AH name in every inclusive year", () => {
  const valley: Region = { ...synthetic, name: { ar: "وادي السيرة" }, alternateNames: [valleyAlias],
    validDuring: { ...recorded, end: { precision: "year", year: 50 } } };
  const original = structuredClone(valley);
  const expected = [[4, "وادي السيرة"], [5, "اسم ثاني"], [6, "اسم ثاني"], [7, "اسم ثاني"], [8, "وادي السيرة"]] as const;
  for (const [year, name] of expected) {
    const filters = { era: valley.era!.ar, year: { year, calendar: "hijri" as const } };
    const matches = matchingRegions([valley], filters);
    const result = regionFeatures(matches, []);
    const baseline = regionFeatures(matchingRegions([{ ...valley, alternateNames: [] }], filters), []);
    assert.equal(result.labels[0].name.ar, name);
    assert.equal(result.labels[0].id, valley.id);
    assert.deepEqual(result.labels[0].anchor, baseline.labels[0].anchor);
    assert.deepEqual(result.boundaries, baseline.boundaries);
    const selected = matches[0].naming.selected;
    if (year >= 5 && year <= 7) {
      assert.ok(selected && approximateHistoricalName(selected));
      assert.deepEqual(selected.alternate.citationIds, valleyAlias.citationIds);
    } else assert.equal(selected, undefined);
  }
  assert.equal(regionFeatures(matchingRegions([valley], {}), []).labels[0].name.ar, "وادي السيرة");
  assert.equal(matchingRegions([valley], { era: valley.era!.ar })[0].naming.name.ar, "وادي السيرة");
  assert.deepEqual(valley, original);
});

test("overlapping historical names require a unique eligible editorial preference", () => {
  const primary = { ar: "اسم أساسي" };
  const other = { ...valleyAlias, name: { ar: "اسم معاصر آخر" } };
  const year = { calendar: "hijri", year: 6 } as const;
  for (const names of [[valleyAlias, other], [other, valleyAlias],
    [{ ...valleyAlias, preferredForDisplay: true }, { ...other, preferredForDisplay: true }]]) {
    const result = resolveHistoricalName(primary, names, year);
    assert.equal(result.fallback, "conflict");
    assert.equal(result.name, primary);
  }
  const preferred = { ...other, preferredForDisplay: true };
  assert.equal(resolveHistoricalName(primary, [valleyAlias, preferred], year).selected?.alternate, preferred);
  assert.equal(resolveHistoricalName(primary, [preferred, valleyAlias], year).selected?.alternate, preferred);
  const disputed = { ...preferred, validDuring: { ...recorded, end: { precision: "year", year: 7 } as const, certainty: "disputed" as const } };
  for (const alternate of [disputed, { ...valleyAlias, citationIds: [] }, {
    ...valleyAlias, validDuring: { kind: "unknown" as const, calendar: null, originalText: null, certainty: "unknown" as const },
  }]) {
    const result = resolveHistoricalName(primary, [alternate], year);
    assert.equal(result.fallback, "uncertain");
    assert.equal(result.name, primary);
  }
  assert.equal(resolveHistoricalName(primary, [valleyAlias, disputed], year).name, primary);
});

test("historical display names reuse source precision and report Gregorian calendar estimates", () => {
  const primary = { ar: "اسم أساسي" };
  const projected = {
    ...valleyAlias, validDuring: { kind: "point", calendar: "hijri", certainty: "stated",
      originalText: "١ محرّم ١ هـ", date: { precision: "day", year: 1, month: 1, day: 1 } },
  } satisfies Region["alternateNames"][number];
  const cross = resolveHistoricalName(primary, [projected], { calendar: "gregorian", year: 622 });
  assert.ok(cross.selected && approximateHistoricalName(cross.selected));
  assert.equal(cross.selected.timing, "estimated");
  assert.equal(cross.selected.alternate.validDuring.date.precision, "day");
  assert.equal(resolveHistoricalName(primary, [projected], { calendar: "gregorian", year: 623 }).name, primary);
  const stored = { ...projected, validDuring: { ...projected.validDuring, estimatedOverlap: { calendar: "gregorian",
    start: { precision: "month", year: 625, month: 3 }, end: { precision: "month", year: 625, month: 4 },
    method: "Synthetic estimate for verification" } } } satisfies Region["alternateNames"][number];
  assert.equal(resolveHistoricalName(primary, [stored], { calendar: "gregorian", year: 622 }).name, primary);
  assert.equal(resolveHistoricalName(primary, [stored], { calendar: "gregorian", year: 625 }).selected?.timing, "estimated");
  const gregorian = { ...projected, validDuring: { ...projected.validDuring, calendar: "gregorian",
    date: { precision: "month", year: 625, month: 3 } } } satisfies Region["alternateNames"][number];
  const direct = resolveHistoricalName(primary, [gregorian], { calendar: "gregorian", year: 625 });
  assert.ok(direct.selected && !approximateHistoricalName(direct.selected));
  assert.equal(direct.selected.timing, "source");
});

test.skip("regions use inclusive years and named eras together, preserving overlapping alternatives [legacy wiped-dataset scope]", () => {
  const other: Region = { ...synthetic, id: "qa-other", era: { ar: "فترة اختبار ب" }, confidence: "disputed" };
  const label = studioSeed.collections.regions.find(record => record.id === "hijaz")!;
  const records = [synthetic, other, label];
  const year = { calendar: "hijri", year: 2 } as const;
  assert.deepEqual(regionEras(records).map(([key]) => key), ["فترة اختبار أ", "فترة اختبار ب"]);
  assert.deepEqual(matchingRegions(records, { year }).map(({ record }) => record.id), ["qa-region", "qa-other", "hijaz"]);
  assert.deepEqual(matchingRegions(records, { era: "فترة اختبار ب", year }).map(({ record }) => record.id), ["qa-other"]);
  assert.equal(matchingRegions(records, { era: "فترة اختبار ب", year: { ...year, year: 4 } }).length, 0);
  assert.equal(matchingRegions(records, { era: "فترة اختبار أ" }).length, 1);
  assert.equal(matchingRegions(records, {}).length, 3);
  assert.equal(matchingHistoricalYear(recorded, { ...year, year: 1 }), "source");
  assert.equal(matchingHistoricalYear(recorded, { ...year, year: 3 }), "source");
  assert.equal(matchingHistoricalYear(label.validDuring, year), "estimated");
});

test("calendar conversions use source precision and prefer stored cross-calendar estimates", () => {
  const point: HistoricalDate = { kind: "point", calendar: "hijri", originalText: "synthetic day", certainty: "stated",
    date: { precision: "day", year: 1, month: 1, day: 1 } };
  const gregorian = { calendar: "gregorian", year: 622 } as const;
  assert.equal(matchingHistoricalYear(point, gregorian), "estimated");
  assert.equal(matchingHistoricalYear(point, { ...gregorian, year: 623 }), "outside");
  assert.deepEqual(overlappingCalendarYears({ calendar: "hijri", year: 1 }, "gregorian"), [622, 623]);
  assert.deepEqual(overlappingCalendarYears(gregorian, "hijri"), [-1, 1]);
  assert.equal(validHistoricalYear(0), false);
  assert.equal(matchingHistoricalYear(point, { ...gregorian, year: 0 }), "unknown");
  const projected: HistoricalDate = { ...point, estimatedOverlap: { calendar: "gregorian",
    start: { precision: "year", year: 623 }, end: { precision: "year", year: 623 }, method: "Synthetic source estimate" } };
  assert.equal(matchingHistoricalYear(projected, gregorian), "outside");
  assert.equal(matchingHistoricalYear(projected, { ...gregorian, year: 623 }), "estimated");
  assert.equal(matchingHistoricalYear(projected, { calendar: "hijri", year: 1 }), "source");
  assert.equal(projected.date.precision, "day");
});

test.skip("region rendering respects date and boundary evidence while retaining label-only records [legacy wiped-dataset scope]", () => {
  const label = studioSeed.collections.regions.find(record => record.id === "hijaz")!;
  const legacy = { ...synthetic, id: "qa-legacy", boundaryEvidence: undefined };
  const uncertain = { ...synthetic, id: "qa-uncertain", validDuring: { ...recorded, certainty: "unknown" as const } };
  const disputed = { ...synthetic, id: "qa-disputed", confidence: "disputed" as const };
  assert.equal(supportedRegionBoundary(legacy), null);
  assert.equal(supportedRegionBoundary(uncertain), null);
  const rendered = regionFeatures(matchingRegions([
    { ...synthetic, appearance: { dash: "dotted" } }, label, legacy, uncertain, disputed,
  ], {}), []);
  assert.deepEqual(rendered.boundaries.features.map(row => [row.id, row.properties?.dash]),
    [["qa-region", "dashed"], ["qa-disputed", "dotted"]]);
  assert.ok(rendered.labels.some(item => item.id === "hijaz" && item.style.size >= 30 && item.style.opacity < 0.75));
  assert.equal(label.geometry, null);
});

test("an explicitly illustrative polygon keeps its designation through editing and cannot claim surveyed evidence", () => {
  const region: Region = { ...synthetic, boundaryEvidence: undefined, illustrativeBoundary: {
    explanation: { ar: "نطاق تجريبي مرسوم يدويًا", en: "Hand-drawn test outline" }, contextCitationIds: ["natural-earth-raster"],
  } };
  const dataset = structuredClone(studioSeed);
  dataset.collections.regions.push(region);
  assert.ok(validateDataset(dataset).ok);
  assert.equal(supportedRegionBoundary(region), null);
  assert.deepEqual(displayRegionBoundary(region), region.geometry);
  const rendered = regionFeatures(matchingRegions([region], { year: { calendar: "hijri", year: 2 } }), []);
  assert.equal(rendered.boundaries.features[0].properties?.treatment, "illustrative");
  assert.match(rendered.labels[0].name.en!, /Illustrative$/);
  const form = createRegionForm(region);
  form.polygons[0][0].vertices[0].longitude = "37.1";
  const updated = materializeRegion(dataset, form).collections.regions.find(item => item.id === region.id)!;
  assert.deepEqual(updated.illustrativeBoundary, region.illustrativeBoundary);
  assert.notDeepEqual(updated.geometry, region.geometry);
  dataset.collections.regions.at(-1)!.boundaryEvidence = synthetic.boundaryEvidence;
  assert.equal(validateDataset(dataset).ok, false);
});

test("ring editing checks self-intersections and retains imported parts, holes and history grouping", () => {
  const original: Region = { ...synthetic, geometry: { type: "MultiPolygon", coordinates: [
    [[[36, 20], [40, 20], [40, 24], [36, 24], [36, 20]], [[37, 21], [37, 22], [38, 22], [38, 21], [37, 21]]],
    [[[42, 25], [43, 25], [43, 26], [42, 25]]],
  ] } };
  const form = createRegionForm(original);
  assert.deepEqual(materializeRegion(studioSeed, form).collections.regions.at(-1)?.geometry, original.geometry);
  const edited = moveRegionPoint(form, { kind: "move", part: 1, ring: 0, vertex: 1 }, [44, 25]);
  const updated = materializeRegion(studioSeed, edited).collections.regions.at(-1)?.geometry;
  assert.ok(updated?.type === "MultiPolygon");
  assert.deepEqual(updated.coordinates[0], original.geometry?.type === "MultiPolygon" && original.geometry.coordinates[0]);
  assert.deepEqual(updated.coordinates[1][0][1], [44, 25]);
  const bow = [[37, 20], [39, 22], [37, 22], [39, 20]].map(([lon, lat]) => ({ longitude: String(lon), latitude: String(lat) }));
  assert.equal(ringCanClose({ vertices: bow, closed: false }), false);
  const next = newRegionPeriod(original).record;
  assert.equal(next.regionGroupId, original.id);
  assert.notEqual(next.id, original.id);
  assert.equal(next.geometry, null);
  assert.equal(next.validDuring.kind, "unknown");
  assert.equal(next.citationIds.length, 0);
});

test.skip("the Hijaz package can be imported into a version 1 dataset with existing records [legacy wiped-dataset scope]", () => {
  const previous = structuredClone(legacyV1Dataset);
  const label = previous.collections.regions.find(record => record.id === "hijaz")!;
  previous.collections.regions = previous.collections.regions.filter(record => record.id !== label.id);
  const citations = previous.collections.citations.filter(row => label.citationIds.includes(row.id));
  const sources = previous.collections.sources.filter(row => citations.some(citation => citation.sourceId === row.id));
  previous.collections.citations = previous.collections.citations.filter(row => !citations.includes(row));
  previous.collections.sources = previous.collections.sources.filter(row => !sources.includes(row));
  const blank = Object.fromEntries(v1CollectionNames.map(name => [name, []]));
  const result = previewImport(previous, { schemaVersion: 1, collections: { ...blank, regions: [label], sources, citations } });
  assert.ok(result.ok);
  assert.deepEqual(result.diff.map(({ collection }) => collection),
    ["regions", "sources", "sources", "sources", "citations", "citations", "citations"]);
  assert.deepEqual(result.data.collections.maps, previous.collections.maps);
  assert.ok(parseDatasetJson(serializeDataset(result.data)).ok);
});

test("region releases validate evidence, expose committed draft history locally, and restore the original seed", async t => {
  const root = await mkdtemp(join(tmpdir(), "studio-regions-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const olderSeed = structuredClone(legacyV1Dataset);
  olderSeed.collections.regions = [];
  for (const row of [...olderSeed.collections.events, ...olderSeed.collections.routes]) delete row.regionIds;
  const oldStore = new StudioWorkspace(root, olderSeed, { now: () => at });
  const first = await oldStore.run({ operation: "edit", baseRevision: 0,
    changes: [{ kind: "upsert", collection: "regions", id: synthetic.id, expectedRevision: null,
      record: { ...synthetic, boundaryEvidence: undefined } }],
  }) as StudioSnapshot;
  const store = new StudioWorkspace(root, legacyV1Dataset, { now: () => at });
  await assert.rejects(store.run({ operation: "publish", baseRevision: first.workspaceRevision }), { code: "missing_region_evidence" });
  const saved = await store.run({ operation: "edit", baseRevision: first.workspaceRevision,
    changes: [{ kind: "upsert", collection: "regions", id: synthetic.id, expectedRevision: first.dataset.collections.regions[0].revision,
      record: synthetic }],
  }) as StudioSnapshot;
  assert.equal((await store.read("draft", first.revision)).dataset.collections.regions[0].boundaryEvidence, undefined);
  assert.equal((await store.read("draft", 0)).dataset.collections.regions.length, 0);
  await assert.rejects(store.run({ operation: "publish", baseRevision: first.workspaceRevision }), { code: "stale_workspace" });
  assert.ok(saved.workspaceRevision > first.workspaceRevision);
  const release = await reviewAndPublish(store);
  const published = await store.read("published");
  assert.deepEqual(mapFeatureRollback(release.history, published.revision), { revision: 0, regions: true, editorial: true });
  assert.ok(supportedRegionBoundary(published.dataset.collections.regions[0]));
  await store.run({ operation: "rollback-publication", baseRevision: release.workspaceRevision, publishedRevision: 0 });
  assert.equal((await store.read("published")).dataset.collections.regions.length, 0);
  assert.equal((await store.read("draft")).dataset.collections.regions[0].id, synthetic.id);
  const origin = "http://127.0.0.1:3000";
  const local = createStudioHttp(legacyV1Dataset, { origin, read: (kind, revision) => store.read(kind, revision), run: operation => store.run(operation) });
  const url = `${origin}/api/studio-data?snapshot=draft&revision=${first.revision}`;
  const response = await local.read(new Request(url, { headers: { host: "127.0.0.1:3000" } }));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).revision, first.revision);
  assert.equal((await local.read(new Request(url, { headers: { host: "127.0.0.1:3000", origin: "https://example.org" } }))).status, 403);
  assert.equal((await createStudioHttp(legacyV1Dataset).read(new Request(url))).status, 403);
});
