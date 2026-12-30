import type { DatePoint, HistoricalDate } from "./data-values";
import { dateInPeriod, discoveryPeriods, type DiscoveryPeriod } from "./historical-period";
import { historicalDateYears, validHistoricalYear, type HistoricalCalendar } from "./historical-year";
import { roleLabels } from "./history-presentation";
import type { StudioRecord } from "./studio-data";

// UX-08 pure projections for events and historical time. Source dates,
// precision, calendar, roles and missing geometry are preserved as stored;
// everything here is derived display state, never a rewrite of a record.

export type EventTimeIssue = "zero-year" | "invalid-month" | "invalid-day" | "reversed-range";

function pointIssue(point: DatePoint): EventTimeIssue | undefined {
  if (!validHistoricalYear(point.year)) return "zero-year";
  if ("month" in point && (point.month < 1 || point.month > 12)) return "invalid-month";
  if ("day" in point && (point.day < 1 || point.day > 31)) return "invalid-day";
  return undefined;
}

/** Editorial date sanity that the schema alone cannot express (range order). */
export function historicalDateIssue(date: HistoricalDate): EventTimeIssue | undefined {
  if (date.kind === "unknown") return undefined;
  if (date.kind === "point") return pointIssue(date.date);
  const start = pointIssue(date.start);
  if (start) return start;
  const end = pointIssue(date.end);
  if (end) return end;
  const years = historicalDateYears(date, date.calendar);
  if (years && years.first > years.last) return "reversed-range";
  const startMonth = "month" in date.start ? date.start.month : 1;
  const endMonth = "month" in date.end ? date.end.month : 12;
  if (date.start.year === date.end.year && startMonth > endMonth) return "reversed-range";
  return undefined;
}

/** Periods (owner eras) whose Gregorian window overlaps the source date. */
export function eventPeriods(date: HistoricalDate): DiscoveryPeriod[] {
  return discoveryPeriods.filter(period => dateInPeriod(date, period)).map(period => period.id);
}

export function periodEventCounts(events: readonly StudioRecord<"events">[]) {
  return new Map(discoveryPeriods.map(period => [
    period.id,
    events.filter(event => dateInPeriod(event.date, period)).length,
  ]));
}

/** Overlapping years in the other calendar, labelled approximate by callers. */
export function convertedOverlap(date: HistoricalDate) {
  if (date.kind === "unknown" || !date.calendar) return undefined;
  const other: HistoricalCalendar = date.calendar === "hijri" ? "gregorian" : "hijri";
  const years = historicalDateYears(date, other);
  return years && { calendar: other, ...years };
}

export type EventPlaceStatus = "mapped" | "unlocated" | "none";

/**
 * Map status of an event from its linked places. An event whose places all
 * lack geometry is "unlocated": it must never receive a false pin.
 */
export function eventPlaceStatus(
  places: readonly StudioRecord<"event-locations">[],
  locations: ReadonlyMap<string, StudioRecord<"locations">>,
): EventPlaceStatus {
  if (!places.length) return "none";
  return places.some(row => locations.get(row.locationId)?.geometry) ? "mapped" : "unlocated";
}

export function participantSummary(
  rows: readonly StudioRecord<"event-participants">[],
  people: ReadonlyMap<string, StudioRecord<"characters">>,
) {
  const parts = rows.flatMap(row => {
    const person = people.get(row.personId);
    return person ? [`${person.name.ar} (${roleLabels[row.role] ?? row.role})`] : [];
  });
  return parts.length ? parts.join("، ") : undefined;
}

export type EventRelationIssue = "missing-target" | "unknown-target" | "self-link" | "duplicate-link" | "missing-citation";

/**
 * Draft-level checks for directed event links, mirroring the dataset
 * validation codes so Studio can reject a broken link before save and
 * preview the correction. Missing citation is an evidence gap, not a
 * structural break, and is reported separately by callers.
 */
export function eventRelationIssues(
  rows: readonly StudioRecord<"event-relations">[],
  eventId: string,
  knownEventIds: ReadonlySet<string>,
) {
  const issues = new Map<string, EventRelationIssue[]>();
  const seen = new Set<string>();
  for (const row of rows) {
    const found: EventRelationIssue[] = [];
    if (!row.toEventId) found.push("missing-target");
    else if (row.toEventId === eventId) found.push("self-link");
    else if (!knownEventIds.has(row.toEventId)) found.push("unknown-target");
    else if (seen.has(row.toEventId)) found.push("duplicate-link");
    if (row.toEventId) seen.add(row.toEventId);
    if (!row.citationIds.length) found.push("missing-citation");
    if (found.length) issues.set(row.id, found);
  }
  return issues;
}

export const eventRelationIssueText: Record<EventRelationIssue, string> = {
  "missing-target": "اختر الحدث المشار إليه؛ الرابط بلا وجهة لا يُحفظ.",
  "unknown-target": "الحدث المشار إليه غير موجود في البيانات؛ اختر حدثًا قائمًا لتصحيح الرابط.",
  "self-link": "لا يرتبط الحدث بنفسه؛ اختر حدثًا آخر.",
  "duplicate-link": "يوجد رابط آخر إلى الحدث نفسه؛ احذف التكرار أو غيّر الوجهة.",
  "missing-citation": "أرفق استشهادًا يوثّق هذا الرابط قبل المراجعة.",
};

export const eventTimeIssueText: Record<EventTimeIssue, string> = {
  "zero-year": "أدخل سنة صحيحة غير صفرية.",
  "invalid-month": "أدخل شهرًا بين ١ و١٢.",
  "invalid-day": "أدخل يومًا بين ١ و٣١.",
  "reversed-range": "نهاية النطاق قبل بدايته؛ صحّح الترتيب أو الدقة قبل الحفظ.",
};
