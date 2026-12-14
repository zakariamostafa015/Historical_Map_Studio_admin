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

function upsert<T extends StudioRecord>(rows: T[], record: T) {
  return rows.some(row => row.id === record.id) ? rows.map(row => row.id === record.id ? record : row) : [...rows, record];
}

export function projectWorkbenchDraft(dataset: StudioDataset, draft: WorkbenchDraft) {
  const next = structuredClone(dataset);
  const rows = next.collections;
  const id = draft.record.id;
  switch (draft.collection) {
    case "characters":
      rows.characters = upsert(rows.characters, draft.record);
      rows["person-locations"] = [...rows["person-locations"].filter(row => row.personId !== id),
        ...draft.associations.map(row => ({ ...row, personId: id }))];
      if (rows["relationship-claims"]) rows["relationship-claims"] = [
        ...rows["relationship-claims"].filter(row => row.fromPersonId !== id && row.toPersonId !== id), ...draft.familyClaims,
      ];
      break;
    case "events":
      rows.events = upsert(rows.events, draft.record);
      rows["event-participants"] = [...rows["event-participants"].filter(row => row.eventId !== id),
        ...draft.participants.map(row => ({ ...row, eventId: id }))];
      rows["event-locations"] = [...rows["event-locations"].filter(row => row.eventId !== id),
        ...draft.locations.map(row => ({ ...row, eventId: id }))];
      if (rows["event-relations"]) rows["event-relations"] = [...rows["event-relations"].filter(row => row.fromEventId !== id),
        ...draft.related.map(row => ({ ...row, fromEventId: id }))];
      break;
    case "sources": rows.sources = upsert(rows.sources, draft.record); break;
    case "citations": rows.citations = upsert(rows.citations, draft.record); break;
    case "media": rows.media = upsert(rows.media, draft.record); break;
  }
  return next;
}
