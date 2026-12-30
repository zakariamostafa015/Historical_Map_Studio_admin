import { useId, useMemo, useRef, useState } from "react";
import { datasetCompleteness, previewRouteVisibility } from "../domain/dataset-maintenance";
import { CatalogAuditPanel } from "./catalog-audit-panel";
import type { RecordDiff } from "../domain/data-transfer";
import { reviewKey, type ReviewItem } from "../domain/editorial";
import { curationDependencies } from "../domain/home-curation";
import { homeCurationCollection } from "../domain/home-curation-schema";
import { dependentRecords } from "../domain/review-recovery";
import type { CollectionName, StudioDataset } from "../domain/studio-data";
import { workbenchRecordName } from "../domain/workbench";
import { editorialLabels } from "./admin-entities";
import { collectionLabels } from "./record-discovery";
import { changeKind, DeletionImpact, RecordComparison, reviewRecordName, type ComparisonPair, type ReviewIssueHandler } from "./review-comparison";
import { ReviewIssues } from "./review-issues";
import { publicationIssues } from "./review-summary";
import type { AdminDraft } from "./use-admin-draft";

function RecordReview({ item, state, pair, reviewer, onIssue }: {
  item: ReviewItem; state: AdminDraft; pair: ComparisonPair; reviewer: string; onIssue: ReviewIssueHandler;
}) {
  const [notes, setNotes] = useState("");
  const [checklistConfirmed, setChecklistConfirmed] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const hintId = useId();
  const summary = useRef<HTMLElement>(null);
  const { target, before, after } = item;
  const change: RecordDiff = { collection: target.collection, id: target.id, before, after };
  const kind = changeKind(change);
  const decision = state.decisions.get(reviewKey(target));
  const status = decision?.status ?? "draft";
  const name = reviewRecordName(after ? pair.after : pair.before, target, after ?? before ?? undefined);
  const recordIssues = publicationIssues(state).filter(issue => issue.collection === target.collection && issue.recordId === target.id);
  const homeUses = curationDependencies(pair.before.dataset, target.collection, target.id);
  const dependents = target.kind === "delete" ? []
    : dependentRecords(pair.after.dataset, target.collection, target.id);
  const enabled = state.reviewEnabled && !!reviewer.trim();
  const hint = !state.reviewEnabled ? "تتاح القرارات عند استقرار المسودة المحفوظة."
    : !reviewer.trim() ? "أدخل اسم المراجع."
    : status === "in-review" ? "للاعتماد، أكّد التحقق من الأدلة. للرفض، اكتب السبب." : null;

  async function decide(command: Parameters<AdminDraft["review"]>[0]) {
    const focused = document.activeElement;
    await state.review(command);
    requestAnimationFrame(() => {
      if (summary.current?.closest("[hidden]")) return;
      if (document.activeElement === document.body || document.activeElement === focused) summary.current?.focus();
    });
  }

  return <article className="admin-review-card admin-stack">
    <details className="admin-change" data-review-status={status} data-review-target={reviewKey(target)}
      data-review-record={target.collection + ":" + target.id} onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary ref={summary}><bdi>{name}</bdi><span className="admin-review-card-meta"> · {kind.label} · {editorialLabels[status]}</span></summary>
      {expanded && <div className="admin-stack">
        <p className="admin-review-card-meta">{collectionLabels[target.collection]} · <bdi dir="ltr">{target.id}</bdi>
          <span>{target.kind === "delete" ? "مراجعة السجل المنشور المراد حذفه" : "مراجعة السجل المحفوظ"} <bdi>{target.revision}</bdi></span>
        </p>
        {decision && <div className="admin-review-decision">
          <strong>{status === "rejected" ? "سبب الرفض" : editorialLabels[status]}</strong>
          {decision.notes && <p><bdi>{decision.notes}</bdi></p>}
          <small>المراجع <bdi>{decision.reviewer}</bdi> · <bdi dir="ltr">{decision.at.slice(0, 10)}</bdi></small>
        </div>}
        <RecordComparison change={change} pair={pair} />
        {target.kind !== "delete" && <section className="admin-stack" data-review-dependencies>
          <h4>السجلات المعتمدة على هذا السجل ({dependents.length})</h4>
          {dependents.length ? <>
            <p className="admin-note">في {pair.after.label}. اعتماد هذا التغيير يشمل أثره في هذه السجلات؛
              لا تتغير هي نفسها إلا إذا عُدّلت وحُفظت على حدة.</p>
            <ul>{dependents.slice(0, 12).map(link => <li key={link.collection + ":" + link.id}>
              {collectionLabels[link.collection]} · <bdi>{reviewRecordName(pair.after, link)}</bdi>
              {" "}<bdi dir="ltr">{link.id}</bdi>
            </li>)}</ul>
            {dependents.length > 12 && <p className="admin-note">و{dependents.length - 12} سجلًا آخر يعتمد عليه.</p>}
          </> : <p className="admin-note">لا توجد سجلات أخرى تشير إليه في {pair.after.label}.</p>}
        </section>}
        {target.collection === homeCurationCollection && target.kind === "upsert" && <details className="admin-change">
          <summary>السجلات المرتبطة بالمراجعة ({(decision?.curationClosure ?? state.evidence?.curationClosure)?.length ?? 0})</summary>
          <ul>{(decision?.curationClosure ?? state.evidence?.curationClosure ?? []).map(row =>
            <li key={row.collection + ":" + row.id}>{collectionLabels[row.collection]} · <bdi dir="ltr">{row.id}</bdi> · مراجعة {row.revision}</li>)}</ul>
        </details>}
        {homeUses.length > 0 && <div className="admin-review-impact"><strong>المختارات المتأثرة</strong>
          <ul>{homeUses.map(({ itemId, stepId }) => <li key={itemId + "/" + (stepId ?? "")}>
            <bdi dir="ltr">{stepId ? itemId + " / " + stepId : itemId}</bdi>
          </li>)}</ul>
        </div>}
        {recordIssues.length > 0 && <section className="admin-stack">
          <h4>أدلة مطلوبة للاعتماد</h4>
          <ReviewIssues issues={recordIssues} snapshot={pair.after} onIssue={onIssue} />
        </section>}
        <p className="admin-note" data-review-effect>
          القرار يخص هذا السجل وحده عند مراجعته <bdi>{target.revision}</bdi> في {pair.after.label}،
          ولا يتبع أي تعديل لاحق: تحرير السجل وحفظه ينشئ مراجعة جديدة تحتاج قرارًا جديدًا.
          {status === "approved"
            ? <> الاعتماد يجعله مؤهلًا للنشر ولا ينشره بنفسه؛ ما زال الزائر يرى النسخة المنشورة <bdi>{state.published?.revision}</bdi> حتى يُنشر صراحة.</>
            : status === "in-review"
              ? <> الاعتماد يجعله مؤهلًا للنشر ولا ينشره بنفسه، والرفض يُبقيه في المسودة المحفوظة مع سبب مكتوب لتصحيحه ثم إعادة إرساله. ما زال الزائر يرى النسخة المنشورة <bdi>{state.published?.revision}</bdi>.</>
              : <> الإرسال يفتح القرار على هذه المراجعة المحفوظة بعينها؛ عند الرفض يظهر السبب هنا لتصحيح السجل ثم إعادة إرساله. ما زال الزائر يرى النسخة المنشورة <bdi>{state.published?.revision}</bdi>.</>}
        </p>
        {status !== "approved" && <section className="admin-stack admin-review-decision">
          <h4>قرار المراجعة</h4>
          {hint && <p className="admin-note" id={hintId}>{hint}</p>}
          {(status === "draft" || status === "rejected") && <>
            {status === "rejected" && after && <button type="button" className="admin-button"
              onClick={() => onIssue({ collection: target.collection, recordId: target.id, path: [], code: "open_record", message: "" })}>
              فتح السجل للتصحيح
            </button>}
            <button type="button" className={enabled ? "admin-button admin-primary" : "admin-button"}
              aria-describedby={hint ? hintId : undefined} disabled={!enabled}
              onClick={() => { setNotes(""); setChecklistConfirmed(false); void decide({ targets: [target], decision: "submit", reviewer }); }}>
              إرسال للمراجعة
            </button>
          </>}
          {status === "in-review" && <>
            <label className="admin-checkbox"><input type="checkbox" checked={checklistConfirmed} disabled={!state.reviewEnabled}
              onChange={event => setChecklistConfirmed(event.target.checked)} /> راجعت التغيير ومصادره وعلاقاته</label>
            <label className="admin-field">ملاحظات المراجعة أو سبب الرفض<textarea value={notes} disabled={!state.reviewEnabled}
              onChange={event => setNotes(event.target.value)} /></label>
            <div className="admin-actions">
              <button type="button" className={enabled && checklistConfirmed && !recordIssues.length ? "admin-button admin-primary" : "admin-button"}
                disabled={!enabled || !checklistConfirmed || !!recordIssues.length} aria-describedby={hint ? hintId : undefined}
                onClick={() => void decide({ targets: [target], decision: "approve", reviewer, notes: notes.trim() || undefined,
                  checklistConfirmed: true })}>اعتماد المراجعة</button>
              <button type="button" className="admin-button" disabled={!enabled || !notes.trim()}
                aria-describedby={hint ? hintId : undefined}
                onClick={() => void decide({ targets: [target], decision: "reject", reviewer, notes })}>رفض المراجعة</button>
            </div>
          </>}
        </section>}
      </div>}
    </details>
    <DeletionImpact change={change} snapshot={pair.before} />
  </article>;
}

