import assert from "node:assert/strict";
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createStudioClient } from "../src/services/studio/client";
import { StudioEditingSession } from "../src/services/studio/editing-session";
import { createStudioHttp, editorOrigin } from "../src/services/studio/http";
import type { StudioOperation, StudioSnapshot } from "../src/services/studio/protocol";
import { mapOnlySeed } from "./fixtures/map-only-seed";
import { reviewAndPublish } from "./fixtures/review-publication";
import { StudioWorkspace } from "../src/services/studio/workspace";

const at = "2026-11-23T12:00:00Z";
const origin = "http://127.0.0.1:3000";
const host = new URL(origin).host;

function seedSnapshot(): StudioSnapshot {
  return { kind: "draft", revision: 0, workspaceRevision: 0, dataset: structuredClone(mapOnlySeed), writable: true };
}

function renameMap(base: StudioSnapshot, arabicLabel: string): StudioOperation {
  const map = base.dataset.collections.maps[0];
  return { operation: "edit", baseRevision: base.workspaceRevision, changes: [
    { kind: "upsert", collection: "maps", id: map.id, expectedRevision: map.revision,
      record: { ...map, label: { ...map.label, ar: arabicLabel } } },
  ] };
}

function importDataset(id: string) {
  const dataset = structuredClone(mapOnlySeed);
  dataset.collections.sources = [{ ...mapOnlySeed.collections.sources[0], id }];
  dataset.collections.maps = [];
  dataset.collections.citations = [];
  dataset.collections.regions = [];
  return dataset;
}

test("workspace serializes concurrent saves, rejects stale records, and isolates publication", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "studio-workspace-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = new StudioWorkspace(root, mapOnlySeed, { now: () => at });
  const original = await store.read("draft");
  const saves = await Promise.allSettled([
    store.run(renameMap(original, "التغيير الأول")),
    store.run(renameMap(original, "التغيير الثاني")),
  ]);
  assert.equal(saves[0].status, "fulfilled");
  assert.equal(saves[1].status, "rejected");
  if (saves[1].status === "rejected") assert.equal(saves[1].reason.code, "stale_workspace");
  const saved = await store.read("draft");
  assert.equal(saved.workspaceRevision, 1);
  assert.equal(saved.dataset.collections.maps[0].label.ar, "التغيير الأول");
  assert.equal((await store.read("published")).revision, 0);
  await assert.rejects(store.run(renameMap({ ...original, workspaceRevision: 1 }, "قديم")), { code: "stale_record" });
  const release = await reviewAndPublish(store);
  const published = await store.read("published");
  assert.equal(published.revision, 4);
  assert.equal(published.dataset.collections.maps[0].label.ar, "التغيير الأول");

  const third = await store.run(renameMap(release, "التغيير الثالث"));
  assert.ok("dataset" in third);
  await store.run({ operation: "rollback", baseRevision: third.workspaceRevision, draftRevision: 1 });
  const restored = await store.read("draft");
  assert.equal(restored.dataset.collections.maps[0].label.ar, "التغيير الأول");
  assert.ok(restored.dataset.collections.maps[0].revision > saved.dataset.collections.maps[0].revision);
  assert.equal(restored.revision, 6);
  assert.deepEqual(restored.history?.map((entry) => entry.operation), ["edit", "review", "review", "publish", "edit", "rollback"]);
  assert.deepEqual((await store.read("published")).dataset, published.dataset);
  const reopened = new StudioWorkspace(root, mapOnlySeed);
  assert.deepEqual(await reopened.read("draft"), restored);
  assert.equal((await readdir(root)).filter((file) => file.startsWith("generation-")).length, 6);
});

