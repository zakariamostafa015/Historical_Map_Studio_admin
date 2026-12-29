import { z } from "zod";
import { revision, stableId, text, timestamp } from "../../domain/data-values";
import type { RecordDiff } from "../../domain/data-transfer";
import type { DataIssue } from "../../domain/data-validation";
import type { ReviewDecision } from "../../domain/editorial";
import { collectionNames, type StudioDataset } from "../../domain/studio-data";

export const snapshotKinds = z.enum(["published", "draft"]);
export type SnapshotKind = z.infer<typeof snapshotKinds>;
export const workspaceRevision = z.int().nonnegative();
const target = { collection: z.enum(collectionNames), id: stableId };
const changes = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("upsert"), ...target, expectedRevision: revision.nullable(), record: z.unknown() }),
  z.strictObject({ kind: z.literal("delete"), ...target, expectedRevision: revision }),
]);
export type DraftChange = z.infer<typeof changes>;
export const reviewTargetSchema = z.strictObject({ ...target, revision, kind: z.enum(["upsert", "delete"]) });
export const reviewDecisionSchema = z.strictObject({ target: reviewTargetSchema,
  status: z.enum(["in-review", "approved", "rejected"]), reviewer: text, notes: text.optional(), at: timestamp,
  curationClosure: z.array(z.strictObject({ ...target, revision })).optional(),
});
export const operationSchema = z.discriminatedUnion("operation", [
  z.strictObject({ operation: z.literal("edit"), baseRevision: workspaceRevision, changes: z.array(changes).min(1),
    sharedLegConfirmations: z.array(z.strictObject({ legId: stableId,
      usages: z.array(z.strictObject({ routeId: stableId, personId: stableId, segmentId: stableId })),
    })).optional(),
  }),
  z.strictObject({ operation: z.literal("preview-import"), baseRevision: workspaceRevision, dataset: z.unknown() }),
  z.strictObject({ operation: z.literal("apply-import"), baseRevision: workspaceRevision, dataset: z.unknown(),
    fingerprint: z.string().regex(/^[0-9a-f]{64}$/) }),
  z.strictObject({ operation: z.literal("review"), baseRevision: workspaceRevision,
    targets: z.array(reviewTargetSchema).min(1), decision: z.enum(["submit", "approve", "reject"]),
    reviewer: text, notes: text.optional(), checklistConfirmed: z.literal(true).optional() }),
  z.strictObject({ operation: z.literal("publish"), baseRevision: workspaceRevision, appearanceOnly: z.literal(true).optional() }),
  z.strictObject({ operation: z.literal("rollback"), baseRevision: workspaceRevision, draftRevision: workspaceRevision }),
  z.strictObject({ operation: z.literal("rollback-publication"), baseRevision: workspaceRevision, publishedRevision: workspaceRevision }),
]);
export type StudioOperation = z.infer<typeof operationSchema>;

export const logEntrySchema = z.strictObject({
  revision,
  operation: z.enum(["edit", "apply-import", "review", "publish", "rollback", "rollback-publication"]),
  at: timestamp,
  draftRevision: workspaceRevision,
  publishedRevision: workspaceRevision,
  changedRecords: z.int().nonnegative(),
  locationPublication: z.literal(true).optional(),
  regionPublication: z.literal(true).optional(),
  workbenchPublication: z.literal(true).optional(),
  routePublication: z.literal(true).optional(),
  atlasPublication: z.literal(true).optional(),
  editorialPublication: z.literal(true).optional(),
  bindingsPublication: z.literal(true).optional(),
});
export type ChangeLogEntry = z.infer<typeof logEntrySchema>;

export function locationRollbackTarget(history: ChangeLogEntry[] | undefined, publishedRevision: number | undefined) {
  const index = history?.findIndex(entry => entry.revision === publishedRevision) ?? -1;
  if (index < 0 || !history?.[index].locationPublication) return undefined;
  return history[index - 1]?.publishedRevision ?? 0;
}

export function mapFeatureRollback(history: ChangeLogEntry[] | undefined, publishedRevision: number | undefined) {
  const index = history?.findIndex(entry => entry.revision === publishedRevision) ?? -1;
  const entry = index >= 0 ? history?.[index] : undefined;
  if (!entry?.locationPublication && !entry?.regionPublication && !entry?.workbenchPublication && !entry?.routePublication &&
    !entry?.atlasPublication && !entry?.editorialPublication && !entry?.bindingsPublication) return undefined;
  return { revision: history?.[index - 1]?.publishedRevision ?? 0, regions: !!entry.regionPublication,
    ...(entry.workbenchPublication ? { workbench: true as const } : {}),
    ...(entry.routePublication ? { routes: true as const } : {}),
    ...(entry.atlasPublication ? { atlas: true as const } : {}),
    ...(entry.editorialPublication ? { editorial: true as const } : {}),
    ...(entry.bindingsPublication ? { bindings: true as const } : {}) };
}

export type StudioSnapshot = {
  kind: SnapshotKind;
  revision: number;
  workspaceRevision: number;
  writable: boolean;
  dataset: StudioDataset;
  history?: ChangeLogEntry[];
  reviews?: ReviewDecision[];
};

export type ImportReport = {
  baseRevision: number;
  fingerprint: string;
  diff: RecordDiff[];
  fromVersion: StudioDataset["schemaVersion"];
  toVersion: StudioDataset["schemaVersion"];
};

export type ErrorResponse = { code: string; message: string; issues?: DataIssue[] };
