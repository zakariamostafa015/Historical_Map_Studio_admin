import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { legacyMedia } from "../domain/home-curation";
import { type EvidenceUse, evidenceUsageKey } from "../domain/workbench";
import { EditorSection } from "./editor-section";
import { evidenceUseLabel } from "./evidence-label";
import { locatorNames } from "./citation-choices";
import { ClaimChoices, LocalizedFields, OptionsField, ReferenceField, TextField } from "./workbench-fields";

const sourceKinds = { book: "كتاب", article: "مقال", "primary-text": "نص أولي", archive: "أرشيف",
  dataset: "مجموعة بيانات", website: "موقع ويب", map: "خريطة" };
const mediaKinds = { image: "صورة", audio: "صوت", video: "فيديو", document: "مستند" };
type Source = StudioRecord<"sources">;
type Citation = StudioRecord<"citations">;
type Media = StudioRecord<"media">;

function KindField<T extends string>({ label, kinds, value, onChange }: {
  label: string; kinds: Record<T, string>; value: T; onChange: (value: T) => void;
}) {
  return <label className="admin-field">{label}
    <select value={value} onChange={event => onChange(event.target.value as T)}>
      {Object.entries(kinds).map(([id, name]) => <option key={id} value={id}>{String(name)}</option>)}
    </select>
  </label>;
}

export function SourceFields({ record, onChange }: { record: Source; onChange: (record: Source) => void }) {
  const update = (values: Partial<Source>) => onChange({ ...record, ...values });
  return <>
    <EditorSection title="بيانات المصدر" fields="kind title authors publisher publicationDate edition" initial
      missing={[record.title.ar.trim() ? "" : "عنوان المصدر"]} optional="المؤلفون والطبعة والناشر">
    <KindField label="نوع المصدر" kinds={sourceKinds} value={record.kind} onChange={kind => update({ kind })} />
    <LocalizedFields label="عنوان المصدر" value={record.title} onChange={title => update({ title })} />
    <fieldset className="admin-stack">
      <legend>المؤلفون</legend>
      {record.authors.map((author, index) => <div key={index} className="admin-style-fields">
        <TextField label={"المؤلف " + (index + 1)} value={author} required
          onChange={name => update({ authors: record.authors.map((item, i) => i === index ? name : item) })} />
        <button type="button" className="admin-button" onClick={() => update({ authors: record.authors.filter((_, i) => i !== index) })}>
          إزالة المؤلف
        </button>
      </div>)}
      <button type="button" className="admin-button" onClick={() => update({ authors: [...record.authors, ""] })}>إضافة مؤلف</button>
    </fieldset>
    <div className="admin-style-fields">
      <TextField label="الناشر" value={record.publisher} onChange={publisher => update({ publisher: publisher || undefined })} />
      <TextField label="تاريخ النشر" value={record.publicationDate} onChange={date => update({ publicationDate: date || undefined })} />
      <TextField label="الطبعة" value={record.edition} onChange={edition => update({ edition: edition || undefined })} />
    </div>
    </EditorSection>
    <EditorSection title="الرابط وحقوق الاستخدام" fields="url rights attribution"
      missing={[record.rights.trim() ? "" : "حقوق الاستخدام"]} optional="الرابط والنسبة">
      <TextField label="رابط المصدر" ltr url value={record.url} onChange={url => update({ url: url || undefined })} />
      <TextField label="حقوق الاستخدام" value={record.rights} required onChange={rights => update({ rights })} />
      <TextField label="النسبة المطلوبة" value={record.attribution} onChange={attribution => update({ attribution: attribution || undefined })} />
    </EditorSection>
    <EditorSection title="فحص المصدر والملاحظات" fields="lastCheckedAt notes" optional="تاريخ الفحص والملاحظات التحريرية">
      <label className="admin-field">آخر تحقق من المصدر
        <input type="date" dir="ltr" value={record.lastCheckedAt?.slice(0, 10) ?? ""}
          onChange={event => update({ lastCheckedAt: event.target.value ? event.target.value + "T00:00:00Z" : undefined })} />
      </label>
    <TextField label="ملاحظات تحريرية" area value={record.notes} onChange={notes => update({ notes: notes || undefined })} />
    </EditorSection>
  </>;
}

