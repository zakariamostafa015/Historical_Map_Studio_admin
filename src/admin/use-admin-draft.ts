"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { includesAppearanceChanges, outsideAppearanceChanges, type BasemapMode } from "../domain/appearance";
import { datasetContentDiff } from "../domain/data-transfer";
import { validateDataset } from "../domain/data-validation";
import type { LocationStyleSettings } from "../domain/location-appearance";
import { mapFeaturePublication, regionEvidenceIssues } from "../domain/location-publication";
import { routePublicationIssues, sharedLegImpacts } from "../domain/route-publication";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { evidenceReplacementIssues, workbenchEvidenceIssues } from "../domain/workbench";
import { createStudioClient } from "../services/studio/client";
import { StudioDataError } from "../services/studio/data-error";
import { StudioEditingSession } from "../services/studio/editing-session";
import { mapFeatureRollback, type StudioSnapshot } from "../services/studio/protocol";
import type { AtlasDisplay } from "../domain/atlas-display";
import { entityKey } from "./admin-entities";
import { reapplyDraftChanges, reviewDraftChanges, upsertStudioRecord } from "./draft-conflicts";

const studio = createStudioClient();
const publishedQuery = studio.snapshotQuery("published");
const draftQuery = studio.snapshotQuery("draft");
const querySettings = { staleTime: Infinity, retry: false, refetchOnWindowFocus: false };
type MapRecord = StudioRecord<"maps">;
type Notice = { kind: "info" | "error"; message: string; issues?: StudioDataError["issues"] };
type ConflictReview = {
  draft: StudioSnapshot;
  published: StudioSnapshot;
  pending: ReturnType<typeof reviewDraftChanges>;
};

