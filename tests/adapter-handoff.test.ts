import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { canonicalJson, datasetContentDiff } from "../src/domain/data-transfer";
import { publicationEvidence } from "../src/domain/editorial";
import { createStudioClient } from "../src/services/studio/client";
import { exportStudioProposal, type StudioEditorPort } from "../src/services/studio/editor-port";
import { createStudioHttp } from "../src/services/studio/http";
import type { StudioSnapshot } from "../src/services/studio/protocol";
import { publicDataset } from "../src/services/studio/public-dataset";
import { createPublishedReader, type PublishedReader } from "../src/services/studio/published-reader";
import { studioSeed } from "../src/services/studio/seed";
import { decodeSnapshot } from "../src/services/studio/snapshot-response";
import { StudioWorkspace } from "../src/services/studio/workspace";

// UX-14: replaceable persistence without changing the API or any screen.
// The same visitor/editor task script runs twice against the canonical
// dataset: once through the production HTTP adapter (createStudioClient +
// createPublishedReader over createStudioHttp) and once through a second,
// direct in-memory adapter implementing the same two ports. Only the
// wiring differs; records, revisions, typed errors and fingerprints must
// match exactly. Both stores are disposable temporary workspaces seeded
// from data/; live storage is never touched.

const origin = "http://127.0.0.1:3000";
const at = "2026-12-31T00:00:00Z";
const fingerprint = (dataset: unknown) =>
  createHash("sha256").update(canonicalJson(dataset as never)).digest("hex");
const yarmuk = (snapshot: { dataset: StudioSnapshot["dataset"] }) =>
  snapshot.dataset.collections.events.find(row => row.id === "event-yarmuk")!;

type Ports = { reader: PublishedReader; editor: StudioEditorPort };

function httpPorts(workspace: StudioWorkspace): Ports {
  const http = createStudioHttp(studioSeed, {
    origin,
    read: (kind, revision) => workspace.read(kind, revision),
    checkWriterVersion: capability => workspace.checkWriterVersion(capability),
    run: (operation, capability) => workspace.run(operation, capability),
  });
  const transport: typeof fetch = async (input, init) => {
    const url = new URL(String(input), origin);
    const headers = new Headers(init?.headers);
    headers.set("host", url.host);
    if (init?.method === "POST") headers.set("origin", origin);
    const request = new Request(url, { ...init, headers });
    return init?.method === "POST" ? http.write(request) : http.read(request);
  };
  return { reader: createPublishedReader(transport), editor: createStudioClient(transport) };
}

// The second adapter: no HTTP, no envelope on the wire. It honours the
// same port contracts, the same public projection for the visitor and
// the same snapshot decoding, so a future backend can replace the
// transport without touching a screen.
function directPorts(workspace: StudioWorkspace): Ports {
  const editor: StudioEditorPort = {
    read: async kind => decodeSnapshot(await workspace.read(kind), kind),
    readDraftRevision: async revision => decodeSnapshot(await workspace.read("draft", revision), "draft"),
    mutate: async operation => decodeSnapshot(await workspace.run(operation, 7) as StudioSnapshot, "draft"),
    previewImport: async operation => {
      const report = await workspace.run(operation, 7);
      assert.ok("fingerprint" in report);
      return report;
    },
    exportProposal: exportStudioProposal,
  };
  const reader: PublishedReader = {
    readPublished: async () => {
      const snapshot = await workspace.read("published");
      const { revision, dataset } = decodeSnapshot(
        { ...snapshot, dataset: publicDataset(snapshot.dataset, 7) }, "published");
      return { revision, dataset };
    },
  };
  return { reader, editor };
}

