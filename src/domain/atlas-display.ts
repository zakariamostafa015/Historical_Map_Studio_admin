import { z } from "zod";
import { bounds, position, text } from "./data-values";

const initialCameraSchema = z.strictObject({
  center: position,
  zoom: z.number().min(2).max(17),
  bounds: bounds.optional(),
});

export const atlasDisplaySchema = z.strictObject({
  title: z.strictObject({ ar: text, en: text }),
  initialCamera: initialCameraSchema,
});

export type AtlasDisplay = z.infer<typeof atlasDisplaySchema>;
export type AtlasCamera = AtlasDisplay["initialCamera"];

export function atlasCameraProblem({ center, bounds }: AtlasCamera) {
  const latitudeLimit = 85.05112878;
  if (Math.abs(center[1]) > latitudeLimit) return "The center is outside the supported map projection.";
  if (!bounds) return;
  const [west, south, east, north] = bounds;
  if (west >= east || south >= north || south < -latitudeLimit || north > latitudeLimit) {
    return "Use ordered fit bounds within the map projection.";
  }
  if (center[0] < west || center[0] > east || center[1] < south || center[1] > north) {
    return "The center must be inside the opening bounds.";
  }
}
