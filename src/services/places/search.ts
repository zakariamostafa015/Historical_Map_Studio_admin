import { z } from "zod";
import { localized, position, stableId, text, webUrl } from "../../domain/data-values";

export const placeCategories = {
  city: "مدينة", cave: "غار", mountain: "جبل", well: "بئر", battlefield: "موقع معركة",
  mosque: "مسجد", landmark: "معلم", other: "أخرى",
};

const candidateSchema = z.strictObject({
  id: stableId,
  name: localized,
  aliases: z.array(z.strictObject({ language: z.enum(["ar", "en"]), name: text })),
  category: stableId,
  position,
  uncertainty: text,
  source: z.strictObject({ id: stableId, name: text, license: text, url: webUrl }),
  recordUrl: webUrl,
  supportingUrl: webUrl.optional(),
});

export type PlaceCandidate = z.infer<typeof candidateSchema>;
export type PlaceQuery = { name: string; language?: "ar" | "en"; category?: string; limit?: number };
export interface PlaceSearchProvider {
  search(query: PlaceQuery, signal?: AbortSignal): Promise<PlaceCandidate[]>;
}

export function normalizePlaceName(value: string): string {
  return value.normalize("NFKD").toLowerCase().replace(/\p{M}|ـ/gu, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

export function createOfflinePlaceProvider(catalog: readonly PlaceCandidate[]): PlaceSearchProvider {
  const ids = new Set<string>();
  const index = catalog.map(value => {
    const candidate = candidateSchema.parse(value);
    if (ids.has(candidate.id)) throw new Error(`Duplicate place candidate ${candidate.id}`);
    ids.add(candidate.id);
    const names = [{ language: "ar", name: candidate.name.ar },
      ...(candidate.name.en ? [{ language: "en", name: candidate.name.en }] : []), ...candidate.aliases];
    return { candidate, names: names.map(({ language, name }) => ({ language, normalized: normalizePlaceName(name) })) };
  });

  return {
    async search(query, signal) {
      signal?.throwIfAborted();
      const term = normalizePlaceName(query.name);
      if (!term) return [];
      const limit = query.limit !== undefined && Number.isFinite(query.limit) ? Math.max(1, Math.min(50, Math.floor(query.limit))) : 25;
      const matches = index.flatMap(({ candidate, names }) => {
        if (query.category && candidate.category !== query.category) return [];
        let rank = 0;
        for (const { language, normalized } of names) {
          if (query.language && language !== query.language) continue;
          const score = normalized === term ? 3 : normalized.startsWith(term) ? 2 : normalized.includes(term) ? 1 : 0;
          rank = Math.max(rank, score);
        }
        return rank ? [{ candidate, rank }] : [];
      });
      return matches.sort((a, b) => b.rank - a.rank || a.candidate.id.localeCompare(b.candidate.id, "en"))
        .slice(0, limit).map(({ candidate }) => candidate);
    },
  };
}
