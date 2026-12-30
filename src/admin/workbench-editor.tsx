import { Star } from "lucide-react";
import { lazy, Suspense, useMemo, useRef, useState } from "react";
import { safeWebLink } from "../domain/narrative";
import { projectCharacter } from "../domain/character-profile";
import { personClaims, relatedPerson } from "../domain/genealogy";
import { CharacterIdentity, CharacterProfileView, type BiographyPassage } from "../shared/character-profile";
import { adminMapPreview, type AdminPreviewMode } from "./admin-preview";
import { AdminComparisonPreview } from "./comparison-preview";
import { AdminHistoryPreview } from "./history-preview";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { evidenceUses, evidenceUsageKey, relinkCitation, workbenchRecordName, type WorkbenchCollection } from "../domain/workbench";
import { evidenceUseLabel } from "./evidence-label";
import { RelatedRecordButton } from "./record-reference";
import { EventStopLinks } from "./route-stop-event-fields";
import { CitationFields, MediaFields, SourceFields } from "./catalog-fields";
import { CharacterFields, EventFields } from "./history-fields";
import type { AdminDraft } from "./use-admin-draft";
import { TextField } from "./workbench-fields";
import { workbenchLabels } from "./admin-entities";
import { EditorSection, EditorSections, revealInvalidField } from "./editor-section";
import { MediaUsagePanel } from "./media-usage-panel";

import { newMetadata, projectWorkbenchDraft, type CatalogDraft, type WorkbenchDraft, type WorkbenchEditState, type WorkbenchTarget } from "./workbench-draft";

const FamilyExplorer = lazy(() => import("../shared/family-explorer.tsx").then(module => ({ default: module.FamilyExplorer })));

