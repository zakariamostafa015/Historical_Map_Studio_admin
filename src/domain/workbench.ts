import { canonicalJson, recordContent, type RecordDiff } from "./data-transfer";
import { biographyLines, profileCitationFields } from "./biography";
import type { DataIssue } from "./data-validation";
import { bindingCollection, collectionNames, collectionRecords, eventRelationCollection, relationshipCollection,
  type CollectionName, type StudioDataset, type StudioRecord } from "./studio-data";

export const workbenchCollections = ["characters", "events", "sources", "citations", "media"] as const;
export type WorkbenchCollection = typeof workbenchCollections[number];
export type EvidenceCollection = "sources" | "citations";
export type EvidenceUse = { collection: CollectionName; id: string; name: string; path: DataIssue["path"] };
export type CitationField = { path: DataIssue["path"]; ids: string[] };

export function workbenchCollection(value: CollectionName): value is WorkbenchCollection {
  return workbenchCollections.some(collection => collection === value);
}

export function workbenchContent(collection: CollectionName) {
  return workbenchCollection(collection) || collection === "event-participants" ||
    collection === "event-locations" || collection === "person-locations" || collection === eventRelationCollection ||
    collection === bindingCollection || collection === relationshipCollection;
}

export function workbenchRecordName(record: StudioRecord): string {
  if ("title" in record) return record.title.ar;
  if ("claim" in record) return record.claim.ar;
  if ("name" in record) return typeof record.name === "string" ? record.name : record.name.ar;
  if ("label" in record) return record.label.ar;
  return record.id;
}

export function citationFields(record: StudioRecord): CitationField[] {
  const result: CitationField[] = [];
  const add = (ids: string[] | undefined, ...path: DataIssue["path"]) => {
    if (ids) result.push({ path, ids });
  };
  if ("citationIds" in record) add(record.citationIds, "citationIds");
  if ("homeUse" in record) add(record.homeUse.citationIds, "homeUse", "citationIds");
  if ("items" in record) record.items.forEach((item, index) => {
    add(item.citationIds, "items", index, "citationIds");
    if (item.kind === "path") item.steps.forEach((step, stepIndex) =>
      add(step.citationIds, "items", index, "steps", stepIndex, "citationIds"));
  });
  if ("interpretation" in record) add(record.participationCitationIds, "participationCitationIds");
  if ("modernReference" in record) {
    add(record.modernReference?.citationIds, "modernReference", "citationIds");
    add(record.coordinateProvenance?.citationIds, "coordinateProvenance", "citationIds");
  }
  if ("alternateNames" in record) {
    add(record.boundaryEvidence?.citationIds, "boundaryEvidence", "citationIds");
    add(record.illustrativeBoundary?.contextCitationIds, "illustrativeBoundary", "contextCitationIds");
    record.alternateNames.forEach((name, index) => add(name.citationIds, "alternateNames", index, "citationIds"));
  }
  if ("aliases" in record) {
    add(record.biographyCitationIds, "biographyCitationIds");
    result.push(...profileCitationFields(record.profile));
  }
  if ("summary" in record) {
    add(record.summaryCitationIds, "summaryCitationIds");
    add(record.detailCitationIds, "detailCitationIds");
    record.narrative?.forEach(({ citationIds }, index) => add(citationIds, "narrative", index, "citationIds"));
  }
  return result;
}

export function evidenceUses(dataset: StudioDataset, target: EvidenceCollection, ids: ReadonlySet<string>) {
  const uses = new Map<string, EvidenceUse[]>();
  for (const collection of collectionNames) {
    for (const record of collectionRecords(dataset, collection)) {
      const fields = target === "citations" ? citationFields(record) : [
        ...("sourceId" in record ? [{ path: ["sourceId"], ids: [record.sourceId] }] : []),
        ...("sourceIds" in record ? [{ path: ["sourceIds"], ids: record.sourceIds }] : []),
      ];
      for (const field of fields) {
        for (const id of field.ids) {
          if (!ids.has(id)) continue;
          const use: EvidenceUse = { collection, id: record.id, name: workbenchRecordName(record), path: field.path };
          const list = uses.get(id);
          if (list) list.push(use);
          else uses.set(id, [use]);
        }
      }
    }
  }
  return uses;
}

export function evidenceUsageKey({ collection, id, path }: EvidenceUse) {
  return [collection, id, ...path].join("/");
}

