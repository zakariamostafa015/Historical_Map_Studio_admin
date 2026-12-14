"use client";

import { useMemo, useState } from "react";
import { initialDiscoverySearch, type DiscoveryOwner } from "../domain/discovery";
import { collectionRecords, type StudioDataset } from "../domain/studio-data";
import type { StudioSnapshot } from "../services/studio/protocol";
import { DiscoverySearch } from "../shared/discovery-search";
import { HistoricalEvidence } from "../shared/historical-evidence";
import { adminMapPreview, type AdminPreviewMode } from "./admin-preview";
import { applyLocationUpdate } from "./location-draft";
import { formGeometry, type LocationForm } from "./location-form";
import { previewRegion, type RegionForm } from "./region-form";
import { assembleRoute, type RouteForm } from "./route-form";
import { projectWorkbenchDraft, type WorkbenchEditState } from "./workbench-draft";

const labels = { working: "نسخة العمل الحالية", saved: "المسودة المحفوظة", published: "النسخة المنشورة" };

export function AdminDiscoveryPreview({ dataset, confirmed, published, locationForm, regionForm, routeForm, workbench, onOwner }: {
  dataset: StudioDataset; confirmed?: StudioSnapshot; published?: StudioSnapshot; locationForm?: LocationForm; regionForm?: RegionForm;
  routeForm?: RouteForm; workbench?: WorkbenchEditState; onOwner: (owner: DiscoveryOwner, origin: HTMLButtonElement) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AdminPreviewMode>("working");
  const [search, setSearch] = useState(initialDiscoverySearch);
  const working = useMemo(() => {
    if (!open) return;
    if (locationForm) {
      const location = { ...locationForm.record, geometry: formGeometry(locationForm) };
      const update = { location, aliases: locationForm.aliases, evidence: locationForm.evidence };
      try {
        return applyLocationUpdate(dataset, update);
      } catch {
        // A proposed source can conflict with an existing ID while the editor is open.
        return applyLocationUpdate(dataset, { ...update, evidence: [] });
      }
    }
    if (regionForm) {
      const region = previewRegion(regionForm);
      return { ...dataset, collections: { ...dataset.collections,
        regions: [...dataset.collections.regions.filter(row => row.id !== region.id), region] } };
    }
    if (routeForm) return assembleRoute(dataset, routeForm);
    if (workbench) return projectWorkbenchDraft(dataset, workbench.draft);
    return dataset;
  }, [dataset, locationForm, open, regionForm, routeForm, workbench]);
  const preview = adminMapPreview(mode, { dataset: working, confirmed, published });
  const revision = mode === "working" ? confirmed?.revision : preview.revision;
  const snapshot = preview.dataset;
  return <details className="admin-change" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>معاينة البحث في الأطلس</summary>
    {open && <div className="admin-stack">
      <label className="admin-field">نسخة معاينة البحث
        <select value={mode} onChange={event => setMode(event.target.value as AdminPreviewMode)}>
          {Object.entries(labels).map(([key, label]) => <option key={key} value={key}
            disabled={key === "saved" && confirmed?.kind !== "draft" || key === "published" && !published}>{label}</option>)}
        </select>
      </label>
      <p role="status">{labels[mode]} · {mode === "working" ? "المراجعة الأساسية" : "المراجعة"} <bdi>{revision ?? "غير متاحة"}</bdi></p>
      {snapshot ? <DiscoverySearch source={{ dataset: snapshot, scope: mode, revision }} label="البحث في نسخة المعاينة"
        search={search} onSearch={setSearch} onChoose={({ owner }, event) => onOwner(owner, event.currentTarget)}
        canChoose={({ owner }) => !!working && collectionRecords(working, owner.collection).some(row => row.id === owner.id)}
        evidence={({ citations }) => citations.length > 0 && <details className="map-history-claims">
          <summary>استشهادات المطابقة</summary><HistoricalEvidence ids={[...citations]} dataset={snapshot} exact />
        </details>} /> : <p role="status">نسخة المعاينة غير متاحة.</p>}
    </div>}
  </details>;
}
