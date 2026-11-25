import type { HistoricalDate } from "./data-values";
import { matchingHistoricalYear, type HistoricalYear } from "./historical-year";

type LocalizedName = { ar: string; en?: string };
type HistoricalName = {
  name: LocalizedName;
  validDuring: HistoricalDate;
  citationIds: readonly string[];
  preferredForDisplay?: boolean;
};

export type HistoricalNameMatch<T extends HistoricalName> = { alternate: T; timing: "source" | "estimated" };

export function resolveHistoricalName<T extends HistoricalName>(primary: LocalizedName, names: readonly T[], year?: HistoricalYear) {
  const matches: HistoricalNameMatch<T>[] = [];
  let hasUndatedName = false;
  if (year) for (const alternate of names) {
    if (!alternate.name.ar.trim()) continue;
    const timing = matchingHistoricalYear(alternate.validDuring, year);
    if (timing === "source" || timing === "estimated") matches.push({ alternate, timing });
    if (timing === "unknown") hasUndatedName = true;
  }

  const preferred = matches.filter(({ alternate }) => alternate.preferredForDisplay);
  const candidates = matches.length > 1 && preferred.length ? preferred : matches;
  const candidate = candidates.length === 1 ? candidates[0] : undefined;
  const certainty = candidate?.alternate.validDuring.certainty;
  const selected = candidate?.alternate.citationIds.length && certainty !== "disputed" && certainty !== "unknown" ? candidate : undefined;
  const fallback = selected ? undefined : candidates.length > 1 ? "conflict"
    : candidate || hasUndatedName ? "uncertain" : undefined;
  return { name: selected?.alternate.name ?? primary, selected, matches, fallback } as const;
}

export function approximateHistoricalName(match: HistoricalNameMatch<HistoricalName>) {
  return match.timing === "estimated" || match.alternate.validDuring.certainty === "approximate";
}
