import { useEffect, useRef, useState } from "react";
import { EditorSection } from "./editor-section";
import { canonicalJson, recordContent } from "../domain/data-transfer";
import { historicalDateLabel, illustrativeBoundaryLabel, regionConfidence, type Region } from "../domain/regions";
import type { StudioDataset } from "../domain/studio-data";
import { requestStudio } from "../services/studio/client-transport";
import { StudioDataError } from "../services/studio/data-error";
import type { StudioSnapshot } from "../services/studio/protocol";
import { LocationDateFields } from "./location-date";
import { CitationChoices, LocationSourceFields } from "./location-evidence";
import { unknownDate } from "./location-draft";
import { materializeRegion, type RegionForm, type RegionMapTarget } from "./region-form";
import { RegionGeometry } from "./region-geometry";
import type { AdminDraft } from "./use-admin-draft";

type Names = Region["name"];
const emptyNames = { ar: "" };

function LocalizedFields({ label, value, onChange }: { label: string; value: Names; onChange: (value: Names) => void }) {
  return <div className="admin-style-fields">
    <label className="admin-field">{label} بالعربية<input value={value.ar} dir="auto" onChange={event => onChange({ ...value, ar: event.target.value })} /></label>
    <label className="admin-field">{label} بالإنجليزية<input value={value.en ?? ""} dir="ltr"
      onChange={event => onChange({ ...value, en: event.target.value || undefined })} /></label>
  </div>;
}

function RegionStyle({ record, dataset, onChange }: {
  record: Region; dataset: StudioDataset; onChange: (change: Partial<Region>) => void;
}) {
  const appearance = record.appearance ?? {};
  function update(change: NonNullable<Region["appearance"]>) { onChange({ appearance: { ...appearance, ...change } }); }
  return <details className="admin-change">
    <summary>مظهر الإقليم على الخريطة</summary>
    <div className="admin-stack">
      <label className="admin-field">نمط التسمية
        <select value={record.labelStyleId ?? ""} onChange={event => onChange({ labelStyleId: event.target.value || undefined })}>
          <option value="">النمط الإقليمي الافتراضي</option>
          {dataset.collections["label-styles"].map(style => <option key={style.id} value={style.id}>{style.name.ar}</option>)}
        </select>
      </label>
      <div className="admin-style-fields">
        {([
          ["fill", "لون التعبئة", "#536856"], ["border", "لون الحدود", "#3f5743"], ["labelColor", "لون التسمية", "#3c4234"],
        ] as const).map(([key, label, fallback]) => <label className="admin-field" key={key}>{label}
          <input type="color" value={(appearance[key] ?? fallback).slice(0, 7)} onChange={event => update({ [key]: event.target.value })} />
        </label>)}
        {([
          ["fillOpacity", "عتامة التعبئة", 0.1, 0, 1, 0.05], ["borderOpacity", "عتامة الحدود", 0.55, 0, 1, 0.05],
          ["labelOpacity", "عتامة التسمية", 0.64, 0, 1, 0.05], ["labelSize", "حجم التسمية", 32, 12, 72, 1],
        ] as const).map(([key, label, fallback, min, max, step]) => <label className="admin-field" key={key}>{label}
          <input type="number" dir="ltr" min={min} max={max} step={step} value={appearance[key] ?? ""} placeholder={String(fallback)}
            onChange={event => update({ [key]: event.target.value === "" ? undefined : event.target.valueAsNumber })} />
        </label>)}
        <label className="admin-field">نمط الخط الحدودي
          <select value={appearance.dash ?? ""} onChange={event => update({ dash: (event.target.value || undefined) as typeof appearance.dash })}>
            <option value="">حسب درجة الثقة</option><option value="soft">ناعم</option><option value="dashed">متقطّع</option><option value="dotted">منقّط</option>
          </select>
        </label>
        <label className="admin-field">تزاحم التسميات
          <select value={appearance.collision ?? ""} onChange={event => update({ collision: (event.target.value || undefined) as typeof appearance.collision })}>
            <option value="">استخدام إعداد النمط</option><option value="avoid">تجنّب التداخل</option><option value="allow">السماح بالتداخل</option>
          </select>
        </label>
        {([["minZoom", "أدنى تكبير"], ["maxZoom", "أقصى تكبير"]] as const).map(([key, label]) =>
          <label className="admin-field" key={key}>{label}
            <input type="number" dir="ltr" min={0} max={24} step={0.1} value={Number.isNaN(record[key]) ? "" : record[key]}
              onChange={event => onChange({ [key]: event.target.valueAsNumber })} />
          </label>)}
      </div>
      <p className="admin-note">تبقى الحدود التقريبية والمختلف عليها مميزة بنمط الخط.</p>
      <button type="button" className="admin-button" onClick={() => onChange({ appearance: undefined })}>استعادة إعدادات المظهر الموروثة</button>
    </div>
  </details>;
}

