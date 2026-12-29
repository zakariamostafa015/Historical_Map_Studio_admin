import { canonicalJson, type RecordDiff } from "./data-transfer";
import type { DataIssue } from "./data-validation";
import { genealogyEvidenceIssues } from "./genealogy";
import { homeRecord, projectHome, type CurationDependency } from "./home-curation";
import { homeCurationCollection } from "./home-curation-schema";
import { regionEvidenceIssues } from "./location-publication";
import { routePublicationIssues } from "./route-publication";
import { collectionRecords, type StudioDataset, type StudioRecord } from "./studio-data";
import { evidenceReplacementIssues, workbenchEvidenceIssues } from "./workbench";

export type ReviewTarget = Omit<RecordDiff, "before" | "after"> & { revision: number; kind: "upsert" | "delete" };
export type ReviewDecision = { target: ReviewTarget; status: "in-review" | "approved" | "rejected";
  reviewer: string; notes?: string; at: string; curationClosure?: CurationDependency[] };
export type ReviewItem = { target: ReviewTarget; before: StudioRecord | null; after: StudioRecord | null };

export function reviewKey({ collection, id, revision, kind }: ReviewTarget) {
  return `${collection}/${id}/${revision}/${kind}`;
}

export function reviewItems(changes: RecordDiff[], dataset: StudioDataset, routeIssues: DataIssue[]): ReviewItem[] {
  const items = changes.map(({ collection, id, before, after }): ReviewItem => ({ before, after,
    target: after ? { collection, id, revision: after.revision, kind: "upsert" } :
      { collection, id, revision: before!.revision, kind: "delete" } }));
  const current = new Set(items.map(({ target }) => reviewKey(target)));
  for (const { code, collection, recordId } of routeIssues) {
    if (code !== "missing_route_review" || !collection || !recordId) continue;
    const record = collectionRecords(dataset, collection).find(row => row.id === recordId);
    if (!record) continue;
    const target = { collection, id: recordId, revision: record.revision, kind: "upsert" } as const;
    const key = reviewKey(target);
    if (current.has(key)) continue;
    current.add(key);
    items.push({ target, before: record, after: record });
  }
  return items;
}

function locationIssues(changes: RecordDiff[]): DataIssue[] {
  return changes.flatMap(({ collection, id, before, after }) => {
    if (!after) return [];
    const issues: DataIssue[] = [];
    const changed = (...fields: string[]) => !before || fields.some(field =>
      canonicalJson((before as Record<string, unknown>)[field]) !== canonicalJson((after as Record<string, unknown>)[field]));
    function requireEvidence(value: unknown, path: DataIssue["path"], message: string) {
      if (!value) issues.push({ collection, recordId: id, path, code: "missing_location_evidence", message });
    }
    if (collection === "location-names" && "locationId" in after) {
      if (changed("locationId", "name", "language", "script", "validDuring", "citationIds")) {
        requireEvidence(after.citationIds.length, ["citationIds"], "Cite this historical place name.");
      }
    } else if (collection === "locations" && "coordinateProvenance" in after) {
      if (changed("name", "featureType", "validDuring", "notes", "confidence", "citationIds")) {
        requireEvidence(after.citationIds.length, ["citationIds"], "Cite the historical place claim.");
      }
      if ((after.geometry || after.uncertaintyArea || after.uncertaintyRadiusMeters) &&
          changed("geometry", "coordinateProvenance", "accuracy", "uncertaintyArea", "uncertaintyRadiusMeters", "confidence")) {
        requireEvidence(after.coordinateProvenance?.citationIds.length,
          ["coordinateProvenance", "citationIds"], "Cite the historical coordinate or uncertainty evidence.");
      }
      if (after.modernReference?.centroid && changed("modernReference")) {
        requireEvidence(after.modernReference.citationIds.length, ["modernReference", "citationIds"], "Cite the modern reference separately.");
      }
    }
    return issues;
  });
}

export function publicationEvidence(changes: RecordDiff[], published: StudioDataset, draft: StudioDataset) {
  const route = routePublicationIssues(changes, draft, new Set());
  const regions = changes.flatMap(({ collection, before, after }) => collection === "regions" && after && "alternateNames" in after
    ? regionEvidenceIssues(after, before && "alternateNames" in before ? before : undefined) : []);
  const home = homeRecord(draft);
  const curation = projectHome(draft);
  const items = reviewItems(changes, draft, route);
  if (home && !items.some(({ target }) => target.collection === homeCurationCollection) &&
      canonicalJson(projectHome(published).closure) !== canonicalJson(curation.closure)) {
    items.push({ target: { collection: homeCurationCollection, id: home.id, revision: home.revision, kind: "upsert" },
      before: homeRecord(published) ?? null, after: home });
  }
  return {
    workbench: [...workbenchEvidenceIssues(changes), ...evidenceReplacementIssues(changes, published), ...genealogyEvidenceIssues(changes, draft)],
    locations: locationIssues(changes), regions,
    routes: route.filter(issue => issue.code !== "missing_route_review"),
    curation: curation.issues,
    curationClosure: curation.closure,
    items,
  };
}
