import { createContext, useContext } from "react";
import type { CollectionName } from "../domain/studio-data";
import type { AdminPreviewMode } from "./admin-preview";

const controls = "button, summary, select, input, textarea, a[href]";
const editor = () => document.querySelector<HTMLElement>("#admin-record-editor [data-studio-record]");

type FocusTarget = { index: number; row?: string; tag: string; label: string; ordinal: number };
export type EditorView = { scroll: number; page: number; focus?: FocusTarget; disclosures: boolean[] };
export type ComparisonEditorView = { open: boolean; mode: AdminPreviewMode; selection?: string[] };
export type EditorLinks = {
  open: (collection: CollectionName, id: string, from: HTMLElement) => void;
  create: (collection: CollectionName, onSelect: (id: string) => void, from: HTMLElement) => void;
  dateInputs?: Map<string, { number: number; raw: string }>;
  comparisonView?: ComparisonEditorView;
  setComparisonView?: (view: ComparisonEditorView) => void;
};

export const EditorLinksContext = createContext<EditorLinks | undefined>(undefined);
export const useEditorLinks = () => useContext(EditorLinksContext);

function controlName(node: HTMLElement) {
  return node.getAttribute("aria-label") ?? (node instanceof HTMLInputElement || node instanceof HTMLSelectElement ||
    node instanceof HTMLTextAreaElement ? node.labels?.[0]?.textContent?.trim() : node.textContent?.trim()) ?? "";
}

export function readEditorView(focus: Element | null = document.activeElement): EditorView | undefined {
  const node = editor();
  if (!node || node.closest("[hidden]")) return;
  const trigger = focus?.closest("[data-editor-return-to-trigger]")?.previousElementSibling;
  if (trigger instanceof HTMLButtonElement) focus = trigger;
  let selected: FocusTarget | undefined;
  if (focus instanceof HTMLElement && node.contains(focus)) {
    const row = focus.closest<HTMLElement>("[data-studio-record]") ?? node;
    const label = controlName(focus);
    const matches = Array.from(row.querySelectorAll<HTMLElement>(controls)).filter(control =>
      control.tagName === focus.tagName && controlName(control) === label && control.getClientRects().length);
    selected = { index: Array.from(node.querySelectorAll(controls)).indexOf(focus), row: row.dataset.studioRecord,
      tag: focus.tagName, label, ordinal: matches.indexOf(focus) };
  }
  return {
    scroll: node.closest(".admin-panel-body")?.scrollTop ?? 0,
    page: window.scrollY,
    focus: selected,
    disclosures: Array.from(node.querySelectorAll("details"), detail => detail.open),
  };
}

export function restoreEditorView(view?: EditorView) {
  if (!view) return;
  const saved = view;
  let attempts = 0;
  function restore() {
    const node = editor();
    if (!node || node.closest("[hidden]")) return;
    const form = node.querySelector(".admin-editor-sections");
    if (form && form.querySelectorAll("[data-editor-section]").length > 1 &&
        !form.hasAttribute("data-editor-menu") && attempts++ < 10) {
      requestAnimationFrame(restore);
      return;
    }
    const scroller = node.closest<HTMLElement>(".admin-panel-body");
    const details = node.querySelectorAll("details");
    saved.disclosures.forEach((open, index) => { if (details[index] && !open) details[index].open = false; });
    saved.disclosures.forEach((open, index) => { if (details[index] && open) details[index].open = true; });
    window.scrollTo({ top: saved.page, behavior: "instant" });
    scroller?.scrollTo({ top: saved.scroll, behavior: "instant" });
    if (saved.focus) {
      const { row, index, tag, label, ordinal } = saved.focus;
      const scope = row === node.dataset.studioRecord ? node
        : row ? node.querySelector<HTMLElement>('[data-studio-record="' + CSS.escape(row) + '"]') ?? node : node;
      const matches = Array.from(scope.querySelectorAll<HTMLElement>(controls)).filter(control =>
        control.tagName === tag && controlName(control) === label && control.getClientRects().length);
      const target = matches[Math.max(0, ordinal)] ?? node.querySelectorAll<HTMLElement>(controls)[index];
      if (scroller) scroller.dataset.restoringEditor = "";
      target?.focus({ preventScroll: true });
      if (scroller) delete scroller.dataset.restoringEditor;
    }
  }
  requestAnimationFrame(() => requestAnimationFrame(restore));
}
