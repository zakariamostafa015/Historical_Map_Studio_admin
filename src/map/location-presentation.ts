import type { HistoricalLocation } from "../domain/location-appearance";
import { placeCategories } from "../services/places/search";

export const locationAccuracy = { precise: "دقيقة", approximate: "تقريبية", disputed: "مختلف عليها", unknown: "غير معروفة" };
export const locationConfidence = { documented: "موثّق", approximate: "تقريبي", disputed: "مختلف عليه", illustrative: "تصوّري", unknown: "غير معروف" };

export function categoryName(id: string) {
  return Object.hasOwn(placeCategories, id) ? placeCategories[id as keyof typeof placeCategories] : id;
}

export function locationName(location: HistoricalLocation, language: "ar" | "en") {
  return language === "en" ? location.name.en ?? location.name.ar : location.name.ar;
}
