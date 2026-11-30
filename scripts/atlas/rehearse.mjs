import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { buildHistoricalAtlas, obsoleteCitations, preservedIds, retirementIds, stableUpdates } from "./historical-atlas.mjs";

const require = createRequire(import.meta.url);
const load = path => require(resolve(".tools/tests/src", path));
const { StudioWorkspace } = load("services/studio/workspace.js");
const { studioSeed } = load("services/studio/seed.js");
const { canonicalJson, datasetDiff, datasetContentDiff, serializeDataset } = load("domain/data-transfer.js");
const { validateDataset } = load("domain/data-validation.js");
const { collectionNames } = load("domain/studio-data.js");
const { evidenceUses } = load("domain/workbench.js");
const { matchingHistoricalYear, overlappingCalendarYears } = load("domain/historical-year.js");
const { routeIndex, routeLegs } = load("domain/routes.js");
const { displayRegionBoundary, matchingRegions, supportedRegionBoundary } = load("domain/regions.js");
const { regionFeatures } = load("map/region-features.js");
const sha = value => createHash("sha256").update(value).digest("hex");
const readJson = async path => JSON.parse(await readFile(path, "utf8"));
const report = resolve(".tools/atlas-approval");
const preparation = await readJson(resolve(".tools/atlas-preparation.json"));
const liveRoot = await realpath(resolve(".studio-data"));
const backupRoot = await realpath(preparation.backupData);
assert.notEqual(backupRoot, liveRoot);

async function hashFiles(root) {
  return Promise.all((await readdir(root)).sort().map(async file => ({
    file, sha256: sha(await readFile(join(root, file))),
  })));
}
async function verifyBaseline() {
  for (const root of [liveRoot, backupRoot]) {
    const files = await hashFiles(root);
    assert.deepEqual(files, preparation.files, root);
    assert.equal(sha(files.map(row => `${row.file} ${row.sha256}`).join("\n")), preparation.manifestSha256);
  }
}
await verifyBaseline();
if (process.argv.includes("--verify-baseline")) {
  const store = new StudioWorkspace(liveRoot, studioSeed);
  const draft = await store.read("draft");
  const published = await store.read("published");
  assert.deepEqual([draft.workspaceRevision, draft.revision, published.revision],
    [preparation.revision, preparation.draft, preparation.published]);
  assert.deepEqual(datasetDiff(draft.dataset, published.dataset), []);
  console.log(`Live and backup matched all ${preparation.files.length} hashes. Workspace ${draft.workspaceRevision}, draft ${draft.revision}, published ${published.revision}.`);
  process.exit(0);
}
const scratch = await mkdtemp(join(await realpath(tmpdir()), "studio-atlas-rehearsal-"));
assert.match(basename(scratch), /^studio-atlas-rehearsal-[a-zA-Z0-9]+$/);
const rehearsalRoot = join(scratch, ".studio-data");
await cp(backupRoot, rehearsalRoot, { recursive: true, force: false, errorOnExist: true });
assert.deepEqual(await hashFiles(rehearsalRoot), preparation.files);
const store = new StudioWorkspace(rehearsalRoot, studioSeed);
const baseline = await store.read("draft");
const originalPublic = await store.read("published");
assert.deepEqual([baseline.workspaceRevision, baseline.revision, originalPublic.revision],
  [preparation.revision, preparation.draft, preparation.published]);
assert.deepEqual(datasetDiff(baseline.dataset, originalPublic.dataset), []);
const pointer = await readJson(join(rehearsalRoot, "active.json"));
const reachable = [];
for (let id = pointer.active; id;) {
  assert.ok(!reachable.includes(id), "generation chain is acyclic");
  const generation = await readJson(join(rehearsalRoot, `generation-${id}.json`));
  assert.equal(generation.id, id);
  assert.equal(generation.revision, baseline.workspaceRevision - reachable.length);
  for (const kind of ["draft", "published"]) {
    const checked = validateDataset(generation[kind].dataset);
    assert.ok(checked.ok, JSON.stringify(checked.issues));
  }
  reachable.push(id);
  id = generation.previous;
}
assert.equal(reachable.length, preparation.generations);
assert.equal(reachable.length + 1, preparation.files.length);
assert.equal((await store.read("published", 0)).revision, 0);
assert.equal((await store.read("draft", 1)).revision, 1);

