import { useDeferredValue, useMemo, useRef, useState } from "react";
import { safeWebLink } from "../domain/narrative";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { evidenceUses, type EvidenceUse } from "../domain/workbench";
import { RelatedRecordButton } from "./record-reference";
import { evidenceRecordLabel } from "./evidence-label";
import { normalizePlaceName } from "../services/places/search";

export const locatorNames = { page: "صفحة", section: "قسم", narration: "رواية", "archive-id": "معرّف أرشيف",
  "dataset-version": "إصدار البيانات", url: "رابط محدد" };
const indexedUses = new WeakMap<StudioDataset, Map<string, EvidenceUse[]>>();

function usesByCitation(dataset?: StudioDataset) {
  if (!dataset) return undefined;
  const existing = indexedUses.get(dataset);
  if (existing) return existing;
  const next = evidenceUses(dataset, "citations", new Set(dataset.collections.citations.map(item => item.id)));
  indexedUses.set(dataset, next);
  return next;
}

export function CitationChoices({ label, dataset, citations = dataset?.collections.citations ?? [],
  sources = dataset?.collections.sources, value, onChange, required }: {
  label: string; citations?: StudioRecord<"citations">[]; value: string[];
  dataset?: StudioDataset; sources?: StudioRecord<"sources">[];
  onChange: (value: string[]) => void; required?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(12);
  const picker = useRef<HTMLDetailsElement>(null);
  const term = useDeferredValue(normalizePlaceName(query));
  const entries = useMemo(() => {
    const sourceById = new Map(sources?.map(source => [source.id, source]));
    const uses = usesByCitation(dataset);
    return citations.map(citation => {
      const source = sourceById.get(citation.sourceId);
      const context = dataset ? uses?.get(citation.id)?.map(use => evidenceRecordLabel(use, dataset)) ?? [] : [];
      const search = normalizePlaceName([source?.title.ar, source?.title.en, citation.claim.ar, citation.claim.en,
        locatorNames[citation.locator.kind], citation.locator.value, ...context, citation.id].filter(Boolean).join(" "));
      return { citation, source, search };
    });
  }, [citations, dataset, sources]);
  const selected = new Set(value);
  const words = term.split(" ");
  const matches = entries.filter(({ citation, search }) => !selected.has(citation.id) && words.every(part => search.includes(part)));

  function row({ citation, source }: (typeof entries)[number]) {
    const checked = selected.has(citation.id);
    const href = safeWebLink(citation.url ?? (citation.locator.kind === "url" ? citation.locator.value : source?.url));
    return <div className="admin-evidence-row" key={citation.id}>
      <label className="admin-checkbox">
        <input type="checkbox" data-citation-id={citation.id} checked={checked} onChange={() => {
          onChange(checked ? value.filter(id => id !== citation.id) : [...value, citation.id]);
          requestAnimationFrame(() => {
            const root = picker.current;
            const next = checked ? root?.querySelector<HTMLElement>("[data-evidence-search][open] input[type=search], :scope > summary")
              : root?.querySelector<HTMLElement>('[data-citation-id="' + CSS.escape(citation.id) + '"]');
            next?.focus({ preventScroll: true });
          });
        }} />
        <span>
          <strong><bdi>{source?.title.ar ?? "مصدر الاستشهاد"}</bdi></strong>
          <small>{locatorNames[citation.locator.kind]} · <bdi>{citation.locator.value}</bdi></small>
          <span><bdi>{citation.claim.ar}</bdi></span>
        </span>
      </label>
      <details className="admin-change">
        <summary>تفاصيل الاستشهاد</summary>
        <div className="admin-stack">
          {source?.title.en && <p lang="en" dir="auto">{source.title.en}</p>}
          {source?.rights && <p dir="auto">{source.rights}</p>}
          {citation.claim.en && <p lang="en" dir="auto">{citation.claim.en}</p>}
          {citation.quote && <blockquote dir="auto">{citation.quote}</blockquote>}
          {citation.notes && <p dir="auto">{citation.notes}</p>}
          {dataset?.collections.citations.some(record => record.id === citation.id) &&
            <RelatedRecordButton collection="citations" id={citation.id}>فتح سجل الاستشهاد</RelatedRecordButton>}
          {href && <a href={href} target="_blank" rel="noreferrer" className="admin-text-link">فتح المصدر</a>}
          <details className="admin-change"><summary>المعرّف الثابت</summary><bdi dir="ltr">{citation.id}</bdi></details>
        </div>
      </details>
    </div>;
  }

  return <details className="admin-change admin-evidence" data-evidence-picker="" ref={picker}>
    <summary>{label} ({value.length})</summary>
    <div className="admin-stack">
      {value.length ? entries.filter(({ citation }) => selected.has(citation.id)).map(row)
        : <p className="admin-note">{required ? "الدليل المطلوب غير مرفق. أضف استشهادًا يوضح هذا الادعاء."
          : "لا يوجد استشهاد مرفق لهذا الادعاء."}</p>}
      {value.filter(id => !entries.some(({ citation }) => citation.id === id)).map(id =>
        <div className="admin-actions" key={id}>
          <span>استشهاد مرتبط غير متاح</span>
          <button type="button" className="admin-button" onClick={() => onChange(value.filter(item => item !== id))}>إزالة الرابط</button>
        </div>)}
      <details className="admin-change" data-evidence-search="">
        <summary>إرفاق استشهاد</summary>
        <div className="admin-stack">
          <label className="admin-field">ابحث بعنوان المصدر أو الادعاء أو الموضع أو السجل
            <input type="search" dir="auto" value={query} onChange={event => { setQuery(event.target.value); setLimit(12); }} />
          </label>
          <p role="status" className="admin-note">{matches.length
            ? `نتائج الاستشهادات (${matches.length})`
            : citations.length ? "لا توجد استشهادات مطابقة غير مرفقة." : "أضف استشهادًا في قسم المصادر."}</p>
          {matches.slice(0, limit).map(row)}
          {matches.length > limit && <button type="button" className="admin-button" onClick={() => setLimit(limit + 12)}>عرض نتائج أخرى</button>}
        </div>
      </details>
    </div>
  </details>;
}
