import type { HistoricalDate } from "./data-values";
import { historicalDateYears } from "./historical-year";

// Shared transition years are inclusive. The filter does not narrow source dates.
export const discoveryPeriods = [
  { id: "meccan", label: "العهد المكي", first: 610, last: 622 },
  { id: "medinan", label: "العهد المدني", first: 622, last: 632 },
  { id: "abu-bakr", label: "خلافة أبي بكر", first: 632, last: 634 },
  { id: "umar", label: "خلافة عمر", first: 634, last: 644 },
  { id: "uthman", label: "خلافة عثمان", first: 644, last: 656 },
  { id: "ali", label: "خلافة علي", first: 656, last: 661 },
] as const;

export type DiscoveryPeriod = typeof discoveryPeriods[number]["id"];
export type PeriodWindow = typeof discoveryPeriods[number];

export function dateInPeriod(date: HistoricalDate | undefined, period: PeriodWindow) {
  if (!date || date.certainty === "unknown") return false;
  const years = historicalDateYears(date, "gregorian");
  return !!years && years.first <= period.last && years.last >= period.first;
}
