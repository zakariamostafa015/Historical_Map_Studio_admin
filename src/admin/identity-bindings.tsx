import { useEffect, useRef, useState } from "react";
import { bindingCollection, bindingTargetCollections, collectionRecords, legacyHistoricalCollections,
  type StudioDataset, type StudioRecord } from "../domain/studio-data";
import { workbenchRecordName } from "../domain/workbench";
import { CitationChoices } from "./citation-choices";
import { collectionLabels, recordCollator } from "./record-discovery";
import { snapshotNames } from "./review-summary";
import type { AdminDraft } from "./use-admin-draft";

type Binding = StudioRecord<typeof bindingCollection>;
type Target = Binding["primary"];
const emptyTarget: Target = { collection: "characters", id: "" };

export const explorerCollectionLabels = {
  persons: "الشخصيات", relationships: "القرابة", sources: "المصادر", locations: "المواقع", events: "الأحداث",
  "event-participants": "مشاركو الأحداث", "person-locations": "ارتباطات الشخصيات بالمواقع", routes: "المسارات",
  media: "الوسائط", "genealogy-configurations": "إعدادات شجرة العائلة", settings: "إعدادات المستكشف",
};

function TargetFields({ label, target, dataset, onChange }: {
  label: string; target: Target; dataset: StudioDataset; onChange: (target: Target) => void;
}) {
  const records = [...collectionRecords(dataset, target.collection)].sort((a, b) =>
    recordCollator.compare(workbenchRecordName(a), workbenchRecordName(b)) || recordCollator.compare(a.id, b.id));
  return <fieldset className="admin-stack">
    <legend>{label}</legend>
    <label className="admin-field">المجموعة<select aria-label="المجموعة" value={target.collection} onChange={event =>
      onChange({ collection: event.target.value as Target["collection"], id: "" })}>
      {bindingTargetCollections.map(name => <option key={name} value={name}>{collectionLabels[name]}</option>)}
    </select></label>
    <label className="admin-field">السجل<select aria-label="السجل" required value={target.id} onChange={event => onChange({ ...target, id: event.target.value })}>
      <option value="">اختر سجلًا</option>
      {target.id && !records.some(record => record.id === target.id) && <option value={target.id}>{target.id}</option>}
      {records.map(record => <option key={record.id} value={record.id}>{workbenchRecordName(record)} · {record.id}</option>)}
    </select></label>
  </fieldset>;
}

function BindingForm({ original, base, state, onClose, onStage }: {
  original?: Binding; base: StudioDataset; state: AdminDraft; onClose: () => void; onStage: (id: string) => void;
}) {
  const [record, setRecord] = useState<Binding>(() => {
    const at = new Date().toISOString();
    return original ?? { id: "", schemaVersion: 2, revision: 1, createdAt: at, updatedAt: at, editorialStatus: "draft",
      source: { catalog: "islamic-history-explorer", collection: "persons", id: "" }, primary: emptyTarget,
      dependents: [], rationale: "", citationIds: [] };
  });
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, []);

  function stage(retire: boolean) {
    const next = structuredClone(base);
    const bindings = collectionRecords(next, bindingCollection).filter(item => item.id !== original?.id);
    if (!retire) bindings.push({ ...record, id: record.id.trim(), source: { ...record.source, id: record.source.id.trim() },
      rationale: record.rationale.trim() });
    next.collections[bindingCollection] = bindings;
    if (state.stageBinding(next, base)) onStage(record.id.trim());
  }

  return <form className="admin-stack" data-studio-record={record.id} onSubmit={event => { event.preventDefault(); stage(false); }}>
    <h4 ref={heading} tabIndex={-1}>{original ? "تعديل الرابط" : "إنشاء رابط"}</h4>
    <fieldset className="admin-stack" disabled={state.busy || !!state.conflict}>
      <label className="admin-field" data-studio-field="id">معرّف الرابط<input dir="ltr" required pattern="[a-z0-9]+(-[a-z0-9]+)*"
        readOnly={!!original} value={record.id} onChange={event => setRecord({ ...record, id: event.target.value })} /></label>
      <label className="admin-field">مجموعة المستكشف<select aria-label="مجموعة المستكشف" value={record.source.collection} onChange={event =>
        setRecord({ ...record, source: { ...record.source, collection: event.target.value as Binding["source"]["collection"] } })}>
        {legacyHistoricalCollections.map(name => <option key={name} value={name}>{explorerCollectionLabels[name]}</option>)}
      </select></label>
      <label className="admin-field" data-studio-field="source">معرّف المستكشف الأصلي<input dir="ltr" required pattern="[a-z0-9]+(-[a-z0-9]+)*"
        value={record.source.id} onChange={event => setRecord({ ...record, source: { ...record.source, id: event.target.value } })} /></label>
      <TargetFields label="السجل الأساسي" target={record.primary} dataset={state.dataset ?? base}
        onChange={primary => setRecord({ ...record, primary })} />
      {record.dependents.map((target, index) => <div className="admin-stack" key={index}>
        <TargetFields label={`السجل التابع ${index + 1}`} target={target} dataset={state.dataset ?? base} onChange={next =>
          setRecord({ ...record, dependents: record.dependents.map((item, i) => i === index ? next : item) })} />
        <button type="button" className="admin-button" onClick={() =>
          setRecord({ ...record, dependents: record.dependents.filter((_, i) => i !== index) })}>إزالة السجل التابع</button>
      </div>)}
      <button type="button" className="admin-button" onClick={() => setRecord({ ...record, dependents: [...record.dependents, emptyTarget] })}>إضافة سجل تابع</button>
      <label className="admin-field">سبب اختيار المطابقة<textarea required dir="auto" value={record.rationale}
        onChange={event => setRecord({ ...record, rationale: event.target.value })} /></label>
      <CitationChoices label="أدلة المطابقة" required dataset={state.dataset ?? base} value={record.citationIds}
        onChange={citationIds => setRecord({ ...record, citationIds })} />
      <div className="admin-actions">
        <button type="submit" className="admin-button admin-primary">إضافة الرابط إلى التغييرات</button>
        {original && <button type="button" className="admin-button" onClick={() => stage(true)}>إضافة إلغاء الرابط إلى التغييرات</button>}
        <button type="button" className="admin-button" onClick={onClose}>إغلاق النموذج</button>
      </div>
    </fieldset>
  </form>;
}

