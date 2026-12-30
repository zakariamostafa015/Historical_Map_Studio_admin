import type { DataIssue } from "../domain/data-validation";
import { editorIssueLabel } from "./editor-section";
import { collectionLabels } from "./record-discovery";
import { reviewFieldName, reviewRecordName, type ReviewIssueHandler, type ReviewSnapshot } from "./review-comparison";

export function reviewIssueMessage(issue: DataIssue) {
  switch (issue.code) {
    case "missing_region_evidence":
      return issue.path[0] === "boundaryEvidence"
        ? "أضف فترة تاريخية ودليلًا للحدود أو وضّح مصدر الحدود التصورية."
        : "اربط استشهادًا بالاسم والفترة المعروضة.";
    case "missing_location_evidence":
      if (issue.path[0] === "modernReference") return "أضف استشهادًا مستقلًا للمرجع الحديث.";
      if (issue.path[0] === "coordinateProvenance") return "أضف دليلًا على الإحداثيات التاريخية أو نطاق عدم اليقين.";
      return "أضف استشهادًا يدعم الادعاء المتعلق بالموقع.";
    case "missing_route_evidence":
      return issue.path[0] === "explanation" ? "أضف ملاحظة بحثية تشرح سبب رسم المسار التصوري."
        : "أضف الاستشهاد المطلوب لتوثيق الرحلة أو المرحلة.";
    case "missing_workbench_evidence": return "اربط استشهادًا يدعم هذا الادعاء.";
    case "linked_evidence_replacement": return "جهّز مصدرًا أو استشهادًا بديلًا، ثم حدّث الروابط التي تعتمد عليه.";
    case "mixed_publication": return "هذا السجل خارج نطاق النشر الحالي. راجع تغييره في المقارنة.";
    case "unapproved_publication": return "اعتمد المراجعة المحفوظة لهذا السجل قبل النشر.";
    case "target_unpublished": return "اختر سجلًا مؤهّلًا في النسخة المرشحة للنشر.";
    case "citation_missing": return "اربط الادعاء بمصدر متاح وموضع استشهاد محدد.";
    case "media_embed_denied": return "اختر رمزًا أو صورة ذات إذن للتضمين وأرفق استشهاد الترخيص.";
    case "dependency_invalid": return "راجع السجل المرتبط، وتأكد من وجود خطوتين مؤهّلتين في كل مسار.";
    case "review_stale": return "تغيّرت السجلات المرتبطة. أعد إرسال النسخة للمراجعة.";
    case "duplicate_id": return "احذف تكرار المعرّف من الملف وأعد المعاينة.";
    case "conflicting_id": return "يتضمن الملف معرّفًا موجودًا ببيانات مختلفة. صحّح الملف وأعد المعاينة.";
    case "unsupported_schema_version": return "اختر ملفًا بتنسيق البيانات المدعوم وأعد المعاينة.";
    case "invalid_json": return "الملف ليس JSON صالحًا. صحّحه وأعد المعاينة؛ لم يتغير أي سجل.";
    default:
      if (issue.path.includes("locator")) return "موضع الاستشهاد في المصدر غير صالح. صحّح نوع الموضع وقيمته وأعد المعاينة.";
      if (issue.path.some(part => part === "geometry" || part === "coordinates" || part === "uncertaintyArea")) {
        return "الهندسة التاريخية غير صالحة. صحّح الإحداثيات أو الشكل وأعد المعاينة؛ لم يتغير أي سجل.";
      }
      return editorIssueLabel(issue);
  }
}

export function ReviewIssues({ issues, snapshot, onIssue, onReviewRecord }: {
  issues: readonly DataIssue[];
  snapshot?: ReviewSnapshot;
  onIssue?: ReviewIssueHandler;
  onReviewRecord?: ReviewIssueHandler;
}) {
  if (!issues.length) return null;
  return <ul className="admin-review-issues admin-stack">{issues.map(issue => {
    const { collection, recordId, path, code, message } = issue;
    const key = JSON.stringify([collection, recordId, path, code, message]);
    const canEdit = !!(collection && recordId && snapshot?.records.has(collection + ":" + recordId) &&
      code !== "mixed_publication" && code !== "unapproved_publication");
    return <li key={key}>
      {collection && recordId && <p className="admin-review-card-meta">
        {collectionLabels[collection]} · <bdi>{snapshot ? reviewRecordName(snapshot, { collection, id: recordId }) : recordId}</bdi>
      </p>}
      <p><strong>{reviewFieldName(path)}</strong> · {reviewIssueMessage(issue)}</p>
      {canEdit && onIssue ? <button type="button" className="admin-button" onClick={() => onIssue(issue)}>
        {path.length ? "انتقال إلى الحقل" : "فتح السجل"}
      </button> : collection && recordId && onReviewRecord && <button type="button" className="admin-button"
        onClick={() => onReviewRecord(issue)}>عرض المقارنة</button>}
      <details>
        <summary>تفاصيل الحقل المتقدمة</summary>
        <p><bdi dir="ltr">{[collection, recordId, ...path].filter(part => part != null).join(" / ")}</bdi></p>
        <small lang="en" dir="ltr">{message}</small>
      </details>
    </li>;
  })}</ul>;
}
