import { canonicalJson, type RecordDiff } from "./data-transfer";
import type { StudioDataset, StudioRecord } from "./studio-data";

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

export const labelDefaults = {
  fontFamily: "IBM Plex Sans Arabic", fontWeight: 600, size: 16, color: "#15392f", opacity: 1,
  haloColor: "#fffdf6", haloWidth: 2, minZoom: 2, maxZoom: 17,
  priority: 10, language: "ar", alignment: "center", collision: "avoid",
} as const;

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

export function includesAppearanceChanges(changes: RecordDiff[]) {
  return changes.some(({ collection }) => collection === "map-styles" || collection === "label-styles" || collection === "settings");
}

export function outsideAppearanceChanges(changes: RecordDiff[], historicalMapId: string | undefined) {
  const editableSettings = ["defaultMapStyleId", "mapStyleIdsByMode", "defaultLabelStyleId"];
  const starterSettings = { defaultMapId: historicalMapId, language: "ar", calendar: "hijri", timelineMode: "historical-progress" };
  const without = (record: StudioRecord, keys: string[]) => Object.fromEntries(
    Object.entries(record).filter(([key]) => !["revision", "updatedAt", ...keys].includes(key)),
  );
  return changes.filter(({ collection, before, after }) => {
    if (collection === "map-styles" || collection === "label-styles") return false;
    if (collection === "maps" && before && after) {
      return canonicalJson(without(before, ["label"])) !== canonicalJson(without(after, ["label"]));
    }
    if (collection === "settings" && after) {
      if (before) return canonicalJson(without(before, editableSettings)) !== canonicalJson(without(after, editableSettings));
      return !("defaultMapId" in after && after.id === "studio-settings" && after.editorialStatus === "draft" &&
        Object.entries(starterSettings).every(([key, value]) => key in after && after[key as keyof typeof after] === value));
    }
    return true;
  });
}
