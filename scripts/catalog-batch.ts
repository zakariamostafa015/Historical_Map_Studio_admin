import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { activeCoverageDecision, catalogCoverageSchema, coverageDecisionSchema, coverageKey, revertedReleases,
  unresolvedCoverageTargets, type CatalogCoverage } from "../src/domain/catalog-coverage";
import { canonicalJson, datasetContentDiff, parseDatasetJson, recordContent, serializeDataset, type RecordDiff } from "../src/domain/data-transfer";
import { mapFeaturePublication } from "../src/domain/location-publication";
import { legacyCollections, legacyInputId, sha256Text } from "../src/domain/migration-report";
import { collectionRecords, type StudioDataset } from "../src/domain/studio-data";
import { readSnapshot, type FrozenSnapshot } from "./rehearse-integration";

const sourceKey = z.strictObject({ collection: z.enum(legacyCollections), id: legacyInputId });
const mappingReview = coverageDecisionSchema.pick({ reviewer: true, reason: true, evidence: true,
  targets: true, citations: true }).extend({
  ...sourceKey.shape, sha256: sha256Text, expectedDisposition: z.enum(["migrated", "merged"]),
  dependsOn: z.array(sourceKey),
  citations: coverageDecisionSchema.shape.citations.min(1),
});
export const batchReviewSchema = z.strictObject({
  kind: z.literal("studio-catalog-batch-review"), sourceFingerprint: sha256Text, ledgerFingerprint: sha256Text,
  target: catalogCoverageSchema.shape.target, rows: z.array(mappingReview).min(1),
});

const digest = (content: string) => createHash("sha256").update(content).digest("hex");

function frozenTarget(draft: FrozenSnapshot, published: FrozenSnapshot) {
  if (draft.kind !== "draft" || published.kind !== "published" || draft.workspaceRevision !== published.workspaceRevision) {
    throw new Error("Read a matched draft and publication from the same workspace revision.");
  }
  const info = ({ revision, dataset }: FrozenSnapshot) => ({ revision, schemaVersion: dataset.schemaVersion,
    sha256: digest(serializeDataset(dataset)) });
  return { workspaceRevision: draft.workspaceRevision, draft: info(draft), published: info(published) };
}

function scopedChanges(changes: RecordDiff[], targets: ReadonlySet<string>, scope: string) {
  return changes.map(({ collection, id, before, after }) => {
    const key = coverageKey({ collection, id });
    if (!targets.has(key)) throw new Error(`Unreviewed ${scope} change: ${key}.`);
    if (!after) throw new Error(`The ${scope} removes ${key}. This preflight covers additions and corrections.`);
    return { collection, id, previousRevision: before?.revision ?? null, contentSha256: digest(canonicalJson(recordContent(after))) };
  });
}

