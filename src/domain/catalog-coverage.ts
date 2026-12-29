import { z } from "zod";
import { stableId } from "./data-values";
import { legacyInputId, legacyCollections, migrationFileSchema, migrationInputRowSchema, sha256Text } from "./migration-report";
import { collectionNames, collectionRecords, type StudioDataset } from "./studio-data";

export const coverageWaves = ["pilot", "1", "2", "3", "configuration"] as const;
export const coverageEligibility = ["unassessed", "eligible", "ineligible"] as const;
export const coverageDispositions = ["pending-review", "migrated", "merged", "deferred", "rejected", "excluded"] as const;
const revision = z.int().nonnegative();
const detail = z.string().trim().min(1);
const snapshot = z.strictObject({ revision, schemaVersion: z.literal([1, 2, 3, 4, 5, 6, 7]), sha256: sha256Text });
const target = z.strictObject({ collection: z.enum(collectionNames), id: stableId, role: z.enum(["primary", "dependent"]) });
const claimEvidence = z.strictObject({ id: stableId, locator: detail });

export const coverageDecisionSchema = z.strictObject({
  revision, reviewer: detail, reason: detail, evidence: z.array(detail).min(1),
  eligibility: z.enum(coverageEligibility), disposition: z.enum(coverageDispositions).exclude(["pending-review"]),
  targets: z.array(target), citations: z.array(claimEvidence),
  releaseRevision: revision.optional(), revisit: z.strictObject({ owner: detail, condition: detail }).optional(),
});
const coverageReceipt = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("publish"), revision }),
  z.strictObject({ kind: z.literal("restore"), revision, revertedRelease: revision }),
]);
const decisionEntry = z.strictObject({ collection: z.enum(legacyCollections), id: legacyInputId,
  sha256: sha256Text, decision: coverageDecisionSchema });
export const coverageJournalSchema = z.strictObject({
  sourceFingerprint: sha256Text, ledgerFingerprint: sha256Text, receipts: z.array(coverageReceipt), decisions: z.array(decisionEntry),
});

const coverageRowSchema = migrationInputRowSchema.omit({ approvedTargets: true }).extend({
  wave: z.enum(coverageWaves), existingBindings: z.array(migrationInputRowSchema.shape.approvedTargets.element),
  history: z.array(coverageDecisionSchema),
});
export const coverageKey = ({ collection, id }: { collection: string; id: string }) => `${collection}/${id}`;

export const catalogCoverageSchema = z.strictObject({
  kind: z.literal("studio-catalog-coverage"), reportVersion: z.literal(1),
  files: z.array(migrationFileSchema), sourceFingerprint: sha256Text, ledgerFingerprint: sha256Text,
  target: z.strictObject({ workspaceRevision: revision, draft: snapshot, published: snapshot }),
  receipts: z.array(coverageReceipt), rows: z.array(coverageRowSchema),
}).superRefine((report, context) => {
  // A report can describe public history, but its active statuses must agree with its frozen target.
  const issue = (message: string, path: (string | number)[]) => context.addIssue({ code: "custom", message, path });
  if (report.target.draft.revision > report.target.workspaceRevision || report.target.published.revision > report.target.workspaceRevision) {
    issue("Snapshot revision exceeds the frozen workspace revision.", ["target"]);
  }
  const published = new Set<number>();
  const restored = new Set<number>();
  let lastRevision = -1;
  for (const [index, receipt] of report.receipts.entries()) {
    if (receipt.revision <= lastRevision || receipt.revision > report.target.published.revision) {
      issue("Publication receipts must be ordered and visible at the frozen target.", ["receipts", index]);
    }
    lastRevision = receipt.revision;
    if (receipt.kind === "publish") published.add(receipt.revision);
    else if (!published.has(receipt.revertedRelease) || restored.has(receipt.revertedRelease)) {
      issue("Restore must reference a prior, unreverted release.", ["receipts", index]);
    } else restored.add(receipt.revertedRelease);
  }
  const keys = new Set<string>();
  const counts = new Map<string, number>();
  for (const [index, row] of report.rows.entries()) {
    const key = coverageKey(row);
    if (keys.has(key) || (row.id === "@singleton") !== (row.collection === "settings") || row.input !== `src/data/${row.collection}.json`) {
      issue(`Invalid or duplicate source key ${key}.`, ["rows", index]);
    }
    keys.add(key);
    counts.set(row.input, (counts.get(row.input) ?? 0) + 1);
    let priorDecision = -1;
    for (const [position, decision] of row.history.entries()) {
      const path = ["rows", index, "history", position];
      if (decision.revision <= priorDecision || decision.revision > report.target.workspaceRevision) {
        issue(`Decision revisions are out of order for ${key}.`, path);
      }
      priorDecision = decision.revision;
      const released = decision.disposition === "migrated" || decision.disposition === "merged";
      if (released && (decision.eligibility !== "eligible" || decision.releaseRevision === undefined ||
          !published.has(decision.releaseRevision) || decision.releaseRevision < decision.revision ||
          decision.targets.filter(value => value.role === "primary").length !== 1 || decision.citations.length === 0)) {
        issue(`Released row ${key} requires one primary target, citation evidence and a publication receipt.`, path);
      }
      if ((!released && decision.releaseRevision !== undefined) || (decision.disposition === "deferred" && !decision.revisit) ||
          new Set(decision.targets.map(coverageKey)).size !== decision.targets.length ||
          new Set(decision.citations.map(citation => citation.id)).size !== decision.citations.length) {
        issue(`Invalid disposition evidence or duplicate target for ${key}.`, path);
      }
    }
  }
  const files = new Map(report.files.map(file => [file.path, file.rows]));
  if (files.size !== report.files.length || files.size !== legacyCollections.length || legacyCollections.some(collection => {
    const path = `src/data/${collection}.json`;
    return files.get(path) !== (counts.get(path) ?? 0);
  })) issue("Source file counts do not reconcile with coverage rows.", ["files"]);
});

export type CatalogCoverage = z.infer<typeof catalogCoverageSchema>;
export type CoverageRow = CatalogCoverage["rows"][number];
export type CoverageJournal = z.infer<typeof coverageJournalSchema>;

export function revertedReleases(report: CatalogCoverage) {
  return new Set(report.receipts.flatMap(receipt => receipt.kind === "restore" ? [receipt.revertedRelease] : []));
}

export function activeCoverageDecision(row: CoverageRow, reverted: ReadonlySet<number>) {
  return row.history.findLast(decision => decision.releaseRevision === undefined || !reverted.has(decision.releaseRevision));
}

export function unresolvedCoverageTargets(report: CatalogCoverage, published: StudioDataset) {
  const reverted = revertedReleases(report);
  const citations = new Map(published.collections.citations.map(citation => [citation.id, citation.locator.value]));
  return report.rows.flatMap(row => {
    const decision = activeCoverageDecision(row, reverted);
    if (decision?.releaseRevision === undefined) return [];
    const missing = decision.targets.filter(target => !collectionRecords(published, target.collection).some(record => record.id === target.id));
    const badCitations = decision.citations.filter(citation => citations.get(citation.id) !== citation.locator);
    return missing.length || badCitations.length ? [coverageKey(row)] : [];
  });
}
