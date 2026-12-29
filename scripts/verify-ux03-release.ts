import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstat, readdir, readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { canonicalJson, datasetContentDiff, serializeDataset, upgradeSnapshot } from "../src/domain/data-transfer";
import { publicationEvidence, reviewKey } from "../src/domain/editorial";
import { homeRecord } from "../src/domain/home-curation";
import { createStudioClient } from "../src/services/studio/client";
import { createStudioHttp } from "../src/services/studio/http";
import type { DraftChange, StudioOperation, StudioSnapshot } from "../src/services/studio/protocol";
import { createPublishedReader } from "../src/services/studio/published-reader";
import { StudioWorkspace } from "../src/services/studio/workspace";
import { curationFixture, curationRecord, testCitation, testRecord } from "../tests/fixtures/ux03-curation";

const origin = "http://127.0.0.1:4414";
const run = "ux03-v7-01";
const baseDigest = "dc00b5e1b487308092ba39939ba58075662ce784bdb77db2cf341e85b636a242";
const root = join(tmpdir(), "hms-ux03-v7-release-20261229-01", "workspace");
const hash = (bytes: string | Buffer) => createHash("sha256").update(bytes).digest("hex");
const digest = (snapshot: StudioSnapshot) => hash(serializeDataset(snapshot.dataset));
const requireFromRunner = createRequire(__filename);

async function receipt() {
  return Promise.all((await readdir(root)).sort().map(async name => [name, hash(await readFile(join(root, name)))]));
}

function held() {
  let release!: () => void;
  const promise = new Promise<void>(resolve => { release = resolve; });
  return { promise, release };
}