export function ReviewQueue({ state, headingId, pair, onIssue }: {
  state: AdminDraft; headingId: string; pair: ComparisonPair; onIssue: ReviewIssueHandler;
}) {
  const [reviewer, setReviewer] = useState("");
  if (!state.reviewItems.length) return null;
  return <section className="admin-stack" aria-label="المراجعة التحريرية">
    <h3 id={headingId} tabIndex={-1}>المراجعة التحريرية</h3>
    <p>القرارات تخص {pair.after.label} وحدها. الزائر يرى {pair.before.label} حتى يُنشر اعتمادٌ صراحة،
      وأي تحرير لاحق لسجل معتمد يحتاج مراجعة جديدة.</p>
    <p role="status">{state.pendingReviews ? "بانتظار الاعتماد: " + state.pendingReviews : "اعتُمدت جميع المراجعات المطلوبة."}</p>
    {state.dirty && <p className="admin-note">احفظ التعديلات الحالية قبل متابعة المراجعة.</p>}
    <label className="admin-field">اسم المراجع<input value={reviewer} onChange={event => setReviewer(event.target.value)} /></label>
    {state.reviewItems.map(item => <RecordReview key={reviewKey(item.target)} item={item} state={state}
      pair={pair} reviewer={reviewer} onIssue={onIssue} />)}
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
    <p>افتح السجل من أي قائمة لمراجعة الفجوة في البيانات.</p>
    <CatalogAuditPanel dataset={dataset} onOpen={onOpen} />
    {Object.entries(gaps).map(([key, rows]) => <details className="admin-change" key={key}>
      <summary>{gapLabels[key as keyof typeof gapLabels]} ({rows.length})</summary>
      {rows.length ? <ul className="admin-stack">{rows.map(({ collection, id, detail }, index) => {
        const record = dataset.collections[collection]?.find(row => row.id === id);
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
      {preview && !currentPreview && <p role="status">تغيّرت نسخة العمل. أعد معاينة الظهور.</p>}
      {currentPreview && <>
        <p>سيُضاف تعديل الظهور إلى نسخة العمل. تبقى المسودة <bdi>{state.confirmed?.revision}</bdi> محفوظة حتى تختار الحفظ.</p>
        {currentPreview.changes.length ? <ul>{currentPreview.changes.map(change => <li key={change.id}>
          <bdi>{change.after ? workbenchRecordName(change.after) : change.id}</bdi> · كان {visible ? "مخفيًا" : "ظاهرًا"}، وسيصبح {visible ? "ظاهرًا" : "مخفيًا"}
        </li>)}</ul> : <p>الظهور المحدد مطابق للوضع الحالي.</p>}
        <button type="button" className="admin-button" disabled={!currentPreview.changes.length || state.busy || !!state.conflict}
          onClick={() => { if (state.stageRoute(currentPreview.dataset)) { setPreview(undefined); onStage(); } }}>إضافة تعديل الظهور إلى التغييرات</button>
      </>}
    </div>
  </details>;
}
