import { z } from "zod";
import { ids, metadata, stableId } from "./data-values";

export const homeCurationCollection = "home-curations";
export const homeCurationId = "atlas-home";
export const homeCurationLimit = 12;
export const homeTargetCollections = ["characters", "events", "locations", "routes"] as const;
export const homeIcons = ["book", "calendar", "compass", "flag", "mountain", "pin", "route", "user", "users"] as const;

function copy(limit: number) {
  const line = z.string().trim().min(1).max(limit).regex(/^[^<>\p{Cc}]+$/u);
  return z.strictObject({ ar: line, en: line.optional() });
}

const target = z.strictObject({ collection: z.enum(homeTargetCollections), id: stableId });
const icon = z.enum(homeIcons);
const visual = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("icon"), key: icon }),
  z.strictObject({ kind: z.literal("media"), mediaId: stableId, alt: copy(180), fallbackIcon: icon }),
]);
const attribution = { citationIds: ids.optional(), visual: visual.optional() };
const placement = { id: stableId, description: copy(280).optional(), ...attribution };
const step = z.strictObject({ id: stableId, target, introduction: copy(280), ...attribution });
const item = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("record"), ...placement, target, title: copy(120).optional() }),
  z.strictObject({ kind: z.literal("path"), ...placement, title: copy(120), steps: z.array(step).max(homeCurationLimit) }),
]);
export const homeCurationSchema = z.strictObject({
  ...metadata, id: z.literal(homeCurationId), items: z.array(item).max(homeCurationLimit),
});
export const homeUseSchema = z.strictObject({ embed: z.literal(true), crop: z.boolean(), offline: z.boolean(), citationIds: ids.min(1) });

export type HomeCuration = z.infer<typeof homeCurationSchema>;
export type HomePlacement = z.infer<typeof item>;
export type HomeStep = z.infer<typeof step>;
export type HomeTarget = z.infer<typeof target>;
export type HomeVisual = z.infer<typeof visual>;
export type HomeIcon = z.infer<typeof icon>;
