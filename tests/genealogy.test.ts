import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parseDatasetJson, previewImport, serializeDataset, upgradeSnapshot } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import { recordDependencies } from "../src/domain/dataset-maintenance";
import { closestCommonAncestors, fullFamily, genealogyIndex, personClaims, reachableAncestors, recordedAncestry, recordedSiblings,
  relationshipByGeneration, relationshipIssues,
  visibleFamily, type RelationshipClaim } from "../src/domain/genealogy";
import { relationshipCollection, snapshotCollections, type StudioRecord } from "../src/domain/studio-data";
import { StudioWorkspace } from "../src/services/studio/workspace";
import { legacyV1Dataset } from "./fixtures/legacy-dataset";
import type { StudioOperation } from "../src/services/studio/protocol";

const at = "2026-12-13T12:00:00.000Z";
const citation = legacyV1Dataset.collections.citations[0].id;
const metadata = { schemaVersion: 1, createdAt: at, updatedAt: at, revision: 1, editorialStatus: "draft", citationIds: [citation] } as const;

function character(id: string): StudioRecord<"characters"> {
  return { ...metadata, id, name: { ar: id }, color: "#50776a", aliases: [], citationIds: [citation] };
}

function parent(fromPersonId: string, toPersonId: string, parentRole?: "father" | "mother"): Extract<RelationshipClaim, { kind: "parentage" }> {
  return { ...metadata, id: fromPersonId + "-parent-of-" + toPersonId, kind: "parentage", confidence: "documented",
    fromPersonId, toPersonId, parentRole, citationIds: [citation] };
}

function fixture(rows: RelationshipClaim[] = [], people = ["one", "two", "three", "four", "five", "six"]) {
  const dataset = upgradeSnapshot(legacyV1Dataset, 4);
  dataset.collections.characters.push(...people.map(character));
  dataset.collections[relationshipCollection] = rows;
  return dataset;
}

test("v4 requires genealogy; older snapshots export exactly their own collection set", () => {
  for (const version of [1, 2, 3, 4] as const) {
    const snapshot = version === 1 ? legacyV1Dataset : upgradeSnapshot(legacyV1Dataset, version);
    const json = serializeDataset(snapshot);
    assert.deepEqual(Object.keys(JSON.parse(json).collections).sort(), [...snapshotCollections(version)].sort());
    const decoded = parseDatasetJson(json);
    assert.ok(decoded.ok && decoded.data.schemaVersion === version);
    assert.equal(serializeDataset(decoded.data), json);
  }
  const claims = [parent("one", "two")];
  const v4 = fixture(claims);
  assert.ok(!validateDataset({ ...v4, schemaVersion: 3 }).ok);
  const missing = structuredClone(v4);
  delete missing.collections[relationshipCollection];
  assert.ok(!validateDataset(missing).ok);
  const old = previewImport(v4, legacyV1Dataset);
  assert.ok(old.ok && old.data.schemaVersion === 4 && old.diff.length === 0);
  const ref = validateDataset(fixture([parent("missing-person", "two"), { ...parent("one", "two"), citationIds: ["missing-citation"] }]));
  assert.ok(!ref.ok);
  assert.deepEqual(ref.issues.filter(issue => issue.code === "missing_reference").map(issue => issue.path[0]).sort(), ["citationIds", "fromPersonId"]);
  assert.deepEqual(recordDependencies(v4, "characters", "one"), [{ collection: relationshipCollection, id: claims[0].id }]);
});

test("graph holds conflicts, rejects duplicate spouses and cycles, and preserves both endpoint views", () => {
  const marriage: RelationshipClaim = { ...metadata, citationIds: [citation], id: "spouses", kind: "spouse",
    confidence: "documented", fromPersonId: "one", toPersonId: "two" };
  const rows = [parent("one", "one"), parent("three", "four"), parent("four", "three"), marriage,
    { ...marriage, id: "duplicate-spouse", fromPersonId: "two", toPersonId: "one" }];
  const issues = relationshipIssues(rows);
  assert.ok(issues.some(row => row.code === "self_relationship"));
  assert.equal(issues.filter(row => row.code === "lineage_cycle").length, 2);
  assert.ok(issues.some(row => row.recordId === "duplicate-spouse" && row.code === "duplicate_relationship"));
  const competing = [parent("one", "three", "father"), parent("two", "three", "father")];
  assert.ok(relationshipIssues(competing).some(row => row.code === "competing_parentage"));
  const disputed = competing.map(row => ({ ...row, confidence: "disputed" as const, disputeId: "dispute-three" }));
  const dataset = fixture([...disputed, marriage, { ...parent("four", "three"), citationIds: [] }]);
  assert.ok(validateDataset(dataset).ok);
  const index = genealogyIndex(dataset);
  assert.deepEqual(reachableAncestors(index, "three"), ["three"]);
  assert.equal(index.disputes.get("dispute-three")?.length, 2);
  assert.ok(personClaims(dataset, "one").some(row => row.id === marriage.id));
  assert.ok(personClaims(dataset, "two").some(row => row.id === marriage.id));
});