test("import preview is bound to its data and revision and a batch validates before activation", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "studio-import-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = new StudioWorkspace(root, mapOnlySeed);
  const first = importDataset("synthetic-source-a");
  const second = importDataset("synthetic-source-b");
  const preview = await store.run({ operation: "preview-import", baseRevision: 0, dataset: first });
  assert.ok("fingerprint" in preview);
  assert.deepEqual(preview.diff.map(({ id }) => id), ["synthetic-source-a"]);
  assert.deepEqual(await readdir(root), []);
  await assert.rejects(store.run({ operation: "apply-import", baseRevision: 0, dataset: second, fingerprint: preview.fingerprint }),
    { code: "stale_preview" });
  await store.run({ operation: "apply-import", baseRevision: 0, dataset: first, fingerprint: preview.fingerprint });
  await assert.rejects(store.run({ operation: "apply-import", baseRevision: 0, dataset: first, fingerprint: preview.fingerprint }),
    { code: "stale_workspace" });
  const draft = await store.read("draft");
  await assert.rejects(store.run({ operation: "edit", baseRevision: 1, changes: [
    { kind: "delete", collection: "sources", id: "natural-earth", expectedRevision: 1 },
    { kind: "delete", collection: "sources", id: "synthetic-source-a", expectedRevision: 1 },
  ] }), { code: "invalid_dataset" });
  assert.deepEqual(await store.read("draft"), draft);
  const alreadyApplied = await store.run({ operation: "preview-import", baseRevision: 1, dataset: first });
  assert.ok("fingerprint" in alreadyApplied && alreadyApplied.diff.length === 0);
});

test("an interrupted activation preserves the active generation and corrupt workspace data fails closed", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "studio-recovery-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  let interrupt = false;
  const store = new StudioWorkspace(root, mapOnlySeed, { beforeActivate: async () => {
    if (interrupt) throw new Error("Simulated interruption before pointer replacement");
  } });
  await store.run(renameMap(await store.read("draft"), "محفوظ"));
  const draft = await store.read("draft");
  const pointer = await readFile(join(root, "active.json"), "utf8");
  interrupt = true;
  await assert.rejects(store.run(renameMap(draft, "انقطاع")), /Simulated interruption/);
  assert.deepEqual(await store.read("draft"), draft);
  assert.equal(await readFile(join(root, "active.json"), "utf8"), pointer);
  assert.equal((await readdir(root)).length, 2);
  for (const invalidPointer of ["{", "null", JSON.stringify({ active: "../outside" })]) {
    await writeFile(join(root, "active.json"), invalidPointer);
    await assert.rejects(store.read("draft"), { code: "corrupt_workspace" });
  }
  await writeFile(join(root, "active.json"), pointer);
  const { active } = JSON.parse(pointer);
  await writeFile(join(root, `generation-${active}.json`), "{");
  await assert.rejects(store.read("draft"), { code: "corrupt_workspace" });
});

test("separate editors cannot overwrite a generation while one editor holds the write lock", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "studio-lock-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const entered = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  const first = new StudioWorkspace(root, mapOnlySeed, { beforeActivate: () => { entered.resolve(); return release.promise; } });
  const second = new StudioWorkspace(root, mapOnlySeed);
  const original = await second.read("draft");
  const pending = first.run(renameMap(original, "الأول"));
  await entered.promise;
  try {
    await assert.rejects(second.run(renameMap(original, "الثاني")), { code: "workspace_busy" });
    assert.deepEqual(await second.read("draft"), original);
  } finally {
    release.resolve();
    await pending;
  }
  await assert.rejects(second.run(renameMap(original, "الثاني")), { code: "stale_workspace" });
});

