import { z } from "zod";
import { labelDefaults } from "./label-defaults";
import { color, opacity, stableId, zoom } from "./data-values";
import type { StudioRecord } from "./studio-data";

const markerPaint = z.strictObject({
  color, size: z.number().min(4).max(48), opacity,
  outlineColor: color, outlineWidth: z.number().min(0).max(8),
}).partial();

export const locationAppearanceSchema = z.strictObject({
  marker: markerPaint.extend({
    visible: z.boolean().optional(), shape: z.enum(["circle", "square", "diamond"]).optional(),
    hovered: markerPaint.optional(), selected: markerPaint.optional(),
  }).optional(),
  label: z.strictObject({
    visible: z.boolean(), color, size: z.number().min(8).max(72), fontWeight: z.int().min(100).max(900),
    opacity, haloColor: color, haloWidth: z.number().min(0).max(8), minZoom: zoom, maxZoom: zoom,
    priority: z.int().min(-100).max(100), alignment: z.enum(["start", "center", "end"]),
    anchor: z.enum(["above", "below", "center"]), offsetX: z.number().min(-48).max(48),
    offsetY: z.number().min(-48).max(48), collision: z.enum(["avoid", "allow"]),
  }).partial().optional(),
});

export const locationStyleSettingsSchema = z.strictObject({
  defaults: locationAppearanceSchema.optional(),
  byCategory: z.record(stableId, locationAppearanceSchema).optional(),
});

export type LocationAppearance = z.infer<typeof locationAppearanceSchema>;
export type LocationStyleSettings = z.infer<typeof locationStyleSettingsSchema>;
type Marker = NonNullable<LocationAppearance["marker"]>;
type Label = NonNullable<LocationAppearance["label"]>;
type MarkerPaint = Required<z.infer<typeof markerPaint>>;

const { color: labelColor, size, fontWeight, opacity: labelOpacity, haloColor, haloWidth,
  minZoom, maxZoom, priority, alignment, collision } = labelDefaults;

export const locationLabelDefaults = {
  visible: true, color: labelColor, size, fontWeight, opacity: labelOpacity, haloColor, haloWidth,
  minZoom, maxZoom, priority, alignment, anchor: "above", offsetX: 0, offsetY: -10, collision,
} satisfies Required<Label>;

export function resolveLocationAppearance(
  styles: LocationStyleSettings | undefined, category: string, override?: LocationAppearance,
) {
  const categoryStyle = styles?.byCategory && Object.hasOwn(styles.byCategory, category) ? styles.byCategory[category] : undefined;
  const global = styles?.defaults;
  const marker = {
    visible: true, shape: "circle" as NonNullable<Marker["shape"]>, size: 12, color: "#174735", opacity: 1,
    outlineColor: "#ffffff", outlineWidth: 1.5, ...global?.marker, ...categoryStyle?.marker, ...override?.marker,
  };
  const normal: MarkerPaint = { color: marker.color, size: marker.size, opacity: marker.opacity,
    outlineColor: marker.outlineColor, outlineWidth: marker.outlineWidth };
  const hovered = { ...normal, size: normal.size + 3, ...global?.marker?.hovered,
    ...categoryStyle?.marker?.hovered, ...override?.marker?.hovered };
  const selected = { ...normal, size: normal.size + 5, outlineWidth: Math.max(2, normal.outlineWidth),
    ...global?.marker?.selected, ...categoryStyle?.marker?.selected, ...override?.marker?.selected };
  const label = { ...locationLabelDefaults, ...global?.label, ...categoryStyle?.label, ...override?.label };
  return { marker: { ...marker, hovered, selected }, label };
}

export type ResolvedLocationAppearance = ReturnType<typeof resolveLocationAppearance>;
export type HistoricalLocation = StudioRecord<"locations">;
