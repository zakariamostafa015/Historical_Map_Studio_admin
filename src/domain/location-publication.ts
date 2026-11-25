import { isAppearanceStyleCollection, mapAppearanceSettingFields } from "./appearance";
import { canonicalJson, recordContent, type RecordDiff } from "./data-transfer";
import { supportedRegionBoundary, type Region } from "./regions";
import type { DataIssue } from "./data-validation";
import type { StudioDataset, StudioRecord } from "./studio-data";

function style(record: StudioRecord | null) {
  return record && "locationAppearance" in record ? record.locationAppearance : undefined;
}

const appearanceSettingFields = ["locationAppearance", ...mapAppearanceSettingFields] as const;

export function mapFeaturePublication(changes: RecordDiff[], dataset: StudioDataset) {
  const regions = changes.some(change => change.collection === "regions");
  const locations = changes.some(({ collection, before, after }) => collection === "locations" || collection === "location-names" ||
    (collection === "settings" && canonicalJson(style(before)) !== canonicalJson(style(after))));
  if (!regions && !locations) return undefined;

  const citationIds = new Set<string>();
  for (const { collection, after } of changes) {
    if (collection === "locations" && after && "featureType" in after) {
      for (const id of [...after.citationIds, ...(after.coordinateProvenance?.citationIds ?? []),
        ...(after.modernReference?.citationIds ?? [])]) citationIds.add(id);
    }
    if (collection === "location-names" && after && "locationId" in after && "citationIds" in after) {
      for (const id of after.citationIds) citationIds.add(id);
    }
    if (collection === "regions" && after && "alternateNames" in after) {
      for (const id of [...after.citationIds, ...(after.boundaryEvidence?.citationIds ?? []),
        ...after.alternateNames.flatMap(name => name.citationIds)]) citationIds.add(id);
    }
  }
  const sourceIds = new Set(dataset.collections.citations.filter(citation => citationIds.has(citation.id)).map(citation => citation.sourceId));
  const defaultMapId = dataset.collections.maps.find(map => map.mode === "historical")?.id;
  const blockers = changes.filter(({ collection, id, before, after }) => {
    if (collection === "locations" || collection === "location-names" || collection === "regions" ||
      isAppearanceStyleCollection(collection)) return false;
    if (collection === "citations" || collection === "sources") {
      return !!before || !after || !(collection === "citations" ? citationIds : sourceIds).has(id);
    }
    if (collection === "settings" && after && "defaultMapId" in after) {
      const settings = canonicalJson(recordContent(after, appearanceSettingFields));
      if (before) return canonicalJson(recordContent(before, appearanceSettingFields)) !== settings;
      const starter = { id: "studio-settings", schemaVersion: 1,
        editorialStatus: "draft", defaultMapId, language: "ar", calendar: "hijri", timelineMode: "historical-progress" };
      return !appearanceSettingFields.some(field => after[field] !== undefined) || settings !== canonicalJson(starter);
    }
    return true;
  });
  return { blockers, locations, regions };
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
  if (region.geometry && !supportedRegionBoundary(region) &&
      (!previous || (["geometry", "validDuring", "boundaryEvidence", "confidence"] as const).some(changed))) {
    report(["boundaryEvidence"], "A boundary requires dated validity, boundary-specific evidence and documented, approximate or disputed confidence.");
  }
  const priorNames = new Set(previous?.alternateNames.map(canonicalJson));
  region.alternateNames.forEach((name, index) => {
    if (!name.citationIds.length && !priorNames.has(canonicalJson(name))) {
      report(["alternateNames", index, "citationIds"], "Cite this alternate name.");
    }
  });
  return issues;
}
