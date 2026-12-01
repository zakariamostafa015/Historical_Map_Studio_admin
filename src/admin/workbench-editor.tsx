import { useMemo, useState } from "react";
import { safeWebLink } from "../domain/narrative";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { evidenceUses, evidenceUsageKey, relinkCitation, workbenchRecordName, type WorkbenchCollection } from "../domain/workbench";
import { CitationFields, MediaFields, SourceFields } from "./catalog-fields";
import { CharacterFields, EventFields, type CharacterDraft, type EventDraft } from "./history-fields";
import { newRecordMetadata, unknownDate } from "./location-draft";
import type { AdminDraft } from "./use-admin-draft";
import { TextField } from "./workbench-fields";
import { workbenchLabels } from "./admin-entities";
import { EditorSection } from "./editor-section";

type CatalogDraft = { collection: "sources"; record: StudioRecord<"sources"> }
  | { collection: "citations"; record: StudioRecord<"citations"> }
  | { collection: "media"; record: StudioRecord<"media"> };
type WorkbenchDraft = CharacterDraft | EventDraft | CatalogDraft;
export type WorkbenchTarget = { collection: WorkbenchCollection; id?: string };

function newMetadata(collection: WorkbenchCollection) {
  const prefix = { characters: "character", events: "event", sources: "source", citations: "citation", media: "media" };
  return newRecordMetadata(prefix[collection] + "-" + crypto.randomUUID());
}

function createDraft({ collection, id }: WorkbenchTarget, { collections: rows }: StudioDataset): WorkbenchDraft {
  switch (collection) {
    case "characters": return { collection, record: rows.characters.find(row => row.id === id) ??
      { ...newMetadata(collection), name: { ar: "" }, color: "#38665d", aliases: [], citationIds: [] },
    associations: rows["person-locations"].filter(row => row.personId === id) };
    case "events": return { collection, record: rows.events.find(row => row.id === id) ??
      { ...newMetadata(collection), title: { ar: "" }, summary: { ar: "" }, category: "other", confidence: "unknown",
        date: unknownDate, citationIds: [] }, participants: rows["event-participants"].filter(row => row.eventId === id),
    locations: rows["event-locations"].filter(row => row.eventId === id) };
    case "sources": return { collection, record: rows.sources.find(row => row.id === id) ??
      { ...newMetadata(collection), kind: "book", title: { ar: "" }, authors: [], rights: "" } };
    case "citations": return { collection, record: rows.citations.find(row => row.id === id) ??
      { ...newMetadata(collection), sourceId: "", claim: { ar: "" }, locator: { kind: "page", value: "" } } };
    case "media": return { collection, record: rows.media.find(row => row.id === id) ??
      { ...newMetadata(collection), kind: "document", title: { ar: "" }, url: "", sourceId: "",
        rights: "", attribution: "", restrictions: "", citationIds: [] } };
  }
}

function upsert<T extends StudioRecord>(rows: T[], record: T) {
  return rows.some(row => row.id === record.id) ? rows.map(row => row.id === record.id ? record : row) : [...rows, record];
}

function updateDraft(dataset: StudioDataset, draft: WorkbenchDraft) {
  const next = structuredClone(dataset);
  const rows = next.collections;
  const id = draft.record.id;
  switch (draft.collection) {
    case "characters":
      rows.characters = upsert(rows.characters, draft.record);
      rows["person-locations"] = [...rows["person-locations"].filter(row => row.personId !== id),
        ...draft.associations.map(row => ({ ...row, personId: id }))];
      break;
    case "events":
      rows.events = upsert(rows.events, draft.record);
      rows["event-participants"] = [...rows["event-participants"].filter(row => row.eventId !== id),
        ...draft.participants.map(row => ({ ...row, eventId: id }))];
      rows["event-locations"] = [...rows["event-locations"].filter(row => row.eventId !== id),
        ...draft.locations.map(row => ({ ...row, eventId: id }))];
      break;
    case "sources": rows.sources = upsert(rows.sources, draft.record); break;
    case "citations": rows.citations = upsert(rows.citations, draft.record); break;
    case "media": rows.media = upsert(rows.media, draft.record); break;
  }
  return next;
}