test("nearest ancestor ties and shared branches retain exact supporting claims", () => {
  const rows = [parent("one", "three", "father"), parent("two", "three", "mother"), parent("one", "four", "father"),
    parent("two", "four", "mother"), parent("one", "five", "father"), parent("three", "six"), parent("four", "six")];
  const index = genealogyIndex(fixture(rows));
  const nearest = closestCommonAncestors(index, "three", "four");
  assert.deepEqual(nearest.map(row => row.id), ["one", "two"]);
  assert.deepEqual(nearest[0].paths.map(path => path.map(row => row.id)), [[rows[0].id], [rows[2].id]]);
  assert.deepEqual(recordedSiblings(index, "three").map(row => [row.id, row.kind]), [["five", "recorded"], ["four", "full"]]);
  const visible = (branches: string[]) => visibleFamily(index, "six", "ancestors", new Set(branches));
  assert.equal(visible(["six", "three", "four"]).find(row => row.id === "one")?.claims.length, 2);
  assert.equal(visible(["six", "four"]).find(row => row.id === "one")?.claims.length, 1);
  assert.ok(!visible(["six"]).some(row => row.id === "one"));
});

test("a 4,000-person lineage is validated, traversed and expanded iteratively", () => {
  const people = Array.from({ length: 4000 }, (_, i) => "person-" + i);
  const rows = people.slice(1).map((id, i) => parent(people[i], id));
  assert.deepEqual(relationshipIssues(rows), []);
  const index = genealogyIndex(fixture(rows, people));
  assert.equal(reachableAncestors(index, people.at(-1)!).length, 4000);
  assert.equal(visibleFamily(index, people[0], "descendants", new Set(people)).length, 4000);
  assert.equal(closestCommonAncestors(index, people[0], people.at(-1)!)[0].paths[1].length, 3999);
});

test("full family includes isolated people and finds 7th-, 8th- and 9th-generation common ancestors", () => {
  const chain = (prefix: string, root: string, length: number) => Array.from({ length }, (_, i) =>
    parent(i ? `${prefix}-${i}` : root, `${prefix}-${i + 1}`));
  const rows = [...chain("left", "shared", 9), ...chain("right", "shared", 9), ...chain("other", "separate", 9)];
  const people = [...new Set([...rows.flatMap(row => [row.fromPersonId, row.toPersonId]), "unlinked"])];
  const index = genealogyIndex(fixture(rows, people));
  const overview = fullFamily(index);
  assert.equal(overview.length, index.people.size);
  assert.equal(overview.find(row => row.id === "unlinked")?.claims.length, 0);
  assert.ok(overview.findIndex(row => row.id === "shared") < overview.findIndex(row => row.id === "left-1"));
  assert.ok(overview.findIndex(row => row.id === "left-8") < overview.findIndex(row => row.id === "left-9"));
  for (const generation of [7, 8, 9]) {
    const [match] = closestCommonAncestors(index, `left-${generation}`, "right-9");
    assert.equal(match.id, "shared");
    assert.deepEqual(match.paths.map(path => path.length), [generation, 9]);
    assert.deepEqual(relationshipByGeneration(generation, 9), { kind: "cousins", degree: generation - 1, removal: 9 - generation });
  }
  assert.deepEqual(relationshipByGeneration(1, 1), { kind: "shared-parent" });
  assert.deepEqual(relationshipByGeneration(3, 1), { kind: "parent-sibling-line", generations: 2 });
  assert.deepEqual(relationshipByGeneration(0, 4), { kind: "direct", generations: 4 });
  assert.deepEqual(closestCommonAncestors(index, "left-9", "other-9"), []);
  assert.deepEqual(recordedAncestry(index, "left-9", 8).at(-1), { id: "left-1", distance: 8 });
  assert.deepEqual(recordedAncestry(index, "other-9", 10).at(-1), { id: "separate", distance: 9 });
  assert.deepEqual(recordedAncestry(index, "unlinked", 8), []);
});

