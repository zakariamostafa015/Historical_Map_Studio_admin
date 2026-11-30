import type { HistoricalDate } from "./data-values";
import { resolveHistoricalName } from "./historical-names";
import { matchingHistoricalYear, type HistoricalYear, type YearMatch } from "./historical-year";
import type { StudioRecord } from "./studio-data";

export type Region = StudioRecord<"regions">;
export type RegionFilters = { era?: string; year?: HistoricalYear };
export type RegionMatch = {
  record: Region;
  time?: YearMatch;
  naming: ReturnType<typeof resolveHistoricalName<Region["alternateNames"][number]>>;
};

export const regionConfidence = {
  documented: "موثّق", approximate: "تقريبي", disputed: "مختلف عليه", illustrative: "تصوّري", unknown: "غير معروف",
};
export const dateCertainty = { stated: "مذكور في المصدر", approximate: "تقريبي", disputed: "مختلف عليه", unknown: "غير معروف" };
export const illustrativeBoundaryLabel = {
  ar: "نطاق تقريبي توضيحي — غير متحقق تاريخيًا",
  en: "Approximate / Illustrative — Not historically verified",
};

export function regionEraKey(era: Region["era"]) {
  return era?.ar.normalize("NFKC").trim().replace(/\s+/g, " ");
}

export function regionEras(regions: Region[]) {
  const eras = new Map<string, NonNullable<Region["era"]>>();
  for (const { era } of regions) {
    const key = regionEraKey(era);
    if (key && era && !eras.has(key)) eras.set(key, era);
  }
  return [...eras].sort(([a], [b]) => a.localeCompare(b, "ar"));
}

export function matchingRegions(regions: Region[], filters: RegionFilters): RegionMatch[] {
  return regions.flatMap(record => {
    if (filters.era && regionEraKey(record.era) !== filters.era) return [];
    const time = filters.year && matchingHistoricalYear(record.validDuring, filters.year);
    return time === "outside" || time === "unknown" ? [] : [
      { record, time, naming: resolveHistoricalName(record.name, record.alternateNames, filters.year) },
    ];
  });
}

export function supportedRegionBoundary(record: Region) {
  return record.geometry && !record.illustrativeBoundary && record.boundaryEvidence?.citationIds.length && record.validDuring.kind !== "unknown" &&
    record.validDuring.certainty !== "unknown" &&
    (record.confidence === "documented" || record.confidence === "approximate" || record.confidence === "disputed")
    ? record.geometry : null;
}

export function displayRegionBoundary(record: Region) {
  return record.illustrativeBoundary && !record.boundaryEvidence && record.validDuring.kind !== "unknown" &&
    record.validDuring.certainty !== "unknown" ? record.geometry : supportedRegionBoundary(record);
}

export function historicalDateLabel(date: HistoricalDate) {
  if (date.kind === "unknown") return date.originalText ?? "فترة غير معروفة";
  const format = (point: { year: number; month?: number; day?: number }) =>
    [point.year, point.month, point.day].filter(value => value !== undefined).join("/");
  const interval = date.kind === "point" ? format(date.date) : `${format(date.start)} – ${format(date.end)}`;
  return `${interval} ${date.calendar === "hijri" ? "هـ" : "م"}`;
}
