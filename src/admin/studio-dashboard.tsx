"use client";

import { dashboardCounts, studioNextTask, type StudioNextTask } from "../domain/studio-tasks";
import type { CollectionName, StudioDataset } from "../domain/studio-data";
import { collectionLabels } from "./record-discovery";

const nextTaskLabels: Record<StudioNextTask, string> = {
  reload: "إعادة تحميل البيانات",
  "resolve-conflict": "مراجعة تعارض نسخة العمل",
  "resume-parked": "استئناف التحرير غير المحفوظ",
  "fix-issues": "إصلاح مشكلات التحقق",
  review: "متابعة المراجعة التحريرية",
  "save-draft": "مراجعة التغييرات وحفظ المسودة",
  "publish-review": "مراجعة المسودة المحفوظة قبل النشر",
  "browse-records": "تصفح السجلات وتحريرها",
};

export function StudioDashboard({ dataset, schemaVersion, savedRevision, publishedRevision, writable,
  loadError, conflict, parkedEditors, validationIssues, pendingReviews, unsavedChanges,
  savedUnpublished, onScope, onNext, onMap, onReview, onMaintenance, onCuration }: {
  dataset: StudioDataset;
  schemaVersion: number;
  savedRevision?: number;
  publishedRevision?: number;
  writable: boolean;
  loadError: boolean;
  conflict: boolean;
  parkedEditors: number;
  validationIssues: number;
  pendingReviews: number;
  unsavedChanges: boolean;
  savedUnpublished: number;
  onScope: (collection: CollectionName) => void;
  onNext: (task: StudioNextTask) => void;
  onMap: () => void;
  onReview: () => void;
  onMaintenance: () => void;
  onCuration: () => void;
}) {
  const next = studioNextTask({ loadError, conflict, parkedEditors, validationIssues,
    pendingReviews, unsavedChanges, savedUnpublished, writable });
  const counts = dashboardCounts(dataset);
  const total = counts.reduce((sum, row) => sum + row.count, 0);
  return <section className="admin-stack admin-dashboard" data-studio-dashboard aria-label="لوحة مهام الاستوديو">
    <h3>لوحة مهام الاستوديو</h3>
    <p className="admin-note" role="status">
      الأعداد التالية من <strong>نسخة العمل الحالية</strong>
      {writable
        ? <> · المسودة المحفوظة <bdi>{savedRevision ?? "—"}</bdi> · النسخة المنشورة <bdi>{publishedRevision ?? "—"}</bdi></>
        : <> · معاينة للقراءة مع تنزيل المقترحات · النسخة المنشورة <bdi>{publishedRevision ?? "—"}</bdi></>}
    </p>
    <div className="admin-dashboard-next">
      <p>الخطوة التالية</p>
      <button type="button" className="admin-button admin-primary" data-dashboard-next={next}
        onClick={() => onNext(next)}>{nextTaskLabels[next]}</button>
      <p className="admin-note">
        محررات غير محفوظة: {parkedEditors.toLocaleString("ar")} · بانتظار الاعتماد: {pendingReviews.toLocaleString("ar")}
        {" "}· مشكلات تحقق: {validationIssues.toLocaleString("ar")}
      </p>
    </div>
    <ul className="admin-dashboard-counts" aria-label="أعداد السجلات في نسخة العمل">
      {counts.map(({ collection, count }) => <li key={collection}>
        <button type="button" className="admin-button" onClick={() => onScope(collection)}>
          {collectionLabels[collection]} <strong>{count.toLocaleString("ar")}</strong>
        </button>
      </li>)}
    </ul>
    <div className="admin-actions" role="group" aria-label="اختصارات الاستوديو">
      <button type="button" className="admin-button" onClick={() => onScope("media")}>مكتبة الوسائط</button>
      <button type="button" className="admin-button" onClick={onMap}>الخريطة والمعاينة</button>
      <button type="button" className="admin-button" onClick={onReview}>المراجعة والنشر</button>
      <button type="button" className="admin-button" onClick={onMaintenance}>اكتمال البيانات</button>
      <button type="button" className="admin-button" onClick={onCuration}>مختارات الأطلس</button>
    </div>
    <details className="admin-change">
      <summary>القيم التقنية الدقيقة</summary>
      <ul>
        <li>إصدار المخطط <bdi dir="ltr">{schemaVersion}</bdi></li>
        <li>مراجعة المسودة المحفوظة <bdi dir="ltr">{savedRevision ?? "غير متاحة"}</bdi></li>
        <li>مراجعة النسخة المنشورة <bdi dir="ltr">{publishedRevision ?? "غير متاحة"}</bdi></li>
        <li>مجموع سجلات المجموعات المعروضة <bdi dir="ltr">{total}</bdi></li>
        {counts.map(({ collection, count }) =>
          <li key={collection}><bdi dir="ltr">{collection}</bdi> · <bdi dir="ltr">{count}</bdi></li>)}
      </ul>
    </details>
  </section>;
}