test("comparison does not use rejected claims or evidence without an exact locator", () => {
  const rejected = { ...parent("one", "three"), editorialStatus: "rejected" as const };
  const dataset = fixture([rejected, parent("one", "four")]);
  assert.deepEqual(closestCommonAncestors(genealogyIndex(dataset), "three", "four"), []);
  const pointer = dataset.collections.citations.find(item => item.id === citation)!;
  dataset.collections.citations = dataset.collections.citations.map(item => item.id === citation
    ? { ...item, locator: { ...pointer.locator, value: "   " } } : item);
  assert.deepEqual(recordedAncestry(genealogyIndex(dataset), "four", 8), []);
});

test("workspace upgrade and reviewed genealogy publish and restore independently", async context => {
  const root = await mkdtemp(join(tmpdir(), "studio-int04-genealogy-"));
  context.after(() => rm(root, { recursive: true, force: true }));
  const seed = structuredClone(legacyV1Dataset);
  seed.collections.characters.push(character("one"), character("two"));
  const workspace = new StudioWorkspace(root, seed, { now: () => at });
  const draft = () => workspace.read("draft");
  const base = async () => (await draft()).workspaceRevision;
  const published = () => workspace.read("published");
  const emptyV4 = { schemaVersion: 4, collections: Object.fromEntries(snapshotCollections(4).map(name => [name, []])) };
  const claim = parent("one", "two", "father");
  const edit = async (record: RelationshipClaim, expectedRevision: number | null) => workspace.run({
    operation: "edit", baseRevision: await base(), changes: [{ collection: relationshipCollection, id: claim.id, kind: "upsert", record, expectedRevision }],
  });
  const review = async (decision: Extract<StudioOperation, { operation: "review" }>["decision"], revision: number, kind: "upsert" | "delete" = "upsert") =>
    workspace.run({ operation: "review", baseRevision: await base(), reviewer: "Fixture reviewer", decision,
      targets: [{ collection: relationshipCollection, id: claim.id, revision, kind }], notes: "Synthetic rationale", checklistConfirmed: true });
  await assert.rejects(edit(claim, null), { code: "genealogy_requires_v4" });
  const preview = await workspace.run({ operation: "preview-import", baseRevision: await base(), dataset: emptyV4 });
  assert.ok("fingerprint" in preview && preview.diff.length === 0 && preview.toVersion === 4);
  await workspace.run({ operation: "apply-import", baseRevision: await base(), dataset: emptyV4, fingerprint: preview.fingerprint });
  const upgradeRevision = await base();
  const repeat = await workspace.run({ operation: "preview-import", baseRevision: upgradeRevision, dataset: emptyV4 });
  assert.ok("fingerprint" in repeat && repeat.diff.length === 0);
  await workspace.run({ operation: "apply-import", baseRevision: upgradeRevision, dataset: emptyV4, fingerprint: repeat.fingerprint });
  assert.equal(await base(), upgradeRevision);
  await edit({ ...claim, citationIds: [] }, null);
  const revision = () => draft().then(snapshot => snapshot.dataset.collections[relationshipCollection]![0].revision);
  const unproven = await revision();
  await review("submit", unproven);
  await assert.rejects(review("approve", unproven), { code: "invalid_review_evidence" });
  await review("reject", unproven);
  await edit(claim, unproven);
  const corrected = await revision();
  await assert.rejects(review("approve", unproven), { code: "stale_record" });
  await review("submit", corrected);
  await review("approve", corrected);
  assert.equal((await published()).dataset.schemaVersion, 1);
  await workspace.run({ operation: "publish", baseRevision: await base() });
  assert.equal((await published()).dataset.collections[relationshipCollection]?.[0].id, claim.id);
  await workspace.run({ operation: "edit", baseRevision: await base(), changes: [
    { collection: relationshipCollection, id: claim.id, kind: "delete", expectedRevision: corrected },
  ] });
  await assert.rejects(workspace.run({ operation: "publish", baseRevision: await base() }), { code: "unapproved_publication" });
  const savedDraft = await draft();
  await workspace.run({ operation: "rollback-publication", baseRevision: await base(), publishedRevision: 0 });
  assert.equal(serializeDataset((await published()).dataset), serializeDataset(seed));
  assert.equal((await draft()).revision, savedDraft.revision);
  assert.equal((await draft()).dataset.schemaVersion, 4);
  await workspace.run({ operation: "rollback", baseRevision: await base(), draftRevision: upgradeRevision });
  assert.deepEqual((await draft()).dataset.collections[relationshipCollection], []);
});
