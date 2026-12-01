import type { Coordinates } from "./map-config";
import { normalizePlaceName } from "../services/places/search";

type ReferencePoint = { name: string; aliases: string[]; coordinates: Coordinates };

// Approximate Phase 01 raster alignment controls, never saved as historical locations.
export const referencePoints: ReferencePoint[] = [
  { name: "مكة", aliases: ["Mecca", "Makkah", "مكة المكرمة"], coordinates: [39.83, 21.42] },
  { name: "جبل ثور", aliases: ["Mount Thawr", "Jabal Thawr"], coordinates: [39.85, 21.38] },
  { name: "ساحل الإسكندرية", aliases: ["Alexandria coast"], coordinates: [29.91, 31.20] },
  { name: "ساحل جدة", aliases: ["Jeddah coast", "Jiddah"], coordinates: [39.17, 21.51] },
  { name: "جبال عسير", aliases: ["Asir mountains"], coordinates: [42.50, 18.22] },
  { name: "ساحل عدن", aliases: ["Aden coast"], coordinates: [45.03, 12.79] },
  { name: "ساحل مسقط", aliases: ["Muscat coast"], coordinates: [58.41, 23.61] },
];

const indexedPoints = referencePoints.map(point => ({ point, names: [point.name, ...point.aliases].map(normalizePlaceName) }));

export function searchReferencePoints(query: string): ReferencePoint[] {
  const normalized = normalizePlaceName(query);
  return normalized ? indexedPoints.filter(({ names }) => names.some(name => name.includes(normalized))).map(({ point }) => point) : [];
}