const bundled = buildHistoricalAtlas(baseline.dataset);
const candidate = structuredClone(bundled);
candidate.collections.citations = candidate.collections.citations.filter(record => !obsoleteCitations.has(record.id));
const previouslyApprovedText = await readFile(join(report, "label-only", "candidate.json"), "utf8");
const previouslyApprovedSha256 = sha(previouslyApprovedText);
assert.equal(previouslyApprovedSha256, "561f1fcab95d015b0e1f8735b35b5f1551b983c05ca683fe929b71274724e5ae");
const supplement = datasetContentDiff(JSON.parse(previouslyApprovedText), candidate);
assert.equal(supplement.filter(change => change.collection === "regions" && change.before && change.after).length, 6);
assert.ok(supplement.every(change => change.collection === "regions" ||
  (!change.before && change.after && ["sources", "citations"].includes(change.collection))));
for (const data of [bundled, candidate]) {
  const checked = validateDataset(data);
  assert.ok(checked.ok, JSON.stringify(checked.issues, null, 2));
}
const dispositions = datasetContentDiff(baseline.dataset, candidate);
const deleted = dispositions.filter(({ after }) => !after);
const added = dispositions.filter(({ before }) => !before);
const updated = dispositions.filter(({ before, after }) => before && after);
const preserved = collectionNames.flatMap(collection => baseline.dataset.collections[collection]
  .filter(record => !dispositions.some(change => change.collection === collection && change.id === record.id))
  .map(record => ({ collection, id: record.id, before: record, after: record })));
assert.deepEqual(new Set(deleted.map(change => change.id)), new Set([...Object.values(retirementIds).flat(), ...obsoleteCitations]));
assert.deepEqual(new Set(updated.map(change => change.id)), stableUpdates);
assert.deepEqual(new Set(preserved.map(change => change.id)), preservedIds);
assert.deepEqual([updated.length, deleted.length, preserved.length], [7, 25, 14]);

const audit = evidenceUses(candidate, "citations", new Set(candidate.collections.citations.map(({ id }) => id)));
const oldAudit = evidenceUses(baseline.dataset, "citations", new Set(baseline.dataset.collections.citations.map(({ id }) => id)));
const retainedFields = {
  "natural-earth-raster": "maps/natural-earth-ii/citationIds",
  "osm-standard-tiles": "maps/openstreetmap-standard/citationIds",
  "gazetteer-reference-geonames-104515": "locations/location-9fb27e92-5c3d-488d-abcb-07659de04ecc/modernReference/citationIds",
  "gazetteer-reference-geonames-109223": "locations/location-8e326210-17cd-4e88-9053-dae50aad6497/modernReference/citationIds",
  "citation-abu-bakr-hijra-3905": "routes/journey-abu-bakr-hijrah/participationCitationIds",
};
for (const [id, field] of Object.entries(retainedFields)) {
  assert.deepEqual(audit.get(id)?.map(use => [use.collection, use.id, ...use.path].join("/")), [field]);
}
for (const id of obsoleteCitations) assert.ok(!audit.has(id));
const atlas = candidate.collections;
const citationAudit = atlas.citations.map(citation => {
  const source = atlas.sources.find(({ id }) => id === citation.sourceId);
  const uses = audit.get(citation.id);
  assert.ok(uses?.length, `Unused citation ${citation.id}`);
  return { id: citation.id, claim: citation.claim, locator: citation.locator, url: citation.url ?? source.url,
    source: { id: source.id, title: source.title, rights: source.rights, attribution: source.attribution ?? source.authors.join(", ") },
    before: oldAudit.get(citation.id) ?? [], links: uses };
});
assert.deepEqual(overlappingCalendarYears({ calendar: "gregorian", year: 622 }, "hijri"), [-1, 1]);
const revelation = atlas.events.find(({ id }) => id === "event-first-revelation");
assert.equal(matchingHistoricalYear(revelation.date, { calendar: "gregorian", year: 610 }), "source");
assert.equal(matchingHistoricalYear(revelation.date, { calendar: "hijri", year: 0 }), "unknown");
assert.equal(atlas.regions.length, 6);
assert.equal(new Set(atlas.regions.map(region => region.geometry.coordinates.flat(2).join(","))).size, 6);
assert.equal(new Set(atlas.regions.map(region => region.appearance.fill)).size, 6);
assert.ok(atlas.regions.every(region => region.illustrativeBoundary && displayRegionBoundary(region) && !supportedRegionBoundary(region)));
assert.ok(regionFeatures(matchingRegions(atlas.regions, {}), []).boundaries.features.every(
  feature => feature.properties.treatment === "illustrative"));
const periodChecks = [
  ["gregorian", 610, "period-prophetic-meccan"], ["hijri", 6, "period-prophetic-medinan"],
  ["hijri", 12, "period-rashidun-abu-bakr"], ["hijri", 18, "period-rashidun-umar"],
  ["hijri", 30, "period-rashidun-uthman"], ["hijri", 38, "period-rashidun-ali"],
];
for (const [calendar, year, expected] of periodChecks) {
  assert.deepEqual(matchingRegions(atlas.regions, { year: { calendar, year } }).map(match => match.record.id), [expected]);
}
const index = routeIndex(atlas);
for (const route of atlas.routes) {
  assert.equal(route.interpretation, "stops-only");
  assert.ok(routeLegs(route, index).every(leg => !leg.coordinates && leg.record.explanation));
}

