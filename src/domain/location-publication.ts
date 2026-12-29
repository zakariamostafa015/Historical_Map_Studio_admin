import { isAppearanceStyleCollection, mapAppearanceSettingFields } from "./appearance";
import { canonicalJson, recordContent, type RecordDiff } from "./data-transfer";
import { displayRegionBoundary, type Region } from "./regions";
import type { DataIssue } from "./data-validation";
import { curationMediaIds, homeRecord, projectHome } from "./home-curation";
import { homeCurationCollection } from "./home-curation-schema";
import { isRouteContent } from "./routes";
import { bindingCollection, type StudioDataset, type StudioRecord } from "./studio-data";
import { citationFields, workbenchContent } from "./workbench";

function style(record: StudioRecord | null) {
  return record && "locationAppearance" in record ? record.locationAppearance : undefined;
}

const appearanceSettingFields = ["atlasDisplay", "locationAppearance", ...mapAppearanceSettingFields] as const;

export function mapFeaturePublication(changes: RecordDiff[], dataset: StudioDataset, previous?: StudioDataset) {
  const regions = changes.some(change => change.collection === "regions");
  const atlas = changes.some(({ collection, before, after }) => collection === "settings" &&
    canonicalJson(before && "atlasDisplay" in before ? before.atlasDisplay : undefined) !==
    canonicalJson(after && "atlasDisplay" in after ? after.atlasDisplay : undefined));
  const routeReview = (record: StudioRecord | null) => !!record && "reviewer" in record && isRouteContent(record.collection);
  const routes = changes.some(({ collection, before, after }) => isRouteContent(collection) || routeReview(before) || routeReview(after));
  const locations = changes.some(({ collection, before, after }) => collection === "locations" || collection === "location-names" ||
    (collection === "settings" && canonicalJson(style(before)) !== canonicalJson(style(after))));
  if (!regions && !locations && !routes && !atlas) return undefined;

  const citationIds = new Set<string>();
  const mediaIds = new Set<string>();
  const directSources = new Set<string>();
  for (const candidate of [previous, dataset]) {
    if (!candidate || candidate.schemaVersion < 7) continue;
    for (const { collection, id } of projectHome(candidate).closure) {
      if (collection === "citations") citationIds.add(id);
      if (collection === "sources") directSources.add(id);
    }
    for (const id of curationMediaIds(homeRecord(candidate))) mediaIds.add(id);
  }
  for (const { collection, after } of changes) {
    if (!after || !["locations", "location-names", "regions", "characters", "events", "event-participants",
      "event-locations", "person-locations", bindingCollection].includes(collection) && !isRouteContent(collection) &&
      !routeReview(after)) continue;
    for (const field of citationFields(after)) for (const id of field.ids) citationIds.add(id);
    if ("mediaIds" in after) for (const id of after.mediaIds ?? []) mediaIds.add(id);
    if ("sourceIds" in after) for (const id of after.sourceIds) directSources.add(id);
  }
  const mediaSourceIds = new Set<string>();
  for (const media of dataset.collections.media) {
    if (!mediaIds.has(media.id)) continue;
    mediaSourceIds.add(media.sourceId);
    for (const id of media.citationIds) citationIds.add(id);
  }
  const sourceIds = new Set(dataset.collections.citations.filter(citation => citationIds.has(citation.id)).map(citation => citation.sourceId));
  for (const id of mediaSourceIds) sourceIds.add(id);
  for (const id of directSources) sourceIds.add(id);
  const defaultMapId = dataset.collections.maps.find(map => map.mode === "historical")?.id;
  const blockers = changes.filter(({ collection, id, before, after }) => {
    if (collection === "locations" || collection === "location-names" || collection === "regions" ||
      isAppearanceStyleCollection(collection)) return false;
    if (collection === homeCurationCollection) return false;
    if (isRouteContent(collection) || (collection === "editorial-reviews" && (routeReview(before) || routeReview(after)))) return false;
    if (collection === "citations" || collection === "sources") {
      return !!before || !after || !(collection === "citations" ? citationIds : sourceIds).has(id);
    }
    if (collection === "media") return !mediaIds.has(id) ||
      (!after && !curationMediaIds(previous && homeRecord(previous)).has(id));
    if (workbenchContent(collection)) return false;
    if (collection === "settings" && after && "defaultMapId" in after) {
      const settings = canonicalJson(recordContent(after, appearanceSettingFields));
      if (before) return canonicalJson(recordContent(before, appearanceSettingFields)) !== settings;
      const starter = { id: "studio-settings", schemaVersion: 1,
        editorialStatus: "draft", defaultMapId, language: "ar", calendar: "hijri", timelineMode: "historical-progress" };
      return !appearanceSettingFields.some(field => after[field] !== undefined) || settings !== canonicalJson(starter);
    }
    return true;
  });
  return { blockers, locations, regions, routes, atlas };
}

export function regionEvidenceIssues(region: Region, previous?: Region): DataIssue[] {
  const issues: DataIssue[] = [];
  function report(path: DataIssue["path"], message: string) {
    issues.push({ collection: "regions", recordId: region.id, path, code: "missing_region_evidence", message });
  }
  const changed = (key: keyof Region) => canonicalJson(region[key]) !== canonicalJson(previous?.[key]);
  if (!region.citationIds.length && (!previous || (["name", "era", "validDuring", "labelAnchor", "notes", "citationIds"] as const).some(changed))) {
    report(["citationIds"], "Cite the region name, validity and any label placement.");
  }
  if (region.geometry && !displayRegionBoundary(region) &&
      (!previous || (["geometry", "validDuring", "boundaryEvidence", "illustrativeBoundary", "confidence"] as const).some(changed))) {
    report(["boundaryEvidence"], "A boundary requires dated validity and either boundary-specific evidence or explicit illustrative provenance.");
  }
  const priorNames = new Set(previous?.alternateNames.map(canonicalJson));
  region.alternateNames.forEach((name, index) => {
    if (!name.citationIds.length && !priorNames.has(canonicalJson(name))) {
      report(["alternateNames", index, "citationIds"], "Cite this alternate name.");
    }
  });
  return issues;
}
