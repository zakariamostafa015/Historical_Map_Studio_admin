import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { reapplyDraftChanges, reviewDraftChanges } from "../src/admin/draft-conflicts";
import { canonicalJson, datasetContentDiff, parseDatasetJson, serializeDataset, upgradeSnapshot } from "../src/domain/data-transfer";
import { validateDataset } from "../src/domain/data-validation";
import { publicationEvidence } from "../src/domain/editorial";
import { paternalLine } from "../src/domain/genealogy";
import { curationDependencies, homeRecord, projectHome } from "../src/domain/home-curation";
import { mapFeaturePublication } from "../src/domain/location-publication";
import { publicDataset } from "../src/services/studio/public-dataset";
import { createStudioHttp } from "../src/services/studio/http";
import { createStudioClient } from "../src/services/studio/client";
import { createPublishedReader } from "../src/services/studio/published-reader";
import { StudioWorkspace } from "../src/services/studio/workspace";
import { curationFixture, testCitation, testRecord } from "./fixtures/ux03-curation";
import { mapOnlySeed } from "./fixtures/map-only-seed";

test("v1–v7 round trips preserve the old snapshot and both curation orders", () => {
  for (const version of [1, 2, 3, 4, 5, 6, 7] as const) {
    const value = version === 1 ? mapOnlySeed : version === 7 ? curationFixture() : upgradeSnapshot(mapOnlySeed, version);
    const checked = parseDatasetJson(serializeDataset(value));
    assert.ok(checked.ok);
    assert.equal(serializeDataset(checked.data), serializeDataset(value));
  }
  const base = curationFixture();
  const home = homeRecord(base)!;
  const path = home.items[0];
  assert.equal(path.kind, "path");
  assert.equal(home.items[1].kind, "record");
  for (const invalid of [
    { ...home, items: [...home.items, home.items[0]] },
    { ...home, items: [{ ...path, steps: [...path.steps, path.steps[0]] }] },
    { ...home, items: [{ ...path, title: { ar: " " } }] },
    { ...home, items: [{ ...path, hidden: true }] },
    { ...home, items: [{ ...path, steps: [{ ...path.steps[0], target: { collection: "characters", id: "missing" } }] }] },
  ]) assert.equal(validateDataset({ ...base, collections: { ...base.collections, "home-curations": [invalid] } }).ok, false);
  const empty = upgradeSnapshot(curationFixture(6), 7);
  assert.equal(projectHome(empty).items.length, 0);
  assert.equal(datasetContentDiff(curationFixture(6), empty).length, 0);
});

test("curation computes reviewed revisions transitively and fails closed on rights withdrawal", () => {
  const base = curationFixture();
  const initial = projectHome(base);
  assert.deepEqual(initial.issues, []);
  assert.deepEqual(initial.items.map(row => row.kind), ["path", "record"]);
  assert.equal(initial.items[1].artwork.media?.offline, false);
  assert.deepEqual(curationDependencies(base, "characters", "ux03-subject"),
    [{ itemId: "ux03-test-path", stepId: "ux03-start" }, { itemId: "ux03-featured", stepId: undefined }]);
  const draft = structuredClone(base);
  draft.collections.characters[0].name.ar += " الجديدة";
  draft.collections.characters[0].revision++;
  const evidence = publicationEvidence(datasetContentDiff(base, draft), base, draft);
  assert.ok(evidence.items.some(({ target }) => target.collection === "home-curations"));
  assert.notDeepEqual(evidence.curationClosure, initial.closure);
  draft.collections.media[1].allowPublicLink = false;
  const withheld = projectHome(draft);
  assert.equal(withheld.items[1].artwork.media, undefined);
  assert.equal(withheld.items[1].artwork.icon, "user");
  assert.ok(withheld.issues.some(row => row.code === "media_embed_denied"));
  assert.ok(!canonicalJson(publicDataset(draft, 7)).includes("private.example.org"));
  assert.ok(!canonicalJson(publicDataset(draft, 7)).includes("images.example.org"));
  const legacy = publicDataset(base, 6);
  assert.equal(legacy.schemaVersion, 6);
  assert.equal(homeRecord(legacy), undefined);
  assert.equal(legacy.collections.media.length, 1);
  assert.equal(legacy.collections.media[0].schemaVersion, 1);
  assert.ok(!canonicalJson(legacy).includes("homeUse"));
  draft.collections.sources.find(source => source.id === "ux03-test-source")!.url = draft.collections.media[0].url;
  assert.ok(!canonicalJson(publicDataset(draft, 7)).includes("private.example.org"));
  draft.collections.characters[0].mediaIds = ["ux03-private-media"];
  assert.throws(() => publicDataset(draft, 6), { code: "unsupported_snapshot_version" });
  assert.deepEqual(publicDataset(draft, 7).collections.characters[0].mediaIds, []);
});

