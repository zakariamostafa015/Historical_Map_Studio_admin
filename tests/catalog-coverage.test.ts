import assert from "node:assert/strict";
import { test } from "node:test";
import { createCatalogCoverage } from "../scripts/catalog-coverage";
import { activeCoverageDecision, catalogCoverageSchema, revertedReleases, unresolvedCoverageTargets,
  type CoverageJournal } from "../src/domain/catalog-coverage";
import { legacyCollections } from "../src/domain/migration-report";
import { studioSeed } from "../src/services/studio/seed";

const sha = "a".repeat(64);
const citation = studioSeed.collections.citations[0];
const source = studioSeed.collections.sources.find(record => record.id === citation.sourceId)!;
const row = { collection: "sources", id: "legacy-work", sha256: sha, input: "src/data/sources.json",
  label: "Work", reason: "Awaiting review.", candidates: [], approvedTargets: [],
  citations: [], anchors: [], findings: [] } as const;
const intake = {
  files: legacyCollections.map(collection => ({ path: "src/data/" + collection + ".json", rows: Number(collection === "sources"), sha256: sha })),
  ledgerFingerprint: sha, sourceFingerprint: sha,
  target: { workspaceRevision: 10, draft: { revision: 8, schemaVersion: 6, sha256: sha },
    published: { revision: 10, schemaVersion: 1, sha256: sha } },
  rows: [{ ...row, candidates: [], approvedTargets: [], citations: [], anchors: [], findings: [] }],
} satisfies Parameters<typeof createCatalogCoverage>[0];
const sourceTarget = { collection: "sources", id: source.id, role: "primary" } as const;
const splitTarget = { collection: "citations", id: citation.id, role: "dependent" } as const;
const baseDecision = { reviewer: "Editor", reason: "Held until rights review.", evidence: ["Edition checked."],
  targets: [], citations: [], disposition: "deferred", eligibility: "unassessed", revision: 2,
  revisit: { owner: "Rights editor", condition: "Confirm permitted usage." } } as const;
const journal: CoverageJournal = { sourceFingerprint: sha, ledgerFingerprint: sha, receipts: [{ kind: "publish", revision: 9 }],
  decisions: [
    { collection: row.collection, id: row.id, sha256: sha, decision: { ...baseDecision, evidence: [...baseDecision.evidence], targets: [], citations: [] } },
    { collection: row.collection, id: row.id, sha256: sha, decision: { eligibility: "eligible", disposition: "merged",
      reason: "Equivalent work after edition review.", revision: 8, releaseRevision: 9, reviewer: "Editor", evidence: ["Edition and rights verified."],
      targets: [sourceTarget, splitTarget], citations: [{ id: citation.id, locator: citation.locator.value }] } },
  ],
};

test("coverage requires exactly one row per source key and binds decision inputs to their hashes", () => {
  const first = createCatalogCoverage(intake, new Set());
  assert.equal(first.rows.length, 1);
  assert.equal(activeCoverageDecision(first.rows[0], revertedReleases(first)), undefined);
  assert.deepEqual(createCatalogCoverage(intake, new Set()), first);
  assert.throws(() => createCatalogCoverage({ ...intake, rows: [...intake.rows, ...intake.rows] }, new Set()), /duplicate source key/u);
  assert.throws(() => createCatalogCoverage({ ...intake, rows: [] }, new Set()), /counts do not reconcile/u);
  assert.throws(() => createCatalogCoverage(intake, new Set(), { ...journal, sourceFingerprint: "b".repeat(64) }), /different source manifest/u);
  const changed = structuredClone(journal);
  changed.decisions[0].sha256 = "b".repeat(64);
  assert.throws(() => createCatalogCoverage(intake, new Set(), changed), /row fingerprint/u);
});

test("released split mappings resolve every canonical target and exact locator", () => {
  const report = createCatalogCoverage(intake, new Set(), journal);
  assert.equal(activeCoverageDecision(report.rows[0], revertedReleases(report))?.disposition, "merged");
  assert.deepEqual(unresolvedCoverageTargets(report, studioSeed), []);
  const changed = structuredClone(report);
  changed.rows[0].history[1].citations[0].locator += " changed";
  assert.deepEqual(unresolvedCoverageTargets(changed, studioSeed), ["sources/legacy-work"]);
  changed.rows[0].history[1].citations[0].locator = citation.locator.value;
  changed.rows[0].history[1].targets[1].id = "missing-dependent";
  assert.deepEqual(unresolvedCoverageTargets(changed, studioSeed), ["sources/legacy-work"]);
  assert.equal(catalogCoverageSchema.safeParse({ ...report, receipts: [] }).success, false);
});

test("publication restoration retains the released decision and recovers the prior disposition", () => {
  const receipts = [...journal.receipts, { kind: "restore", revision: 10, revertedRelease: 9 } as const];
  const restored = createCatalogCoverage(intake, new Set(), { ...journal, receipts });
  const row = restored.rows[0];
  assert.equal(row.history.length, 2);
  assert.equal(activeCoverageDecision(row, revertedReleases(restored))?.disposition, "deferred");
  const cleared = structuredClone(studioSeed);
  cleared.collections.sources = [];
  cleared.collections.citations = [];
  assert.deepEqual(unresolvedCoverageTargets(restored, cleared), []);
  assert.equal(catalogCoverageSchema.safeParse({ ...restored, receipts: receipts.slice(1) }).success, false);
});
