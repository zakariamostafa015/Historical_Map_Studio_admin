"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { List, PanelLeft, Redo2, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapWorkspace, type MapSelection } from "../map/map-workspace";
import { mapLabels } from "../services/studio/map-labels";
import {
  adminSections, listEntities, readPickerPreferences, savePickerPreferences,
  type AdminSection, type Entity,
} from "./admin-entities";
import { DraftFeedback, DraftPanel, ExportPanel } from "./draft-panel";
import { TextStyleSample } from "./editor-fields";
import { EntityPicker } from "./entity-picker";
import { RecordInspector } from "./record-inspector";
import { useAdminDraft } from "./use-admin-draft";
import { useCompactAdmin, WorkspacePanel } from "./workspace-layout";

type InspectorView = "selection" | "changes";
type SelectionHistory = { entries: (MapSelection | null)[]; index: number };

function AdminWorkspace() {
  const compact = useCompactAdmin();
  const [browserOpen, setBrowserOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorView, setInspectorView] = useState<InspectorView>("selection");
  const [section, setSection] = useState<AdminSection>(adminSections[0]);
  const [selected, setSelected] = useState<string | null>(null);
  const [preview, setPreview] = useState<"working" | "published">("working");
  const [preferences, setPreferences] = useState(readPickerPreferences);
  const [history, setHistory] = useState<SelectionHistory>({ entries: [null], index: 0 });
  const browserButton = useRef<HTMLButtonElement>(null);
  const inspectorButton = useRef<HTMLButtonElement>(null);
  const changeButton = useRef<HTMLButtonElement>(null);
  const inspectorOrigin = useRef<HTMLElement | null>(null);
  const state = useAdminDraft(keys => setPreferences(previous => ({
    ...previous, recentlyEdited: Array.from(new Set([...keys, ...previous.recentlyEdited])).slice(0, 12),
  })));
  const { dataset, changes } = state;
  const entities = useMemo(() => dataset ? listEntities(dataset, changes) : [], [dataset, changes]);
  const active = entities.find(entity => entity.key === selected);
  const maps = (preview === "published" ? state.published?.dataset : dataset)?.collections.maps;
  const labels = useMemo(() => maps && mapLabels(maps), [maps]);

  useEffect(() => savePickerPreferences(preferences), [preferences]);

  function toggleFavorite(key: string) {
    setPreferences(previous => ({
      ...previous,
      favorites: previous.favorites.includes(key)
        ? previous.favorites.filter(item => item !== key)
        : [...previous.favorites, key],
    }));
  }

  const selectPin = useCallback((point: MapSelection) => {
    setHistory(previous => {
      const current = previous.entries[previous.index];
      if (current?.name === point.name && current?.coordinates[0] === point.coordinates[0] &&
          current?.coordinates[1] === point.coordinates[1]) return previous;
      const entries = [...previous.entries.slice(0, previous.index + 1), point].slice(-50);
      return { entries, index: entries.length - 1 };
    });
  }, []);

  function closeBrowser() {
    setBrowserOpen(false);
    requestAnimationFrame(() => browserButton.current?.focus());
  }

  function closeInspector() {
    setInspectorOpen(false);
    requestAnimationFrame(() => {
      const origin = inspectorOrigin.current;
      (origin?.isConnected ? origin : inspectorButton.current)?.focus();
    });
  }

  function openInspector(view: InspectorView, origin?: HTMLElement | null) {
    if (origin) inspectorOrigin.current = origin;
    if (compact) setBrowserOpen(false);
    setInspectorView(view);
    setInspectorOpen(true);
  }

  function chooseSection(next: AdminSection) {
    setSection(next);
    setSelected(null);
    setInspectorView("selection");
    if (next.id === "preview" || next.id === "exports" || next.id === "styles") {
      openInspector("selection", browserButton.current);
    }
  }

  function chooseEntity(entity: Entity) {
    setSection(entity.section);
    setSelected(entity.key);
    const origin = compact ? browserButton.current : document.activeElement;
    openInspector("selection", origin instanceof HTMLElement ? origin : inspectorButton.current);
  }

  const status = state.busy ? "جارٍ تنفيذ العملية…"
    : state.dirty ? "تعديلات غير محفوظة"
    : state.writable ? `مساحة عمل محلية · المراجعة ${state.confirmed?.revision ?? "—"}`
    : state.isLoading || state.loadError ? null : "معاينة مع إمكانية تنزيل المقترحات";
  const feedback = <DraftFeedback notice={state.notice} onDismiss={state.dismissNotice} />;
  const browserVisible = browserOpen && (!compact || !inspectorOpen);
  const feedbackInSheet = compact && (inspectorOpen || browserVisible);
  const inspectorTitle = inspectorView === "changes" ? "التغييرات"
    : active ? "تفاصيل السجل" : section.label;

  return (
    <section className="admin-workspace" aria-labelledby="admin-title">
      <div className="admin-toolbar">
        <h1 id="admin-title">مساحة الإدارة</h1>
        <div className="admin-actions" role="group" aria-label="أدوات الإدارة">
          <button type="button" className="admin-button" ref={browserButton} aria-expanded={browserVisible}
            aria-controls={browserVisible ? "admin-browser" : undefined}
            onClick={() => {
              if (browserVisible) closeBrowser();
              else {
                if (compact) setInspectorOpen(false);
                setBrowserOpen(true);
              }
            }}><List aria-hidden="true" /> السجلات</button>
          <button type="button" className="admin-button" ref={inspectorButton}
            aria-expanded={inspectorOpen && inspectorView === "selection"}
            aria-controls={inspectorOpen ? "admin-inspector" : undefined}
            onClick={() => {
              if (inspectorOpen && inspectorView === "selection") closeInspector();
              else openInspector("selection", inspectorButton.current);
            }}><PanelLeft aria-hidden="true" /> التفاصيل</button>
          <button type="button" className="admin-button" ref={changeButton}
            aria-expanded={inspectorOpen && inspectorView === "changes"}
            aria-controls={inspectorOpen ? "admin-inspector" : undefined}
            onClick={() => {
              if (inspectorOpen && inspectorView === "changes") closeInspector();
              else openInspector("changes", changeButton.current);
            }}>التغييرات</button>
          <button type="button" className="admin-icon-button" aria-label="تراجع عن تحديد النقطة"
            title="تراجع عن تحديد النقطة" disabled={history.index === 0}
            onClick={() => setHistory(previous => ({ ...previous, index: previous.index - 1 }))}>
            <Undo2 aria-hidden="true" />
          </button>
          <button type="button" className="admin-icon-button" aria-label="إعادة تحديد النقطة"
            title="إعادة تحديد النقطة" disabled={history.index === history.entries.length - 1}
            onClick={() => setHistory(previous => ({ ...previous, index: previous.index + 1 }))}>
            <Redo2 aria-hidden="true" />
          </button>
        </div>
      </div>
      {status && <p className="admin-workspace-status" role="status">{status}</p>}
      {state.loadError && (
        <div className="admin-notice" data-kind="error">
          <p role="alert">تعذّر تحميل بيانات مساحة العمل.</p>
          <button type="button" className="admin-button" onClick={state.retry}>إعادة تحميل البيانات</button>
        </div>
      )}
      {!feedbackInSheet && feedback}
      <div className="admin-layout">
        {browserVisible && (
          <WorkspacePanel id="admin-browser" title="السجلات" compact={compact} onClose={closeBrowser}>
            {feedbackInSheet && feedback}
            <EntityPicker entities={entities} section={section} selected={selected} preferences={preferences}
              onSection={chooseSection} onSelect={chooseEntity} isLoading={state.isLoading} />
          </WorkspacePanel>
        )}
        <div className="admin-map" role="region" aria-label="خريطة مساحة العمل">
          <MapWorkspace labels={labels} selectionControl={{ value: history.entries[history.index], onChange: selectPin }} />
        </div>
        {inspectorOpen && (
          <WorkspacePanel id="admin-inspector" title={inspectorTitle} compact={compact} onClose={closeInspector} focusKey={selected}>
            {feedbackInSheet && feedback}
            {inspectorView === "changes" ? <DraftPanel state={state} />
              : active ? (
                <RecordInspector key={active.key} entity={active} state={state} favorite={preferences.favorites.includes(active.key)}
                  onFavorite={() => toggleFavorite(active.key)} onDiff={() => openInspector("changes")} />
              ) : section.id === "preview" ? (
                <fieldset className="admin-stack">
                  <legend>الأسماء المعروضة على الخريطة</legend>
                  <label className="admin-checkbox"><input name="admin-preview" type="radio" checked={preview === "working"}
                    onChange={() => setPreview("working")} /> نسخة العمل</label>
                  <label className="admin-checkbox"><input name="admin-preview" type="radio" checked={preview === "published"}
                    onChange={() => setPreview("published")} /> النسخة المنشورة</label>
                </fieldset>
              ) : section.id === "exports" ? <ExportPanel state={state} />
              : section.id === "styles" ? <TextStyleSample />
              : <p className="admin-note">افتح السجلات واختر عنصرًا لعرض تفاصيله. ابدأ بخريطة أساس لتعديل اسمها.</p>}
          </WorkspacePanel>
        )}
      </div>
    </section>
  );
}

export function AdminShell() {
  const [queryClient] = useState(() => new QueryClient());
  return <QueryClientProvider client={queryClient}><AdminWorkspace /></QueryClientProvider>;
}
