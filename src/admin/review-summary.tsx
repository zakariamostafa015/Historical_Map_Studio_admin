import type { DataIssue } from "../domain/data-validation";
import type { AdminDraft } from "./use-admin-draft";

export const snapshotNames = {
  working: "نسخة العمل",
  saved: "المسودة المحفوظة",
  published: "النسخة المنشورة",
};

export function publicationIssues(state: AdminDraft): DataIssue[] {
  const evidence = state.evidence;
  return evidence ? [...evidence.locations, ...evidence.regions, ...evidence.routes, ...evidence.workbench, ...evidence.curation] : [];
}

export function ReviewSummary({ state, hasPendingEditors }: { state: AdminDraft; hasPendingEditors: boolean }) {
  if (!state.dataset) return null;

  const counts = { added: 0, changed: 0, deleted: 0 };
  for (const { before, after } of state.changes) {
    if (!before) counts.added++;
    else if (after) counts.changed++;
    else counts.deleted++;
  }
  const blockerCount = state.publicationBlockers.length + publicationIssues(state).length;

  return <section className="admin-review-summary admin-stack" aria-labelledby="admin-review-overview">
    <h3 id="admin-review-overview">ملخص التغييرات</h3>
    {state.dirty && <p><strong>{snapshotNames.working}</strong> · تعديلات غير محفوظة</p>}
    <dl className="admin-review-revisions">
      {state.writable && state.confirmed && <div data-review-current={!state.dirty || undefined}>
        <dt>{snapshotNames.saved}</dt><dd>المراجعة <bdi>{state.confirmed.revision}</bdi></dd>
      </div>}
      {state.published && <div data-review-current={!state.writable && !state.dirty || undefined}>
        <dt>{snapshotNames.published}</dt><dd>المراجعة <bdi>{state.published.revision}</bdi></dd>
      </div>}
    </dl>
    {hasPendingEditors && <p className="admin-note">هناك مدخلات ما زالت في محررات السجلات. أضفها من تلك المحررات لتظهر في التغييرات.</p>}
    <dl className="admin-review-counts">
      <div><dt>إضافات</dt><dd>{counts.added}</dd></div>
      <div><dt>تعديلات</dt><dd>{counts.changed}</dd></div>
      <div><dt>حذف</dt><dd>{counts.deleted}</dd></div>
      {state.writable && <>
        <div><dt>بانتظار الاعتماد</dt><dd>{state.pendingReviews}</dd></div>
        <div><dt>عوائق النشر</dt><dd>{blockerCount}</dd></div>
      </>}
    </dl>
    {state.writable && state.dirty && <p className="admin-note">الإضافات والتعديلات والحذف تخص نسخة العمل. الاعتمادات وعوائق النشر تخص المسودة المحفوظة.</p>}
  </section>;
}

export function reviewActionHint(state: AdminDraft) {
  if (state.busy) return "جارٍ تنفيذ العملية…";
  if (state.conflict === "stale") return "حمّل أحدث نسخة لمواصلة العمل.";
  if (state.conflict) return "قارن تعديلاتك بأحدث مسودة قبل اختيار طريقة الاستعادة.";
  if (state.issues.length) return "صحّح الحقول المحددة قبل الحفظ أو تنزيل المقترح.";
  if (!state.writable) return "يمكنك تنزيل المقترح. الحفظ والنشر متاحان في محرر الاستوديو المحلي.";
  if (state.dirty) return "احفظ تعديلات العمل لتصبح متاحة للمراجعة.";
  if (state.publicationBlockers.length || publicationIssues(state).length) return "راجع عوائق النشر أدناه.";
  if (state.pendingReviews) return "استكمل مراجعة السجلات المطلوبة قبل النشر.";
  if (state.canPublish) return "المسودة المحفوظة جاهزة للنشر المحلي.";
  return "النسخة المنشورة مطابقة للمسودة المحفوظة.";
}