export function CitationFields({ record, dataset, onChange, correction, selected, onSelect }: {
  record: Citation; dataset: StudioDataset; onChange: (record: Citation) => void;
  correction?: EvidenceUse[]; selected: string[]; onSelect: (ids: string[]) => void;
}) {
  const update = (values: Partial<Citation>) => onChange({ ...record, ...values });
  return <>
    <EditorSection title="المصدر والادعاء والموضع" fields="sourceId claim locator" initial
      missing={[record.sourceId ? "" : "المصدر", record.claim.ar.trim() ? "" : "الادعاء", record.locator.value.trim() ? "" : "الموضع المحدد"]}>
    <ReferenceField collection="sources" label="المصدر الببليوغرافي" options={dataset.collections.sources.map(row => ({ id: row.id, label: row.title.ar, search: row.title.en }))}
      value={record.sourceId} onChange={sourceId => update({ sourceId })} />
    <LocalizedFields label="نص الادعاء الذي يدعمه الاستشهاد" value={record.claim} area onChange={claim => update({ claim })} />
    <KindField label="نوع الموضع" kinds={locatorNames} value={record.locator.kind}
      onChange={kind => update({ locator: { ...record.locator, kind } })} />
    <TextField label="الموضع المحدد" required ltr={record.locator.kind === "url"} url={record.locator.kind === "url"}
      value={record.locator.value} onChange={value => update({ locator: { ...record.locator, value } })} />
    </EditorSection>
    <EditorSection title="رابط الاستشهاد والنص المقتبس" fields="url quote notes" optional="الرابط والاقتباس والملاحظات">
    <TextField label="رابط الاستشهاد" value={record.url} ltr url onChange={url => update({ url: url || undefined })} />
    <TextField label="اقتباس قصير، حتى 500 حرف" value={record.quote} area onChange={quote => update({ quote: quote || undefined })} />
    <TextField label="ملاحظات تحريرية" value={record.notes} area onChange={notes => update({ notes: notes || undefined })} />
    </EditorSection>
    {correction && <EditorSection title="روابط الاستشهاد البديل" fields="citations" complete={"الروابط المختارة (" + selected.length + ")"}><OptionsField label="الادعاءات التي ستستخدم الاستشهاد البديل" value={selected} onChange={onSelect}
      options={correction.map(use => ({ id: evidenceUsageKey(use), label: evidenceUseLabel(use, dataset) }))}
      empty="لا توجد ادعاءات مرتبطة بالاستشهاد السابق في مسودة العمل." /></EditorSection>}
  </>;
}

export function MediaFields({ record, dataset, onChange }: { record: Media; dataset: StudioDataset; onChange: (record: Media) => void }) {
  const update = (values: Partial<Omit<Media, "schemaVersion" | "homeUse">>) => onChange({ ...record, ...values });
  return <>
    <EditorSection title="تعريف الوسائط ومصدرها" fields="kind title sourceId url" initial
      missing={[record.title.ar.trim() ? "" : "العنوان", record.sourceId ? "" : "المصدر", record.url.trim() ? "" : "رابط الوسائط"]}>
    <KindField label="نوع الوسائط" kinds={mediaKinds} value={record.kind} onChange={kind => update({ kind })} />
    <LocalizedFields label="عنوان الوسائط" value={record.title} onChange={title => update({ title })} />
    <ReferenceField collection="sources" label="مصدر الوسائط" options={dataset.collections.sources.map(row => ({ id: row.id, label: row.title.ar }))}
      value={record.sourceId} onChange={sourceId => update({ sourceId })} />
    <TextField label="رابط الوسائط" required ltr url value={record.url} onChange={url => update({ url })} />
    </EditorSection>
    <EditorSection title="الترخيص والنسبة والعرض العام" fields="rights attribution restrictions allowPublicLink"
      missing={[record.rights.trim() ? "" : "حقوق الاستخدام", record.attribution.trim() ? "" : "النسبة", record.restrictions.trim() ? "" : "قيود الاستخدام"]}>
    <TextField label="حقوق الاستخدام" required value={record.rights} onChange={rights => update({ rights })} />
    <TextField label="النسبة المطلوبة" required value={record.attribution} onChange={attribution => update({ attribution })} />
    <TextField label="قيود الاستخدام" required area value={record.restrictions} onChange={restrictions => update({ restrictions })} />
    <label className="admin-checkbox">
      <input type="checkbox" checked={record.allowPublicLink ?? false}
        onChange={event => update({ allowPublicLink: event.target.checked || undefined })} />
      تسمح الحقوق بإظهار رابط الوسائط للزائر
    </label>
    </EditorSection>
    {dataset.schemaVersion === 7 && (record.kind === "image" || record.schemaVersion === 2) &&
      <EditorSection title="حقوق استخدام الصورة في واجهة الأطلس" fields="homeUse">
        <label className="admin-checkbox"><input type="checkbox" checked={record.schemaVersion === 2}
          onChange={event => {
            if (event.target.checked) onChange({ ...record, schemaVersion: 2,
              homeUse: { embed: true, crop: false, offline: false, citationIds: [] } });
            else if (record.schemaVersion === 2) onChange(legacyMedia(record));
          }} /> يسمح الترخيص بتضمين الصورة</label>
        {record.schemaVersion === 2 && <>
          <ClaimChoices dataset={dataset} ids={record.homeUse.citationIds}
            onChange={citationIds => onChange({ ...record, homeUse: { ...record.homeUse, citationIds } })} />
          <label className="admin-checkbox"><input type="checkbox" checked={record.homeUse.crop}
            onChange={event => onChange({ ...record, homeUse: { ...record.homeUse, crop: event.target.checked } })} /> يسمح الترخيص بالاقتصاص</label>
          <label className="admin-checkbox"><input type="checkbox" checked={record.homeUse.offline}
            onChange={event => onChange({ ...record, homeUse: { ...record.homeUse, offline: event.target.checked } })} /> يسمح الترخيص بالتوزيع دون اتصال</label>
        </>}
      </EditorSection>}
    <EditorSection title="أدلة الوسائط" fields="citationIds" optional="إرفاق دليل للوسائط">
    <ClaimChoices required={false} dataset={dataset} ids={record.citationIds} onChange={citationIds => update({ citationIds })} />
    </EditorSection>
  </>;
}