function dependencies({ collections: rows }: StudioDataset, target: WorkbenchTarget) {
  const { collection, id } = target;
  if (!id) return [];
  const reviews = rows["editorial-reviews"].filter(row => row.collection === collection && row.recordId === id);
  if (collection === "characters") return [
    ...rows["event-participants"].filter(row => row.personId === id),
    ...rows["person-locations"].filter(row => row.personId === id),
    ...rows.routes.filter(row => row.personId === id), ...reviews,
  ].map(row => row.id);
  if (collection === "events") {
    const participants = new Set(rows["event-participants"].filter(row => row.eventId === id).map(row => row.id));
    const locations = new Set(rows["event-locations"].filter(row => row.eventId === id).map(row => row.id));
    const relationshipReviews = rows["editorial-reviews"].filter(row =>
      row.collection === "event-participants" && participants.has(row.recordId) ||
      row.collection === "event-locations" && locations.has(row.recordId));
    return [...rows["route-event-links"].filter(row => row.eventId === id), ...reviews, ...relationshipReviews].map(row => row.id);
  }
  if (collection === "media") return [...rows.characters, ...rows.events, ...rows.locations]
    .filter(row => row.mediaIds?.includes(id)).map(row => row.id).concat(reviews.map(row => row.id));
  return reviews.map(row => row.id);
}

function removeRecord(dataset: StudioDataset, collection: WorkbenchCollection, id: string) {
  const next = structuredClone(dataset);
  const rows = next.collections;
  const list: StudioRecord[] = rows[collection];
  const index = list.findIndex(row => row.id === id);
  if (index !== -1) list.splice(index, 1);
  if (collection === "events") {
    rows["event-participants"] = rows["event-participants"].filter(row => row.eventId !== id);
    rows["event-locations"] = rows["event-locations"].filter(row => row.eventId !== id);
  }
  return next;
}

