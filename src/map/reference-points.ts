import type { Coordinates } from "./map-config";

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

function normalizeName(value: string): string {
  return value.trim().toLowerCase().normalize("NFD").replace(/\p{M}|ـ/gu, "");
}

export function searchReferencePoints(query: string): ReferencePoint[] {
  const normalized = normalizeName(query);
  return referencePoints.filter(point =>
    [point.name, ...point.aliases].some(name => normalizeName(name).includes(normalized)),
  );
}
