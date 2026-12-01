import assert from "node:assert/strict";
import { reviewAndPublish } from "./fixtures/review-publication";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { datasetContentDiff, parseDatasetJson, previewImport, serializeDataset } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import { historyLinks, relatedEvents } from "../src/domain/history-links";
import { parseNarrative } from "../src/domain/narrative";
import { evidenceUses, relinkCitation, workbenchEvidenceIssues } from "../src/domain/workbench";
import type { StudioDataset } from "../src/domain/studio-data";
import { mapFeatureRollback, type StudioSnapshot } from "../src/services/studio/protocol";
import { mapOnlySeed } from "./fixtures/map-only-seed";
import { StudioWorkspace } from "../src/services/studio/workspace";
import valley from "./fixtures/valley-of-the-narrative.json";

function valleyDataset() {
  const result = previewImport(mapOnlySeed, valley);
  assert.ok(result.ok, JSON.stringify(result.ok ? null : result.issues));
  return result.data;
}

async function workspace(t: TestContext, data: StudioDataset = mapOnlySeed) {
  const path = await mkdtemp(join(tmpdir(), "studio-valley-"));
  t.after(() => rm(path, { recursive: true, force: true }));
  return new StudioWorkspace(path, data);
}

const founding = "qa-valley-founding-record";
const expansion = "qa-valley-expansion-record";

test("the reusable fictional dataset retains both Valley periods, explicit links and shared event identity", () => {
  const data = valleyDataset();
  assert.equal(mapOnlySeed.collections.characters.length, 0);
  assert.equal(mapOnlySeed.collections.events.length, 0);
  const links = historyLinks(data.collections);
  const first = links.events.get(founding)!;
  const second = links.events.get(expansion)!;
  assert.equal(links.participantsByEvent.get(founding)?.length, 2);
  assert.deepEqual(relatedEvents(links, links.participantsByPerson.get("qa-valley-scribe")).map(row => row.id), [founding, expansion]);
  assert.deepEqual(relatedEvents(links, [{ eventId: founding }, { eventId: founding }]), [first]);
  assert.deepEqual(first.regionIds, ["region-22813203-de1c-4b71-83f7-04844cd9075e"]);
  assert.deepEqual(second.regionIds, ["region-73ba8f1a-2cf9-4a63-ae42-6abb564042c9"]);
  assert.equal(links.regions.get(first.regionIds![0])?.alternateNames[0].name.ar, "اسم ثاني");
  assert.equal(links.regions.get(second.regionIds![0])?.alternateNames[0].name.ar, "اسم ثالث");
  assert.equal(links.regions.get(second.regionIds![0])?.regionGroupId, first.regionIds![0]);
  assert.equal(links.placesByEvent.get(founding)?.length, 2);
  assert.equal(links.places.get("qa-valley-unlocated")?.geometry, null);
  assert.equal(links.eventsByRegion.get(second.regionIds![0])?.[0].eventId, expansion);
  assert.equal(links.placesByPerson.get("qa-valley-scribe")?.[0].confidence, "disputed");
  assert.deepEqual(workbenchEvidenceIssues(datasetContentDiff(mapOnlySeed, data)), []);
  const file = serializeDataset(data);
  const roundTrip = parseDatasetJson(file);
  assert.ok(roundTrip.ok);
  assert.equal(serializeDataset(roundTrip.data), file);
});

test("invalid character IDs, broken periods and unsafe narrative or locator links report field paths", () => {
  const data = valleyDataset();
  data.collections.characters.forEach(row => { row.explorerId = "same-person"; });
  data.collections.events[0].regionIds = ["missing-region"];
  data.collections.events[0].narrative![0].body.ar = "[مخفي](javascript:alert)";
  data.collections.citations.find(row => row.id === "qa-valley-citation-narrator")!.locator = { kind: "url", value: "//example.test" };
  const result = validateDataset(data);
  assert.equal(result.ok, false);
  if (result.ok) throw new Error("Expected validation issues");
  const expected = ["duplicate_explorer_id", "missing_reference", "invalid_narrative", "invalid_locator"];
  assert.deepEqual(result.issues.map(issue => issue.code).sort(), expected.sort());
  assert.equal(parseNarrative("[bad](data:text/plain,x)"), undefined);
  assert.deepEqual(parseNarrative("<img src=x>")?.[0]?.content, [{ text: "<img src=x>" }]);
  assert.deepEqual(parseNarrative("# Heading\n**Strong** and *italics*\n- [link](https://example.test)"), [
    { type: "heading", content: [{ text: "Heading" }] },
    { type: "paragraph", content: [{ text: "Strong", mark: "strong" }, { text: " and " }, { text: "italics", mark: "emphasis" }] },
    { type: "item", content: [{ text: "link", href: "https://example.test" }] },
  ]);
});

