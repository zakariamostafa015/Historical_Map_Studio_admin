import { useState, type SetStateAction } from "react";
import type { StudioDataset } from "../domain/studio-data";
import type { AdminSection } from "./admin-entities";
import type { RelatedRecordFocus } from "./editor-section";
import type { ComparisonEditorView } from "./editor-view";
import type { CoordinateFields, LocationForm, MapTarget } from "./location-form";
import type { RegionForm, RegionMapTarget } from "./region-form";
import type { RouteEditState } from "./use-route-builder";
import type { WorkbenchEditState } from "./workbench-draft";

export type AdminEditorSession = {
  key: string;
  selected: string | null;
  section: AdminSection;
  base: StudioDataset;
  related?: RelatedRecordFocus;
  dateInputs?: Map<string, { number: number; raw: string }>;
  comparisonView?: ComparisonEditorView;
  locationForm?: LocationForm;
  locationTarget?: MapTarget;
  locationCaptureStart?: CoordinateFields;
  locationError?: string;
  regionForm?: RegionForm;
  regionTarget?: RegionMapTarget;
  regionError?: string;
  route?: RouteEditState;
  routeChoice?: { id: string; related?: string };
  workbench?: WorkbenchEditState;
};

export function isLocationDirty(form?: LocationForm) {
  const source = form?.sourceDraft;
  const hasSourceInput = !!(source?.claim || source?.locator || source && !source.sourceId &&
    (source.title || source.rights || source.url));
  return !!(form?.dirty || form?.drawn?.vertices.length || hasSourceInput);
}

export function isFormDirty(form: AdminEditorSession) {
  return isLocationDirty(form.locationForm) || !!form.regionForm?.dirty || !!form.workbench?.dirty ||
    !!form.route?.history && (form.route.history.index > 0 || form.route.history.versions.length > 1);
}

export function editorName(form: AdminEditorSession) {
  return form.locationForm?.record.name.ar || form.regionForm?.record.name.ar ||
    form.route?.history?.versions[form.route.history.index]?.route.title.ar ||
    (form.workbench && form.workbench.title) || form.section.label;
}

export function useAdminEditorSessions() {
  const [sessions, setSessions] = useState<Record<string, AdminEditorSession>>({});
  const [key, setKey] = useState<string>();
  const active = key ? sessions[key] : undefined;

  function open(session: AdminEditorSession) {
    setSessions(previous => ({ ...previous, [session.key]: session }));
    setKey(session.key);
  }

  function park() {
    setKey(undefined);
  }

  function remove(id: string) {
    setSessions(previous => {
      const next = { ...previous };
      delete next[id];
      return next;
    });
    setKey(current => current === id ? undefined : current);
  }

  function update<K extends keyof AdminEditorSession>(field: K, action: SetStateAction<AdminEditorSession[K]>) {
    if (!key) return;
    setSessions(previous => {
      const current = previous[key];
      if (!current) return previous;
      const value = typeof action === "function" ? (action as (value: AdminEditorSession[K]) => AdminEditorSession[K])(current[field]) : action;
      return { ...previous, [key]: { ...current, [field]: value } };
    });
  }

  return { active, pending: Object.values(sessions).filter(isFormDirty), find: (id: string) => sessions[id],
    open, park, remove, update };
}
