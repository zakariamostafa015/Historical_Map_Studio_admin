import { X } from "lucide-react";
import type { DataIssue } from "../domain/data-validation";
import type { AdminDraft } from "./use-admin-draft";
import { editorIssueLabel } from "./editor-section";

export function DraftFeedback({ notice, onDismiss, onIssue }: {
  notice: AdminDraft["notice"]; onDismiss: () => void; onIssue: (issue: DataIssue) => void;
}) {
  if (!notice) return null;
  return <div className="admin-notice" data-kind={notice.kind}>
    <div role={notice.kind === "error" ? "alert" : "status"}>
      <p>{notice.message}</p>
      {notice.issues && <ul>{notice.issues.map((issue, index) => <li key={index}>
        <p>{editorIssueLabel(issue)}</p>
        {!!issue.recordId && issue.path.length > 0 && <button type="button" className="admin-button"
          onClick={() => onIssue(issue)}>انتقال إلى الحقل</button>}
        <details className="admin-change">
          <summary>تفاصيل الحقل المتقدمة</summary>
          <bdi dir="ltr">{[issue.collection, issue.recordId, ...issue.path].filter(part => part !== null).join(" / ")}</bdi>
        </details>
      </li>)}</ul>}
    </div>
    <button type="button" className="admin-icon-button" aria-label="إخفاء الرسالة" onClick={onDismiss}><X aria-hidden="true" /></button>
  </div>;
}
