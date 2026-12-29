import { z } from "zod";
import { position, stableId } from "../domain/data-values";
import { discoveryKinds, discoveryPeriods, discoveryQueryLimit } from "../domain/discovery";
import { validHistoricalYear } from "../domain/historical-year";
import { parseAtlasHash } from "./atlas-links";

export const atlasPreferenceKey = "historical-map-studio:atlas-continuation";
const context = z.strictObject({
  version: z.literal(1),
  fragment: z.string().max(330).refine(value => value === "" || !!parseAtlasHash(value)),
  query: z.string().max(discoveryQueryLimit),
  kind: z.enum(discoveryKinds).optional(),
  period: z.enum(discoveryPeriods.map(period => period.id)).optional(),
  guide: z.strictObject({ id: stableId, stepId: z.string().max(125) }).optional(),
  year: z.strictObject({ calendar: z.enum(["hijri", "gregorian"]), year: z.number().refine(validHistoricalYear) }).optional(),
  camera: z.strictObject({ center: position, zoom: z.number().min(0).max(24), bearing: z.number().min(-180).max(180) }).optional(),
});

export type AtlasContinuation = z.infer<typeof context>;
export type AtlasView = NonNullable<AtlasContinuation["camera"]>;

export function decodeAtlasContinuation(value: string | null): AtlasContinuation | undefined {
  if (!value || value.length > 1500) return;
  try {
    const result = context.safeParse(JSON.parse(value));
    return result.success ? result.data : undefined;
  } catch {
    return undefined;
  }
}