test("mixed map and curation eligibility keeps unrelated changes out", () => {
  const before = curationFixture();
  const draft = structuredClone(before);
  const place: StudioDatasetLocation = { ...testRecord("ux03-new-location"), name: { ar: "موضع اختباري غير محدد" },
    citationIds: [testCitation], confidence: "unknown", featureType: "city", geometry: null, modernReference: null,
    coordinateProvenance: null, accuracy: "unknown", uncertaintyArea: null, uncertaintyRadiusMeters: null };
  draft.collections.locations.push(place);
  homeRecord(draft)!.items.push({ id: "ux03-place-feature", kind: "record", target: { collection: "locations", id: place.id } });
  const changes = datasetContentDiff(before, draft);
  assert.deepEqual(mapFeaturePublication(changes, draft, before)?.blockers, []);
  assert.deepEqual(publicationEvidence(changes, before, draft).curation, []);
});

type StudioDatasetLocation = ReturnType<typeof curationFixture>["collections"]["locations"][number];

test("Mini Genealogy follows cited paternal edges and stops before competition or a cycle", () => {
  const dataset = curationFixture();
  const rows = dataset.collections["relationship-claims"]!;
  rows.push({ ...rows[0], id: "duplicate-paternal-source" });
  assert.deepEqual(paternalLine(dataset, "ux03-subject").map(entry => [entry.person.id, entry.citationIds]), [
    ["ux03-great", [testCitation]], ["ux03-grandfather", [testCitation]], ["ux03-father", [testCitation]], ["ux03-subject", []],
  ]);
  rows[2].fromPersonId = "ux03-subject";
  assert.equal(paternalLine(dataset, "ux03-subject").length, 3);
  rows.push({ ...rows[0], id: "competing-father", fromPersonId: "ux03-rival", confidence: "disputed" });
  assert.equal(paternalLine(dataset, "ux03-subject").length, 1);
  rows.pop();
  dataset.collections.citations.find(row => row.id === testCitation)!.locator.value = "";
  assert.equal(paternalLine(dataset, "ux03-subject").length, 1);
});

test("disjoint copy and reorder merge by stable IDs, while concurrent order changes are flagged", () => {
  const base = curationFixture();
  const newCopy = structuredClone(base);
  homeRecord(newCopy)!.items[1].title = { ar: "عنوان مختار جديد" };
  const newOrder = structuredClone(base);
  const path = homeRecord(newOrder)!.items[0];
  assert.equal(path.kind, "path");
  path.steps.reverse();
  const pending = reviewDraftChanges(datasetContentDiff(base, newCopy), newOrder);
  assert.equal(pending[0].overlapping, false);
  const merged = homeRecord(reapplyDraftChanges(newOrder, pending))!;
  assert.equal(merged.items[1].title?.ar, "عنوان مختار جديد");
  assert.equal(merged.items[0].kind === "path" && merged.items[0].steps[0].id, "ux03-end");
  const deleted = structuredClone(base);
  const editedPath = homeRecord(deleted)!.items[0];
  assert.equal(editedPath.kind, "path");
  editedPath.steps.shift();
  assert.equal(reviewDraftChanges(datasetContentDiff(base, deleted), newOrder)[0].overlapping, true);
});

