import { createContext, useContext, useEffect, useId, useRef, useState, type ReactNode } from "react";
import type { DataIssue } from "../domain/data-validation";
import type { StudioRecord } from "../domain/studio-data";
import { editorialLabels } from "./admin-entities";

export type RelatedRecordFocus = { key: string; legId?: string; sharedId?: string; fieldPath?: DataIssue["path"]; recordId?: string };

const SectionGroup = createContext<string | undefined>(undefined);

export function EditorSections({ children }: { children: ReactNode }) {
  const name = useId();
  const scope = useRef<HTMLDivElement>(null);
  const [menu, setMenu] = useState({ active: "", items: [] as { title: string; hint: string }[] });

  function show(title: string) {
    for (const section of scope.current?.querySelectorAll<HTMLDetailsElement>("[data-editor-section]") ?? []) {
      if (section.dataset.editorSection === title) section.open = true;
    }
  }

  useEffect(() => {
    const root = scope.current;
    if (!root) return;
    let frame = 0;
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const sections = Array.from(root.querySelectorAll<HTMLDetailsElement>("[data-editor-section]"));
        const items = sections.map(section => ({
          title: section.dataset.editorSection!, hint: section.querySelector(":scope > summary > small")?.textContent ?? "",
        }));
        const active = sections.find(section => section.open)?.dataset.editorSection ?? "";
        setMenu(previous => previous.active === active && previous.items.length === items.length &&
          previous.items.every((item, index) => item.title === items[index].title && item.hint === items[index].hint)
          ? previous : { active, items });
      });
    };
    const observer = new MutationObserver(sync);
    observer.observe(root, { childList: true, characterData: true, subtree: true });
    root.addEventListener("toggle", sync, true);
    sync();
    return () => {
      observer.disconnect();
      root.removeEventListener("toggle", sync, true);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <SectionGroup.Provider value={name}>
    <div className="admin-editor-sections admin-stack" data-editor-menu={menu.items.length > 1 || undefined} ref={scope}>
      {menu.items.length > 1 && <>
        <nav className="admin-section-nav" aria-label="أقسام تحرير السجل">
          {menu.items.map(({ title, hint }) => <button key={title} type="button" className="admin-button"
            aria-pressed={menu.active === title} onClick={() => show(title)}>
            <span>{title}</span>{hint && <small>{hint}</small>}
          </button>)}
        </nav>
        <div className="admin-field admin-section-chooser">
          <label htmlFor={name + "-chooser"}>القسم</label>
          <select id={name + "-chooser"} value={menu.active} onChange={event => show(event.target.value)}>
            <option value="" disabled>اختر قسمًا من النموذج</option>
            {menu.items.map(({ title, hint }) => <option value={title} key={title}>{hint ? title + " · " + hint : title}</option>)}
          </select>
        </div>
      </>}
      {children}
    </div>
  </SectionGroup.Provider>;
}

export function EditorSection({ title, fields, children, initial, missing, optional, complete, icon }: {
  title: string; fields?: string; children: ReactNode; initial?: boolean;
  missing?: string[]; optional?: string; complete?: string; icon?: ReactNode;
}) {
  const group = useContext(SectionGroup);
  const summary = missing?.filter(Boolean);
  return <details name={group} className="admin-change admin-editor-section" data-studio-field={fields}
    data-editor-section={title} open={!group || initial ? true : undefined}>
    <summary><span>{icon}{title}</span>
      {summary?.length ? <small className="admin-section-missing">مطلوب · {summary.join("، ")}</small>
        : complete ? <small>{complete}</small> : optional ? <small>اختياري · {optional}</small> : null}
    </summary><div className="admin-stack">{children}</div>
  </details>;
}

export function focusEditorControl(element: HTMLElement, scroll = true) {
  for (let current: HTMLElement | null = element; current; current = current.parentElement) {
    if (current instanceof HTMLDetailsElement) current.open = true;
  }
  if (scroll) element.scrollIntoView({ block: "nearest", inline: "nearest" });
  element.focus({ preventScroll: true });
}

export function revealInvalidField(event: React.InvalidEvent<HTMLElement>) {
  if (event.target instanceof HTMLElement) {
    const field = event.target;
    const form = field.closest("form");
    const first = form?.querySelector<HTMLElement>("input:invalid, select:invalid, textarea:invalid");
    if (!first || first === field) focusEditorControl(field);
  }
}

export function EditorialState({ status, revision, dirty }: {
  status: StudioRecord<"characters">["editorialStatus"]; revision?: number; dirty?: boolean;
}) {
  return <p className="admin-editorial-state" data-editorial-state={status}>
    <strong>{editorialLabels[status]}</strong>
    {revision !== undefined && <> · المراجعة المحفوظة <bdi>{revision}</bdi></>}
    {dirty && <> · تعديلات غير محفوظة</>}
  </p>;
}