test("published legacy text and unknown dates remain compatible while newly authored claims require their own citations", () => {
  const before = valleyDataset();
  const event = before.collections.events[0];
  event.detail = { ar: "تفاصيل قديمة" };
  const next = structuredClone(before);
  const edited = next.collections.events[0];
  edited.title.ar = "عنوان محرر";
  assert.equal(validateDataset(next).ok, true);
  assert.deepEqual(workbenchEvidenceIssues(datasetContentDiff(before, next)), []);
  edited.detail!.ar = "تفاصيل محررة";
  edited.date = { kind: "unknown", calendar: null, originalText: null, certainty: "unknown" };
  edited.citationIds = [];
  edited.summaryCitationIds = [];
  edited.narrative![0].citationIds = [];
  next.collections["event-participants"][0].citationIds = [];
  assert.equal(validateDataset(next).ok, true);
  assert.deepEqual(workbenchEvidenceIssues(datasetContentDiff(before, next)).map(issue => issue.path.join("/")), [
    "citationIds", "summaryCitationIds", "detailCitationIds", "narrative/0/citationIds", "citationIds",
  ]);
});

test("Valley preview, draft save, publication and rollback keep snapshots separate and block uncited statements", async t => {
  const store = await workspace(t);
  const preview = await store.run({ operation: "preview-import", baseRevision: 0, dataset: valley });
  assert.ok("fingerprint" in preview);
  const applied = await store.run({ operation: "apply-import", baseRevision: 0, dataset: valley, fingerprint: preview.fingerprint });
  assert.ok("dataset" in applied);
  const original = applied.dataset.collections.events.find(row => row.id === founding)!;
  assert.equal((await store.read("published")).dataset.collections.events.length, 0);
  const draft = await store.run({ operation: "edit", baseRevision: applied.workspaceRevision, changes: [{
    kind: "upsert", collection: "events", id: original.id, expectedRevision: original.revision,
    record: { ...original, summaryCitationIds: [] },
  }] }) as StudioSnapshot;
  await assert.rejects(store.run({ operation: "publish", baseRevision: draft.workspaceRevision }), { code: "missing_workbench_evidence" });
  const edited = draft.dataset.collections.events.find(row => row.id === founding)!;
  const saved = await store.run({ operation: "edit", baseRevision: draft.workspaceRevision, changes: [{
    kind: "upsert", collection: "events", id: original.id, expectedRevision: edited.revision, record: original,
  }] }) as StudioSnapshot;
  assert.ok(saved.workspaceRevision > draft.workspaceRevision);
  const release = await reviewAndPublish(store);
  const published = await store.read("published");
  assert.equal(published.dataset.collections.characters.length, 2);
  assert.deepEqual(mapFeatureRollback(release.history, published.revision), { revision: 0, regions: true, workbench: true, editorial: true });
  await store.run({ operation: "rollback-publication", baseRevision: release.workspaceRevision, publishedRevision: 0 });
  assert.equal((await store.read("published")).dataset.collections.events.length, 0);
  assert.equal((await store.read("draft")).dataset.collections.events.length, 2);
});

test("a linked citation is immutable and a replacement can affect just one selected claim", async t => {
  const data = valleyDataset();
  const event = data.collections.events[0];
  const citationId = event.summaryCitationIds![0];
  const old = data.collections.citations.find(row => row.id === citationId)!;
  event.narrative![0].citationIds.push(citationId);
  const store = await workspace(t, data);
  await assert.rejects(store.run({ operation: "edit", baseRevision: 0, changes: [{
    kind: "upsert", collection: "citations", id: old.id, expectedRevision: old.revision,
    record: { ...old, locator: { kind: "page", value: "99" } },
  }] }), { code: "linked_evidence_replacement" });
  const source = data.collections.sources.find(row => row.id === old.sourceId)!;
  await assert.rejects(store.run({ operation: "edit", baseRevision: 0, changes: [{
    kind: "upsert", collection: "sources", id: source.id, expectedRevision: source.revision,
    record: { ...source, edition: "second" },
  }] }), { code: "linked_evidence_replacement" });
  const next = structuredClone(data);
  const uses = evidenceUses(next, "citations", new Set([old.id])).get(old.id)!;
  const replacement = { ...old, id: "qa-valley-citation-replacement", locator: { kind: "page", value: "99" } };
  relinkCitation(next, old.id, replacement.id, uses.filter(use => use.path[0] === "summaryCitationIds"));
  const saved = await store.run({ operation: "edit", baseRevision: 0, changes: [
    { kind: "upsert", collection: "events", id: event.id, expectedRevision: event.revision, record: next.collections.events[0] },
    { kind: "upsert", collection: "citations", id: replacement.id, expectedRevision: null, record: replacement },
  ] }) as StudioSnapshot;
  assert.equal(saved.workspaceRevision, 1);
  const release = await reviewAndPublish(store);
  const published = await store.read("published");
  const revised = published.dataset.collections.events[0];
  assert.deepEqual(revised.summaryCitationIds, [replacement.id]);
  assert.ok(revised.narrative?.[0].citationIds.includes(old.id));
  assert.deepEqual(published.dataset.collections.citations.find(row => row.id === old.id), old);
  assert.deepEqual(mapFeatureRollback(release.history, published.revision), { revision: 0, regions: false, workbench: true, editorial: true });
  await store.run({ operation: "rollback-publication", baseRevision: release.workspaceRevision, publishedRevision: 0 });
  assert.deepEqual((await store.read("published")).dataset.collections.events[0].summaryCitationIds, [old.id]);
});
