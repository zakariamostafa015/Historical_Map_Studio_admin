import type { HistoricalDate } from "../domain/data-values";
import type { RecordDiff } from "../domain/data-transfer";
import type { CollectionName, StudioDataset, StudioRecord } from "../domain/studio-data";

export const adminSections = [
  { id: "basemaps", label: "خرائط الأساس", collections: ["maps"] },
  { id: "styles", label: "الأنماط", collections: ["map-styles", "label-styles"] },
  { id: "locations", label: "المواقع", collections: ["locations"] },
  { id: "regions", label: "الأقاليم", collections: ["regions"] },
  { id: "characters", label: "الشخصيات", collections: ["characters"] },
  { id: "events", label: "الأحداث", collections: ["events"] },
  { id: "routes", label: "المسارات", collections: ["routes"] },
  { id: "sources", label: "المصادر والوسائط", collections: ["sources", "citations", "media"] },
  { id: "reviews", label: "المراجعات", collections: ["editorial-reviews"] },
  { id: "maintenance", label: "اكتمال البيانات", collections: [] },
  { id: "preview", label: "المعاينة", collections: [] },
  { id: "curation", label: "مختارات الأطلس", collections: [] },
  { id: "exports", label: "التصدير", collections: [] },
] as const satisfies readonly { id: string; label: string; collections: readonly CollectionName[] }[];

export type AdminSection = (typeof adminSections)[number];
export type RecordEditorialStatus = StudioRecord<"characters">["editorialStatus"];
export type Entity = {
  key: string;
  collection: CollectionName;
  section: AdminSection;
  record: StudioRecord;
  name: { ar: string; en?: string };
  aliases?: string[];
  relationship?: { parentKey?: string; legId?: string; sharedId?: string; uses?: ReadonlyArray<{ parentKey: string; legId: string }> };
  date?: HistoricalDate;
  isDraft: boolean;
  status: RecordEditorialStatus;
};

export const editorialLabels = {
  draft: "مسودة تحريرية",
  "in-review": "قيد المراجعة",
  approved: "معتمد",
  published: "منشور",
  rejected: "مرفوض",
};

export const datePrecisions = {
  unknown: "غير معروف",
  year: "سنة",
  month: "شهر",
  day: "يوم",
  range: "نطاق زمني",
};

export type DatePrecision = keyof typeof datePrecisions;

export function entityKey(collection: CollectionName, id: string) {
  return `${collection}:${id}`;
}

function entityName(record: StudioRecord): Entity["name"] {
  if ("label" in record) return record.label;
  if ("title" in record) return record.title;
  if ("claim" in record) return record.claim;
  if ("name" in record) return typeof record.name === "string" ? { ar: record.name } : record.name;
  if ("reviewer" in record) return { ar: `${record.reviewer} · ${record.recordId}` };
  return { ar: record.id };
}

export function listEntities(dataset: StudioDataset, diff: RecordDiff[], statuses?: ReadonlyMap<string, RecordEditorialStatus>): Entity[] {
  const changed = new Set(diff.map(({ collection, id }) => entityKey(collection, id)));
  const aliases = new Map<string, string[]>();
  for (const { locationId, name } of dataset.collections["location-names"]) {
    const names = aliases.get(locationId) ?? [];
    names.push(name);
    aliases.set(locationId, names);
  }
  return adminSections.flatMap(section => section.collections.map(collection =>
    dataset.collections[collection].map(record => {
      const key = entityKey(collection, record.id);
      const status = collection === "editorial-reviews" ? record.editorialStatus : statuses?.get(key) ?? (changed.has(key) ? "draft" : "published");
      return {
        key, collection, section, record, name: entityName(record),
        aliases: collection === "locations" ? aliases.get(record.id) : "alternateNames" in record
          ? record.alternateNames.flatMap(({ name }) => name.en ? [name.ar, name.en] : [name.ar])
          : "aliases" in record ? [...record.aliases.flatMap(name => name.en ? [name.ar, name.en] : [name.ar]),
            ...(record.explorerId ? [record.explorerId] : [])] : undefined,
        date: "date" in record ? record.date : "validDuring" in record ? record.validDuring : undefined,
        isDraft: status !== "published", status,
      };
    }),
  )).flat();
}

export const workbenchLabels = {
  characters: ["إضافة شخصية", "تحرير الشخصية"], events: ["إضافة حدث", "تحرير الحدث"],
  sources: ["إضافة مصدر", "تحرير المصدر"], citations: ["إضافة استشهاد", "تحرير الاستشهاد"], media: ["إضافة وسائط", "تحرير الوسائط"],
} as const;

export function datePrecision(date: HistoricalDate): DatePrecision {
  return date.kind === "point" ? date.date.precision : date.kind;
}

export type PickerPreferences = { favorites: string[]; recentlyEdited: string[] };
const preferencesKey = "studio-admin-picker-v1";
const emptyPreferences: PickerPreferences = { favorites: [], recentlyEdited: [] };

export function readPickerPreferences(): PickerPreferences {
  if (typeof window === "undefined") return emptyPreferences;
  try {
    const saved = window.localStorage.getItem(preferencesKey);
    if (!saved) return emptyPreferences;
    const value = JSON.parse(saved) as Partial<PickerPreferences> | null;
    const validList = (entry: unknown): entry is string[] =>
      Array.isArray(entry) && entry.every(item => typeof item === "string");
    if (value && validList(value.favorites) && validList(value.recentlyEdited)) {
      return { favorites: Array.from(new Set(value.favorites)), recentlyEdited: value.recentlyEdited.slice(0, 12) };
    }
  } catch { /* Browser storage can be disabled. */ }
  return emptyPreferences;
}

export function savePickerPreferences(preferences: PickerPreferences) {
  try { window.localStorage.setItem(preferencesKey, JSON.stringify(preferences)); }
  catch { /* The picker still works for this visit. */ }
}
