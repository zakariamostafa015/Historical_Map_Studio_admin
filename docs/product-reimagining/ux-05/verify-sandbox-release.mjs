import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstat, readdir, readFile, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { basename, dirname, join, resolve } from "node:path";

const origin = "http://127.0.0.1:4235";
const id = "abu-bakr-al-siddiq";
const blockId = "saqifa-passage";
const citationId = "ux05-abu-bakr-saqifa";
const inputs = {
  atlas: ["docs/product-reimagining/ux-04/data/atlas-demo-v7.json", "c9f61d9f112117986a689310d4ec34fb49c5184eea07591e3fc47bb9c6198703"],
  biographies: ["docs/product-reimagining/ux-05/data/biography-additions.json", "8aa6f2e7f316ddaf335f14b4684570de0bcb12133c838a0ef874959c69a0abe3"],
};
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const fullHash = dataset => hash(serializeDataset(dataset));
function contentHash({ schemaVersion, collections }) {
  const content = Object.fromEntries(Object.entries(collections).map(([name, rows]) =>
    [name, rows.toSorted((a, b) => a.id.localeCompare(b.id, "en")).map(row => recordContent(row))]));
  return hash(canonicalJson({ schemaVersion, collections: content }));
}
const person = dataset => projectCharacter(dataset, id).person;
const passage = record => record.profile.biography.ar.find(block => block.id === blockId);

const runId = process.env.UX05_SANDBOX_RUN;
assert.match(runId ?? "", /^ux05v04[0-9a-z]{8}$/u);
assert.equal(process.version, "v26.13.1");
const bundle = await realpath(process.cwd());
assert.equal(basename(bundle), "runner");
assert.equal(basename(dirname(bundle)), "hms-ux05-v04-" + runId);
const root = join(dirname(bundle), "hms-ux05-biographies-" + runId);
process.on("uncaughtException", async error => {
  await writeFile(join(root, "failure.txt"), error.stack ?? String(error), { flag: "wx" }).catch(() => {});
  process.exit(1);
});
const require = createRequire(import.meta.url);
const { validateDataset } = require("./compiled/src/domain/data-validation.js");
const { createStudioClient } = require("./compiled/src/services/studio/client.js");
const { createStudioHttp } = require("./compiled/src/services/studio/http.js");
const { createPublishedReader } = require("./compiled/src/services/studio/published-reader.js");
const { StudioWorkspace } = require("./compiled/src/services/studio/workspace.js");
const { canonicalJson, datasetContentDiff, recordContent, serializeDataset } = require("./compiled/src/domain/data-transfer.js");
const { projectCharacter } = require("./compiled/src/domain/character-profile.js");
const { StudioDataError } = require("./compiled/src/services/studio/data-error.js");
const fake = join(dirname(root), "ux05-fake-live-" + runId + ".json");
function requireSandbox(target) {
  assert.equal(resolve(target), root);
  assert.equal(basename(target), "hms-ux05-biographies-" + runId);
}
requireSandbox(process.env.STUDIO_ATLAS_DEMO_ROOT);
assert.throws(() => requireSandbox(fake), { code: "ERR_ASSERTION" });
assert.equal(await realpath(root), root);
assert.ok((await lstat(root)).isDirectory());
assert.deepEqual(await readdir(root), []);
await assert.rejects(writeFile(fake, "fake target", { flag: "wx" }), { code: /^(EROFS|EACCES|EPERM)$/u });
await assert.rejects(readFile(join(dirname(root), "fake-private.json")), { code: /^(EACCES|EPERM)$/u });
await assert.rejects(writeFile(join(process.cwd(), "ux05-readonly-probe"), "", { flag: "wx" }), { code: /^(EROFS|EACCES|EPERM)$/u });
for (const [path, expected] of Object.values(inputs)) {
  const entry = await lstat(path);
  assert.ok(entry.isFile() && !entry.isSymbolicLink());
  assert.equal(hash(await readFile(path)), expected);
}
const prepared = await readFile("demo-seed.json");
assert.equal(hash(prepared), process.env.UX05_SEED_SHA256);
const fixture = validateDataset(JSON.parse(prepared));
assert.ok(fixture.ok);
const seed = fixture.data;
const original = person(seed);
assert.equal(seed.schemaVersion, 7);
assert.equal(original.revision, 49);
const locator = seed.collections.citations.find(row => row.id === citationId).locator;
assert.equal(locator.value, "ج ٣، ص ٢١٩–٢٢٠");

