import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { buildRehearsal } from "../scripts/rehearse-integration";
import { checkDataSchema } from "../scripts/validate-data";
import { canonicalJson, datasetDiff, parseDatasetJson, previewImport, serializeDataset, upgradeSnapshot } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import { legacyCollections } from "../src/domain/migration-report";
import { bindingCollection, collectionRecords, type StudioRecord } from "../src/domain/studio-data";
import { createPublishedReader } from "../src/services/studio/published-reader";
import { legacyV1Dataset } from "./fixtures/legacy-dataset";
import type { ImportReport, StudioOperation, StudioSnapshot } from "../src/services/studio/protocol";
import { StudioWorkspace } from "../src/services/studio/workspace";
import { mapOnlySeed } from "./fixtures/map-only-seed";

const now = "2026-12-13T12:00:00.000Z";
const sha = (bytes: string) => createHash("sha256").update(bytes).digest("hex");
const citation = legacyV1Dataset.collections.citations[0];
const person = legacyV1Dataset.collections.characters[0];
const fixture = structuredClone(legacyV1Dataset);
fixture.collections.characters.push({ ...person, id: "migration-qa-namesake" });
const binding: StudioRecord<typeof bindingCollection> = {
  id: "migration-qa-binding", schemaVersion: 2, revision: 1, createdAt: now, updatedAt: now, editorialStatus: "draft",
  source: { catalog: "islamic-history-explorer", collection: "persons", id: "migration-qa-source" },
  primary: { collection: "characters", id: person.id }, dependents: [], citationIds: [citation.id], rationale: "Synthetic identity evidence",
};

test("snapshot contracts round-trip v1 and v2 in exports and the published reader", async () => {
  const old = JSON.parse(serializeDataset(mapOnlySeed));
  delete old.collections["shared-route-legs"];
  const legacy = parseDatasetJson(JSON.stringify(old));
  assert.ok(legacy.ok);
  assert.equal(legacy.data.schemaVersion, 1);
  assert.deepEqual(legacy.data.collections["shared-route-legs"], []);
  assert.deepEqual(datasetDiff(legacy.data, upgradeSnapshot(legacy.data)), []);
  const next = upgradeSnapshot(legacyV1Dataset);
  next.collections[bindingCollection].push(binding);
  const text = serializeDataset(next);
  const decoded = parseDatasetJson(text);
  assert.ok(decoded.ok);
  assert.equal(serializeDataset(decoded.data), text);
  const response = (dataset: unknown) => createPublishedReader(async () => Response.json({ kind: "published", revision: 3, dataset }));
  assert.equal((await response(old).readPublished()).dataset.schemaVersion, 1);
  assert.deepEqual(collectionRecords((await response(next).readPublished()).dataset, bindingCollection), [binding]);
  const malformed = structuredClone(next);
  assert.equal(validateDataset({ ...malformed, collections: old.collections }).ok, false);
  assert.equal(validateDataset({ ...malformed, schemaVersion: 1 }).ok, false);
  await assert.rejects(response({ ...next, schemaVersion: 4 }).readPublished(), { code: "invalid_snapshot" });
  checkDataSchema(await readFile("docs/studio-data-v2.schema.json", "utf8"), 2);
});

test("bindings keep collection-scoped source keys, dependencies and strict evidence", () => {
  const next = upgradeSnapshot(fixture);
  const secondCitation = fixture.collections.citations[1];
  const split: typeof binding = { ...binding, id: "migration-qa-split", source: { ...binding.source, collection: "sources" },
    primary: { collection: "sources", id: citation.sourceId }, dependents: [citation, secondCitation].map(({ id }) => ({ collection: "citations", id })),
    citationIds: [citation.id, secondCitation.id] };
  next.collections[bindingCollection].push(binding, split);
  assert.ok(validateDataset(next).ok);
  for (const [changed, code] of [
    [{ ...binding, id: "another-binding" }, "duplicate_external_identity"],
    [{ ...split, id: "duplicate-citation", source: { ...split.source, id: "new-source" }, dependents: [split.primary] }, "duplicate_reference"],
    [{ ...split, id: "orphan", source: { ...split.source, id: "missing-source" }, citationIds: ["missing-citation"] }, "missing_reference"],
    [{ ...binding, id: "uncited", citationIds: [] }, "too_small"],
  ] as const) {
    const invalid = validateDataset({ ...next, collections: { ...next.collections, [bindingCollection]: [...next.collections[bindingCollection], changed] } });
    assert.ok(!invalid.ok && invalid.issues.some(issue => issue.code === code));
  }
  const stillV2 = previewImport(next, fixture);
  assert.ok(stillV2.ok && stillV2.data.schemaVersion === 2 && stillV2.diff.length === 0);
});