export function previewCatalogBatch(coverage: CatalogCoverage, draft: FrozenSnapshot, published: FrozenSnapshot,
  rawReview: unknown, candidate: StudioDataset) {
  const review = batchReviewSchema.parse(rawReview);
  const target = frozenTarget(draft, published);
  if (review.sourceFingerprint !== coverage.sourceFingerprint || review.ledgerFingerprint !== coverage.ledgerFingerprint ||
      canonicalJson(review.target) !== canonicalJson(target) || canonicalJson(coverage.target) !== canonicalJson(target)) {
    throw new Error("The batch review, coverage report, and frozen revisions must agree.");
  }
  if (candidate.schemaVersion < Math.max(draft.dataset.schemaVersion, published.dataset.schemaVersion)) {
    throw new Error("The proposed batch would downgrade the snapshot format.");
  }
  const input = new Map(coverage.rows.map(row => [coverageKey(row), row]));
  const selected = new Map(review.rows.map(row => [coverageKey(row), row]));
  if (selected.size !== review.rows.length) throw new Error("The batch repeats a source key.");
  const unresolved = new Set(unresolvedCoverageTargets(coverage, published.dataset));
  const newUnresolved = unresolvedCoverageTargets(coverage, candidate)
    .filter(key => !unresolved.has(key) && !selected.has(key));
  if (newUnresolved.length) throw new Error(`The batch invalidates published mappings for ${newUnresolved.join(", ")}.`);
  const reverted = revertedReleases(coverage);
  const targets = new Set<string>();
  const locators = new Map(candidate.collections.citations.map(row => [row.id, row.locator.value]));
  for (const [key, row] of selected) {
    if (input.get(key)?.sha256 !== row.sha256) throw new Error(`Unmatched source key or fingerprint: ${key}.`);
    for (const reference of row.dependsOn) {
      const dependency = coverageKey(reference);
      const recorded = input.get(dependency);
      const released = recorded && activeCoverageDecision(recorded, reverted)?.releaseRevision !== undefined;
      if (key === dependency || (!selected.has(dependency) && (!released || unresolved.has(dependency)))) {
        throw new Error(`Unresolved batch dependency ${dependency} for ${key}.`);
      }
    }
    const primary = row.targets.filter(value => value.role === "primary");
    const mappedKeys = new Set(row.targets.map(coverageKey));
    if (primary.length !== 1 || mappedKeys.size !== row.targets.length) throw new Error(`Invalid target set for ${key}.`);
    for (const target of row.targets) {
      if (!collectionRecords(candidate, target.collection).some(record => record.id === target.id)) {
        throw new Error(`Missing canonical target ${coverageKey(target)} for ${key}.`);
      }
      targets.add(coverageKey(target));
    }
    const [identity] = primary;
    const exists = collectionRecords(published.dataset, identity.collection).some(record => record.id === identity.id);
    if ((row.expectedDisposition === "merged") !== exists) throw new Error(`Proposed disposition conflicts with the public baseline for ${key}.`);
    if (new Set(row.citations.map(citation => citation.id)).size !== row.citations.length ||
        row.citations.some(citation => locators.get(citation.id) !== citation.locator)) {
      throw new Error(`Missing, repeated, or altered citation locator for ${key}.`);
    }
  }
  const publicationDiff = datasetContentDiff(published.dataset, candidate);
  const publicationChanges = scopedChanges(publicationDiff, targets, "publication");
  const draftChanges = scopedChanges(datasetContentDiff(draft.dataset, candidate), targets, "draft");
  const blockers = mapFeaturePublication(publicationDiff, candidate)?.blockers ?? [];
  if (blockers.length) throw new Error(`Existing publication rules require separate batches for ${blockers.map(coverageKey).join(", ")}.`);
  const result = { kind: "studio-catalog-batch-preflight", target, targetVersion: candidate.schemaVersion,
    sourceFingerprint: review.sourceFingerprint, ledgerFingerprint: review.ledgerFingerprint,
    rows: review.rows, draftChanges, publicationChanges };
  return { ...result, fingerprint: digest(canonicalJson(result)) };
}

if (require.main === module) {
  const [coveragePath, draftPath, publishedPath, reviewPath, candidatePath] = process.argv.slice(2);
  if (!coveragePath || !draftPath || !publishedPath || !reviewPath || !candidatePath || process.argv.length !== 7) {
    throw new Error("Usage: catalog-batch <coverage.json> <draft.json> <published.json> <review.json> <candidate-dataset.json>");
  }
  const coverage = catalogCoverageSchema.parse(JSON.parse(readFileSync(coveragePath, "utf8")));
  const candidate = parseDatasetJson(readFileSync(candidatePath, "utf8"));
  if (!candidate.ok) throw new Error(canonicalJson(candidate.issues));
  const manifest = previewCatalogBatch(coverage, readSnapshot(draftPath), readSnapshot(publishedPath),
    JSON.parse(readFileSync(reviewPath, "utf8")), candidate.data);
  process.stdout.write(canonicalJson(manifest));
}
