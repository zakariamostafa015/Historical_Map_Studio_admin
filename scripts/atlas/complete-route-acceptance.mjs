import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { routeAcceptanceData, routeIds, sourceId } from "./route-acceptance-data.mjs";

const require = createRequire(import.meta.url);
const load = path => require(resolve(".tools/tests/src", path));
const { StudioWorkspace } = load("services/studio/workspace.js");
const { studioSeed } = load("services/studio/seed.js");
const { canonicalJson, datasetDiff, datasetContentDiff, serializeDataset } = load("domain/data-transfer.js");
const { validateDataset } = load("domain/data-validation.js");
const { sharedLegImpacts } = load("domain/route-publication.js");
const { evidenceUses } = load("domain/workbench.js");
const { routeIndex, routeLegs } = load("domain/routes.js");
const { routeFeatures } = load("map/route-features.js");
const { oceanAreas, routeCrossesOcean } = load("domain/route-water.js");
const output = resolve(".tools/phase09-route-acceptance");
const liveRoot = await realpath(".studio-data");
const liveReader = new StudioWorkspace(liveRoot, studioSeed);
const readJson = async path => JSON.parse(await readFile(path, "utf8"));
const sha = data => createHash("sha256").update(data).digest("hex");
const saveReport = (name, data) => writeFile(join(output, name), canonicalJson(data));
const olderBackup = await readJson(".tools/atlas-preparation.json");

async function fingerprints(root) {
  return Promise.all((await readdir(root)).sort().map(async file => ({ file, sha256: sha(await readFile(join(root, file))) })));
}
function expectedBaseline({ draft, published }) {
  assert.deepEqual([draft.workspaceRevision, draft.revision, published.workspaceRevision, published.revision], [51, 50, 51, 51]);
  assert.deepEqual(datasetDiff(draft.dataset, published.dataset), []);
}
async function readPair(reader) {
  const [draft, published] = await Promise.all([reader.read("draft"), reader.read("published")]);
  return { draft, published };
}
function changesBetween(before, after) {
  return datasetContentDiff(before, after).map(change => {
    assert.ok(change.after, `Unexpected removal ${change.collection}/${change.id}`);
    return { kind: "upsert", collection: change.collection, id: change.id, expectedRevision: change.before?.revision ?? null, record: change.after };
  });
}
function release(base) {
  const { next, reviewTargets } = routeAcceptanceData(base);
  const changes = changesBetween(base, next);
  const routeCollections = ["routes", "route-segments", "shared-route-legs", "route-waypoints", "route-event-links"];
  const beforeCitations = new Set(base.collections.citations.map(row => row.id));
  const usedBefore = evidenceUses(base, "citations", beforeCitations);
  const usedAfter = evidenceUses(next, "citations", beforeCitations);
  assert.ok([...usedBefore.keys()].every(id => usedAfter.get(id)?.length), "Keep all existing used historical citations in use.");
  for (const change of changes) {
    assert.ok(routeCollections.includes(change.collection) || ["sources", "citations"].includes(change.collection) && change.expectedRevision === null);
    assert.ok(!change.id.startsWith(routeIds.gap), "The stops-only itinerary is outside the geometry release.");
  }
  const checked = validateDataset(next);
  assert.ok(checked.ok, JSON.stringify(checked.issues));
  const index = routeIndex(next.collections);
  const ocean = oceanAreas(JSON.parse(oceanText));
  const lengths = Object.values(routeIds).map(id => {
    const route = next.collections.routes.find(item => item.id === id);
    const legs = routeLegs(route, index);
    assert.ok(legs.every(leg => !leg.coordinates || !routeCrossesOcean(leg.coordinates, ocean)), `Open-water advisory for ${id}`);
    return legs.map(leg => leg.coordinates?.length ?? 0);
  });
  assert.deepEqual(lengths, [[4, 11, 4], [4, 11], [0, 0], [9], [10]]);
  assert.equal(routeFeatures(next, next.collections.routes).features.length, 7);
  assert.ok(routeFeatures(next, next.collections.routes).features.every(line => line.properties.confidence === "illustrative"));
  const confirmations = sharedLegImpacts(base, next);
  assert.equal(confirmations.length, 2);
  assert.ok(confirmations.every(leg => leg.usages.length === 2));
  return { next, changes, confirmations, reviewTargets };
}

