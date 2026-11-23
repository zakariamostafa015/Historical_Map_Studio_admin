import type { StudioDataset } from "../../domain/studio-data";
import type { BasemapLabels } from "../../map/map-config";

export function mapLabels(maps: StudioDataset["collections"]["maps"]): BasemapLabels {
  return Object.fromEntries(maps.map(record => [record.mode, record.label]));
}