export function IdentityBindings({ state, requested, onChanges }: { state: AdminDraft; requested?: string; onChanges: () => void }) {
  const working = state.dataset;
  const [selected, setSelected] = useState<string | undefined>(requested);
  const [form, setForm] = useState<{ base: StudioDataset; record?: Binding } | undefined>(() => {
    if (!requested || !working) return;
    const record = collectionRecords(working, bindingCollection).find(item => item.id === requested);
    return record && { base: working, record };
  });
  if (!working) return null;
  const rows = collectionRecords(working, bindingCollection);
  const snapshots = [[snapshotNames.working, working, state.confirmed?.revision, "مبنية على المراجعة"],
    [snapshotNames.saved, state.confirmed?.dataset, state.confirmed?.revision, "المراجعة"],
    [snapshotNames.published, state.published?.dataset, state.published?.revision, "المراجعة"]] as const;
  return <section className="admin-stack" aria-label="روابط المعرّفات الخارجية">
    <h3>روابط المعرّفات الخارجية</h3>
    {selected && snapshots.map(([label, dataset, revision, revisionLabel]) => {
      if (!dataset) return null;
      const binding = collectionRecords(dataset, bindingCollection).find(item => item.id === selected);
      return <div key={label} className="admin-note"><strong>{label} · الإصدار {dataset.schemaVersion}
        {revision !== undefined && <> · {revisionLabel} <bdi>{revision}</bdi></>}</strong>{" "}
        {binding ? <bdi>{binding.source.id} ← {binding.primary.id}</bdi> : "لا يوجد الرابط في هذه النسخة."}</div>;
    })}
    {working.schemaVersion === 2 && state.writable ? <>
      <label className="admin-field">رابط محفوظ أو قيد العمل<select aria-label="رابط محفوظ أو قيد العمل" value={rows.some(row => row.id === selected) ? selected : ""}
        disabled={!!form} onChange={event => setSelected(event.target.value || undefined)}>
        <option value="">اختر رابطًا</option>
        {rows.map(row => <option key={row.id} value={row.id}>{row.source.id} · {row.id}</option>)}
      </select></label>
      {!form && <div className="admin-actions">
        <button type="button" className="admin-button" disabled={state.busy || !!state.conflict} onClick={() => setForm({ base: working })}>إنشاء رابط</button>
        <button type="button" className="admin-button" disabled={state.busy || !!state.conflict || !rows.some(row => row.id === selected)}
          onClick={() => setForm({ base: working, record: rows.find(row => row.id === selected) })}>تعديل الرابط المحدد</button>
      </div>}
      {form && <BindingForm original={form.record} base={form.base} state={state} onClose={() => setForm(undefined)} onStage={id => {
        setSelected(id); setForm(undefined); onChanges();
      }} />}
    </> : <p className="admin-note">تتطلب إدارة الروابط مسودة محلية بالإصدار 2.</p>}
  </section>;
}
