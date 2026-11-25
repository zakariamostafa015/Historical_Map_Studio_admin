import { canonicalJson, recordContent, type RecordDiff } from "./data-transfer";
import type { CollectionName, StudioDataset, StudioRecord } from "./studio-data";

export type MapStyle = StudioRecord<"map-styles">;
export type LabelStyle = StudioRecord<"label-styles">;
export type BasemapMode = StudioRecord<"maps">["mode"];
export type RasterAppearance = Pick<MapStyle, "raster" | "overlayTint">;

export const neutralRaster: MapStyle["raster"] = {
  brightnessMin: 0, brightnessMax: 1, contrast: 0, saturation: 0, hueRotate: 0, opacity: 1,
};

export const rasterPresets = {
  neutral: { name: { ar: "محايد", en: "Neutral" }, raster: neutralRaster },
  muted: { name: { ar: "هادئ", en: "Muted" }, raster: {
    ...neutralRaster, brightnessMin: 0.08, brightnessMax: 0.94, contrast: -0.12, saturation: -0.3,
  } },
  contrast: { name: { ar: "تباين عالٍ", en: "High contrast" }, raster: {
    ...neutralRaster, contrast: 0.25, saturation: 0.1,
  } },
};

export { labelDefaults } from "./label-defaults";

export type LabelAppearance = Omit<LabelStyle, "id" | "schemaVersion" | "createdAt" | "updatedAt"
  | "revision" | "author" | "editorialStatus" | "name">;

export function defaultMapStyle(dataset: StudioDataset, mode: BasemapMode) {
  const { maps, settings: [settings], "map-styles": styles } = dataset.collections;
  const map = maps.find(map => map.mode === mode);
  if (!map || !settings) return undefined;
  const id = settings.mapStyleIdsByMode?.[mode] ?? settings.defaultMapStyleId;
  return styles.find(style => style.id === id && style.mapId === map.id);
}

export function defaultLabelStyle(dataset: StudioDataset) {
  return dataset.collections["label-styles"].find(style => style.id === dataset.collections.settings[0]?.defaultLabelStyleId);
}

export function rasterByMode(dataset: StudioDataset) {
  return {
    historical: defaultMapStyle(dataset, "historical"),
    reference: defaultMapStyle(dataset, "reference"),
  };
}

export const mapAppearanceSettingFields = ["defaultMapStyleId", "mapStyleIdsByMode", "defaultLabelStyleId"] as const;

export function isAppearanceStyleCollection(collection: CollectionName) {
  return collection === "map-styles" || collection === "label-styles";
}

export function includesAppearanceChanges(changes: RecordDiff[]) {
  return changes.some(({ collection }) => isAppearanceStyleCollection(collection) || collection === "settings");
}

export function outsideAppearanceChanges(changes: RecordDiff[], historicalMapId: string | undefined) {
  const starterSettings = { defaultMapId: historicalMapId, language: "ar", calendar: "hijri", timelineMode: "historical-progress" };
  return changes.filter(({ collection, before, after }) => {
    if (isAppearanceStyleCollection(collection)) return false;
    if (collection === "maps" && before && after) {
      return canonicalJson(recordContent(before, ["label"])) !== canonicalJson(recordContent(after, ["label"]));
    }
    if (collection === "settings" && after) {
      if (before) return canonicalJson(recordContent(before, mapAppearanceSettingFields)) !== canonicalJson(recordContent(after, mapAppearanceSettingFields));
      return !("defaultMapId" in after && after.id === "studio-settings" && after.editorialStatus === "draft" &&
        Object.entries(starterSettings).every(([key, value]) => key in after && after[key as keyof typeof after] === value));
    }
    return true;
  });
}