export function useAdminDraft(onSaved: (keys: string[]) => void) {
  const queryClient = useQueryClient();
  const published = useQuery({ ...publishedQuery, ...querySettings });
  const draft = useQuery({ ...draftQuery, ...querySettings, enabled: published.data?.writable === true });
  const writable = published.data?.writable === true;
  const confirmed = writable ? draft.data : published.data;
  const [working, setWorking] = useState<StudioDataset | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>();
  const [conflict, setConflict] = useState<"stale" | ConflictReview>();
  const session = useRef<StudioEditingSession | null>(null);
  const detachUnload = useRef<(() => void) | undefined>(undefined);
  const locked = useRef(false);
  const dataset = working ?? confirmed?.dataset;
  const publishedDataset = published.data?.dataset;
  const changes = useMemo(() => publishedDataset && dataset ? datasetContentDiff(publishedDataset, dataset) : [],
    [publishedDataset, dataset]);
  const savedChanges = useMemo(() => publishedDataset && draft.data ? datasetContentDiff(publishedDataset, draft.data.dataset) : [],
    [publishedDataset, draft.data]);
  const validation = useMemo(() => working && validateDataset(working), [working]);
  const issues = validation && !validation.ok ? validation.issues : [];
  const historicalMapId = publishedDataset?.collections.maps.find(map => map.mode === "historical")?.id;
  const featureScope = useMemo(() => draft.data && mapFeaturePublication(savedChanges, draft.data.dataset), [draft.data, savedChanges]);
  const publishingAppearance = !featureScope && includesAppearanceChanges(savedChanges);
  const publicationBlockers = featureScope?.blockers ?? (publishingAppearance ? outsideAppearanceChanges(savedChanges, historicalMapId) : []);
  const regionPublicationIssues = useMemo(() => savedChanges.flatMap(({ collection, before, after }) =>
    collection === "regions" && after && "alternateNames" in after
      ? regionEvidenceIssues(after, before && "alternateNames" in before ? before : undefined) : []), [savedChanges]);
  const workbenchPublicationIssues = useMemo(() => [
    ...workbenchEvidenceIssues(savedChanges),
    ...(publishedDataset ? evidenceReplacementIssues(savedChanges, publishedDataset) : []),
  ], [savedChanges, publishedDataset]);
  const routeIssues = useMemo(() => draft.data ? routePublicationIssues(savedChanges, draft.data.dataset) : [], [savedChanges, draft.data]);
  const sharedImpacts = useMemo(() => working && draft.data ? sharedLegImpacts(draft.data.dataset, working) : [], [working, draft.data]);
  const sharedImpactLabels = sharedImpacts.map(({ legId, usages }) => ({
    id: legId,
    name: dataset?.collections["shared-route-legs"].find(row => row.id === legId)?.title.ar ??
      confirmed?.dataset.collections["shared-route-legs"].find(row => row.id === legId)?.title.ar ?? legId,
    journeys: usages.map(({ routeId, personId, segmentId }) => {
      const route = dataset?.collections.routes.find(row => row.id === routeId) ?? confirmed?.dataset.collections.routes.find(row => row.id === routeId);
      const person = dataset?.collections.characters.find(row => row.id === personId) ??
        confirmed?.dataset.collections.characters.find(row => row.id === personId);
      return { key: `${routeId}/${personId}/${segmentId}`, label: `${route?.title.ar ?? routeId} · ${person?.name.ar ?? personId} · ${segmentId}` };
    }),
  }));
  const rollback = mapFeatureRollback(draft.data?.history, published.data?.revision);
  const rollbackTarget = rollback?.revision;
  const loadError = published.isError || (writable && draft.isError);

  useEffect(() => () => detachUnload.current?.(), []);

  function attachSession(next: StudioEditingSession | null) {
    detachUnload.current?.();
    session.current = next;
    detachUnload.current = next?.watchBrowserUnload(window);
  }

  function stage(active: StudioEditingSession, next: StudioDataset) {
    active.edit(next);
    setWorking(active.hasUnsavedChanges ? next : null);
    if (!active.hasUnsavedChanges) attachSession(null);
  }

  function changeRecord<K extends "maps" | "map-styles" | "label-styles" | "settings">(collection: K, record: StudioRecord<K>) {
    if (!confirmed || !dataset || locked.current || conflict) return;
    if (!session.current) attachSession(new StudioEditingSession(confirmed));
    const active = session.current;
    if (active) stage(active, upsertStudioRecord(dataset, collection, record));
  }

  function stageDataset(next: StudioDataset, kind: "location" | "region" | "workbench" | "route"): boolean {
    if (!confirmed || !dataset || locked.current || conflict) return false;
    const validation = validateDataset(next);
    if (!validation.ok) {
      const messages = { location: "راجع الحقول المرتبطة بالموقع.", region: "راجع الحقول المرتبطة بالإقليم.",
        workbench: "راجع حقول السجل وعلاقاته.", route: "راجع المسار ومحطاته قبل إضافته إلى التغييرات." };
      setNotice({ kind: "error", message: messages[kind], issues: validation.issues });
      return false;
    }
    if (!session.current) attachSession(new StudioEditingSession(confirmed));
    if (!session.current) return false;
    stage(session.current, next);
    setNotice(undefined);
    return true;
  }

  function changeLabel(id: string, label: MapRecord["label"]) {
    const record = dataset?.collections.maps.find(map => map.id === id);
    if (record) changeRecord("maps", { ...record, label });
  }

  function appearanceSettings() {
    if (!dataset || !historicalMapId) return;
    const now = new Date().toISOString();
    return dataset.collections.settings[0] ?? {
      id: "studio-settings", schemaVersion: 1, createdAt: now, updatedAt: now, revision: 1,
      editorialStatus: "draft", defaultMapId: historicalMapId, language: "ar", calendar: "hijri", timelineMode: "historical-progress",
    } satisfies StudioRecord<"settings">;
  }

  function setLocationAppearance(locationAppearance: LocationStyleSettings | undefined) {
    const settings = appearanceSettings();
    if (settings) changeRecord("settings", { ...settings, locationAppearance });
  }

  function setAtlasDisplay(atlasDisplay: AtlasDisplay | undefined) {
    const settings = appearanceSettings();
    if (settings) changeRecord("settings", { ...settings, atlasDisplay });
  }

  function setAppearanceDefault(collection: "map-styles" | "label-styles", id: string, mode: BasemapMode) {
    const settings = appearanceSettings();
    if (!settings) return;
    if (collection === "map-styles") {
      changeRecord("settings", { ...settings, mapStyleIdsByMode: { ...settings.mapStyleIdsByMode, [mode]: id } });
    } else {
      changeRecord("settings", { ...settings, defaultLabelStyleId: id });
    }
  }

  function report(error: unknown) {
    if (error instanceof StudioDataError) {
      if (error.code === "stale_workspace" || error.code === "stale_record") {
        setConflict("stale");
        setNotice({ kind: "error", message: "تغيّرت مساحة العمل. حمّل أحدث نسخة لمراجعة تعديلاتك." });
        return;
      }
      if (error.issues?.length) {
        setNotice({ kind: "error", message: "تعذّرت العملية بسبب حقول غير صالحة.", issues: error.issues });
        return;
      }
    }
    setNotice({ kind: "error", message: "تعذّرت العملية. تحقق من تشغيل الاستوديو وحاول مرة أخرى." });
  }

  async function perform(task: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setNotice(undefined);
    try { await task(); }
    catch (error) { report(error); }
    finally {
      locked.current = false;
      setBusy(false);
    }
  }

  async function save() {
    const active = session.current;
    if (!active || !working || !draft.data || !writable || issues.length || conflict) return;
    const previous = draft.data;
    const candidate = working;
    if (sharedImpacts.length && !window.confirm(["هل تؤكد تعديل المراحل المشتركة التالية؟", ...sharedImpactLabels.map(leg =>
      [leg.name, ...(leg.journeys.length ? leg.journeys.map(journey => journey.label) : ["لا توجد رحلات مرتبطة."])].join("\n"))].join("\n\n"))) return;
    const editedKeys = active.preview().map(({ collection, id }) => entityKey(collection, id));
    await perform(async () => {
      const saved = await active.save(async command => {
        await queryClient.cancelQueries({ queryKey: draftQuery.queryKey });
        queryClient.setQueryData(draftQuery.queryKey, { ...previous, dataset: candidate });
        try { return await studio.mutate(sharedImpacts.length ? { ...command, sharedLegConfirmations: sharedImpacts } : command); }
        catch (error) {
          queryClient.setQueryData(draftQuery.queryKey, previous);
          throw error;
        }
      });
      queryClient.setQueryData(draftQuery.queryKey, saved);
      attachSession(null);
      setWorking(null);
      onSaved(editedKeys);
      setNotice({ kind: "info", message: "حُفظت المسودة محليًا." });
    });
  }

  async function publish() {
    if (!draft.data || !writable || working || conflict || !savedChanges.length || publicationBlockers.length ||
      regionPublicationIssues.length || workbenchPublicationIssues.length || routeIssues.length || locked.current) return;
    if (!window.confirm("هل تريد نشر المسودة المحفوظة في مساحة العمل المحلية؟")) return;
    const baseRevision = draft.data.workspaceRevision;
    await perform(async () => {
      const saved = await studio.mutate({ operation: "publish", baseRevision, appearanceOnly: publishingAppearance ? true : undefined });
      const publication = saved.history?.find(entry => entry.revision === saved.workspaceRevision && entry.operation === "publish");
      queryClient.setQueryData(draftQuery.queryKey, saved);
      if (publication) {
        const snapshot: StudioSnapshot = {
          ...saved, kind: "published", revision: publication.publishedRevision, history: undefined,
        };
        queryClient.setQueryData(publishedQuery.queryKey, snapshot);
      } else {
        queryClient.setQueryData(publishedQuery.queryKey, await studio.read("published"));
      }
      setNotice({ kind: "info", message: "نُشرت المسودة محليًا." });
    });
  }

  async function rollbackPublication() {
    if (!draft.data || !writable || working || conflict || rollbackTarget === undefined || locked.current) return;
    if (!window.confirm("هل تريد استعادة النسخة المنشورة السابقة؟ ستبقى المسودة المحفوظة متاحة.")) return;
    const baseRevision = draft.data.workspaceRevision;
    await perform(async () => {
      const saved = await studio.mutate({ operation: "rollback-publication", baseRevision, publishedRevision: rollbackTarget });
      queryClient.setQueryData(draftQuery.queryKey, saved);
      queryClient.setQueryData(publishedQuery.queryKey, await studio.read("published"));
      setNotice({ kind: "info", message: "استُعيدت النسخة المنشورة السابقة." });
    });
  }

  function acceptLatest(review: ConflictReview) {
    queryClient.setQueryData(publishedQuery.queryKey, review.published);
    queryClient.setQueryData(draftQuery.queryKey, review.draft);
    setConflict(undefined);
  }

  async function loadLatest() {
    await perform(async () => {
      const [latestDraft, latestPublished] = await Promise.all([studio.read("draft"), studio.read("published")]);
      if (latestDraft.workspaceRevision !== latestPublished.workspaceRevision) {
        setNotice({ kind: "error", message: "تغيّرت مساحة العمل أثناء التحميل. حاول مجددًا." });
        return;
      }
      const pending = reviewDraftChanges(session.current?.preview() ?? [], latestDraft.dataset);
      const review = { published: latestPublished, draft: latestDraft, pending };
      if (pending.length) setConflict(review);
      else {
        acceptLatest(review);
        setNotice({ kind: "info", message: "حُمّلت أحدث نسخة." });
      }
    });
  }

  function reapply() {
    if (!conflict || conflict === "stale" || locked.current) return;
    if (conflict.pending.some(record => record.blocked)) return;
    const active = new StudioEditingSession(conflict.draft);
    attachSession(active);
    stage(active, reapplyDraftChanges(conflict.draft.dataset, conflict.pending));
    acceptLatest(conflict);
    setNotice({ kind: "info", message: "أُعيد تطبيق التعديلات في المحرر." });
  }

  async function discard() {
    if (!session.current || locked.current) return;
    if (!await session.current.discard(() => window.confirm("هل تريد تجاهل التعديلات غير المحفوظة؟"))) return;
    setWorking(null);
    attachSession(null);
    if (conflict && conflict !== "stale") acceptLatest(conflict);
    setNotice({ kind: "info", message: "أُهملت التعديلات غير المحفوظة." });
  }

  function download() {
    if (!dataset) return;
    try {
      const { filename, file } = studio.exportProposal(dataset);
      const href = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = href;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
      setNotice({ kind: "info", message: "جُهّز ملف JSON للتنزيل." });
    } catch (error) { report(error); }
  }

  return {
    dataset, confirmed, published: published.data, changes, writable, loadError,
    isLoading: !confirmed && !loadError, dirty: !!working, busy, conflict, notice, issues, publicationBlockers,
    regionPublicationIssues, workbenchPublicationIssues, routeIssues, sharedImpactLabels,
    canSave: writable && !!working && !issues.length && !busy && !conflict,
    canPublish: writable && !working && savedChanges.length > 0 && !publicationBlockers.length &&
      !regionPublicationIssues.length && !workbenchPublicationIssues.length && !routeIssues.length && !busy && !conflict,
    changeLabel, changeRecord, stageLocation: (next: StudioDataset) => stageDataset(next, "location"),
    stageRegion: (next: StudioDataset) => stageDataset(next, "region"),
    stageWorkbench: (next: StudioDataset) => stageDataset(next, "workbench"),
    stageRoute: (next: StudioDataset) => stageDataset(next, "route"),
    setAppearanceDefault, setLocationAppearance, setAtlasDisplay, save, publish, discard, download, loadLatest, reapply,
    rollbackTarget, rollbackIncludesRegions: rollback?.regions || rollback?.atlas,
    rollbackIncludesWorkbench: rollback?.workbench || rollback?.routes, rollbackPublication,
    dismissNotice: () => setNotice(undefined),
    retry: () => { void (published.isError ? published.refetch() : draft.refetch()); },
  };
}

export type AdminDraft = ReturnType<typeof useAdminDraft>;