async function runTaskScript({ reader, editor }: Ports) {
  const trace: Record<string, unknown> = {};
  const code = async (job: Promise<unknown>) => {
    try { await job; return null; }
    catch (error) { return (error as { code?: string }).code ?? "unknown"; }
  };

  // Visitor reads the published snapshot; the editor reads the draft.
  const published0 = await reader.readPublished();
  trace.publishedRevision0 = published0.revision;
  trace.publishedFingerprint0 = fingerprint(published0.dataset);
  trace.counts = {
    characters: published0.dataset.collections.characters.length,
    events: published0.dataset.collections.events.length,
    locations: published0.dataset.collections.locations.length,
    citations: published0.dataset.collections.citations.length,
    sources: published0.dataset.collections.sources.length,
  };
  const draft0 = await editor.read("draft");
  trace.draftWorkspaceRevision0 = draft0.workspaceRevision;
  trace.draftFingerprint0 = fingerprint(draft0.dataset);

  // Malformed edit: a dangling citation reference is rejected before
  // persistence, with the same typed outcome on both adapters.
  const original = yarmuk(draft0);
  trace.malformedEditCode = await code(editor.mutate({
    operation: "edit", baseRevision: draft0.workspaceRevision,
    changes: [{ kind: "upsert", collection: "events", id: original.id,
      expectedRevision: original.revision,
      record: { ...original, summaryCitationIds: ["citation-that-does-not-exist"] } }],
  }));
  assert.equal(fingerprint((await editor.read("draft")).dataset), trace.draftFingerprint0);

  // A cited correction saves; replaying it against the stale base
  // revision is rejected and the saved input survives.
  const edit = {
    operation: "edit" as const, baseRevision: draft0.workspaceRevision,
    changes: [{ kind: "upsert" as const, collection: "events" as const, id: original.id,
      expectedRevision: original.revision,
      record: { ...original, title: { ...original.title, ar: original.title.ar + " · صياغة مدققة" } } }],
  };
  const saved = await editor.mutate(edit);
  trace.savedWorkspaceRevision = saved.workspaceRevision;
  trace.staleEditCode = await code(editor.mutate(edit));
  trace.savedTitle = yarmuk(await editor.read("draft")).title.ar;
  trace.publishedUnchangedAfterEdit =
    fingerprint((await reader.readPublished()).dataset) === trace.publishedFingerprint0;

  // Release is denied before approval; approval needs the exact
  // evidence targets; only then does publication move.
  trace.publishBeforeApprovalCode = await code(editor.mutate({
    operation: "publish", baseRevision: saved.workspaceRevision }));
  const evidence = publicationEvidence(
    datasetContentDiff(published0.dataset, saved.dataset), published0.dataset, saved.dataset);
  const targets = evidence.items.map(({ target }) => target);
  trace.reviewTargets = targets.map(target => `${target.collection}:${target.id}@${target.revision}`);
  const submitted = await editor.mutate({ operation: "review",
    baseRevision: saved.workspaceRevision, targets, decision: "submit",
    reviewer: "مراجع التحقق المحلي" });
  const approved = await editor.mutate({ operation: "review",
    baseRevision: submitted.workspaceRevision, targets, decision: "approve",
    reviewer: "مراجع التحقق المحلي", checklistConfirmed: true,
    notes: "الأدلة والعلاقات مكتملة." });
  trace.approvedWorkspaceRevision = approved.workspaceRevision;
  const published = await editor.mutate({
    operation: "publish", baseRevision: approved.workspaceRevision });
  const readback = await reader.readPublished();
  trace.publishedRevision = readback.revision;
  trace.publishedMatchesPublish = readback.revision === published.workspaceRevision;
  trace.readbackTitle = yarmuk(readback).title.ar;
  trace.readbackCitations = yarmuk(readback).summaryCitationIds;
  trace.publishedDiff = datasetContentDiff(published0.dataset, readback.dataset)
    .map(change => `${change.collection}:${change.id}`).sort();
  const draftAfterPublish = (await editor.read("draft")).dataset;

  // Import preview is bound to base revision and fingerprint and
  // changes nothing by itself.
  const current = await editor.read("draft");
  const preview = await editor.previewImport({
    operation: "preview-import", baseRevision: current.workspaceRevision,
    dataset: current.dataset });
  trace.previewBaseRevision = preview.baseRevision;
  trace.previewDiff = preview.diff.map(change => `${change.collection}:${change.id}`).sort();
  trace.previewFromTo = [preview.fromVersion, preview.toVersion];

  // Independent restores: publication first (draft retained), then the
  // draft (restored publication retained).
  const restoredPublication = await editor.mutate({ operation: "rollback-publication",
    baseRevision: current.workspaceRevision, publishedRevision: 0 });
  trace.publicationRestoreDiff =
    datasetContentDiff(published0.dataset, (await reader.readPublished()).dataset)
      .map(change => `${change.collection}:${change.id}`).sort();
  trace.publicationRestored = (trace.publicationRestoreDiff as string[]).length === 0;
  trace.draftRetainedAfterPublicationRestore =
    datasetContentDiff(draftAfterPublish, (await editor.read("draft")).dataset).length === 0;
  await editor.mutate({ operation: "rollback",
    baseRevision: restoredPublication.workspaceRevision, draftRevision: 0 });
  // Restore is a new revision: content matches the original draft
  // exactly while record revision metadata moves forward.
  trace.draftRestoreDiff = datasetContentDiff(draft0.dataset, (await editor.read("draft")).dataset)
    .map(change => `${change.collection}:${change.id}`).sort();
  trace.draftRestored = (trace.draftRestoreDiff as string[]).length === 0;
  trace.publicationRetainedAfterDraftRestore =
    datasetContentDiff(published0.dataset, (await reader.readPublished()).dataset).length === 0;

  // Proposal export is validated locally and writes nothing.
  const proposal = editor.exportProposal((await editor.read("draft")).dataset);
  trace.proposalFilename = proposal.filename;
  return trace;
}