const oceanText = await readFile("public/maps/route-ocean.geojson", "utf8");
const applyLive = process.argv[2] === "--apply";
assert.ok(applyLive || process.argv.length === 2);
await mkdir(output, { recursive: true });
const live = await readPair(liveReader);
expectedBaseline(live);
const originalApproved = await readJson(".tools/atlas-approval/candidate.json");
const priorCutover = await readJson(".tools/atlas-approval/live-cutover.json");
assert.equal(sha(await readFile(".tools/atlas-approval/candidate.json")), priorCutover.candidateSha256);
assert.deepEqual(datasetContentDiff(live.published.dataset, originalApproved), []);
assert.deepEqual(await fingerprints(olderBackup.backupData), olderBackup.files);
const baselineFiles = await fingerprints(liveRoot);
const plan = release(live.draft.dataset);
const dataSha256 = sha(serializeDataset(plan.next));

async function applyPlan(reader, run, label) {
  const baseline = await readPair(reader);
  expectedBaseline(baseline);
  const operations = [];
  async function step(name, operation) {
    const returned = await run(operation);
    const { draft, published } = await readPair(reader);
    assert.deepEqual(returned, draft);
    operations.push({ action: name, workspace: draft.workspaceRevision, draft: draft.revision, published: published.revision });
    await saveReport(`${label}-operations.json`, operations);
    return { draft, published };
  }
  const saved = await step("Save geometry draft", { operation: "edit", baseRevision: baseline.draft.workspaceRevision,
    changes: plan.changes, sharedLegConfirmations: plan.confirmations });
  assert.deepEqual(datasetContentDiff(saved.draft.dataset, plan.next), []);
  assert.deepEqual(datasetDiff(saved.published.dataset, baseline.published.dataset), []);
  if (label === "rehearsal") {
    await assert.rejects(run({ operation: "publish", baseRevision: saved.draft.workspaceRevision }), { code: "missing_route_evidence" });
    assert.equal((await reader.read("draft")).workspaceRevision, saved.draft.workspaceRevision);
  }
  const reviewChanges = plan.reviewTargets.map(({ collection, id }) => {
    const record = saved.draft.dataset.collections[collection].find(item => item.id === id);
    assert.ok(record);
    const reviewId = `review-phase09-qa-${id}`;
    return { kind: "upsert", collection: "editorial-reviews", id: reviewId, expectedRevision: null, record: {
      id: reviewId, schemaVersion: 1, revision: 1, createdAt: record.createdAt, updatedAt: record.updatedAt,
      editorialStatus: "approved", collection, recordId: id, recordRevision: record.revision,
      reviewer: "Historical Map Studio · Phase 09 QA", citationIds: record.citationIds.filter(item => item.startsWith("evidence-phase09-qa-")),
      notes: "Approved for local Route Builder testing with an explicit illustrative label. Historical alignment was not verified.",
    } };
  });
  const reviewed = await step("Save illustrative revision reviews", { operation: "edit", baseRevision: saved.draft.workspaceRevision,
    changes: reviewChanges });
  const final = await step("Publish reviewed geometry", { operation: "publish", baseRevision: reviewed.draft.workspaceRevision });
  assert.deepEqual(datasetDiff(final.draft.dataset, final.published.dataset), []);
  const expected = structuredClone(plan.next);
  expected.collections["editorial-reviews"].push(...reviewChanges.map(change => change.record));
  assert.deepEqual(datasetContentDiff(final.published.dataset, expected), []);
  assert.deepEqual(await fingerprints(olderBackup.backupData), olderBackup.files);
  return { operations, published: final.published, reviews: reviewChanges.length };
}