const corrected = structuredClone(original);
const unsupported = structuredClone(original);
passage(unsupported).content = passage(unsupported).content.filter(run => run.kind !== "citation");
passage(corrected).content[0].bold = true;
const change = (record, expectedRevision) => ({ collection: "characters", id, kind: "upsert", expectedRevision, record });
const edit = (baseRevision, record, expectedRevision) => ({ operation: "edit", baseRevision, changes: [change(record, expectedRevision)] });
const target = revision => ({ collection: "characters", id, kind: "upsert", revision });
const review = (baseRevision, decision, revision) => ({ operation: "review", baseRevision, decision,
  targets: [target(revision)], reviewer: "مراجع التحقق المحلي",
  ...(decision === "approve" && { checklistConfirmed: true }),
  ...(decision === "reject" && { notes: "أعد إرفاق الاستشهاد المحدد للمقطع." }),
});
const sequence = [
  ["save without citation", edit(0, unsupported, 49), [1, 1, 0]],
  ["submit incomplete draft", review(1, "submit", 50), [2, 1, 0]],
  ["deny approval without exact evidence", review(2, "approve", 50), [2, 1, 0], "invalid_review_evidence"],
  ["reject incomplete revision", review(2, "reject", 50), [3, 1, 0]],
  ["restore citation and save formatting change", edit(3, corrected, 50), [4, 4, 0]],
  ["deny publication before approval", { operation: "publish", baseRevision: 4 }, [4, 4, 0], "unapproved_publication"],
  ["submit corrected draft", review(4, "submit", 51), [5, 4, 0]],
  ["approve exact corrected revision", review(5, "approve", 51), [6, 4, 0]],
  ["publish approved sandbox revision", { operation: "publish", baseRevision: 6 }, [7, 4, 7]],
  ["restore publication from revision 0", { operation: "rollback-publication", baseRevision: 7, publishedRevision: 0 }, [8, 4, 8]],
  ["restore draft from revision 0", { operation: "rollback", baseRevision: 8, draftRevision: 0 }, [9, 9, 8]],
];
let permitted;
const store = new StudioWorkspace(root, seed);
const http = createStudioHttp(seed, {
  origin, read: (kind, revision) => store.read(kind, revision), checkWriterVersion: version => store.checkWriterVersion(version),
  run(operation, version) {
    if (version !== 7 || !permitted || canonicalJson(operation) !== canonicalJson(permitted)) {
      throw new StudioDataError(403, "rehearsal_scope", "Operation is outside the UX-05 rehearsal.");
    }
    permitted = undefined;
    return store.run(operation, version);
  },
});

const virtualRequest = async (path, init) => {
  const url = new URL(String(path), origin);
  assert.equal(url.origin, origin);
  assert.equal(url.pathname, "/api/studio-data");
  const headers = new Headers(init?.headers);
  headers.set("host", url.host);
  headers.set("origin", origin);
  const request = new Request(url, { ...init, headers });
  return request.method === "POST" ? http.write(request) : http.read(request);
};
const editor = createStudioClient(virtualRequest);
const reader = createPublishedReader(virtualRequest);
const receipt = { runId, node: process.version, origin, target: id, passage: blockId, locator,
  inputs: { ...Object.fromEntries(Object.entries(inputs).map(([key, [, digest]]) => [key, digest])), prepared: hash(prepared) },
  isolation: { initialStoreEmpty: true, unexpectedDestinationRejected: true, parentWriteDenied: true,
    fixtureWriteDenied: true, siblingReadDenied: true, writerClosedAfterSequence: true },
  transitions: [] };