function dependencies({ collections: rows }: StudioDataset, target: WorkbenchTarget) {
  const { collection, id } = target;
  if (!id) return [];
  const reviews = rows["editorial-reviews"].filter(row => row.collection === collection && row.recordId === id);
  if (collection === "characters") return [
    ...rows["event-participants"].filter(row => row.personId === id),
    ...rows["person-locations"].filter(row => row.personId === id),
    ...(rows["relationship-claims"] ?? []).filter(row => row.fromPersonId === id || row.toPersonId === id),
    ...rows.routes.filter(row => row.personId === id), ...reviews,
  ].map(row => row.id);
  if (collection === "events") {
    const participants = new Set(rows["event-participants"].filter(row => row.eventId === id).map(row => row.id));
    const locations = new Set(rows["event-locations"].filter(row => row.eventId === id).map(row => row.id));
    const relationshipReviews = rows["editorial-reviews"].filter(row =>
      row.collection === "event-participants" && participants.has(row.recordId) ||
      row.collection === "event-locations" && locations.has(row.recordId));
    const eventLinks = (rows["event-relations"] ?? []).filter(row => row.fromEventId === id || row.toEventId === id);
    return [...rows["route-event-links"].filter(row => row.eventId === id),
      ...(rows["route-stop-event-links"] ?? []).filter(row => row.eventId === id), ...eventLinks, ...reviews, ...relationshipReviews].map(row => row.id);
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

export function WorkbenchEditor({ edit, dataset, base, published, state, onEdit, onReview, onUpgrade, onExpandPreview, favorite, onFavorite }: {
  edit: WorkbenchEditState; dataset: StudioDataset; base: StudioDataset; published?: StudioDataset; state: AdminDraft;
  onEdit: (edit: WorkbenchEditState) => void; onReview: (id: string | null) => void;
  onUpgrade: () => void; onExpandPreview?: () => void;
  favorite: boolean; onFavorite?: () => void;
}) {
  const { target, draft, replacement, relinks, error } = edit;
  const [deleting, setDeleting] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<AdminPreviewMode>("working");
  const [passage, setPassage] = useState<BiographyPassage>();
  const preview = useRef<HTMLDetailsElement>(null);
  const passageOpener = useRef<HTMLButtonElement>(null);
  const [familyPreviewOpen, setFamilyPreviewOpen] = useState(false);
  const [familyEndpoint, setFamilyEndpoint] = useState("");
  const profileId = draft.collection === "characters" && draft.record.id;
  const profileSnapshot = previewOpen && profileId ? adminMapPreview(previewMode, {
    dataset: previewMode === "working" ? projectWorkbenchDraft(dataset, draft) : undefined, confirmed: state.confirmed, published: state.published,
  }) : undefined;
  const previewDataset = profileSnapshot?.dataset;
  const previewProfile = previewDataset && profileId ? projectCharacter(previewDataset, profileId) : undefined;
  const familyEndpointIds = draft.collection === "characters" ? [...new Set([draft.record.id,
    ...[...draft.familyClaims, ...personClaims(dataset, draft.record.id), ...(published ? personClaims(published, draft.record.id) : [])]
      .map(row => relatedPerson(row, draft.record.id)).filter(Boolean)])] : [];
  const previewEndpoint = familyEndpointIds.includes(familyEndpoint) ? familyEndpoint : profileId;
  const setError = (next: string) => onEdit({ ...edit, error: next });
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
    onEdit({ ...edit, draft: next, title: workbenchRecordName(next.record), error: "", dirty: true });
  }
  function previewPassage(next: BiographyPassage, opener: HTMLButtonElement) {
    passageOpener.current = opener;
    setPassage(next);
    setPreviewMode("working");
    setPreviewOpen(true);
    onExpandPreview?.();
    requestAnimationFrame(() => {
      const block = preview.current?.querySelector<HTMLElement>("[data-biography-selected]");
      if (block) {
        block.scrollIntoView({ block: "start", inline: "nearest" });
        block.focus({ preventScroll: true });
      } else preview.current?.querySelector<HTMLElement>("summary")?.focus();
    });
  }
  function returnToPassage() {
    setPreviewOpen(false);
    requestAnimationFrame(() => passageOpener.current?.focus());
  }
  function startReplacement() {
    if (draft.collection === "sources" || draft.collection === "citations") {
      onEdit({ ...edit, replacement: true, dirty: true,
        draft: { ...draft, record: { ...draft.record, ...newMetadata(draft.collection) } } as CatalogDraft });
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
    const next = projectWorkbenchDraft(base, draft);
    if (replacement && id && collection === "citations") {
      relinkCitation(next, id, record.id, useReview.uses.filter(use => relinks.includes(evidenceUsageKey(use))));
    }
    if (state.stageWorkbench(next, base)) onReview(record.id);
  }
  return <form className="admin-stack admin-workbench" data-studio-record={draft.record.id} onInvalidCapture={event => {
    if (preview.current?.open) preview.current.open = false;
    revealInvalidField(event);
  }} onSubmit={event => { event.preventDefault(); stage(); }}>
    <div className="admin-record-heading">
      <div className="admin-record-fields-header"><h3 dir="auto">{id && !replacement ? workbenchRecordName(draft.record) : ""}</h3>
        <p className="admin-note">{replacement ? "إنشاء بديل للدليل" : workbenchLabels[collection][id ? 1 : 0]}</p></div>
      {onFavorite && <button type="button" className="admin-icon-button" aria-label="المفضلة" aria-pressed={favorite} onClick={onFavorite}>
        <Star fill={favorite ? "currentColor" : "none"} aria-hidden="true" />
      </button>}
    </div>
    {copyRequired && <div className="admin-notice">
      <p>هذا الدليل مرتبط بسجلات. أنشئ بديلًا للحفاظ على الاستشهادات الحالية ثم اختر الروابط التي تحتاج إلى التصحيح.</p>
      {!!useReview.uses.length && <ul>{useReview.uses.map(use => <li key={evidenceUsageKey(use)}>
        <RelatedRecordButton collection={use.collection} id={use.id}>{evidenceUseLabel(use, dataset)}</RelatedRecordButton>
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
    <div className="admin-workbench-edit">
    <fieldset className="admin-stack admin-workbench-fields" disabled={state.busy || !!state.conflict || copyRequired}>
      <legend>بيانات السجل</legend>
      <EditorSections>
      {draft.collection === "characters" && <CharacterFields draft={draft} dataset={dataset} onChange={update} onUpgrade={onUpgrade} onPreview={previewPassage} />}
      {draft.collection === "events" && <EventFields draft={draft} dataset={dataset} onChange={update} onUpgrade={onUpgrade} />}
      {draft.collection === "events" && <EventStopLinks dataset={dataset} eventId={draft.record.id} />}
      {draft.collection === "sources" && <SourceFields record={draft.record} onChange={record => update({ collection: "sources", record })} />}
      {draft.collection === "citations" && <CitationFields record={draft.record} dataset={dataset}
        onChange={record => update({ collection: "citations", record })} correction={replacement ? useReview.uses : undefined}
        selected={relinks} onSelect={value => onEdit({ ...edit, relinks: value, dirty: true })} />}
      {draft.collection === "media" && <MediaFields record={draft.record} dataset={dataset} onChange={record => update({ collection: "media", record })} />}
      <EditorSection title="الإعدادات المتقدمة" fields="id" missing={[draft.record.id.trim() ? "" : "المعرّف الثابت"]}>
        {!id || replacement ? <TextField label="المعرّف الثابت" ltr required value={draft.record.id}
          onChange={value => update(draft.collection === "characters" ? { ...draft, record: { ...draft.record, id: value },
            familyClaims: draft.familyClaims.map(row => ({ ...row, fromPersonId: row.fromPersonId === draft.record.id ? value : row.fromPersonId,
              toPersonId: row.toPersonId === draft.record.id ? value : row.toPersonId })) }
            : { ...draft, record: { ...draft.record, id: value } } as WorkbenchDraft)} />
          : <p>المعرّف الثابت <bdi dir="ltr">{id}</bdi></p>}
      </EditorSection>
      </EditorSections>
    </fieldset>
    {draft.collection === "characters" && <details ref={preview} className="admin-change admin-character-preview" open={previewOpen}
      onToggle={event => setPreviewOpen(event.currentTarget.open)}>
      <summary>معاينة الملف الشخصي</summary>
      {previewOpen && <div className="admin-stack">
        <div className="admin-stack admin-biography-preview-controls">
        {passage && <button type="button" className="admin-button" onClick={returnToPassage}>العودة إلى المقطع في المحرر</button>}
        <label className="admin-field">نسخة معاينة الملف<select value={previewMode}
          onChange={event => setPreviewMode(event.target.value as AdminPreviewMode)}>
          <option value="working">نسخة العمل الحالية</option>
          <option value="saved" disabled={!state.confirmed || !state.writable}>المسودة المحفوظة</option>
          <option value="published" disabled={!state.published}>النسخة المنشورة</option>
        </select></label>
        <p className="admin-note" role="status">{previewMode === "working" ? "نسخة العمل الحالية"
          : <>{previewMode === "saved" ? "المسودة المحفوظة" : "النسخة المنشورة"} · المراجعة <bdi>{profileSnapshot?.revision ?? "غير متاحة"}</bdi></>}</p>
        </div>
        {previewProfile && previewDataset ? <section key={previewMode} className="admin-profile-preview">
          <CharacterIdentity person={previewProfile.person} />
          <CharacterProfileView profile={previewProfile} dataset={previewDataset} passage={passage}
            onFamily={familyEndpointIds.length > 1 ? () => setFamilyPreviewOpen(true) : undefined} />
          <details className="admin-change" open={familyPreviewOpen} onToggle={event => setFamilyPreviewOpen(event.currentTarget.open)}>
            <summary>معاينة شجرة القرابة</summary>
            {familyPreviewOpen && previewEndpoint && <div className="admin-stack">
              {familyEndpointIds.length > 1 && <label className="admin-field">طرف معاينة القرابة
                <select value={previewEndpoint} onChange={event => setFamilyEndpoint(event.target.value)}>
                  {familyEndpointIds.map(id => <option key={id} value={id}>
                    {dataset.collections.characters.find(row => row.id === id)?.name.ar ?? id}</option>)}
                </select></label>}
              <Suspense fallback={<p role="status">جارٍ تحميل شجرة القرابة…</p>}>
                <FamilyExplorer key={previewEndpoint} dataset={previewDataset} personId={previewEndpoint} />
              </Suspense>
            </div>}
          </details>
        </section> : <p>الشخصية غير متاحة في هذه النسخة.</p>}
      </div>}
    </details>}
    </div>
    {draft.collection === "events" && <AdminHistoryPreview subject="events" id={draft.record.id}
      relatedIds={[...draft.related.map(row => row.toEventId), ...(dataset.collections["event-relations"] ?? []).flatMap(row =>
        row.toEventId === draft.record.id ? [row.fromEventId] : row.fromEventId === draft.record.id ? [row.toEventId] : [])]}
      working={() => projectWorkbenchDraft(dataset, draft)} confirmed={state.confirmed} published={state.published} />}
    {draft.collection === "media" && id && !replacement && <MediaUsagePanel dataset={dataset}
      record={dataset.collections.media.find(row => row.id === id) ?? draft.record}
      dirty={edit.dirty} disabled={state.busy || !!state.conflict}
      onStage={next => { if (state.stageWorkbench(next, base)) onReview(id); }} />}
    {(draft.collection === "characters" || draft.collection === "events") &&
      <AdminComparisonPreview working={() => projectWorkbenchDraft(dataset, draft)} confirmed={state.confirmed} published={state.published} dirty={edit.dirty || state.dirty}
        initialIds={draft.collection === "characters" ? [draft.record.id] : draft.participants.map(role => role.personId)} />}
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