test("an envelope-only publication can restore a saved v1 generation with legacy missing arrays", async t => {
  const root = await mkdtemp(join(tmpdir(), "studio-int02-v1-generation-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const legacyStore = new StudioWorkspace(root, mapOnlySeed);
  const map = mapOnlySeed.collections.maps[0];
  await legacyStore.run({ operation: "edit", baseRevision: 0, changes: [{ kind: "upsert", collection: "maps", id: map.id,
    expectedRevision: map.revision, record: { ...map, label: { ...map.label, ar: "خريطة محفوظة" } } }] });
  const legacyPath = join(root, (await readdir(root)).find(name => name.startsWith("generation-"))!);
  const legacy = JSON.parse(await readFile(legacyPath, "utf8"));
  delete legacy.draft.dataset.collections["shared-route-legs"];
  delete legacy.published.dataset.collections["shared-route-legs"];
  const legacyBytes = canonicalJson(legacy);
  await writeFile(legacyPath, legacyBytes);

  const reopened = new StudioWorkspace(root, mapOnlySeed);
  const saved = await reopened.read("draft");
  assert.equal(saved.dataset.schemaVersion, 1);
  assert.deepEqual(saved.dataset.collections["shared-route-legs"], []);
  const dataset = upgradeSnapshot(saved.dataset);
  const check = await reopened.run({ operation: "preview-import", dataset, baseRevision: 1 });
  assert.ok("fingerprint" in check && check.diff.length === 0);
  await reopened.run({ operation: "apply-import", dataset, baseRevision: 1, fingerprint: check.fingerprint });
  const restored = await reopened.run({ operation: "rollback", baseRevision: 2, draftRevision: 1 });
  assert.ok("dataset" in restored && restored.dataset.schemaVersion === 1);
  assert.equal(restored.dataset.collections.maps[0].label.ar, "خريطة محفوظة");
  assert.equal(await readFile(legacyPath, "utf8"), legacyBytes);

  const formatOnly = new StudioWorkspace(join(root, "format-only"), mapOnlySeed);
  const emptyUpgrade = upgradeSnapshot(mapOnlySeed);
  const preview = await formatOnly.run({ operation: "preview-import", dataset: emptyUpgrade, baseRevision: 0 });
  assert.ok("fingerprint" in preview && preview.diff.length === 0);
  await formatOnly.run({ operation: "apply-import", dataset: emptyUpgrade, baseRevision: 0, fingerprint: preview.fingerprint });
  const released = await formatOnly.run({ operation: "publish", baseRevision: 1 });
  assert.ok("dataset" in released && released.history?.at(-1)?.bindingsPublication && released.history.at(-1)?.changedRecords === 0);
  assert.equal((await formatOnly.read("published")).dataset.schemaVersion, 2);
  await formatOnly.run({ operation: "rollback-publication", baseRevision: 2, publishedRevision: 0 });
  assert.equal(serializeDataset((await formatOnly.read("published")).dataset), serializeDataset(mapOnlySeed));
  assert.equal((await formatOnly.read("draft")).dataset.schemaVersion, 2);
});

test("disposable workspace upgrades once, reviews binding revisions and restores mixed history", async t => {
  const root = await mkdtemp(join(tmpdir(), "studio-int02-history-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  let interrupt = false;
  const store = new StudioWorkspace(root, fixture, { now: () => now, beforeActivate: async () => {
    if (interrupt) throw new Error("interrupt before activation");
  } });
  const publicReader = createPublishedReader(async () => Response.json(await store.read("published")));
  const current = () => store.read("draft");
  async function run(operation: StudioOperation) {
    const response = await store.run(operation);
    assert.ok("dataset" in response);
    return response;
  }
  async function preview(baseRevision: number): Promise<ImportReport> {
    const response = await store.run({ operation: "preview-import", baseRevision, dataset: upgradeSnapshot(fixture) });
    assert.ok("fingerprint" in response);
    return response;
  }
  const first = await preview(0);
  assert.deepEqual(first, await preview(0));
  assert.deepEqual([first.fromVersion, first.toVersion, first.diff], [1, 2, []]);
  assert.deepEqual(await readdir(root), []);
  const apply = { operation: "apply-import", baseRevision: 0, fingerprint: first.fingerprint, dataset: upgradeSnapshot(fixture) } as const;
  const tampered = upgradeSnapshot(fixture);
  tampered.collections[bindingCollection].push(binding);
  await assert.rejects(run({ ...apply, dataset: tampered }), { code: "stale_preview" });
  interrupt = true;
  await assert.rejects(run(apply), /interrupt/);
  assert.deepEqual(await readdir(root), []);
  interrupt = false;
  assert.equal((await run(apply)).dataset.schemaVersion, 2);
  assert.equal((await publicReader.readPublished()).dataset.schemaVersion, 1);
  await assert.rejects(run(apply), { code: "stale_workspace" });
  const repeat = await preview(1);
  assert.deepEqual([repeat.fromVersion, repeat.toVersion, repeat.diff], [2, 2, []]);
  assert.equal((await run({ ...apply, baseRevision: 1, fingerprint: repeat.fingerprint })).workspaceRevision, 1);

  const wrong = { ...binding, primary: { ...binding.primary, id: "migration-qa-namesake" } };
  async function change(record: typeof binding, expectedRevision: number | null) {
    return run({ operation: "edit", baseRevision: (await current()).workspaceRevision,
      changes: [{ kind: "upsert", collection: bindingCollection, id: record.id, expectedRevision, record }] });
  }
  const targets = (snapshot: StudioSnapshot): Extract<StudioOperation, { operation: "review" }>["targets"] => [{ collection: bindingCollection,
    id: binding.id, revision: collectionRecords(snapshot.dataset, bindingCollection)[0].revision, kind: "upsert" }];
  async function review(decision: "submit" | "reject" | "approve", selected: ReturnType<typeof targets>) {
    return run({ operation: "review", baseRevision: (await current()).workspaceRevision, targets: selected,
      decision, reviewer: "Synthetic reviewer", ...(decision === "reject" ? { notes: "Same name, wrong identity" } : {}),
      ...(decision === "approve" ? { checklistConfirmed: true } : {}) });
  }
  const wrongDraft = await change(wrong, null);
  await assert.rejects(run({ operation: "publish", baseRevision: wrongDraft.workspaceRevision }), { code: "unapproved_publication" });
  await review("submit", targets(wrongDraft));
  const rejected = await review("reject", targets(wrongDraft));
  assert.equal(rejected.reviews?.[0].notes, "Same name, wrong identity");
  const corrected = await change(binding, targets(wrongDraft)[0].revision);
  await assert.rejects(review("approve", targets(wrongDraft)), { code: "stale_record" });
  await review("submit", targets(corrected));
  await review("approve", targets(corrected));
  assert.deepEqual(collectionRecords((await publicReader.readPublished()).dataset, bindingCollection), []);
  const released = await run({ operation: "publish", baseRevision: (await current()).workspaceRevision });
  const publicV2 = await publicReader.readPublished();
  assert.equal(publicV2.dataset.schemaVersion, 2);
  assert.equal(collectionRecords(publicV2.dataset, bindingCollection)[0].primary.id, person.id);

  const rollback = await run({ operation: "rollback-publication", baseRevision: released.workspaceRevision, publishedRevision: 0 });
  assert.equal(serializeDataset((await publicReader.readPublished()).dataset), serializeDataset(fixture));
  assert.equal(serializeDataset(rollback.dataset), serializeDataset(corrected.dataset));
  const draftRestore = await run({ operation: "rollback", baseRevision: rollback.workspaceRevision, draftRevision: 0 });
  assert.equal(serializeDataset(draftRestore.dataset), serializeDataset(fixture));
  const reopened = new StudioWorkspace(root, fixture);
  assert.equal((await reopened.read("published", publicV2.revision)).dataset.schemaVersion, 2);
  assert.equal(serializeDataset((await reopened.read("draft", corrected.revision)).dataset), serializeDataset(corrected.dataset));
  assert.equal(serializeDataset((await reopened.read("draft", 0)).dataset), serializeDataset(fixture));
});

test("rehearsal reconciles both sides, preserves anchor locators and rejects loss", async t => {
  const root = await mkdtemp(join(tmpdir(), "studio-rehearsal-source-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(join(root, "src/data"), { recursive: true });
  const settings = { maxComparedPersons: 4, defaultYear: 1, defaultCalendar: "hijri", defaultTimelineMode: "year-snapshot" };
  const historicalSource = { id: "test-source", title: "Test", author: null, locator: "ص ١٥، الباب الثاني",
    url: "https://example.org/", accessedOn: "2026-12-13", notes: null };
  const date = { calendar: "hijri", start: { year: null, month: null, day: null, precision: "unknown" }, end: null, approximate: false };
  const person = { id: "test-person", name: "اسم تجريبي", titles: [], isPrincipal: false, birth: date, death: date, mediaIds: [],
    biography: { type: "doc", content: [{ type: "paragraph", content: [{ type: "sourceReference", attrs: { sourceId: "test-source" } }] }] },
    confidence: "unknown", sourceIds: [], notes: null };
  const makeFile = async (collection: string, payload: unknown, rowCount: number) => {
    const path = `src/data/${collection}.json`;
    const bytes = canonicalJson(payload);
    await writeFile(join(root, path), bytes);
    return { path, rows: rowCount, sha256: sha(bytes) };
  };
  const files = await Promise.all(legacyCollections.map(collection => collection === "settings" ? makeFile(collection, settings, 1)
    : collection === "persons" ? makeFile(collection, [person], 1) : collection === "sources" ? makeFile(collection, [historicalSource], 1)
      : makeFile(collection, [], 0)));
  const ledger = (collection: string, legacyId: string, row: unknown) => ({ collection, legacyId, input: `src/data/${collection}.json`,
    rowSha256: sha(canonicalJson(row, 0).trimEnd()), candidates: [], candidateBasis: null, canonicalTargets: [],
    disposition: "pending-review", eligibility: "unassessed", sourceLocator: collection === "sources" ? historicalSource.locator : null,
    sourceIds: ["persons", "sources"].includes(collection) ? [historicalSource.id] : [], reason: "Review evidence", proposedTarget: collection,
    scope: collection === "settings" ? "configuration-review" : "historical-candidate", decisionEvidence: [],
    reviewer: null, reviewRevision: null, releaseRevision: null, wave: null });
  const jsonl = (...rows: unknown[]) => rows.map(row => canonicalJson(row, 0)).join("");
  const rows = [ledger("settings", "@singleton", settings), ledger("persons", person.id, person), ledger("sources", historicalSource.id, historicalSource)];
  const draft = { kind: "draft" as const, revision: 0, workspaceRevision: 0, dataset: fixture };
  const published = { ...draft, kind: "published" as const };
  const manifest = canonicalJson({ files });
  const first = buildRehearsal(root, draft, published, manifest, jsonl(...rows));
  assert.deepEqual(first, buildRehearsal(root, draft, published, manifest, jsonl(...rows)));
  assert.deepEqual(first.report.counts, { total: 3, eligible: 0, withheld: 3, unresolved: 3 });
  assert.deepEqual(first.report.rows.find(row => row.id === person.id)?.anchors, [
    { path: "/biography/content/0/content/0", sourceId: "test-source", locator: historicalSource.locator },
  ]);
  assert.throws(() => buildRehearsal(root, draft, published, manifest, jsonl(...rows.slice(0, 2))), /Missing or changed ledger row/);
  assert.throws(() => buildRehearsal(root, draft, published, manifest, jsonl(...rows, ledger("media", "extra", {}))), /no source input/);
  assert.throws(() => buildRehearsal(root, draft, published, manifest, jsonl(...rows, rows[0])), /Duplicate keys/);
  const badFile = await makeFile("persons", [{ ...person, discardedClaim: "unsupported" }], 1);
  const badManifest = canonicalJson({ files: files.map(file => file.path === badFile.path ? badFile : file) });
  assert.throws(() => buildRehearsal(root, draft, published, manifest, jsonl(...rows)), /fingerprint changed/);
  assert.throws(() => buildRehearsal(root, draft, published, badManifest, jsonl(...rows)), /unrepresentable input/);
});