test("HTTP adapters enforce local mode, origin, request shape and deployment read-only behavior", async (t) => {
  const root = await mkdtemp(join(tmpdir(), "studio-http-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const store = new StudioWorkspace(root, mapOnlySeed);
  const local = createStudioHttp(mapOnlySeed, { origin, read: (kind) => store.read(kind), run: (operation) => store.run(operation) });
  const publishedOnly = createStudioHttp(mapOnlySeed);
  const url = `${origin}/api/studio-data`;
  const original = seedSnapshot();
  const post = (body: string, headers: HeadersInit = { host, origin, "content-type": "application/json" }) =>
    new Request(url, { method: "POST", headers, body });

  assert.equal(editorOrigin("production", "3000"), undefined);
  assert.equal(editorOrigin("development", undefined), undefined);
  assert.equal(editorOrigin("development", "3000"), origin);
  assert.equal((await local.write(post("{"))).status, 400);
  assert.equal((await local.write(post("{}", { host, origin, "content-type": "text/plain" }))).status, 415);
  assert.equal((await local.write(post("x".repeat(4 * 1024 * 1024 + 1)))).status, 413);
  assert.equal((await local.write(post("{}", { host, origin: "https://untrusted.example" }))).status, 403);
  assert.equal((await local.write(post("{}", { host, origin, "sec-fetch-site": "cross-site" }))).status, 403);
  assert.equal((await local.write(post("{}", { host: "untrusted.example", origin }))).status, 403);
  assert.equal((await local.write(post("{}", { host }))).status, 403);
  assert.equal((await publishedOnly.write(post(JSON.stringify(renameMap(original, "مرفوض"))))).status, 403);
  assert.equal((await publishedOnly.read(new Request(`${url}?snapshot=draft`))).status, 403);
  assert.equal((await local.read(new Request(`${url}?snapshot=draft`, { headers: { host, origin: "https://untrusted.example" } }))).status, 403);
  const response = await local.write(post(JSON.stringify(renameMap(original, "تعديل محلي"))));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), await store.read("draft"));
  const deployed = await publishedOnly.read(new Request(url));
  assert.equal(deployed.headers.get("cache-control"), "no-store");
  assert.equal((await deployed.json()).writable, false);
  assert.deepEqual((await store.read("published")).dataset, mapOnlySeed);
});

test("editing sessions retain failed and in-flight edits and guard dirty navigation and unload", async () => {
  const initial = seedSnapshot();
  const session = new StudioEditingSession(initial);
  const browser = new EventTarget();
  const stopWatching = session.watchBrowserUnload(browser);
  function leave() {
    const event = new Event("beforeunload", { cancelable: true });
    Object.defineProperty(event, "returnValue", { value: "", writable: true });
    return browser.dispatchEvent(event);
  }
  assert.equal(leave(), true);

  const first = session.dataset;
  first.collections.maps[0].label.ar = "تعديل";
  session.edit(first);
  assert.equal(session.preview().length, 1);
  assert.equal(leave(), false);
  assert.equal(await session.navigate(() => assert.fail("Navigated without confirmation"), () => false), false);
  await assert.rejects(session.save(async () => { throw new Error("Save failed"); }), /Save failed/);
  assert.equal(session.hasUnsavedChanges, true);

  const saving = session.save(async (command) => {
    assert.equal(command.changes.length, 1);
    const second = session.dataset;
    second.collections.maps[0].label.ar = "تعديل أثناء الحفظ";
    session.edit(second);
    return { ...initial, workspaceRevision: 1, revision: 1, dataset: first };
  });
  assert.equal(await session.discard(() => true), false);
  await saving;
  assert.equal(session.dataset.collections.maps[0].label.ar, "تعديل أثناء الحفظ");
  let navigated = false;
  assert.equal(await session.navigate(() => { navigated = true; }, () => true), true);
  assert.equal(navigated, true);
  assert.equal(leave(), true);
  stopWatching();
});

test("the client reads typed repositories and exports validated proposals without writing", async () => {
  const requests: string[] = [];
  const readonly = createStudioHttp(mapOnlySeed);
  const client = createStudioClient(async (input, init) => {
    const url = new URL(String(input), origin);
    requests.push(url.search);
    return readonly.read(new Request(url, init));
  });
  assert.equal((await client.repositories.mapConfig.getById("natural-earth-ii"))?.mode, "historical");
  assert.deepEqual(await client.repositories.location.list(), []);
  const proposal = seedSnapshot().dataset;
  proposal.collections.maps[0].label.ar = "اقتراح";
  const exported = client.exportProposal(proposal);
  assert.equal(exported.filename, "historical-map-studio-v1.json");
  assert.equal(JSON.parse(await exported.file.text()).collections.maps[0].label.ar, "اقتراح");
  assert.deepEqual(requests, ["?snapshot=published&acceptDataset=7", "?snapshot=published&acceptDataset=7"]);
});
