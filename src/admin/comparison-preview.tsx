import { lazy, Suspense, useState } from "react";
import type { ComparisonPeriod } from "../domain/character-comparison";
import type { StudioDataset } from "../domain/studio-data";
import type { StudioSnapshot } from "../services/studio/protocol";
import { adminMapPreview, type AdminPreviewMode } from "./admin-preview";
import { RelatedRecordButton } from "./record-reference";

const CharacterComparison = lazy(() => import("../shared/character-comparison.tsx").then(module => ({
  default: module.CharacterComparison,
})));

const previewNames = { working: "نسخة العمل الحالية", saved: "المسودة المحفوظة", published: "النسخة المنشورة" };

export function AdminComparisonPreview({ working, confirmed, published, initialIds }: {
  working: () => StudioDataset; confirmed?: StudioSnapshot; published?: StudioSnapshot; initialIds: string[];
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AdminPreviewMode>("working");
  const [selection, setSelection] = useState<string[]>();
  const active = open ? adminMapPreview(mode, { dataset: mode === "working" ? working() : undefined, confirmed, published }) : undefined;
  const revision = active?.revision ?? (mode === "working" ? confirmed?.revision : undefined);
  const dataset = active?.dataset;
  const settings = dataset?.collections.settings[0];
  const period: ComparisonPeriod = { mode: settings?.timelineMode ?? "historical-progress", calendar: settings?.calendar ?? "hijri" };
  const rosterPeople = dataset && [...new Map([
    ...(published?.dataset.collections.characters ?? []), ...(confirmed?.dataset.collections.characters ?? []), ...dataset.collections.characters,
  ].map(person => [person.id, person])).values()];
  return <details className="admin-change" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>معاينة مقارنة الشخصيات</summary>
    {open && <div className="admin-stack">
      <label className="admin-field">نسخة معاينة المقارنة
        <select value={mode} onChange={event => {
          setSelection(selection ?? initialIds);
          setMode(event.target.value as AdminPreviewMode);
        }}>
          <option value="working">{previewNames.working}</option>
          <option value="saved" disabled={confirmed?.kind !== "draft"}>{previewNames.saved}</option>
          <option value="published" disabled={!published}>{previewNames.published}</option>
        </select>
      </label>
      <p role="status" className="admin-note" data-comparison-preview-mode={mode}>
        {previewNames[mode]} · {mode === "working" ? "المراجعة الأساسية" : "المراجعة"} <bdi>{revision ?? "غير متاحة"}</bdi>
      </p>
      {dataset ? <Suspense fallback={<p role="status">جارٍ تحميل المقارنة…</p>}>
        <CharacterComparison dataset={dataset} rosterIds={selection ?? initialIds} rosterPeople={rosterPeople} period={period}
          onRosterChange={setSelection} editLink={(collection, id) =>
            <RelatedRecordButton collection={collection} id={id}>فتح السجل المساهم</RelatedRecordButton>} />
      </Suspense> : <p>نسخة المعاينة غير متاحة.</p>}
    </div>}
  </details>;
}
