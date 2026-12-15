import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { previewCatalogBatch, type batchReviewSchema } from "../scripts/catalog-batch";
import { catalogReviewPackets, createCatalogCoverage } from "../scripts/catalog-coverage";
import { serializeDataset } from "../src/domain/data-transfer";
import { activeCoverageDecision, catalogCoverageSchema, revertedReleases, unresolvedCoverageTargets,
  type CoverageJournal } from "../src/domain/catalog-coverage";
import { legacyCollections } from "../src/domain/migration-report";
import { studioSeed } from "../src/services/studio/seed";
import type { z } from "zod";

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

test("catalog review packets keep the pilot together and cover the remaining rows in review-sized groups", () => {
  const remaining = Array.from({ length: 51 }, (_, index) => ({ ...intake.rows[0], id: `legacy-work-${index}` }));
  const files = intake.files.map(file => file.path === row.input ? { ...file, rows: remaining.length + 1 } : file);
  const coverage = createCatalogCoverage({ ...intake, files, rows: [...intake.rows, ...remaining] }, new Set(["sources/legacy-work"]));
  const inputs = new Map(coverage.rows.map(entry => [`sources/${entry.id}`, {
    sourceRecord: { id: entry.id, title: "Fixture work", author: null, locator: "p. 1", url: "https://example.test/work",
      accessedOn: "2026-12-15", notes: null },
    references: [{ path: "/example", key: "sources/referenced-work", exists: false }],
  }]));
  const { packets } = catalogReviewPackets(coverage, inputs);
  assert.deepEqual(packets.map(packet => [packet.wave, packet.rows.length]), [["pilot", 1], ["1", 25], ["1", 25], ["1", 1]]);
  assert.deepEqual(packets[0].rows[0].references, inputs.get("sources/legacy-work")?.references);
  assert.deepEqual(packets[0].rows[0].sourceRecord, inputs.get("sources/legacy-work")?.sourceRecord);
  assert.equal(packets[0].rows[0].activeDisposition, "pending-review");
  assert.equal(new Set(packets.flatMap(packet => packet.rows.map(entry => entry.id))).size, 52);
});

const digest = createHash("sha256").update(serializeDataset(studioSeed)).digest("hex");
const frozen = { workspaceRevision: 0, revision: 0, dataset: studioSeed };
const draft = { ...frozen, kind: "draft" as const };
const published = { ...frozen, kind: "published" as const };
const snapshot = { revision: 0, schemaVersion: studioSeed.schemaVersion, sha256: digest };
const coverage = createCatalogCoverage({ ...intake, target: { workspaceRevision: 0, draft: snapshot, published: snapshot } }, new Set());
const reviewed = { kind: "studio-catalog-batch-review", sourceFingerprint: sha, ledgerFingerprint: sha, target: coverage.target,
  rows: [{ collection: row.collection, id: row.id, sha256: row.sha256, reviewer: "Fixture reviewer", reason: "Edition matched",
    evidence: ["Fixture locator checked"], targets: [sourceTarget, splitTarget], citations: [{ id: citation.id, locator: citation.locator.value }],
    expectedDisposition: "merged", dependsOn: [] }],
} satisfies z.input<typeof batchReviewSchema>;

test("batch preflight fingerprints exact draft and publication changes without counting revision metadata", () => {
  const candidate = structuredClone(studioSeed);
  const edited = candidate.collections.sources.find(record => record.id === source.id)!;
  edited.notes = "Fixture correction";
  const report = previewCatalogBatch(coverage, draft, published, reviewed, candidate);
  assert.equal(report.publicationChanges[0].id, source.id);
  assert.deepEqual(report.publicationChanges, report.draftChanges);
  edited.revision++;
  assert.equal(previewCatalogBatch(coverage, draft, published, reviewed, candidate).fingerprint, report.fingerprint);
  const unchanged = previewCatalogBatch(coverage, draft, published, reviewed, studioSeed);
  assert.equal(unchanged.publicationChanges.length, 0);
  assert.notEqual(unchanged.fingerprint, report.fingerprint);
});

test("batch preflight rejects changed baselines, pending dependencies, missing locators and unrelated publications", () => {
  assert.throws(() => previewCatalogBatch(coverage, { ...draft, workspaceRevision: 1 }, published, reviewed, studioSeed), /matched draft/);
  const dependsOn = [{ collection: "persons" as const, id: "unreviewed-person" }];
  const dependent = { ...reviewed, rows: [{ ...reviewed.rows[0], dependsOn }] };
  assert.throws(() => previewCatalogBatch(coverage, draft, published, dependent, studioSeed), /Unresolved batch dependency/);
  const badLocator = { ...reviewed, rows: [{ ...reviewed.rows[0], citations: [{ id: citation.id, locator: "Different page" }] }] };
  assert.throws(() => previewCatalogBatch(coverage, draft, published, badLocator, studioSeed), /altered citation locator/);
  const unrelated = structuredClone(studioSeed);
  unrelated.collections.locations[0].confidence = unrelated.collections.locations[0].confidence === "unknown" ? "approximate" : "unknown";
  assert.throws(() => previewCatalogBatch(coverage, draft, published, reviewed, unrelated), /Unreviewed publication change/);
  const privateDraft = { ...draft, dataset: unrelated };
  const privateSnapshot = { ...snapshot, sha256: createHash("sha256").update(serializeDataset(unrelated)).digest("hex") };
  const target = { ...coverage.target, draft: privateSnapshot };
  assert.throws(() => previewCatalogBatch({ ...coverage, target }, privateDraft, published, { ...reviewed, target }, studioSeed),
    /Unreviewed draft change/);
});