async function verify() {
  const [id, legacyDirectory, mode] = process.argv.slice(2);
  assert.equal(id, run);
  assert.ok(legacyDirectory && resolve(legacyDirectory) === legacyDirectory);
  assert.equal(resolve(await realpath(root)), resolve(root));
  assert.equal((await lstat(root)).isSymbolicLink(), false);
  assert.deepEqual(await readdir(root), []);
  assert.ok(process.permission?.has("fs.write", join(root, "fake-probe.json")));
  assert.equal(process.permission.has("fs.write", resolve(root, "../fake-outside.json")), false);
  assert.equal(process.permission.has("fs.read", resolve(root, "../../fake-live", "fake-probe.json")), false);
  assert.equal(process.permission.has("net"), false);
  assert.equal(process.permission.has("child"), false);

  const baseline = curationFixture(6);
  assert.equal(hash(serializeDataset(baseline)), baseDigest);
  const legacy = requireFromRunner(join(legacyDirectory, "src/services/studio/client.js")) as typeof import("../src/services/studio/client");
  const legacyWorkspace = requireFromRunner(join(legacyDirectory, "src/services/studio/workspace.js")) as typeof import("../src/services/studio/workspace");
  if (mode === "preflight") {
    assert.equal(typeof legacy.createStudioClient, "function");
    assert.equal(typeof legacyWorkspace.StudioWorkspace, "function");
    console.log(canonicalJson({ run, root, compiledRunner: __filename, legacyDirectory, baseDigest, initialFiles: [],
      permissions: "workspace write and read only; runner read only; network and child processes disabled" }));
    return;
  }
  assert.equal(mode, "authorized-release");
  let interrupt = false;
  const store = new StudioWorkspace(root, baseline, { beforeActivate: async () => {
    if (interrupt) throw new Error("rehearsal interruption before pointer switch");
  } });
  const preflight = held();
  const http = createStudioHttp(baseline, { origin, read: (kind, revision) => store.read(kind, revision),
    async checkWriterVersion(capability) {
      await store.checkWriterVersion(capability);
      if (capability === 6) preflight.release();
    },
    run: (operation, capability) => store.run(operation, capability) });
  const headers = { host: new URL(origin).host, origin };
  const transport: typeof fetch = async (path, init) => {
    const reqHeaders = new Headers(init?.headers);
    for (const [key, value] of Object.entries(headers)) reqHeaders.set(key, value);
    const request = new Request(new URL(String(path), origin), { ...init, headers: reqHeaders });
    return request.method === "POST" ? http.write(request) : http.read(request);
  };
  const editor = createStudioClient(transport);
  const reader = createPublishedReader(transport);
  const oldEditor = legacy.createStudioClient(transport);
  assert.equal((await oldEditor.read("published")).dataset.schemaVersion, 6);
  assert.equal(digest(await oldEditor.read("draft")), baseDigest);

  const preview = await editor.previewImport({ operation: "preview-import", baseRevision: 0, dataset: upgradeSnapshot(baseline, 7) });
  const activate = { operation: "apply-import", baseRevision: 0, fingerprint: preview.fingerprint, dataset: upgradeSnapshot(baseline, 7) } as const;
  assert.deepEqual(preview.diff, []);
  interrupt = true;
  await assert.rejects(store.run(activate, 7), /rehearsal interruption/);
  interrupt = false;
  assert.deepEqual(await receipt(), []);
  assert.equal(digest(await editor.read("draft")), baseDigest);

  let queueBody!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start(controller) { queueBody = controller; } });
  const racing = http.write(new Request(origin + "/api/studio-data", { method: "POST", body,
    headers: { ...headers, "content-type": "application/json" }, duplex: "half" } as RequestInit));
  await preflight.promise;
  let draft = await editor.mutate(activate);
  assert.equal(draft.revision, 1);
  const activated = await receipt();
  queueBody.enqueue(new TextEncoder().encode(JSON.stringify({ operation: "rollback", baseRevision: 1, draftRevision: 0 })));
  queueBody.close();
  assert.equal((await (await racing).json()).code, "unsupported_writer_version");
  await assert.rejects(oldEditor.read("draft"), { code: "unsupported_snapshot_version" });
  const oldBinary = new legacyWorkspace.StudioWorkspace(root, baseline);
  await assert.rejects(oldBinary.read("draft"), { code: "corrupt_workspace" });
  await assert.rejects(oldBinary.run({ operation: "rollback", baseRevision: 1, draftRevision: 0 }), { code: "corrupt_workspace" });
  assert.deepEqual(await receipt(), activated);
  await assert.rejects(editor.previewImport({ operation: "preview-import", baseRevision: 1, dataset: baseline }),
    { code: "unsupported_writer_version" });
  const repeat = await editor.previewImport({ operation: "preview-import", baseRevision: 1, dataset: upgradeSnapshot(baseline, 7) });
  assert.equal((await editor.mutate({ ...activate, baseRevision: 1, fingerprint: repeat.fingerprint })).workspaceRevision, 1);
  assert.deepEqual(await receipt(), activated);

  const place = { ...testRecord("ux03-release-place"), name: { ar: "موضع اصطناعي لمسار الاختبار" }, featureType: "city",
    geometry: null, modernReference: null, coordinateProvenance: null, accuracy: "unknown",
    uncertaintyRadiusMeters: null, uncertaintyArea: null, confidence: "unknown", citationIds: [testCitation] };
  const home = curationRecord();
  home.items[1] = { id: "ux03-featured", kind: "record", target: { collection: "locations", id: place.id } };
  const readyHome = structuredClone(home);
  const earlyPath = home.items[0];
  if (earlyPath.kind !== "path") throw new Error("Expected a guided path");
  earlyPath.steps.pop();
  const upsert = <T extends { id: string }>(collection: DraftChange["collection"], record: T, expectedRevision: number | null = null): DraftChange =>
    ({ kind: "upsert", collection, id: record.id, record, expectedRevision });
  const change = (changes: DraftChange[]) => editor.mutate({ operation: "edit", baseRevision: draft.workspaceRevision, changes });
  const decision = (targets: Extract<StudioOperation, { operation: "review" }>["targets"],
    value: "submit" | "approve" | "reject") => editor.mutate({
    operation: "review", baseRevision: draft.workspaceRevision, targets, decision: value, reviewer: "UX-03 synthetic reviewer",
    ...(value === "approve" && { checklistConfirmed: true }), ...(value === "reject" && { notes: "Second step required" }),
  });
  function reviewTargets() {
    return publicationEvidence(datasetContentDiff(baseline, draft.dataset), baseline, draft.dataset).items.map(item => item.target);
  }
  draft = await change([upsert("locations", place), upsert("home-curations", home)]);
  const initialTargets = reviewTargets();
  draft = await decision(initialTargets, "submit");
  await assert.rejects(decision(initialTargets, "approve"), { code: "invalid_review_evidence" });
  draft = await decision(initialTargets, "reject");
  draft = await change([upsert("home-curations", readyHome, homeRecord(draft.dataset)!.revision)]);
  const corrected = reviewTargets();
  draft = await decision(corrected, "submit");
  draft = await decision(corrected, "approve");
  const currentLocation = draft.dataset.collections.locations.find(row => row.id === place.id)!;
  draft = await change([upsert("locations", { ...place, name: { ar: "موضع اصطناعي بعد التصحيح" } }, currentLocation.revision)]);
  await assert.rejects(editor.mutate({ operation: "publish", baseRevision: draft.workspaceRevision }), { code: "review_stale" });
  const finalTargets = reviewTargets();
  const publishedBefore = await editor.read("published");
  assert.equal(digest(publishedBefore), baseDigest);
  draft = await decision(finalTargets, "submit");
  draft = await decision(finalTargets, "approve");
  for (const target of finalTargets) {
    assert.ok(draft.reviews?.find(row => row.status === "approved" && reviewKey(row.target) === reviewKey(target)));
  }
  await assert.rejects(editor.mutate({ operation: "publish", baseRevision: draft.workspaceRevision, appearanceOnly: true }),
    { code: "mixed_publication" });
  const approvedDraft = draft;
  draft = await editor.mutate({ operation: "publish", baseRevision: draft.workspaceRevision });
  const published = await editor.read("published");
  assert.equal(draft.revision, approvedDraft.revision);
  assert.equal(digest(draft), digest(approvedDraft));
  assert.equal(published.revision, draft.workspaceRevision);
  const publicRead = await reader.readPublished();
  assert.equal(publicRead.revision, published.revision);
  assert.equal(homeRecord(publicRead.dataset)?.items.length, 2);
  assert.ok(!canonicalJson(publicRead).includes("private.example.org"));
  const compatible = await oldEditor.read("published");
  assert.equal(compatible.revision, published.revision);
  assert.equal(compatible.dataset.schemaVersion, 6);
  assert.equal(compatible.writable, false);
  assert.equal(homeRecord(compatible.dataset), undefined);

  const publicationRestore = await editor.mutate({ operation: "rollback-publication", baseRevision: draft.workspaceRevision, publishedRevision: 0 });
  assert.equal(digest(publicationRestore), digest(approvedDraft));
  const restoredPublication = await editor.read("published");
  assert.equal(digest(restoredPublication), baseDigest);
  const draftRestore = await editor.mutate({ operation: "rollback", baseRevision: publicationRestore.workspaceRevision, draftRevision: 0 });
  assert.equal(digest(draftRestore), baseDigest);
  assert.deepEqual(await reader.readPublished(), { dataset: baseline, revision: restoredPublication.revision });
  const restored = await receipt();
  const legacyAttempts: StudioOperation[] = [
    { operation: "edit", baseRevision: draftRestore.workspaceRevision, changes: [upsert("locations", place)] },
    { operation: "review", baseRevision: draftRestore.workspaceRevision, targets: finalTargets, reviewer: "legacy", decision: "submit" },
    { operation: "apply-import", baseRevision: draftRestore.workspaceRevision, dataset: baseline, fingerprint: "0".repeat(64) },
    { operation: "publish", baseRevision: draftRestore.workspaceRevision },
    { operation: "rollback", baseRevision: draftRestore.workspaceRevision, draftRevision: 0 },
    { operation: "rollback-publication", baseRevision: draftRestore.workspaceRevision, publishedRevision: 0 },
  ];
  for (const attempt of legacyAttempts) await assert.rejects(oldEditor.mutate(attempt as Parameters<typeof oldEditor.mutate>[0]),
    { code: "unsupported_writer_version" });
  await assert.rejects(oldBinary.read("draft"), { code: "corrupt_workspace" });
  assert.deepEqual(await receipt(), restored);
  console.log(canonicalJson({ run, seed: baseDigest, activated, published: { revision: published.revision, digest: digest(published) },
    restoredPublication: { revision: restoredPublication.revision, digest: digest(restoredPublication) },
    restoredDraft: { revision: draftRestore.revision, digest: digest(draftRestore) }, restored, history: draftRestore.history,
    permissions: "sandbox workspace only; no network or child processes",
    checks: ["interrupted activation", "idempotent import", "legacy request race", "strict legacy binary",
      "reject, correct and exact review", "mixed scope and stale closure", "public isolation", "both restores", "legacy mutation denials"] }));
}

void verify().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
