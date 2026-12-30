import type { DatePoint, HistoricalDate } from "./data-values";
import type { HistoricalYear } from "./historical-year";

const yearNumber = new Intl.NumberFormat("ar", { numberingSystem: "arab", useGrouping: false });

export function timelineYearText({ year, calendar }: HistoricalYear) {
  const era = calendar === "hijri" ? (year < 0 ? "ق.هـ" : "هـ") : (year < 0 ? "ق.م" : "م");
  return `${yearNumber.format(Math.abs(year))} ${era}`;
}

export const confidenceNames = { documented: "موثّق", approximate: "تقريبي", disputed: "مختلف عليه",
  illustrative: "تصوّري", unknown: "غير معروف" } as const;
export const categoryNames: Record<string, string> = { birth: "ولادة", death: "وفاة", migration: "هجرة", battle: "معركة",
  conquest: "فتح", pilgrimage: "حج", marriage: "زواج", political: "سياسي", religious: "ديني", other: "أخرى" };
export const roleLabels: Record<string, string> = {
  "present-at-badr": "حضر بدرًا", commander: "قائد", combatant: "مقاتل", "travel-companion": "رفيق الرحلة",
  provisioning: "تجهيز المؤن", traveler: "مسافر", narrator: "راوٍ", scribe: "كاتب السجل", site: "موضع الحدث",
  departure: "موضع الانطلاق", destination: "الوجهة", "attested-stop": "محطة موثقة", "primary-site": "الموضع الرئيس",
  "associated-site": "موضع مرتبط", "reported-site": "موضع مروي", "attested-presence": "وجود موثق بالموقع",
  arrival: "وصل إلى الموقع", associated: "ارتباط بالموقع",
  // Roles present in the canonical dataset (UX-08): never show raw keys.
  participant: "مشارك", leader: "قائد", subject: "المعنيّ بالحدث", support: "داعم",
  negotiator: "مفاوض", witness: "شاهد", context: "سياق مكاني", origin: "موضع الانطلاق", stop: "محطة",
};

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