function operations(before, after) {
  return datasetContentDiff(before, after).map(({ collection, id, before, after }) => after
    ? { kind: "upsert", collection, id, expectedRevision: before?.revision ?? null, record: after }
    : { kind: "delete", collection, id, expectedRevision: before.revision });
}
const core = operations(baseline.dataset, bundled);
const evidenceCleanup = operations(bundled, candidate);
assert.ok(evidenceCleanup.every(change => change.kind === "delete" && change.collection === "citations"));
await mkdir(report, { recursive: true });
const candidateText = serializeDataset(candidate);
await writeFile(join(report, "candidate.json"), candidateText);
await writeFile(join(report, "editor-batches.json"), canonicalJson({ approvedBaseline: preparation.revision, core, evidenceCleanup }));
const rehearsal = [];
async function run(label, operation, expectedContent) {
  await store.run(operation);
  const draft = await store.read("draft");
  const published = await store.read("published");
  assert.deepEqual(datasetContentDiff(draft.dataset, expectedContent), []);
  rehearsal.push({ label, workspace: draft.workspaceRevision, draft: draft.revision, published: published.revision });
  return draft;
}
const preview = structuredClone(baseline.dataset);
for (const collection of collectionNames) preview.collections[collection] = [];
preview.collections.sources = added.filter(change => change.collection === "sources").map(change => change.after);
const importReport = await store.run({ operation: "preview-import", baseRevision: baseline.workspaceRevision, dataset: preview });
assert.equal(importReport.diff.length, preview.collections.sources.length);
await assert.rejects(store.run({ operation: "edit", baseRevision: baseline.workspaceRevision - 1, changes: core }), {
  code: "stale_workspace",
});
const edit = await run("Core edit", { operation: "edit", baseRevision: baseline.workspaceRevision, changes: core }, bundled);
const first = await run("Core publication", { operation: "publish", baseRevision: edit.workspaceRevision }, bundled);
const firstPublic = await store.read("published");
assert.deepEqual(datasetContentDiff(firstPublic.dataset, bundled), []);
assert.ok((await store.read("published", preparation.published)).dataset.collections.citations.some(row => obsoleteCitations.has(row.id)));
assert.ok([...obsoleteCitations].every(id => !evidenceUses(firstPublic.dataset, "citations", new Set([id])).has(id)));
const secondEdit = await run("Evidence cleanup edit", { operation: "edit", baseRevision: first.workspaceRevision, changes: evidenceCleanup }, candidate);
const final = await run("Evidence cleanup publication", { operation: "publish", baseRevision: secondEdit.workspaceRevision }, candidate);
const reopened = new StudioWorkspace(rehearsalRoot, studioSeed);
const finalPublic = await reopened.read("published");
assert.deepEqual(datasetContentDiff(finalPublic.dataset, candidate), []);
for (const { collection, id, before } of preserved) {
  assert.deepEqual(finalPublic.dataset.collections[collection].find(record => record.id === id), before);
}
assert.equal(finalPublic.revision, final.workspaceRevision);
await verifyBaseline();

const changes = (rows) => rows.map(row => ({ ...row,
  rehearsalAfter: finalPublic.dataset.collections[row.collection].find(record => record.id === row.id) ?? null,
}));
const evidenceBefore = baseline.dataset.collections.citations.map(({ id }) => ({ id, links: oldAudit.get(id) ?? [] }));
const summary = {
  status: "Approved with the illustrative boundary supplement, pending live verification",
  baseline: { workspace: baseline.workspaceRevision, draft: baseline.revision, published: originalPublic.revision },
  backup: { path: backupRoot, aggregateSha256: preparation.manifestSha256, files: preparation.files, generations: reachable.length },
  candidateSha256: sha(candidateText), batchSha256: sha(await readFile(join(report, "editor-batches.json"))),
  previouslyApprovedSha256, supplement,
  rehearsalWorkspace: scratch, rehearsal, preview: { additions: importReport.diff.length, fingerprint: importReport.fingerprint },
  added: changes(added), updated: changes(updated), deleted: changes(deleted), preserved: changes(preserved),
  evidenceBefore, citationAudit,
};
await writeFile(join(report, "approval-manifest.json"), canonicalJson(summary));
console.log(JSON.stringify({ scratch, rehearsal, candidateSha256: summary.candidateSha256,
  added: added.length, updated: updated.length, deleted: deleted.length, preserved: preserved.length, citationCount: citationAudit.length }, null, 2));
