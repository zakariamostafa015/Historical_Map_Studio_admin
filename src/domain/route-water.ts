import { z } from "zod";
import { containsPosition } from "../lib/geo/validate-area";
import { multiPolygon, type Area, type Position } from "./data-values";

const oceanCollection = z.object({ type: z.literal("FeatureCollection"), features: z.array(z.object({ geometry: multiPolygon })) });

export function oceanAreas(input: unknown) {
  const result = oceanCollection.safeParse(input);
  if (!result.success) throw new Error("Invalid ocean reference.");
  return result.data.features.map(feature => feature.geometry);
}

export function routeCrossesOcean(points: Position[], ocean: Area[]) {
  if (!ocean.length) return false;
  return points.some(([longitude, latitude], index) => {
    if (!index) return false;
    const [startLon, startLat] = points[index - 1];
    if (Math.max(longitude, startLon) < 20 || Math.min(longitude, startLon) > 66 ||
      Math.max(latitude, startLat) < 8 || Math.min(latitude, startLat) > 43) return false;
    const span = Math.max(Math.abs(longitude - startLon), Math.abs(latitude - startLat));
    if (span > 180) return false;
    const steps = Math.max(2, Math.ceil(span / 0.1));
    for (let i = 1; i < steps; i++) {
      const point: Position = [startLon + (longitude - startLon) * i / steps, startLat + (latitude - startLat) * i / steps];
      if (ocean.some(area => containsPosition(area, point))) return true;
    }
    return false;
  });
}
