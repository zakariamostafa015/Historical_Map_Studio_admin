import type { DatePoint, HistoricalDate } from "./data-values";

export const confidenceNames = { documented: "موثّق", approximate: "تقريبي", disputed: "مختلف عليه",
  illustrative: "تصوّري", unknown: "غير معروف" } as const;
export const categoryNames: Record<string, string> = { birth: "ولادة", death: "وفاة", migration: "هجرة", battle: "معركة",
  conquest: "فتح", pilgrimage: "حج", marriage: "زواج", political: "سياسي", religious: "ديني", other: "أخرى" };

function pointText(point: DatePoint) {
  return [point.year, ...("month" in point ? [point.month] : []), ...("day" in point ? [point.day] : [])].join("/");
}

export function historicalDateText(date: HistoricalDate) {
  if (date.kind === "unknown") return "التاريخ غير معروف";
  const interval = date.kind === "range" ? pointText(date.start) + " – " + pointText(date.end) : pointText(date.date);
  const precision = date.certainty === "approximate" ? " · تقريبي" : date.certainty === "disputed" ? " · مختلف عليه"
    : date.certainty === "unknown" ? " · اليقين غير معروف" : "";
  return interval + (date.calendar === "hijri" ? " هـ" : " م") + precision;
}
