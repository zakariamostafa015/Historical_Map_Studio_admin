import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { personClaims } from "../domain/genealogy";
import { workbenchRecordName, type WorkbenchCollection } from "../domain/workbench";
import type { CharacterDraft, EventDraft } from "./history-fields";
import { newRecordMetadata, unknownDate } from "./location-draft";

export type CatalogDraft = { collection: "sources"; record: StudioRecord<"sources"> }
  | { collection: "citations"; record: StudioRecord<"citations"> }
  | { collection: "media"; record: StudioRecord<"media"> };
export type WorkbenchDraft = CharacterDraft | EventDraft | CatalogDraft;
export type WorkbenchTarget = { collection: WorkbenchCollection; id?: string };

export function newMetadata(collection: WorkbenchCollection) {
  const prefix = { characters: "character", events: "event", sources: "source", citations: "citation", media: "media" };
  return newRecordMetadata(prefix[collection] + "-" + crypto.randomUUID());
}

function createDraft({ collection, id }: WorkbenchTarget, dataset: StudioDataset): WorkbenchDraft {
  const rows = dataset.collections;
  switch (collection) {
    case "characters": return { collection, record: rows.characters.find(row => row.id === id) ??
      { ...newMetadata(collection), name: { ar: "" }, color: "#38665d", aliases: [], citationIds: [] },
    associations: rows["person-locations"].filter(row => row.personId === id), familyClaims: id ? personClaims(dataset, id) : [] };
    case "events": return { collection, record: rows.events.find(row => row.id === id) ??
      { ...newMetadata(collection), title: { ar: "" }, summary: { ar: "" }, category: "other", confidence: "unknown",
        date: unknownDate, citationIds: [] }, participants: rows["event-participants"].filter(row => row.eventId === id),
    locations: rows["event-locations"].filter(row => row.eventId === id),
    related: (rows["event-relations"] ?? []).filter(row => row.fromEventId === id) };
    case "sources": return { collection, record: rows.sources.find(row => row.id === id) ??
      { ...newMetadata(collection), kind: "book", title: { ar: "" }, authors: [], rights: "" } };
    case "citations": return { collection, record: rows.citations.find(row => row.id === id) ??
      { ...newMetadata(collection), sourceId: "", claim: { ar: "" }, locator: { kind: "page", value: "" } } };
    case "media": return { collection, record: rows.media.find(row => row.id === id) ??
      { ...newMetadata(collection), kind: "document", title: { ar: "" }, url: "", sourceId: "",
        rights: "", attribution: "", restrictions: "", citationIds: [] } };
  }
}

export type WorkbenchEditState = {
  target: WorkbenchTarget;
  draft: WorkbenchDraft;
  title: string;
  replacement: boolean;
  relinks: string[];
  dirty: boolean;
  error: string;
};

export function createWorkbenchEdit(target: WorkbenchTarget, dataset: StudioDataset): WorkbenchEditState {
  const draft = createDraft(target, dataset);
  return { target, draft, title: workbenchRecordName(draft.record), replacement: false, relinks: [], dirty: false, error: "" };
}
