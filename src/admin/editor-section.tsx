import type { ReactNode } from "react";
import type { DataIssue } from "../domain/data-validation";
import type { StudioRecord } from "../domain/studio-data";
import { editorialLabels } from "./admin-entities";

export type RelatedRecordFocus = { key: string; legId?: string; sharedId?: string };

export function EditorSection({ title, fields, children }: { title: string; fields?: string; children: ReactNode }) {
  return <details className="admin-change admin-editor-section" data-studio-field={fields} open>
    <summary>{title}</summary><div className="admin-stack">{children}</div>
  </details>;
}

export function EditorialState({ status, revision, dirty }: {
  status: StudioRecord["editorialStatus"]; revision?: number; dirty?: boolean;
}) {
  return <p className="admin-editorial-state" data-editorial-state={status}>
    <strong>{editorialLabels[status]}</strong>
    {revision !== undefined && <> · المراجعة المحفوظة <bdi>{revision}</bdi></>}
    {dirty && <> · تعديلات غير محفوظة</>}
  </p>;
}

export function editorIssueLabel(issue: DataIssue) {
  const path = issue.path.join(".");
  if (/citation|evidence|source/i.test(path)) return "راجع الاستشهاد أو المصدر المرتبط.";
  if (/geometry|coordinate|vertex|waypoint/i.test(path)) return "راجع الإحداثيات أو شكل الهندسة.";
  if (/date|validDuring|year|calendar/i.test(path)) return "راجع التاريخ ودقّته.";
  if (/locationId|personId|eventId|routeId/i.test(path)) return "اختر سجلًا مرتبطًا صالحًا.";
  return "راجع قيمة الحقل المحدّد.";
}

export function focusEditorIssue(panel: HTMLElement, issue: DataIssue) {
  const record = issue.recordId && panel.querySelector<HTMLElement>(`[data-studio-record="${CSS.escape(issue.recordId)}"]`);
  const scope = record || panel;
  const keys = issue.path.filter((part): part is string => typeof part === "string").reverse();
  const field = keys.map(key => {
    const selector = `[data-studio-field~="${CSS.escape(key)}"]`;
    return scope.matches(selector) ? scope : scope.querySelector<HTMLElement>(selector);
  })
    .find(element => element !== null);
  if (!field) return false;

  for (let ancestor: HTMLElement | null = field; ancestor && ancestor !== panel; ancestor = ancestor.parentElement) {
    if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
  }
  const controls = 'input:not([disabled]), select:not([disabled]), textarea:not([disabled])';
  const target = field.matches(controls) ? field : field.querySelector<HTMLElement>(controls) ?? field;
  if (!target.matches(controls)) target.tabIndex = -1;
  target.scrollIntoView({ block: "center", inline: "nearest" });
  target.focus({ preventScroll: true });
  return true;
}