export function WorkbenchEditor({ target, dataset, published, state, onDirty, onReview, favorite, onFavorite }: {
  target: WorkbenchTarget; dataset: StudioDataset; published?: StudioDataset; state: AdminDraft;
  onDirty: (dirty: boolean) => void; onReview: (id: string | null) => void;
  favorite: boolean; onFavorite?: () => void;
}) {
  const [draft, setDraft] = useState(() => createDraft(target, dataset));
  const [replacement, setReplacement] = useState(false);
  const [relinks, setRelinks] = useState<string[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const { collection, id } = target;
  const evidence = collection === "sources" || collection === "citations" ? collection : undefined;
  const useReview = useMemo(() => {
    if (!evidence || !id) return { uses: [], referenced: false };
    const ids = new Set([id]);
    const uses = evidenceUses(dataset, evidence, ids).get(id) ?? [];
    const referenced = uses.length > 0 || !!published && evidenceUses(published, evidence, ids).has(id);
    return { uses, referenced };
  }, [dataset, evidence, id, published]);
  const copyRequired = useReview.referenced && !replacement;
  const blockers = deleting || copyRequired ? dependencies(dataset, target) : [];
  const removedLinks = deleting && collection === "events" ? [
    ...dataset.collections["event-participants"], ...dataset.collections["event-locations"],
  ].filter(row => row.eventId === id) : [];
  function update(next: WorkbenchDraft) {
    setDraft(next);
    setError("");
    onDirty(true);
  }
  function startReplacement() {
    setReplacement(true);
    if (draft.collection === "sources" || draft.collection === "citations") {
      update({ ...draft, record: { ...draft.record, ...newMetadata(draft.collection) } } as CatalogDraft);
    }
  }
  function stage() {
    const record = draft.record;
    if ((!id || replacement) && dataset.collections[collection].some(row => row.id === record.id)) {
      setError("هذا المعرّف مستخدم. اختر معرّفًا مختلفًا.");
      return;
    }
    const url = "url" in record ? record.url : "biographyUrl" in record ? record.biographyUrl : undefined;
    if (url && !safeWebLink(url) || "locator" in record && record.locator.kind === "url" && !safeWebLink(record.locator.value)) {
      setError("استخدم رابط HTTP أو HTTPS صالحًا.");
      return;
    }
    const next = updateDraft(dataset, draft);
    if (replacement && id && collection === "citations") {
      relinkCitation(next, id, record.id, useReview.uses.filter(use => relinks.includes(evidenceUsageKey(use))));
    }
    if (state.stageWorkbench(next)) onReview(record.id);
  }
  return <form className="admin-stack" data-studio-record={draft.record.id} onSubmit={event => { event.preventDefault(); stage(); }}>
    <div className="admin-record-heading">
      <h3>{replacement ? "إنشاء بديل للدليل" : workbenchLabels[collection][id ? 1 : 0]}</h3>
      {onFavorite && <button type="button" className="admin-button" aria-pressed={favorite} onClick={onFavorite}>المفضلة</button>}
    </div>
    {copyRequired && <div className="admin-notice">
      <p>هذا الدليل مرتبط بسجلات. أنشئ بديلًا للحفاظ على الاستشهادات الحالية ثم اختر الروابط التي تحتاج إلى التصحيح.</p>
      {!!useReview.uses.length && <ul>{useReview.uses.map(use => <li key={evidenceUsageKey(use)}>
        <bdi>{use.name}</bdi> · <bdi dir="ltr">{evidenceUsageKey(use)}</bdi>
      </li>)}</ul>}
      <button type="button" className="admin-button" onClick={startReplacement}>إنشاء بديل</button>
    </div>}
    {copyRequired && collection === "sources" && id && <div className="admin-stack">
      <p className="admin-note">يمكن تسجيل تاريخ فحص المصدر مع الاحتفاظ ببياناته واستشهاداته.</p>
      <button type="button" className="admin-button" disabled={state.busy || !!state.conflict} onClick={() => {
        const source = dataset.collections.sources.find(row => row.id === id);
        if (!source) return;
        const sources = dataset.collections.sources.map(row => row.id === id ? { ...row, lastCheckedAt: new Date().toISOString() } : row);
        if (state.stageWorkbench({ ...dataset, collections: { ...dataset.collections, sources } })) onReview(id);
      }}>تسجيل فحص المصدر الآن</button>
    </div>}
    {error && <p role="alert" className="admin-field-error">{error}</p>}
    <fieldset className="admin-stack" disabled={state.busy || !!state.conflict || copyRequired}>
      <legend>بيانات السجل</legend>
      <EditorSection title="المعرّف" fields="id">{!id || replacement ? <TextField label="المعرّف الثابت" ltr required value={draft.record.id}
        onChange={value => update({ ...draft, record: { ...draft.record, id: value } } as WorkbenchDraft)} />
        : <p>المعرّف الثابت <bdi dir="ltr">{id}</bdi></p>}</EditorSection>
      {draft.collection === "characters" && <CharacterFields draft={draft} dataset={dataset} onChange={update} />}
      {draft.collection === "events" && <EventFields draft={draft} dataset={dataset} onChange={update} />}
      {draft.collection === "sources" && <SourceFields record={draft.record} onChange={record => update({ collection: "sources", record })} />}
      {draft.collection === "citations" && <CitationFields record={draft.record} dataset={dataset}
        onChange={record => update({ collection: "citations", record })} correction={replacement ? useReview.uses : undefined}
        selected={relinks} onSelect={value => { setRelinks(value); onDirty(true); }} />}
      {draft.collection === "media" && <MediaFields record={draft.record} dataset={dataset} onChange={record => update({ collection: "media", record })} />}
    </fieldset>
    {id && !replacement && !copyRequired && <details className="admin-change" onToggle={event => setDeleting(event.currentTarget.open)}>
      <summary>حذف السجل</summary>
      <div className="admin-stack">
        <p><bdi>{workbenchRecordName(draft.record)}</bdi></p>
        {blockers.length > 0 ? <>
          <p>أزل الروابط التالية قبل حذف السجل.</p>
          <ul>{blockers.map(link => <li key={link}><bdi dir="ltr">{link}</bdi></li>)}</ul>
        </> : <>
          {removedLinks.length ? <>
            <p>ستُحذف علاقات الحدث التالية معه.</p>
            <ul>{removedLinks.map(row => <li key={row.id}><bdi dir="ltr">{row.id}</bdi></li>)}</ul>
          </> : <p>ستظهر إزالة السجل في التغييرات للمراجعة قبل الحفظ.</p>}
          <button type="button" className="admin-button" disabled={state.busy || !!state.conflict} onClick={() => {
            if (state.stageWorkbench(removeRecord(dataset, collection, id))) onReview(null);
          }}>تأكيد حذف السجل من المسودة</button>
        </>}
      </div>
    </details>}
    <div className="admin-actions admin-primary-actions"><button type="submit" className="admin-button admin-primary"
      disabled={state.busy || !!state.conflict || copyRequired}>إضافة إلى مراجعة التغييرات</button></div>
  </form>;
}