export function editorIssueLabel(issue: DataIssue) {
  const path = issue.path.join(".");
  if (issue.code === "invalid_range") return "اختر نهاية تقع في بداية الفترة أو بعدها.";
  if (issue.code === "duplicate_relationship") return "هذا الارتباط مضاف بالفعل. راجع السجل المرتبط والدور.";
  if (issue.code === "empty_biography_text") return "أدخل نصًا في هذه الكتلة.";
  if (issue.code === "unsafe_link") return "استخدم رابط HTTP أو HTTPS صالحًا.";
  if (issue.code === "profile_requires_v3") return "رقِّ المسودة إلى الإصدار 3.";
  if (issue.code === "genealogy_requires_v4") return "رقِّ المسودة إلى الإصدار 4.";
  if (issue.code === "event_relations_require_v5") return "رقِّ المسودة إلى الإصدار 5.";
  if (issue.code === "stop_events_require_v6") return "رقِّ المسودة إلى الإصدار 6.";
  if (issue.code === "invalid_journey_stop") return "اختر محطة قائمة وموثّقة في هذه الرحلة أو أزل الارتباط.";
  if (issue.code === "disjoint_stop_event_dates") return "لا يتداخل تاريخ الحدث مع تاريخ الرحلة في التقويم المسجّل.";
  if (issue.code === "self_event_relation") return "اختر حدثًا آخر لهذا الرابط.";
  if (issue.code === "self_relationship") return "اختر شخصيتين مختلفتين.";
  if (issue.code === "lineage_cycle") return "تؤدي هذه العلاقة إلى حلقة في النسب.";
  if (issue.code === "competing_parentage") return "اجمع الأقوال المتعارضة في مجموعة واحدة قبل الحفظ.";
  if (issue.code === "invalid_dispute") return "تتعلق المجموعة بطفل واحد وصفة والد واحدة، وتضم أقوالًا متعارضة فقط.";
  if (issue.code === "incomplete_genealogy_dispute") return "أضف قولين متعارضين على الأقل، مع دليل مستقل لكل قول.";
  if (issue.code === "missing_genealogy_evidence") return "أرفق استشهادًا يبيّن الادعاء وموضعه الدقيق في المصدر.";
  if (issue.code === "missing_workbench_evidence" && issue.path[0] === "profile") return "أرفق استشهادًا يدعم هذا الادعاء.";
  if (path.endsWith(".year")) return "أدخل سنة صحيحة غير صفرية.";
  if (path.endsWith(".day")) return "أدخل يومًا صالحًا في الشهر والتقويم المختارين.";
  if (/citation|evidence|source/i.test(path)) return "راجع الاستشهاد أو المصدر المرتبط.";
  if (/geometry|coordinate|vertex|waypoint/i.test(path)) return "راجع الإحداثيات أو شكل الهندسة.";
  if (/date|validDuring|year|calendar/i.test(path)) return "راجع التاريخ ودقّته.";
  if (/locationId|personId|eventId|routeId/i.test(path)) return "اختر سجلًا مرتبطًا صالحًا.";
  return "راجع قيمة الحقل المحدّد.";
}

export function findEditorField(scope: HTMLElement, path: DataIssue["path"]) {
  let field: HTMLElement = scope;
  const selectors = path.map(key => typeof key === "number" ? `[data-studio-index="${key}"]`
    : `[data-studio-field~="${CSS.escape(key)}"]`);
  for (const selector of selectors) {
    field = field.querySelector<HTMLElement>(selector) ?? field;
  }
  return field;
}

export function focusEditorIssue(panel: HTMLElement, issue: DataIssue) {
  const record = issue.recordId && panel.querySelector<HTMLElement>(`[data-studio-record="${CSS.escape(issue.recordId)}"]`);
  const scope = record || panel;
  let field = findEditorField(scope, issue.path);
  if (field === scope) {
    if (!record) return false;
    field = scope.querySelector<HTMLElement>("h3, legend, summary") ?? scope;
  }

  for (let ancestor: HTMLElement | null = field; ancestor && ancestor !== panel; ancestor = ancestor.parentElement) {
    if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
  }
  const controls = 'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button[data-editor-focus]:not([disabled])';
  if (field instanceof HTMLDetailsElement) field.open = true;
  const target = field.matches(controls) ? field
    : field.querySelector<HTMLElement>('[aria-invalid="true"]') ?? field.querySelector<HTMLElement>(controls) ?? field;
  if (!target.matches(controls)) target.tabIndex = -1;
  if (target.matches("input, select, textarea")) {
    const wrapper = target.closest(".admin-field");
    if (wrapper && !target.hasAttribute("data-editor-linked-issue")) {
      const message = document.createElement("small");
      message.id = "admin-linked-field-error-" + crypto.randomUUID();
      message.className = "admin-field-error";
      message.dataset.editorLinkedError = "";
      message.textContent = editorIssueLabel(issue);
      const description = target.getAttribute("aria-describedby") ?? "";
      target.setAttribute("aria-describedby", [description, message.id].filter(Boolean).join(" "));
      target.setAttribute("aria-invalid", "true");
      target.dataset.editorLinkedIssue = "";
      if (wrapper instanceof HTMLLabelElement) wrapper.after(message);
      else wrapper.append(message);
      target.addEventListener("input", () => {
        message.remove();
        if (description) target.setAttribute("aria-describedby", description);
        else target.removeAttribute("aria-describedby");
        target.removeAttribute("aria-invalid");
        delete target.dataset.editorLinkedIssue;
      }, { once: true });
    }
  }
  target.scrollIntoView({ block: "center", inline: "nearest" });
  target.focus({ preventScroll: true });
  return true;
}