async function observe(label, expected, refusal) {
  const draft = await editor.read("draft");
  const published = await reader.readPublished();
  const [workspaceRevision, draftRevision, publicationRevision] = expected;
  assert.equal(draft.workspaceRevision, workspaceRevision);
  assert.equal(draft.revision, draftRevision);
  assert.equal(published.revision, publicationRevision);
  const visible = person(published.dataset);
  const edited = person(draft.dataset);
  const state = { label, workspaceRevision, draftRevision, publicationRevision,
    draftHash: fullHash(draft.dataset), draftContentHash: contentHash(draft.dataset), draftRecordRevision: edited.revision,
    readerHash: fullHash(published.dataset), readerContentHash: contentHash(published.dataset), readerRecordRevision: visible.revision,
    draftHasExactCitation: passage(edited).content.some(run => run.citationIds?.includes(citationId)),
    readerHasExactCitation: passage(visible).content.some(run => run.citationIds?.includes(citationId)),
    ...(refusal && { refusal }) };
  receipt.transitions.push(state);
  return { draft, published, state };
}

await assert.rejects(editor.mutate({ operation: "rollback", baseRevision: 0, draftRevision: 0 }), { code: "rehearsal_scope" });
assert.deepEqual(await readdir(root), []);
const baseline = await observe("starting snapshot", [0, 0, 0]);
const states = new Map();
for (const [label, operation, expected, refusal] of sequence) {
  permitted = operation;
  if (refusal) await assert.rejects(editor.mutate(operation), { status: 422, code: refusal });
  else await editor.mutate(operation);
  assert.equal(permitted, undefined);
  const observed = await observe(label, expected, refusal);
  states.set(expected[0], observed);
  if (expected[2] === 0) assert.equal(observed.state.readerHash, baseline.state.readerHash);
}

const denied = receipt.transitions.find(row => row.refusal === "invalid_review_evidence");
assert.equal(denied.draftHasExactCitation, false);
assert.equal(denied.readerHasExactCitation, true);
const approved = states.get(6);
assert.deepEqual(approved.draft.reviews.map(({ target, status }) => ({ target, status })), [{ target: target(51), status: "approved" }]);
const release = states.get(7);
assert.deepEqual(passage(person(release.published.dataset)), passage(corrected));
assert.equal(release.state.readerRecordRevision, 51);
assert.deepEqual(datasetContentDiff(baseline.published.dataset, release.published.dataset)
  .map(({ collection, id }) => [collection, id]), [["characters", id]]);
assert.equal(release.state.draftHash, approved.state.draftHash);
const restoredPublic = states.get(8);
assert.equal(restoredPublic.state.draftHash, release.state.draftHash);
assert.equal(restoredPublic.state.readerContentHash, baseline.state.readerContentHash);
assert.deepEqual(passage(person(restoredPublic.published.dataset)), passage(original));
const restoredDraft = states.get(9);
assert.equal(restoredDraft.state.draftContentHash, baseline.state.draftContentHash);
assert.equal(restoredDraft.state.readerHash, restoredPublic.state.readerHash);
assert.deepEqual(passage(person(restoredDraft.draft.dataset)), passage(original));
assert.deepEqual(restoredDraft.draft.reviews, []);
await assert.rejects(editor.mutate({ operation: "publish", baseRevision: 9 }), { code: "rehearsal_scope" });
assert.equal((await editor.read("draft")).workspaceRevision, 9);

receipt.history = restoredDraft.draft.history;
const files = await readdir(root);
assert.equal(files.filter(name => /^generation-.*\.json$/u.test(name)).length, 9);
assert.equal(files.length, 10);
assert.ok(files.includes("active.json"));
receipt.recovery = { publicationOtherHeadByteIdentical: true, draftOtherHeadByteIdentical: true,
  bothContentsMatchStartingSnapshot: true, committedGenerations: 9, activePointer: true, lockReleased: true };
await writeFile(join(root, "receipt.json"), JSON.stringify(receipt, null, 2) + "\n", { flag: "wx" });
