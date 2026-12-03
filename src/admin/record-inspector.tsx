import { useId } from "react";
import { Star } from "lucide-react";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { confidenceNames } from "../domain/history-presentation";
import { citationFields } from "../domain/workbench";
import { HistoricalEvidence } from "../shared/historical-evidence";
import type { Entity } from "./admin-entities";
import { DraftSaveHelp, ProposalDownloadButton } from "./draft-panel";
import { DateDetails, labelErrors, SourcePicker, ValidatedText } from "./editor-fields";
import type { AdminDraft } from "./use-admin-draft";

function Evidence({ record, dataset }: { record: StudioRecord; dataset: StudioDataset }) {
  const refs = citationFields(record).flatMap(field => field.ids);
  const citations = dataset.collections.citations.filter(citation => refs.includes(citation.id));
  const sourceIds = new Set(citations.map(citation => citation.sourceId));
  if ("sourceId" in record) sourceIds.add(record.sourceId);
  if ("sourceIds" in record) record.sourceIds.forEach(id => sourceIds.add(id));
  const sources = dataset.collections.sources.filter(source => sourceIds.has(source.id));
  return <>
    <SourcePicker sources={sources} citations={citations} />
    {"interpretation" in record && <section className="admin-stack">
      {record.explanation && <p dir="auto">{record.explanation.ar}</p>}
      <h4>استشهادات المسار</h4><HistoricalEvidence ids={refs} dataset={dataset} />
      {dataset.collections["route-segments"].filter(segment => segment.routeId === record.id).map(segment =>
        <details key={segment.id}><summary><bdi dir="ltr">{segment.id}</bdi> · {confidenceNames[segment.confidence]}</summary>
          <HistoricalEvidence ids={segment.citationIds} dataset={dataset} />
        </details>)}
    </section>}
  </>;
}

function BasemapLabelFields({ map, state, onDiff }: {
  map: StudioRecord<"maps">;
  state: AdminDraft;
  onDiff: () => void;
}) {
  const saveHelp = useId();
  const errors = labelErrors(map.label);
  return (
    <form className="admin-stack" onSubmit={event => { event.preventDefault(); void state.save(); }}>
      <fieldset className="admin-stack" disabled={state.busy || !!state.conflict}>
        <legend>اسم خريطة الأساس</legend>
        <ValidatedText label="الاسم بالعربية" language="ar" value={map.label.ar} error={errors.ar} required
          onChange={ar => state.changeLabel(map.id, { ...map.label, ar })} />
        <ValidatedText label="الاسم بالإنجليزية" language="en" value={map.label.en ?? ""} error={errors.en}
          onChange={en => state.changeLabel(map.id, en ? { ar: map.label.ar, en } : { ar: map.label.ar })} />
      </fieldset>
      <div className="admin-actions">
        <button type="submit" className={state.writable ? "admin-button admin-primary" : "admin-button"}
          disabled={!state.canSave} aria-describedby={state.writable ? undefined : saveHelp}>حفظ المسودة</button>
        {!state.writable && <ProposalDownloadButton state={state} />}
        <button type="button" className="admin-button" onClick={onDiff}>مراجعة التغييرات</button>
      </div>
      {state.conflict && <p className="admin-note">راجع أحدث نسخة في لوحة التغييرات قبل المتابعة.</p>}
      {!state.writable && <DraftSaveHelp id={saveHelp} />}
    </form>
  );
}

export function RecordInspector({ entity, state, favorite, onFavorite, onDiff }: {
  entity: Entity;
  state: AdminDraft;
  favorite: boolean;
  onFavorite: () => void;
  onDiff: () => void;
}) {
  const { record, name } = entity;
  const map = entity.collection === "maps" && "tileTemplate" in record ? record : undefined;
  return (
    <div className="admin-stack">
      <p className="admin-breadcrumb">{entity.section.label} / <bdi dir="auto">{name.ar.trim() || record.id}</bdi></p>
      <div className="admin-record-heading">
        <div>
          <h3 dir="auto">{name.ar.trim() || record.id}</h3>
          {name.en && <p dir="auto" lang="en">{name.en}</p>}
        </div>
        <button type="button" className="admin-icon-button" aria-label="المفضلة" aria-pressed={favorite} onClick={onFavorite}>
          <Star fill={favorite ? "currentColor" : "none"} aria-hidden="true" />
        </button>
      </div>
      {map && <BasemapLabelFields map={map} state={state} onDiff={onDiff} />}
      <dl className="admin-facts">
        {entity.isDraft && <><dt>مساحة العمل</dt><dd>مسودة</dd></>}
        {"confidence" in record && <><dt>درجة التوثيق</dt><dd>{confidenceNames[record.confidence]}</dd></>}
        {entity.date && <DateDetails date={entity.date} />}
        {"summary" in record && <><dt>الملخص</dt><dd>{record.summary.ar}</dd></>}
        {"geometry" in record && <><dt>البيانات الجغرافية</dt><dd>{record.geometry ? "متوفرة" : "غير متوفرة"}</dd></>}
        {map && (
          <>
            <dt>النسبة</dt><dd><a className="admin-text-link" href={map.attributionUrl} dir="auto">{map.attribution}</a></dd>
            <dt>الترخيص</dt><dd dir="auto">{map.license}</dd>
          </>
        )}
        {"locator" in record && <><dt>موضع الاستشهاد</dt><dd dir="auto">{record.locator.value}</dd></>}
        {"authors" in record && (
          <>
            {record.authors.length > 0 && <><dt>المؤلفون</dt><dd dir="auto">{record.authors.join("، ")}</dd></>}
            <dt>حقوق الاستخدام</dt><dd dir="auto">{record.rights}</dd>
            {record.url && <><dt>رابط المصدر</dt><dd><a className="admin-text-link" href={record.url}>فتح المصدر</a></dd></>}
          </>
        )}
        {"reviewer" in record && <><dt>المراجع</dt><dd dir="auto">{record.reviewer}</dd><dt>الملاحظات</dt><dd dir="auto">{record.notes}</dd></>}
      </dl>
      <details className="admin-change"><summary>الإعدادات المتقدمة</summary>
        <p>المعرّف الثابت <bdi dir="ltr">{record.id}</bdi></p>
        {map && <dl className="admin-facts"><dt>دقة التضاريس الأصلية</dt><dd><bdi dir="ltr">{map.nativeDetailZoom}</bdi></dd></dl>}
      </details>
      {state.dataset && <Evidence key={entity.key} record={record} dataset={state.dataset} />}
    </div>
  );
}
