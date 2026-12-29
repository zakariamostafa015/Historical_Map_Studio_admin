import { validateDataset } from "../../domain/data-validation";
import { homeMediaRights, legacyMedia, publicMediaUrl } from "../../domain/home-curation";
import { homeCurationCollection, type HomeVisual } from "../../domain/home-curation-schema";
import { bindingCollection, type StudioDataset } from "../../domain/studio-data";
import { StudioDataError } from "./data-error";

export function publicDataset(input: StudioDataset, capability: number): StudioDataset {
  if (input.schemaVersion !== 7) return input;
  const dataset = structuredClone(input);
  const rows = dataset.collections;
  rows.media = rows.media.filter(asset => asset.allowPublicLink === true && publicMediaUrl(asset.url) &&
    asset.editorialStatus !== "rejected" && (capability === 7 || asset.schemaVersion === 1 || homeMediaRights(input, asset.id)));
  const publicUrls = new Set(rows.media.map(asset => asset.url));
  const withheldUrls = new Set(input.collections.media.map(asset => asset.url).filter(url => !publicUrls.has(url)));
  for (const record of [...rows.sources, ...rows.citations]) {
    if (record.url && withheldUrls.has(record.url)) delete record.url;
  }

  if (capability === 6) {
    dataset.schemaVersion = 6;
    delete rows[homeCurationCollection];
    rows.media = rows.media.map(legacyMedia);
  } else {
    const publicIds = new Set(rows.media.map(asset => asset.id));
    for (const owner of [...rows.characters, ...rows.events, ...rows.locations]) {
      if (owner.mediaIds) owner.mediaIds = owner.mediaIds.filter(id => publicIds.has(id));
    }
    const permitted = (ref: { collection: string; id: string }) => ref.collection !== "media" || publicIds.has(ref.id);
    rows[bindingCollection] = rows[bindingCollection]?.filter(row => permitted(row.primary)).map(row => ({
      ...row, dependents: row.dependents.filter(permitted),
    }));
    rows["editorial-reviews"] = rows["editorial-reviews"].filter(row => permitted({ collection: row.collection, id: row.recordId }));
    function redact(placement: { visual?: HomeVisual }) {
      const visual = placement.visual;
      if (visual?.kind === "media" && !publicIds.has(visual.mediaId)) placement.visual = { kind: "icon", key: visual.fallbackIcon };
    }
    for (const home of rows[homeCurationCollection] ?? []) {
      for (const item of home.items) {
        redact(item);
        if (item.kind === "path") item.steps.forEach(redact);
      }
    }
  }
  const checked = validateDataset(dataset);
  if (!checked.ok) throw new StudioDataError(409, "unsupported_snapshot_version", "This publication is unavailable to this reader version.");
  if (withheldUrls.size) {
    const payload = JSON.stringify(checked.data);
    for (const url of withheldUrls) {
      if (payload.includes(JSON.stringify(url).slice(1, -1))) {
        throw new StudioDataError(409, "unsupported_snapshot_version", "Remove the restricted media link from public fields before release.");
      }
    }
  }
  return checked.data;
}