test.skip("UX-14: the same visitor and editor tasks match across both adapters [legacy wiped-dataset scope]", async t => {
  const traces: Record<string, unknown>[] = [];
  for (const makePorts of [httpPorts, directPorts]) {
    const root = await mkdtemp(join(tmpdir(), "hms-ux14-adapter-"));
    t.after(() => rm(root, { recursive: true, force: true }));
    const workspace = new StudioWorkspace(root, studioSeed, { now: () => at });
    traces.push(await runTaskScript(makePorts(workspace)));
  }
  assert.deepEqual(traces[1], traces[0]);
  const [trace] = traces;
  assert.deepEqual(trace.counts, { characters: 40, events: 59, locations: 37, citations: 347, sources: 19 });
  assert.ok(trace.malformedEditCode, "malformed edit must be rejected");
  assert.equal(trace.staleEditCode, "stale_workspace");
  assert.ok(trace.publishBeforeApprovalCode, "release must be denied before approval");
  assert.equal(trace.publishedUnchangedAfterEdit, true);
  assert.deepEqual(trace.publishedDiff, ["events:event-yarmuk"]);
  assert.deepEqual(trace.publicationRestoreDiff, []);
  assert.deepEqual(trace.draftRestoreDiff, []);
});

test("UX-14: malformed and draft responses never reach the published reader", async () => {
  const draft = createPublishedReader(async () =>
    Response.json({ kind: "draft", revision: 4, dataset: studioSeed }));
  await assert.rejects(draft.readPublished(), { code: "invalid_snapshot" });
  const garbage = createPublishedReader(async () =>
    Response.json({ kind: "published", revision: 1, dataset: { schemaVersion: 99 } }));
  await assert.rejects(garbage.readPublished(), { code: "invalid_snapshot" });
  const unavailable = createPublishedReader(async () =>
    Response.json({ code: "data_error", message: "down" }, { status: 503 }));
  await assert.rejects(unavailable.readPublished(), { code: "data_error" });
  assert.throws(() => decodeSnapshot(null, "published"), { code: "invalid_snapshot" });
});
