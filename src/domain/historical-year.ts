import type { DatePoint, HistoricalDate } from "./data-values";

export type HistoricalCalendar = "hijri" | "gregorian";
export type HistoricalYear = { calendar: HistoricalCalendar; year: number };
export type HistoricalAnchor = { day: number; calendar: HistoricalCalendar };
export type YearMatch = "source" | "estimated" | "outside" | "unknown";
export type HistoricalYearSpan = { first: number; last: number };

// Rata Die arithmetic from the Explorer civil calendar. Source dates remain untouched.
const hijriEpoch = 227015;
const astronomical = (year: number) => year < 0 ? year + 1 : year;
const historical = (year: number) => year <= 0 ? year - 1 : year;
export const stepHistoricalYear = (year: number, step: -1 | 1) => year + step === 0 ? step : year + step;

export function validHistoricalYear(year: number) {
  return Number.isSafeInteger(year) && year !== 0 && Math.abs(year) <= Math.floor(Number.MAX_SAFE_INTEGER / 1500);
}

export function parseHistoricalYear(text: string) {
  const normalized = text.trim().replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15)).replace(/−/g, "-");
  const year = Number(normalized);
  return /^-?\d+$/.test(normalized) && validHistoricalYear(year) ? year : undefined;
}

function dayOf(year: number, month: number, day: number, calendar: HistoricalCalendar) {
  const y = astronomical(year);
  const prior = y - 1;
  if (calendar === "hijri") {
    return hijriEpoch - 1 + 354 * prior + Math.floor((3 + 11 * y) / 30) + 29 * (month - 1) + Math.floor(month / 2) + day;
  }
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0);
  const correction = month <= 2 ? 0 : leap ? -1 : -2;
  return 365 * prior + Math.floor(prior / 4) - Math.floor(prior / 100) + Math.floor(prior / 400)
    + Math.floor((367 * month - 362) / 12) + correction + day;
}

function yearAt(day: number, calendar: HistoricalCalendar) {
  let year = historical(1 + Math.floor(calendar === "hijri" ? (day - hijriEpoch) / (10631 / 30) : (day - 1) / 365.2425));
  while (day < dayOf(year, 1, 1, calendar)) year = stepHistoricalYear(year, -1);
  while (day >= dayOf(stepHistoricalYear(year, 1), 1, 1, calendar)) year = stepHistoricalYear(year, 1);
  return year;
}

function dayBoundary(point: DatePoint, calendar: HistoricalCalendar, last: boolean) {
  const month = "month" in point ? point.month : last ? 12 : 1;
  const start = dayOf(point.year, month, 1, calendar);
  const end = (month === 12 ? dayOf(stepHistoricalYear(point.year, 1), 1, 1, calendar) : dayOf(point.year, month + 1, 1, calendar)) - 1;
  // A recorded observed Hijri day can exceed the modeled month. Enclose the source month.
  if ("day" in point && start + point.day - 1 <= end) return start + point.day - 1;
  return last ? end : start;
}

export function historicalDateStart(date: HistoricalDate) {
  if (date.kind === "unknown") return Infinity;
  const start = date.kind === "point" ? date.date : date.start;
  return validHistoricalYear(start.year) ? dayBoundary(start, date.calendar, false) : Infinity;
}

function convert(first: DatePoint, last: DatePoint, source: HistoricalCalendar, target: HistoricalCalendar): HistoricalYearSpan {
  return { first: yearAt(dayBoundary(first, source, false), target), last: yearAt(dayBoundary(last, source, true), target) };
}

export function historicalDateYears(date: HistoricalDate, calendar: HistoricalCalendar): HistoricalYearSpan | undefined {
  if (date.kind === "unknown") return;
  const start = date.kind === "point" ? date.date : date.start;
  const end = date.kind === "point" ? date.date : date.end;
  if (date.calendar === calendar) return { first: start.year, last: end.year };
  const stored = date.estimatedOverlap;
  if (stored?.calendar === calendar) return { first: stored.start.year, last: stored.end.year };
  if (!validHistoricalYear(start.year) || !validHistoricalYear(end.year)) return;
  return convert(start, end, date.calendar, calendar);
}

export function datesDisjoint(a: HistoricalDate, b: HistoricalDate) {
  if (a.kind === "unknown" || b.kind === "unknown") return false;
  if (a.calendar !== b.calendar) {
    const left = historicalDateYears(a, a.calendar);
    const right = historicalDateYears(b, a.calendar);
    return !!left && !!right && (left.last < right.first || right.last < left.first);
  }
  const endA = a.kind === "point" ? a.date : a.end;
  const endB = b.kind === "point" ? b.date : b.end;
  if (!validHistoricalYear(endA.year) || !validHistoricalYear(endB.year)) return false;
  const startA = historicalDateStart(a);
  const startB = historicalDateStart(b);
  return Number.isFinite(startA) && Number.isFinite(startB) &&
    (dayBoundary(endA, a.calendar, true) < startB || dayBoundary(endB, b.calendar, true) < startA);
}

export function matchingHistoricalYear(date: HistoricalDate, { year, calendar }: HistoricalYear): YearMatch {
  const span = validHistoricalYear(year) && historicalDateYears(date, calendar);
  if (!span) return "unknown";
  if (year < span.first || year > span.last) return "outside";
  return date.calendar === calendar ? "source" : "estimated";
}

export function historicalYearAnchor({ year, calendar }: HistoricalYear) {
  return dayOf(year, 1, 1, calendar);
}

export function historicalYearAtAnchor(anchor: number, calendar: HistoricalCalendar): HistoricalYear {
  return { year: yearAt(anchor, calendar), calendar };
}

export function playbackYearAnchor(previous: HistoricalAnchor | undefined, year: HistoricalYear): HistoricalAnchor {
  if (previous && historicalYearAtAnchor(previous.day, year.calendar).year === year.year) return previous;
  return { day: historicalYearAnchor(year), calendar: year.calendar };
}

export function overlappingCalendarYears(selection: HistoricalYear, target: HistoricalCalendar) {
  if (!validHistoricalYear(selection.year)) return [];
  if (selection.calendar === target) return [selection.year];
  const point = { precision: "year", year: selection.year } as const;
  const { first, last } = convert(point, point, selection.calendar, target);
  const years = [];
  for (let year = first; year <= last; year = stepHistoricalYear(year, 1)) {
    if (validHistoricalYear(year)) years.push(year);
  }
  return years;
}