if (!applyLive) {
  const directory = join(process.env.LOCALAPPDATA, "Historical Map Studio", "backups",
    `workspace-r51-before-route-qa-${new Date().toISOString().replace(/[:.]/g, "-")}`);
  await mkdir(directory, { recursive: true });
  const backup = join(directory, ".studio-data");
  await cp(liveRoot, backup, { recursive: true, force: false, errorOnExist: true });
  assert.deepEqual(await fingerprints(backup), baselineFiles);
  assert.deepEqual(await fingerprints(liveRoot), baselineFiles);
  await writeFile(join(directory, "sha256-manifest.json"), canonicalJson(baselineFiles));
  const scratch = await mkdtemp(join(await realpath(tmpdir()), "studio-route-acceptance-"));
  const restore = join(scratch, ".studio-data");
  await cp(backup, restore, { recursive: true, force: false, errorOnExist: true });
  assert.deepEqual(await fingerprints(restore), baselineFiles);
  const reader = new StudioWorkspace(restore, studioSeed);
  expectedBaseline(await readPair(reader));
  assert.equal((await reader.read("published", 47)).revision, 47);
  const result = await applyPlan(reader, operation => reader.run(operation), "rehearsal");
  await saveReport("plan.json", { scratch, backup, baselineFiles, dataSha256, sourceId, changes: plan.changes,
    confirmations: plan.confirmations, reviewTargets: plan.reviewTargets, rehearsal: result.operations,
    reviews: result.reviews, rehearsalContent: JSON.parse(serializeDataset(result.published.dataset)) });
  console.log(JSON.stringify({ scratch, backup, dataSha256, rehearsal: result.operations, reviews: result.reviews }));
} else {
  const origin = process.argv[3];
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
  const proof = await readJson(join(output, "plan.json"));
  const browser = await readJson(join(output, "browser-rehearsal.json"));
  assert.equal(dataSha256, proof.dataSha256);
  assert.equal(browser.dataSha256, dataSha256);
  assert.equal(browser.published, proof.rehearsal.at(-1).published);
  assert.deepEqual(browser.viewports, [1440, 390, 320]);
  assert.ok(browser.previews && browser.editor && !browser.errors.length);
  assert.deepEqual(baselineFiles, proof.baselineFiles);
  assert.deepEqual(await fingerprints(proof.backup), baselineFiles);
  const endpoint = `${origin}/api/studio-data`;
  const reader = { read: async kind => {
    const response = await fetch(`${endpoint}?snapshot=${kind}`, { redirect: "error", signal: AbortSignal.timeout(25_000) });
    assert.ok(response.ok, await response.clone().text());
    const snapshot = await response.json();
    assert.equal(snapshot.writable, true);
    assert.deepEqual(snapshot, await liveReader.read(kind));
    return snapshot;
  } };
  expectedBaseline(await readPair(reader));
  assert.deepEqual(await fingerprints(liveRoot), proof.baselineFiles);
  const result = await applyPlan(reader, async operation => {
    const response = await fetch(endpoint, { method: "POST", headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(operation), redirect: "error", signal: AbortSignal.timeout(45_000) });
    assert.ok(response.ok, await response.clone().text());
    return response.json();
  }, "live");
  assert.deepEqual(datasetContentDiff(result.published.dataset, proof.rehearsalContent), []);
  assert.deepEqual(await fingerprints(proof.backup), baselineFiles);
  await saveReport("live-release.json", { ...result.operations.at(-1), origin, dataSha256, backup: proof.backup,
    operations: result.operations, reviews: result.reviews, backupVerified: true });
  console.log(JSON.stringify({ origin, ...result.operations.at(-1), backup: proof.backup, reviews: result.reviews }));
}
