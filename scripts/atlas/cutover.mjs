import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const origin = process.argv[2];
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
const endpoint = `${origin}/api/studio-data`;
const output = resolve(".tools/atlas-approval");
const sha = data => createHash("sha256").update(data).digest("hex");
const read = name => readFile(join(output, name), "utf8");
const readJson = async name => JSON.parse(await read(name));
const require = createRequire(import.meta.url);
const { StudioWorkspace } = require(resolve(".tools/tests/src/services/studio/workspace.js"));
const { studioSeed } = require(resolve(".tools/tests/src/services/studio/seed.js"));
const { datasetDiff, datasetContentDiff } = require(resolve(".tools/tests/src/domain/data-transfer.js"));
const { evidenceUses } = require(resolve(".tools/tests/src/domain/workbench.js"));
const manifest = await readJson("approval-manifest.json");
const browser = await readJson("historical-browser.json");
const checked = await readJson("checks.json");
const candidateText = await read("candidate.json");
const batchText = await read("editor-batches.json");
assert.equal(sha(candidateText), manifest.candidateSha256);
assert.equal(sha(batchText), manifest.batchSha256);
assert.equal(browser.candidateSha256, manifest.candidateSha256);
assert.equal(browser.revision, manifest.rehearsal.at(-1).published);
assert.ok(browser.regionEditor && browser.runs.every(run => run.passed && run.boundaryPeriods.length === 6));
assert.deepEqual(browser.runs.map(run => run.width), [1440, 390, 320]);
assert.deepEqual(browser.failures, []);
assert.ok(checked.tests >= 57);
const candidate = JSON.parse(candidateText);
const batches = JSON.parse(batchText);
assert.equal(batches.approvedBaseline, manifest.baseline.workspace);
const root = await realpath(resolve(".studio-data"));
const direct = new StudioWorkspace(root, studioSeed);

async function snapshots() {
  const pair = await Promise.all(["draft", "published"].map(async kind => {
    const response = await fetch(`${endpoint}?snapshot=${kind}`, { redirect: "error", signal: AbortSignal.timeout(30_000) });
    assert.ok(response.ok, await response.clone().text());
    const result = await response.json();
    assert.equal(result.writable, true);
    assert.deepEqual(result, await direct.read(kind), "Loopback server and the actual local workspace must match.");
    return result;
  }));
  assert.equal(pair[0].workspaceRevision, pair[1].workspaceRevision);
  return { draft: pair[0], published: pair[1] };
}
const revisions = ({ draft, published }) => ({ workspace: draft.workspaceRevision, draft: draft.revision, published: published.revision });
const original = await snapshots();
assert.deepEqual(revisions(original), manifest.baseline);
assert.equal(sha(await readFile(join(root, "active.json"))), manifest.backup.files.find(row => row.file === "active.json").sha256);
// The separately verified historical baseline is a gate immediately before the first write.
execFileSync(process.execPath, ["scripts/atlas/rehearse.mjs", "--verify-baseline"], { stdio: "inherit" });
const staged = structuredClone(candidate);
const retirements = new Set(batches.evidenceCleanup.map(change => change.id));
staged.collections.citations.push(...original.published.dataset.collections.citations.filter(citation => retirements.has(citation.id)));
const result = { origin, workspacePath: root, approvedBaseline: revisions(original),
  candidateSha256: manifest.candidateSha256, batchSha256: manifest.batchSha256, operations: [] };
const recordProgress = () => writeFile(join(output, "live-cutover.json"), JSON.stringify(result, null, 2) + "\n");
await recordProgress();

async function apply(label, operation, expectedDraft, expectedPublished) {
  const response = await fetch(endpoint, { method: "POST", headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(operation), redirect: "error", signal: AbortSignal.timeout(45_000) });
  assert.ok(response.ok, await response.clone().text());
  const returned = await response.json();
  const actual = await snapshots();
  assert.deepEqual(returned, actual.draft);
  result.operations.push({ label, ...revisions(actual), observedAt: new Date().toISOString() });
  await recordProgress();
  assert.deepEqual(datasetContentDiff(actual.draft.dataset, expectedDraft), []);
  assert.deepEqual(datasetContentDiff(actual.published.dataset, expectedPublished), []);
  return actual;
}

const edit = await apply("Core edit", { operation: "edit", baseRevision: original.draft.workspaceRevision, changes: batches.core },
  staged, original.published.dataset);
const first = await apply("Core publication", { operation: "publish", baseRevision: edit.draft.workspaceRevision }, staged, staged);
assert.equal(evidenceUses(first.published.dataset, "citations", retirements).size, 0);
const cleanup = await apply("Evidence cleanup edit", { operation: "edit", baseRevision: first.draft.workspaceRevision,
  changes: batches.evidenceCleanup }, candidate, staged);
const final = await apply("Evidence cleanup publication", { operation: "publish", baseRevision: cleanup.draft.workspaceRevision },
  candidate, candidate);
assert.deepEqual(datasetDiff(final.draft.dataset, final.published.dataset), []);
for (const { collection, id, before } of manifest.preserved) {
  assert.deepEqual(final.published.dataset.collections[collection].find(record => record.id === id), before);
}
const backup = manifest.backup.path;
const backupNames = (await readdir(backup)).sort();
assert.deepEqual(backupNames, manifest.backup.files.map(row => row.file));
for (const { file, sha256 } of manifest.backup.files) assert.equal(sha(await readFile(join(backup, file))), sha256);
result.backupVerified = true;
await recordProgress();
console.log(JSON.stringify({ origin, ...revisions(final), backupVerified: true }, null, 2));