test("JSON and in-memory transports exercise the same guarded draft, reader and conflict paths", async t => {
  const root = await mkdtemp(join(tmpdir(), "studio-ux03-draft-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const seed = curationFixture();
  const store = new StudioWorkspace(root, seed);
  const origin = "http://127.0.0.1:4413";
  const http = createStudioHttp(seed, { origin, read: (kind, revision) => store.read(kind, revision),
    checkWriterVersion: capability => store.checkWriterVersion(capability),
    run: (operation, capability) => store.run(operation, capability) });
  const fetchJson: typeof fetch = async (path, init) => {
    const request = new Request(new URL(String(path), origin), { ...init, headers: {
      ...init?.headers, host: "127.0.0.1:4413", origin,
    } });
    return request.method === "POST" ? http.write(request) : http.read(request);
  };
  let memory = { kind: "draft", dataset: curationFixture(), writable: true, revision: 0, workspaceRevision: 0 };
  const fetchMemory: typeof fetch = async (path, init) => {
    if (init?.method !== "POST") return Response.json(new URL(String(path), origin).searchParams.get("snapshot") === "draft"
      ? memory : { ...memory, kind: "published", revision: 0, dataset: publicDataset(seed, 7) });
    const input = JSON.parse(String(init.body));
    if (input.baseRevision !== memory.workspaceRevision) return Response.json({ code: "stale_workspace" }, { status: 409 });
    const record = { ...input.changes[0].record, revision: 2 };
    memory = { ...memory, revision: 1, workspaceRevision: 1,
      dataset: { ...memory.dataset, collections: { ...memory.dataset.collections, "home-curations": [record] } } };
    return Response.json(memory);
  };
  for (const transport of [fetchJson, fetchMemory]) {
    const editor = createStudioClient(transport);
    const reader = createPublishedReader(transport);
    const draft = await editor.read("draft");
    const home = homeRecord(draft.dataset)!;
    home.items[0].title = { ar: "عنوان خاص في المسودة" };
    const edit = { operation: "edit", baseRevision: draft.workspaceRevision,
      changes: [{ kind: "upsert", collection: "home-curations", id: home.id, record: home, expectedRevision: home.revision }] } as const;
    const submit = { ...edit, changes: [...edit.changes] };
    assert.equal(homeRecord((await editor.mutate(submit)).dataset)!.items[0].title?.ar, "عنوان خاص في المسودة");
    assert.notEqual(homeRecord((await reader.readPublished()).dataset)!.items[0].title?.ar, home.items[0].title?.ar);
    await assert.rejects(editor.mutate(submit), { status: 409, code: "stale_workspace" });
  }
  async function files() {
    return Promise.all((await readdir(root)).sort().map(async name => [name, await readFile(join(root, name), "utf8")]));
  }
  const before = await files();
  const oldWrite = await fetchJson("/api/studio-data", { method: "POST", body: "invalid" });
  assert.equal(oldWrite.status, 409);
  assert.equal((await oldWrite.json()).code, "unsupported_writer_version");
  assert.deepEqual(await files(), before);
  const oldRead = await fetchJson("/api/studio-data?snapshot=draft");
  assert.equal(oldRead.status, 409);
  const oldPublic = await fetchJson("/api/studio-data?snapshot=published");
  assert.equal(oldPublic.headers.get("X-Studio-Dataset-Projection"), "v7-to-v6");
  assert.equal((await oldPublic.json()).dataset.schemaVersion, 6);
  for (const value of ["", "7, 7", "07", "8"]) {
    assert.equal((await fetchJson("/api/studio-data", { method: "POST", headers: { "X-Studio-Writer-Dataset": value } })).status, 400);
  }
});
