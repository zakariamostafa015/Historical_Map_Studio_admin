import { useMemo, useState } from "react";
import { canonicalJson, type RecordDiff } from "../domain/data-transfer";
import { datasetCompleteness, previewRouteVisibility } from "../domain/dataset-maintenance";
import { reviewKey, type ReviewItem } from "../domain/editorial";
import type { CollectionName, StudioDataset, StudioRecord } from "../domain/studio-data";
import { citationFields, workbenchRecordName } from "../domain/workbench";
import { HistoricalEvidence } from "../shared/historical-evidence";
import { editorialLabels } from "./admin-entities";
import type { AdminDraft } from "./use-admin-draft";

const fieldLabels: Record<string, string> = {
  geometry: "الهندسة والإحداثيات", position: "إحداثيات الرأس", segmentIds: "ترتيب المراحل",
  startLocationId: "بداية المرحلة", endLocationId: "نهاية المرحلة", waypointIds: "ترتيب الرؤوس",
  sharedLegId: "المرحلة المشتركة", sharedDirection: "اتجاه المرحلة", appearance: "مظهر السجل",
  raster: "ألوان الخريطة وتباينها", overlayTint: "صبغة الخريطة", region: "نمط الإقليم", layers: "الطبقات",
  locationAppearance: "مظهر المواقع", mapStyleIdsByMode: "أنماط الخرائط الافتراضية", defaultLabelStyleId: "نمط التسميات الافتراضي",
  visible: "إظهار المسار", coordinateProvenance: "دليل الإحداثيات", modernReference: "المرجع الحديث",
  labelAnchor: "موضع تسمية الإقليم", uncertaintyRadiusMeters: "نطاق عدم اليقين بالأمتار", uncertaintyArea: "مساحة عدم اليقين",
};

function citationLabel(path: readonly (string | number)[]) {
  const labels: Record<string, string> = {
    citationIds: "الادعاء وتوقيته", participationCitationIds: "مشاركة الشخصية", biographyCitationIds: "السيرة",
    summaryCitationIds: "الملخص", detailCitationIds: "التفاصيل", coordinateProvenance: "الموضع التاريخي",
    modernReference: "المرجع الحديث", boundaryEvidence: "دليل الحدود", illustrativeBoundary: "سياق الحدود التصورية",
    alternateNames: "الاسم التاريخي البديل", narrative: "قسم السرد",
  };
  const label = labels[String(path[0])] ?? "استشهادات السجل";
  return typeof path[1] === "number" ? `${label} ${path[1] + 1}` : label;
}

function comparableFields(collection: CollectionName, before: StudioRecord | null, after: StudioRecord | null) {
  const previous = (before ?? {}) as Record<string, unknown>;
  const next = (after ?? {}) as Record<string, unknown>;
  const style = collection === "map-styles" || collection === "label-styles";
  return [...new Set([...Object.keys(previous), ...Object.keys(next)])]
    .filter(field => (Object.hasOwn(fieldLabels, field) || style && !["createdAt", "updatedAt", "revision", "id", "schemaVersion"].includes(field)) &&
      canonicalJson(previous[field]) !== canonicalJson(next[field]))
    .map(field => ({ field, before: previous[field], after: next[field] }));
}

export function FieldComparison({ collection, before, after }: RecordDiff) {
  const fields = comparableFields(collection, before, after);
  if (!fields.length) return null;
  return <details className="admin-change">
    <summary>مقارنة الهندسة أو المظهر قبل التعديل وبعده</summary>
    {fields.map(({ field, before, after }) => <div key={field}>
      <h4>{fieldLabels[field] ?? <bdi dir="ltr">{field}</bdi>}</h4>
      <dl className="admin-comparison">
        <div><dt>المنشور</dt><dd><pre dir="ltr">{before === undefined ? "—" : canonicalJson(before)}</pre></dd></div>
        <div><dt>المسودة</dt><dd><pre dir="ltr">{after === undefined ? "—" : canonicalJson(after)}</pre></dd></div>
      </dl>
    </div>)}
  </details>;
}