export function RegionEditor({ form, dataset, base, state, onChange, onMap, onReview, onCancel, onPeriod, onRestore }: {
  form: RegionForm; dataset: StudioDataset; base?: StudioDataset; state: AdminDraft; onChange: (form: RegionForm) => void;
  onMap: (target: RegionMapTarget) => void; onReview: () => void; onCancel: () => void;
  onPeriod?: () => void; onRestore: (record: Region, revision: number, from: RegionForm) => void;
}) {
  const [error, setError] = useState("");
  const [revision, setRevision] = useState("");
  const [version, setVersion] = useState<Region>();
  const [reading, setReading] = useState(false);
  const historicalRequest = useRef<AbortController>(undefined);
  useEffect(() => () => historicalRequest.current?.abort(), []);
  const { record } = form;
  const illustration = record.illustrativeBoundary;
  const citations = [...dataset.collections.citations, ...form.evidence.map(row => row.citation)];
  const sources = [...dataset.collections.sources, ...form.evidence.flatMap(row => row.source ? [row.source] : [])];
  const current = state.confirmed?.dataset.collections.regions.find(region => region.id === record.id);
  const revisions = state.confirmed?.history && state.confirmed.revision > 0
    ? [...new Set([0, ...state.confirmed.history.map(entry => entry.draftRevision)])].filter(item => item < state.confirmed!.revision).reverse() : [];

  function update(change: Partial<Region>) { onChange({ ...form, record: { ...record, ...change }, dirty: true }); }
  function updateAlias(index: number, change: Partial<Region["alternateNames"][number]>) {
    update({ alternateNames: record.alternateNames.map((name, offset) => offset === index ? { ...name, ...change } : name) });
  }

  async function readVersion() {
    historicalRequest.current?.abort();
    const request = new AbortController();
    historicalRequest.current = request;
    setReading(true);
    setVersion(undefined);
    setError("");
    try {
      const snapshot = await requestStudio<StudioSnapshot>(fetch, `?snapshot=draft&revision=${revision}`, { signal: request.signal });
      const value = snapshot.dataset.collections.regions.find(item => item.id === record.id);
      if (request.signal.aborted) return;
      if (!value) setError("هذا الإقليم غير موجود في المراجعة المختارة.");
      else if (current && canonicalJson(recordContent(value)) === canonicalJson(recordContent(current))) {
        setError("محتوى الإقليم مطابق للمراجعة المحفوظة الحالية.");
      } else setVersion(value);
    } catch {
      if (!request.signal.aborted) setError("تعذّر تحميل المراجعة المحفوظة.");
    } finally {
      if (!request.signal.aborted) setReading(false);
    }
  }

  return <div className="admin-stack" data-studio-record={record.id}>
    {record.regionGroupId && <p className="admin-note">نسخة زمنية مستقلة ضمن مجموعة <bdi>{record.regionGroupId}</bdi></p>}
    {form.restoredRevision !== undefined && <p className="admin-note">معاينة استعادة المراجعة {form.restoredRevision}. راجعها قبل الحفظ.</p>}
    <EditorSection title="هوية الإقليم وفترته" fields="name era confidence notes">
    <LocalizedFields label="اسم الإقليم" value={record.name} onChange={name => update({ name })} />
    <LocalizedFields label="العصر" value={record.era ?? emptyNames} onChange={era => update({ era: era.ar || era.en ? era : undefined })} />
    <LocationDateFields label="الفترة التاريخية للإقليم" field="validDuring" value={record.validDuring} onChange={value => update({ validDuring: value ?? unknownDate })} />
    <label className="admin-field">درجة الثقة
      <select value={record.confidence} onChange={event => update({ confidence: event.target.value as Region["confidence"] })}>
        {Object.entries(regionConfidence).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>
    <label className="admin-field">ملاحظات الإقليم<textarea value={record.notes?.ar ?? ""} dir="auto"
      onChange={event => update({ notes: event.target.value || record.notes?.en ? { ...record.notes, ar: event.target.value } : undefined })} /></label>
    </EditorSection>
    <EditorSection title="الحدود والتسميات" fields="geometry boundaryMode labelAnchor">
      <RegionGeometry form={form} onChange={onChange} onMap={onMap} />
    </EditorSection>
    <EditorSection title="الأدلة ومراجعة الحدود" fields="citationIds boundaryEvidence illustrativeBoundary">
    <fieldset className="admin-stack">
      <legend>مصادر الأسماء والحدود</legend>
      <CitationChoices label="استشهادات الإقليم" citations={citations} value={record.citationIds} onChange={citationIds => update({ citationIds })} />
      {illustration ? <>
        <p className="admin-note">{illustrativeBoundaryLabel.ar} · <bdi lang="en">{illustrativeBoundaryLabel.en}</bdi></p>
        <LocalizedFields label="شرح النطاق التوضيحي" value={illustration.explanation}
          onChange={explanation => update({ illustrativeBoundary: { ...illustration, explanation } })} />
        <CitationChoices label="استشهادات السياق الجغرافي" citations={citations} value={illustration.contextCitationIds}
          onChange={contextCitationIds => update({ illustrativeBoundary: { ...illustration, contextCitationIds } })} />
      </> : (form.polygons.length > 0 || record.boundaryEvidence) && <>
        <label className="admin-field">شرح أدلة الحدود
          <textarea value={record.boundaryEvidence?.explanation.ar ?? ""} dir="auto" onChange={event => update({
            boundaryEvidence: { citationIds: record.boundaryEvidence?.citationIds ?? [],
              explanation: { ...record.boundaryEvidence?.explanation, ar: event.target.value } },
          })} />
        </label>
        <CitationChoices label="استشهادات الحدود" citations={citations} value={record.boundaryEvidence?.citationIds ?? []}
          onChange={citationIds => update({ boundaryEvidence: { citationIds, explanation: record.boundaryEvidence?.explanation ?? emptyNames } })} />
      </>}
      <LocationSourceFields region sources={sources} draft={form.sourceDraft} onChange={sourceDraft => onChange({ ...form, sourceDraft, dirty: true })}
        onAdd={(evidence, sourceDraft) => onChange({ ...form, sourceDraft, dirty: true, evidence: [...form.evidence, evidence],
          record: { ...record, citationIds: [...record.citationIds, evidence.citation.id] },
        })} />
    </fieldset>
    </EditorSection>
    <details className="admin-change" data-studio-field="alternateNames">
      <summary>الأسماء التاريخية الأخرى ({record.alternateNames.length})</summary>
      <div className="admin-stack">
        {record.alternateNames.map((alias, index) => <fieldset className="admin-stack" key={index}>
          <legend>الاسم {index + 1}</legend>
          <LocalizedFields label="الاسم الآخر" value={alias.name} onChange={name => updateAlias(index, { name })} />
          <LocationDateFields label="فترة استعمال الاسم" value={alias.validDuring} onChange={value => updateAlias(index, { validDuring: value ?? unknownDate })} />
          <label className="admin-checkbox">
            <input type="checkbox" checked={alias.preferredForDisplay ?? false}
              onChange={event => updateAlias(index, { preferredForDisplay: event.target.checked || undefined })} />
            تفضيل هذا الاسم عند تداخل الفترات
          </label>
          <LocalizedFields label="شرح الاسم" value={alias.explanation ?? emptyNames}
            onChange={explanation => updateAlias(index, { explanation: explanation.ar || explanation.en ? explanation : undefined })} />
          <CitationChoices label="استشهادات الاسم الآخر" citations={citations} value={alias.citationIds}
            onChange={citationIds => updateAlias(index, { citationIds })} />
          <button type="button" className="admin-button" onClick={() => update({ alternateNames: record.alternateNames.filter((_, offset) => offset !== index) })}>
            إزالة الاسم {index + 1}
          </button>
        </fieldset>)}
        <button type="button" className="admin-button" onClick={() => update({
          alternateNames: [...record.alternateNames, { name: emptyNames, validDuring: unknownDate, citationIds: [] }],
        })}>إضافة اسم تاريخي آخر</button>
      </div>
    </details>
    <RegionStyle record={record} dataset={dataset} onChange={update} />
    {current && revisions.length > 0 && <details className="admin-change">
      <summary>استعادة نسخة سابقة من الإقليم</summary>
      <div className="admin-stack">
        <label className="admin-field">مراجعة المسودة
          <select value={revision} disabled={reading} onChange={event => { setRevision(event.target.value); setVersion(undefined); }}>
            <option value="">اختر مراجعة</option>
            {revisions.map(item => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <button type="button" className="admin-button" disabled={!revision || reading} onClick={() => void readVersion()}>معاينة المراجعة السابقة</button>
        {version && <>
          <p><bdi>{version.name.ar}</bdi> · {historicalDateLabel(version.validDuring)} · {version.geometry ? "هندسة حدود محفوظة" : "دون حدود"}</p>
          <details><summary>مقارنة بيانات هذه المراجعة بالحالية</summary>
            <p>المراجعة المختارة</p><pre dir="ltr">{canonicalJson(recordContent(version))}</pre>
            <p>المراجعة الحالية</p><pre dir="ltr">{canonicalJson(recordContent(current))}</pre>
          </details>
          <button type="button" className="admin-button" onClick={() => onRestore(version, Number(revision), form)}>استعادة هذا الإقليم إلى العمل</button>
        </>}
      </div>
    </details>}
    {error && <p className="admin-field-error" role="alert">{error}</p>}
    <div className="admin-actions admin-primary-actions">
      <button type="button" className="admin-button admin-primary" disabled={state.busy || !!state.conflict} onClick={() => {
        setError("");
        try {
          if (state.stageRegion(materializeRegion(base ?? dataset, form), base)) onReview();
        } catch (error) {
          if (error instanceof StudioDataError) state.reportError(error);
          else setError(error instanceof Error ? error.message : "تعذّرت مراجعة الإقليم.");
        }
      }}>مراجعة وحفظ الإقليم</button>
      {onPeriod && <button type="button" className="admin-button" onClick={onPeriod}>إضافة نسخة لفترة أخرى</button>}
      <button type="button" className="admin-button" onClick={onCancel}>{form.dirty ? "تجاهل تعديلات الإقليم" : "إغلاق محرر الإقليم"}</button>
    </div>
  </div>;
}