export function relinkCitation(dataset: StudioDataset, prior: string, replacement: string, selected: EvidenceUse[]) {
  for (const use of selected) {
    const record = collectionRecords(dataset, use.collection).find(record => record.id === use.id);
    const field = record && citationFields(record).find(field => field.path.join("/") === use.path.join("/"));
    const index = field?.ids.indexOf(prior) ?? -1;
    if (field && index !== -1) {
      if (field.ids.includes(replacement)) field.ids.splice(index, 1);
      else field.ids[index] = replacement;
    }
  }
}

export function evidenceReplacementIssues(changes: RecordDiff[], before: StudioDataset): DataIssue[] {
  return (["citations", "sources"] as const).flatMap(collection => {
    const auditFields = collection === "sources" ? ["editorialStatus", "lastCheckedAt"] : ["editorialStatus"];
    const edited = new Set(changes.filter(change => change.collection === collection && change.before && change.after &&
      canonicalJson(recordContent(change.before, auditFields)) !== canonicalJson(recordContent(change.after, auditFields)))
      .map(change => change.id));
    if (!edited.size) return [];
    return [...evidenceUses(before, collection, edited).keys()].map(recordId => ({
      collection, recordId, path: [], code: "linked_evidence_replacement",
      message: "Create a replacement and explicitly relink the claims that should use it.",
    }));
  });
}

export function workbenchEvidenceIssues(changes: RecordDiff[]): DataIssue[] {
  const issues: DataIssue[] = [];
  for (const { collection, id, before, after } of changes) {
    if (!after) continue;
    const changed = (...keys: string[]) => !before || keys.some(key =>
      canonicalJson((before as Record<string, unknown>)[key]) !== canonicalJson((after as Record<string, unknown>)[key]));
    function requireEvidence(ids: string[] | undefined, path: DataIssue["path"], needed: boolean) {
      if (needed && !ids?.length) issues.push({ collection, recordId: id, path, code: "missing_workbench_evidence",
        message: "Add a claim-specific citation before publishing this content." });
    }
    if (collection === "characters" && "aliases" in after) {
      requireEvidence(after.citationIds, ["citationIds"], changed("name", "aliases", "explorerId", "citationIds"));
      requireEvidence(after.biographyCitationIds, ["biographyCitationIds"], !!(after.biography || after.biographyUrl) &&
        changed("biography", "biographyUrl", "biographyCitationIds"));
      const prior = before && "aliases" in before ? before.profile : undefined;
      for (const field of ["birth", "death"] as const) {
        const assertion = after.profile?.[field];
        if (assertion) requireEvidence(assertion.citationIds, ["profile", field, "citationIds"],
          assertion.date.kind !== "unknown" && canonicalJson(assertion) !== canonicalJson(prior?.[field]));
      }
      for (const language of ["ar", "en"] as const) {
        const previous = new Map(prior?.biography?.[language]?.map(block => [block.id, block]));
        after.profile?.biography?.[language]?.forEach((block, index) => {
          if (block.kind === "heading" || canonicalJson(block) === canonicalJson(previous.get(block.id))) return;
          for (const { content, path } of biographyLines(block)) {
            requireEvidence(content.flatMap(run => run.kind === "citation" ? run.citationIds : []),
              ["profile", "biography", language, index, ...path], true);
          }
        });
      }
    } else if (collection === "events" && "summary" in after) {
      requireEvidence(after.citationIds, ["citationIds"], changed("title", "category", "date", "confidence", "regionIds", "citationIds"));
      requireEvidence(after.summaryCitationIds, ["summaryCitationIds"], changed("summary", "summaryCitationIds"));
      requireEvidence(after.detailCitationIds, ["detailCitationIds"], !!after.detail && changed("detail", "detailCitationIds"));
      const previous = before && "summary" in before ? new Map(before.narrative?.map(section => [section.id, section])) : undefined;
      after.narrative?.forEach((section, index) => {
        requireEvidence(section.citationIds, ["narrative", index, "citationIds"],
          canonicalJson(section) !== canonicalJson(previous?.get(section.id)));
      });
    } else if (collection === eventRelationCollection && "fromEventId" in after) {
      requireEvidence(after.citationIds, ["citationIds"], true);
    } else if ((collection === "event-participants" || collection === "event-locations" || collection === "person-locations") &&
      "role" in after) {
      requireEvidence(after.citationIds, ["citationIds"], changed("eventId", "personId", "locationId", "role", "date", "confidence", "citationIds"));
    }
  }
  return issues;
}
