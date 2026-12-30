import { lazy, Suspense, useState } from "react";
import type { ComparisonPeriod } from "../domain/character-comparison";
import type { StudioDataset } from "../domain/studio-data";
import type { StudioSnapshot } from "../services/studio/protocol";
import { adminMapPreview, type AdminPreviewMode } from "./admin-preview";
import { useEditorLinks, type ComparisonEditorView } from "./editor-view";
import { RelatedRecordButton } from "./record-reference";

const CharacterComparison = lazy(() => import("../shared/character-comparison.tsx").then(module => ({
  default: module.CharacterComparison,
})));

const previewNames = { working: "نسخة العمل الحالية", saved: "المسودة المحفوظة", published: "النسخة المنشورة" };

export function AdminComparisonPreview({ working, confirmed, published, initialIds, dirty = false }: {
  working: () => StudioDataset; confirmed?: StudioSnapshot; published?: StudioSnapshot; initialIds: string[]; dirty?: boolean;
}) {
  const links = useEditorLinks();
  const [fallback, setFallback] = useState<ComparisonEditorView>({ open: false, mode: "working" });
  const view = links?.comparisonView ?? fallback;
  const { open, mode, selection } = view;
  const setView = links?.setComparisonView ?? setFallback;
  const active = open ? adminMapPreview(mode, { dataset: mode === "working" ? working() : undefined, confirmed, published }) : undefined;
  const revision = active?.revision ?? (mode === "working" ? confirmed?.revision : undefined);
  const dataset = active?.dataset;
  const settings = dataset?.collections.settings[0];
  const period: ComparisonPeriod = { mode: settings?.timelineMode ?? "historical-progress", calendar: settings?.calendar ?? "hijri" };
  const rosterPeople = dataset && [...new Map([
    ...(published?.dataset.collections.characters ?? []), ...(confirmed?.dataset.collections.characters ?? []), ...dataset.collections.characters,
  ].map(person => [person.id, person])).values()];
  return <details className="admin-change" open={open} onToggle={event => {
    if (event.currentTarget.open !== open) setView({ ...view, open: event.currentTarget.open });
  }}>
    <summary>معاينة مقارنة الشخصيات</summary>
    {open && <div className="admin-stack">
      <div className="comparison-scopes" role="group" aria-label="نسخة معاينة المقارنة">
        {(Object.keys(previewNames) as AdminPreviewMode[]).map(scope => <button key={scope} type="button" className="admin-button"
          aria-pressed={mode === scope} disabled={scope === "saved" ? confirmed?.kind !== "draft" : scope === "published" && !published}
          onClick={() => setView({ ...view, mode: scope, selection: selection ?? initialIds })}>{previewNames[scope]}</button>)}
      </div>
      <p role="status" className="admin-note" data-comparison-preview-mode={mode}>
        {previewNames[mode]} · {mode === "working" ? "المراجعة الأساسية" : "المراجعة"} <bdi>{revision ?? "غير متاحة"}</bdi>
      </p>
      {mode === "working" && dirty && <p className="studio-status" data-kind="pending">تعديلات غير محفوظة في نسخة العمل.</p>}
      {dataset ? <Suspense fallback={<p role="status">جارٍ تحميل المقارنة…</p>}>
        <CharacterComparison dataset={dataset} rosterIds={selection ?? initialIds} rosterPeople={rosterPeople} period={period}
          onRosterChange={selection => setView({ ...view, selection })} editLink={(collection, id) =>
            <RelatedRecordButton collection={collection} id={id}>{collection === "citations" ? "فتح الاستشهاد" :
              collection === "sources" ? "فتح المصدر" : collection === "media" ? "فتح الوسائط" : "فتح السجل المساهم"}</RelatedRecordButton>} />
      </Suspense> : <p>نسخة المعاينة غير متاحة.</p>}
    </div>}
  </details>;
}
