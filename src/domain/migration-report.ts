import { z } from "zod";
import { stableId } from "./data-values";
import { bindingTargetSchema, legacyHistoricalCollections } from "./studio-data";

export const legacyCollections = [...legacyHistoricalCollections, "genealogy-configurations", "settings"] as const;
export type LegacyCollection = typeof legacyCollections[number];
export const sha256Text = z.string().regex(/^[a-f0-9]{64}$/u);
const version = z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);
export const migrationFileSchema = z.strictObject({ path: z.string(), sha256: sha256Text, rows: z.int().nonnegative() });
const target = z.strictObject({ revision: z.int().nonnegative(), schemaVersion: version, sha256: sha256Text });
const finding = z.strictObject({ path: z.string(), detail: z.string() });
const citation = z.strictObject({ id: stableId, locator: z.string() });
export const legacyInputId = z.union([stableId, z.literal("@singleton")]);
export const migrationInputRowSchema = z.strictObject({
  collection: z.enum(legacyCollections), id: legacyInputId, input: z.string(), sha256: sha256Text,
  label: z.string(), reason: z.string(),
  candidates: z.array(z.strictObject({ target: bindingTargetSchema, basis: z.string(), exists: z.boolean() })),
  approvedTargets: z.array(bindingTargetSchema), citations: z.array(citation),
  anchors: z.array(z.strictObject({ path: z.string(), sourceId: stableId, locator: z.string() })),
  findings: z.array(finding),
});

export const migrationReportSchema = z.strictObject({
  kind: z.literal("studio-migration-rehearsal"), reportVersion: z.literal(1),
  files: z.array(migrationFileSchema), sourceFingerprint: sha256Text, ledgerFingerprint: sha256Text,
  target: z.strictObject({ workspaceRevision: z.int().nonnegative(), draft: target, published: target }),
  upgrade: z.strictObject({ from: version, to: z.union([z.literal(2), z.literal(3), z.literal(4)]), sha256: sha256Text, recordChanges: z.literal(0) }),
  counts: z.strictObject({ total: z.int().nonnegative(), eligible: z.int().nonnegative(), withheld: z.int().nonnegative(),
    unresolved: z.int().nonnegative() }),
  rows: z.array(migrationInputRowSchema.extend({ disposition: z.literal("pending-review") })),
});
export type MigrationReport = z.infer<typeof migrationReportSchema>;
