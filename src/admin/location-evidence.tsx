import { useState } from "react";
import { recordSchemas, type StudioRecord } from "../domain/studio-data";
import { newRecordMetadata, type LocationEvidence, type LocationSourceDraft } from "./location-draft";

export function CitationChoices({ label, citations, value, onChange }: {
  label: string; citations: StudioRecord<"citations">[]; value: string[]; onChange: (value: string[]) => void;
}) {
  return (
    <details className="admin-change">
      <summary>{label} ({value.length})</summary>
      {citations.length ? citations.map(citation => (
        <label className="admin-checkbox" key={citation.id}>
          <input type="checkbox" checked={value.includes(citation.id)} onChange={event => onChange(event.target.checked
            ? [...value, citation.id] : value.filter(id => id !== citation.id))} />
          <span dir="auto">{citation.claim.ar} · {citation.locator.value}</span>
        </label>
      )) : <p className="admin-note">أضف استشهادًا في قسم المصادر.</p>}
      {citations.filter(citation => value.includes(citation.id) && citation.url).map(citation => (
        <div key={citation.id} className="admin-stack">
          <a href={citation.url} target="_blank" rel="noreferrer" className="admin-text-link">فتح مصدر {citation.claim.ar}</a>
          {citation.notes && <p className="admin-note" dir="auto">{citation.notes}</p>}
        </div>
      ))}
    </details>
  );
}

const emptyDraft: LocationSourceDraft = { sourceId: "", title: "", rights: "", url: "", claim: "", locator: "", kind: "section", target: "location" };

export function LocationSourceFields({ sources, draft = emptyDraft, onChange, onAdd, region = false }: {
  sources: StudioRecord<"sources">[];
  draft?: LocationSourceDraft;
  onChange: (draft: LocationSourceDraft) => void;
  onAdd: (evidence: LocationEvidence, next: LocationSourceDraft) => void;
  region?: boolean;
}) {
  const { sourceId, title, rights, url, claim, locator, kind, target } = draft;
  const [error, setError] = useState("");
  const update = (values: Partial<LocationSourceDraft>) => onChange({ ...draft, ...values });

  function add() {
    const source = sourceId ? undefined : {
      ...newRecordMetadata(`source-${crypto.randomUUID()}`), kind: url.trim() ? "website" as const : "book" as const,
      title: { ar: title.trim() }, authors: [], rights: rights.trim(), url: url.trim() || undefined,
    };
    const citation = {
      ...newRecordMetadata(`citation-${crypto.randomUUID()}`), sourceId: source?.id ?? sourceId, claim: { ar: claim.trim() },
      locator: { kind, value: locator.trim() }, url: source?.url ?? sources.find(item => item.id === sourceId)?.url,
    };
    if ((source && !recordSchemas.sources.safeParse(source).success) || !recordSchemas.citations.safeParse(citation).success) {
      setError("أكمل عنوان المصدر وحقوقه عند إضافته، ونص الاستشهاد وموضعه. استخدم رابط HTTP أو HTTPS.");
      return;
    }
    onAdd({ source, citation }, { ...emptyDraft, sourceId: source?.id ?? sourceId, kind, target });
    setError("");
  }

  return (
    <details className="admin-change">
      <summary>{region ? "إضافة استشهاد للإقليم" : "إضافة استشهاد للموقع"}</summary>
      <div className="admin-stack">
        <label className="admin-field">المصدر
          <select value={sourceId} onChange={event => update({ sourceId: event.target.value })}>
            <option value="">مصدر جديد</option>
            {sources.map(source => <option key={source.id} value={source.id}>{source.title.ar}</option>)}
          </select>
        </label>
        {!sourceId && <>
          <label className="admin-field">عنوان المصدر<input value={title} onChange={event => update({ title: event.target.value })} dir="auto" /></label>
          <label className="admin-field">حقوق الاستخدام<input value={rights} onChange={event => update({ rights: event.target.value })} dir="auto" /></label>
          <label className="admin-field">رابط المصدر<input value={url} onChange={event => update({ url: event.target.value })} dir="ltr" inputMode="url" /></label>
        </>}
        <label className="admin-field">نص الاستشهاد<input value={claim} onChange={event => update({ claim: event.target.value })} dir="auto" /></label>
        <div className="admin-style-fields">
          <label className="admin-field">نوع الموضع
            <select value={kind} onChange={event => update({ kind: event.target.value as typeof kind })}>
              <option value="page">صفحة</option><option value="section">قسم</option><option value="narration">رواية</option>
              <option value="archive-id">معرّف أرشيف</option><option value="dataset-version">نسخة بيانات</option><option value="url">رابط</option>
            </select>
          </label>
          <label className="admin-field">موضع الاستشهاد<input value={locator} onChange={event => update({ locator: event.target.value })} dir="auto" /></label>
        </div>
        {!region && <label className="admin-field">يدعم الاستشهاد
          <select value={target} onChange={event => update({ target: event.target.value as typeof target })}>
            <option value="location">وصف الموقع</option><option value="history">الإحداثيات التاريخية</option><option value="modern">المرجع الحديث</option>
          </select>
        </label>}
        <button type="button" className="admin-button" onClick={add}>إرفاق الاستشهاد</button>
        {error && <p className="admin-field-error" role="alert">{error}</p>}
      </div>
    </details>
  );
}