function RecordReview({ item, state, reviewer }: { item: ReviewItem; state: AdminDraft; reviewer: string }) {
  const [notes, setNotes] = useState("");
  const [checklistConfirmed, setChecklistConfirmed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const { target, after, before } = item;
  const record = after ?? before;
  const decision = state.decisions.get(reviewKey(target));
  const status = decision?.status ?? "draft";
  const dataset = after ? state.confirmed?.dataset : state.published?.dataset;
  if (!record || !dataset) return null;
  const fields = citationFields(record).filter(field => field.ids.length);
  const standaloneCitation = target.collection === "citations" ? [target.id] : [];
  const sourceIds = "sourceId" in record ? [record.sourceId] : "sourceIds" in record ? record.sourceIds : [];
  const citing = new Set(fields.flatMap(field => field.ids).concat(standaloneCitation));
  const citedSources = new Set(dataset.collections.citations.filter(citation => citing.has(citation.id)).map(citation => citation.sourceId));
  const sources = dataset.collections.sources.filter(source => sourceIds.includes(source.id) && !citedSources.has(source.id));
  const evidence = state.evidence;
  const recordIssues = evidence ? [...evidence.locations, ...evidence.regions, ...evidence.routes, ...evidence.workbench]
    .filter(issue => issue.collection === target.collection && issue.recordId === target.id) : [];
  const enabled = state.reviewEnabled && !!reviewer.trim();
  return <details className="admin-change" data-review-status={status} onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary><bdi>{workbenchRecordName(record)}</bdi> · {editorialLabels[status]}{target.kind === "delete" ? " · حذف" : ""}</summary>
    {expanded && <div className="admin-stack">
      <bdi dir="ltr">{target.collection} / {target.id} / {target.revision}</bdi>
      {decision && <p className="admin-note"><bdi>{decision.reviewer}</bdi>{decision.notes && <> · <bdi>{decision.notes}</bdi></>}</p>}
      <FieldComparison collection={target.collection} id={target.id} before={before} after={after} />
      <details className="admin-change">
        <summary>بيانات السجل في هذه المراجعة</summary>
        <dl className="admin-comparison">
          <div><dt>المنشور</dt><dd><pre dir="ltr">{before ? canonicalJson(before) : "—"}</pre></dd></div>
          <div><dt>المسودة</dt><dd><pre dir="ltr">{after ? canonicalJson(after) : "—"}</pre></dd></div>
        </dl>
      </details>
      <h4>قائمة تحقق المصادر</h4>
      {fields.map(({ path, ids }) => <div key={path.join("/")}>
        <p>{citationLabel(path)}</p><HistoricalEvidence ids={ids} dataset={dataset} />
      </div>)}
      {standaloneCitation.length > 0 && <HistoricalEvidence ids={standaloneCitation} dataset={dataset} />}
      {sources.length > 0 && <ul>{sources.map(source => <li key={source.id}><bdi>{source.title.ar}</bdi></li>)}</ul>}
      {!fields.length && !standaloneCitation.length && !sources.length && <p className="admin-note">لا توجد استشهادات مرتبطة بهذا السجل.</p>}
      {recordIssues.length > 0 && <ul>{recordIssues.map(({ code, path }) => <li key={`${code}/${path.join("/")}`}>
        راجع الدليل المطلوب للحقل <bdi dir="ltr">{path.join(" / ") || target.id}</bdi>
      </li>)}</ul>}
      {status === "draft" || status === "rejected" ? <button type="button" className="admin-button" disabled={!enabled}
        onClick={() => { setNotes(""); setChecklistConfirmed(false); void state.review({ targets: [target], decision: "submit", reviewer }); }}>إرسال للمراجعة</button> : null}
      {status === "in-review" && <>
        <label className="admin-checkbox"><input type="checkbox" checked={checklistConfirmed}
          onChange={event => setChecklistConfirmed(event.target.checked)} /> راجعت التغيير ومصادره وعلاقاته</label>
        <label className="admin-field">ملاحظات المراجعة أو سبب الرفض<textarea value={notes} onChange={event => setNotes(event.target.value)} /></label>
        <div className="admin-actions">
          <button type="button" className="admin-button" disabled={!enabled || !checklistConfirmed || !!recordIssues.length}
            onClick={() => void state.review({ targets: [target], decision: "approve", reviewer, notes: notes.trim() || undefined,
              checklistConfirmed: true })}>اعتماد المراجعة</button>
          <button type="button" className="admin-button" disabled={!enabled || !notes.trim()}
            onClick={() => void state.review({ targets: [target], decision: "reject", reviewer, notes })}>رفض المراجعة</button>
        </div>
      </>}
    </div>}
  </details>;
}

export function ReviewQueue({ state, headingId }: { state: AdminDraft; headingId: string }) {
  const [reviewer, setReviewer] = useState("");
  if (!state.reviewItems.length) return null;
  return <section className="admin-stack" aria-label="المراجعة التحريرية">
    <h3 id={headingId} tabIndex={-1}>المراجعة التحريرية</h3>
    <p role="status">{state.pendingReviews ? `بانتظار الاعتماد: ${state.pendingReviews}` : "اعتُمدت جميع المراجعات المطلوبة."}</p>
    {state.dirty && <p className="admin-note">احفظ التعديلات الحالية قبل متابعة المراجعة.</p>}
    <label className="admin-field">اسم المراجع<input value={reviewer} onChange={event => setReviewer(event.target.value)} /></label>
    {state.reviewItems.map(item => <RecordReview key={reviewKey(item.target)} item={item} state={state} reviewer={reviewer} />)}
  </section>;
}

const gapLabels = {
  noRoutes: "شخصيات بلا مسارات", noMappedPlace: "أحداث بلا موقع مرسوم", unmapped: "مواقع بلا هندسة تاريخية",
  conflicts: "فترات مرتبطة غير متداخلة", missingEvidence: "أدلة ناقصة", stale: "مصادر تحتاج إعادة تحقق",
};

export function CompletenessPanel({ dataset, onOpen }: { dataset: StudioDataset; onOpen: (collection: CollectionName, id: string) => void }) {
  const [now] = useState(Date.now);
  const gaps = useMemo(() => datasetCompleteness(dataset, now), [dataset, now]);
  return <section className="admin-stack" aria-label="اكتمال البيانات">
    {Object.entries(gaps).map(([key, rows]) => <details className="admin-change" key={key}>
      <summary>{gapLabels[key as keyof typeof gapLabels]} ({rows.length})</summary>
      {rows.length ? <ul className="admin-stack">{rows.map(({ collection, id, detail }, index) => {
        const record = dataset.collections[collection].find(row => row.id === id);
        return <li key={`${collection}/${id}/${index}`}>
          <button className="admin-button" type="button" onClick={() => onOpen(collection, id)}><bdi>{record ? workbenchRecordName(record) : id}</bdi></button>
          {detail && <small> · <bdi>{detail}</bdi></small>}
        </li>;
      })}</ul> : <p>لا توجد سجلات في هذه القائمة.</p>}
    </details>)}
  </section>;
}

export function BulkRouteVisibility({ dataset, state, onStage }: { dataset: StudioDataset; state: AdminDraft; onStage: () => void }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [visible, setVisible] = useState(true);
  const [preview, setPreview] = useState<{ base: StudioDataset; result: ReturnType<typeof previewRouteVisibility> }>();
  if (!dataset.collections.routes.length) return null;
  const currentPreview = preview?.base === dataset ? preview.result : undefined;
  return <details className="admin-change">
    <summary>تعديل ظهور عدة مسارات</summary>
    <div className="admin-stack">
      <label className="admin-checkbox"><input type="checkbox" checked={visible}
        onChange={event => { setVisible(event.target.checked); setPreview(undefined); }} /> إظهار المسارات المحددة</label>
      {dataset.collections.routes.map(route => <label className="admin-checkbox" key={route.id}>
        <input type="checkbox" checked={selected.includes(route.id)} onChange={event => {
          setSelected(event.target.checked ? [...selected, route.id] : selected.filter(id => id !== route.id));
          setPreview(undefined);
        }} /> <bdi>{route.title.ar}</bdi>
      </label>)}
      <button type="button" className="admin-button" disabled={!selected.length}
        onClick={() => setPreview({ base: dataset, result: previewRouteVisibility(dataset, new Set(selected), visible) })}>معاينة تعديل الظهور</button>
      {currentPreview && <>
        {currentPreview.changes.length ? <ul>{currentPreview.changes.map(change => <li key={change.id}>
          <bdi>{change.after ? workbenchRecordName(change.after) : change.id}</bdi> · {visible ? "مخفي ← ظاهر" : "ظاهر ← مخفي"}
        </li>)}</ul> : <p>الظهور المحدد مطابق للوضع الحالي.</p>}
        <button type="button" className="admin-button" disabled={!currentPreview.changes.length || state.busy || !!state.conflict}
          onClick={() => { if (state.stageRoute(currentPreview.dataset)) { setPreview(undefined); onStage(); } }}>إضافة تعديل الظهور إلى التغييرات</button>
      </>}
    </div>
  </details>;
}
