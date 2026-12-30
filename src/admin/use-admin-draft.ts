"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { includesAppearanceChanges, outsideAppearanceChanges, type BasemapMode } from "../domain/appearance";
import { canonicalJson, datasetContentDiff } from "../domain/data-transfer";
import { validateDataset } from "../domain/data-validation";
import type { LocationStyleSettings } from "../domain/location-appearance";
import { publicationEvidence, reviewKey, type ReviewDecision } from "../domain/editorial";
import { homeCurationCollection } from "../domain/home-curation-schema";
import { mapFeaturePublication } from "../domain/location-publication";
import { sharedLegImpacts } from "../domain/route-publication";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { editorSnapshotQuery, type StudioEditorPort } from "../services/studio/editor-port";
import { StudioDataError } from "../services/studio/data-error";
import { StudioEditingSession } from "../services/studio/editing-session";
import { mapFeatureRollback, type ImportReport, type StudioOperation, type StudioSnapshot } from "../services/studio/protocol";
import type { AtlasDisplay } from "../domain/atlas-display";
import { entityKey } from "./admin-entities";
import { reapplyDraftChanges, reviewDraftChanges, upsertStudioRecord } from "./draft-conflicts";

const querySettings = { staleTime: Infinity, retry: false, refetchOnWindowFocus: false };
type MapRecord = StudioRecord<"maps">;
type Notice = { kind: "info" | "error"; message: string; issues?: StudioDataError["issues"] };
type ConflictReview = {
  draft: StudioSnapshot;
  published: StudioSnapshot;
  pending: ReturnType<typeof reviewDraftChanges>;
};

export function useAdminDraft(studio: StudioEditorPort, onSaved: (keys: string[]) => void) {
  const queryClient = useQueryClient();
  const publishedQuery = editorSnapshotQuery(studio, "published");
  const draftQuery = editorSnapshotQuery(studio, "draft");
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
  const featureScope = useMemo(() => draft.data && mapFeaturePublication(savedChanges, draft.data.dataset, publishedDataset),
    [draft.data, savedChanges, publishedDataset]);
  const publishingAppearance = !featureScope && includesAppearanceChanges(savedChanges);
  const versionChanged = !!draft.data && !!publishedDataset && draft.data.dataset.schemaVersion !== publishedDataset.schemaVersion;
  const publicationBlockers = featureScope?.blockers ?? (publishingAppearance ? outsideAppearanceChanges(savedChanges, historicalMapId) : []);
  const evidence = useMemo(() => draft.data && publishedDataset && publicationEvidence(savedChanges, publishedDataset, draft.data.dataset),
    [savedChanges, draft.data, publishedDataset]);
  const reviewItems = evidence ? evidence.items : [];
  const decisions = useMemo(() => new Map(draft.data?.reviews?.filter(review => review.target.collection !== homeCurationCollection ||
    review.target.kind === "delete" || canonicalJson(review.curationClosure) === canonicalJson(evidence?.curationClosure))
    .map(review => [reviewKey(review.target), review])), [draft.data, evidence]);
  const statuses = useMemo(() => {
    const result = new Map<string, StudioRecord<"characters">["editorialStatus"]>();
    for (const { target, before, after } of evidence ? evidence.items : []) {
      if (before !== after) result.set(entityKey(target.collection, target.id), decisions.get(reviewKey(target))?.status ?? "draft");
    }
    if (working && confirmed) {
      for (const { collection, id } of datasetContentDiff(confirmed.dataset, working)) result.set(entityKey(collection, id), "draft");
    }
    return result;
  }, [evidence, decisions, working, confirmed]);
  const pendingReviews = reviewItems.filter(({ target }) => decisions.get(reviewKey(target))?.status !== "approved").length;
  const reviewEnabled = writable && !!draft.data && !working && !conflict && !busy;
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

  function stageDataset(next: StudioDataset, kind: "location" | "region" | "workbench" | "route" | "binding" | "curation", base?: StudioDataset): boolean {
    if (!confirmed || !dataset || locked.current || conflict) return false;
    if (base && base !== dataset) {
      const pending = reviewDraftChanges(datasetContentDiff(base, next), dataset);
      if (pending.some(change => change.blocked || change.overlapping)) {
        setNotice({ kind: "error", message: "تغيّرت بيانات مرتبطة بهذا المحرر أثناء العمل. بقيت مدخلاتك هنا. راجع أحدث نسخة قبل تجاهل التعديلات أو إعادة إدخالها." });
        return false;
      }
      next = reapplyDraftChanges(dataset, pending);
    }
    const validation = validateDataset(next);
    if (!validation.ok) {
      const messages = { location: "راجع الحقول المرتبطة بالموقع.", region: "راجع الحقول المرتبطة بالإقليم.",
        workbench: "راجع حقول السجل وعلاقاته.", route: "راجع المسار ومحطاته قبل إضافته إلى التغييرات.",
        binding: "راجع المعرّف الخارجي والسجلات المرتبطة والاستشهادات.", curation: "راجع حقول المختارات ومسارات الاستكشاف." };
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
      if (error.code === "unsupported_writer_version" || error.code === "review_stale") {
        setNotice({ kind: "error", message: error.code === "review_stale" ? "تغيّر سجل مرتبط بالمختارات. أعد إرسال النسخة للمراجعة."
          : "تتطلب مساحة العمل محرّرًا يدعم الإصدار السابع." });
        void queryClient.invalidateQueries({ queryKey: draftQuery.queryKey });
        return;
      }
      if (error.issues?.length) {
        setNotice({ kind: "error", message: error.code === "invalid_record_input" ? error.message : "تعذّرت العملية بسبب حقول غير صالحة.", issues: error.issues });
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
    if (sharedImpacts.length && !window.confirm(["هل تؤكد تعديل المراحل المشتركة التالية؟", ...sharedImpactLabels.map(leg =>
      [leg.name, ...(leg.journeys.length ? leg.journeys.map(journey => journey.label) : ["لا توجد رحلات مرتبطة."])].join("\n"))].join("\n\n"))) return;
    const editedKeys = active.preview().map(({ collection, id }) => entityKey(collection, id));
    await perform(async () => {
      const saved = await active.save(async command => {
        await queryClient.cancelQueries({ queryKey: draftQuery.queryKey });
        return studio.mutate(sharedImpacts.length ? { ...command, sharedLegConfirmations: sharedImpacts } : command);
      });
      queryClient.setQueryData(draftQuery.queryKey, saved);
      attachSession(null);
      setWorking(null);
      onSaved(editedKeys);
      setNotice({ kind: "info", message: "حُفظت المسودة محليًا." });
    });
  }

  async function publish() {
    if (!draft.data || !writable || working || conflict || (!savedChanges.length && !versionChanged) || publicationBlockers.length ||
      !evidence || evidence.regions.length || evidence.workbench.length || evidence.locations.length || evidence.routes.length || evidence.curation.length ||
      pendingReviews || locked.current) return;
    if (!window.confirm("نشر المسودة " + draft.data.revision + " على الخريطة العامة المحلية بدل المراجعة " +
      published.data?.revision + "؟ ستبقى المسودة المحفوظة متاحة.")) return;
    const baseRevision = draft.data.workspaceRevision;
    await perform(async () => {
      const saved = await studio.mutate({ operation: "publish", baseRevision, appearanceOnly: publishingAppearance ? true : undefined });
      const publication = saved.history?.find(entry => entry.revision === saved.workspaceRevision && entry.operation === "publish");
      queryClient.setQueryData(draftQuery.queryKey, saved);
      if (publication && saved.dataset.schemaVersion < 7) {
        const snapshot: StudioSnapshot = {
          ...saved, kind: "published", revision: publication.publishedRevision, history: undefined, reviews: undefined,
        };
        queryClient.setQueryData(publishedQuery.queryKey, snapshot);
      } else {
        queryClient.setQueryData(publishedQuery.queryKey, await studio.read("published"));
      }
      setNotice({ kind: "info", message: "نُشرت المسودة محليًا." });
    });
  }

  async function review(command: Omit<Extract<StudioOperation, { operation: "review" }>, "operation" | "baseRevision">) {
    if (!reviewEnabled || !draft.data) return;
    const baseRevision = draft.data.workspaceRevision;
    await perform(async () => {
      const snapshot = await studio.mutate({ operation: "review", baseRevision, ...command });
      queryClient.setQueryData(draftQuery.queryKey, snapshot);
      setNotice({ kind: "info", message: "حُفظ قرار المراجعة." });
    });
  }

  async function previewImport(input: string) {
    if (!reviewEnabled || !draft.data) return;
    const baseRevision = draft.data.workspaceRevision;
    let result: { report: ImportReport; dataset: unknown } |
      { issues: NonNullable<StudioDataError["issues"]> } | undefined;
    await perform(async () => {
      let incoming: unknown;
      try { incoming = JSON.parse(input); }
      catch {
        result = { issues: [{ collection: null, recordId: null, path: [], code: "invalid_json",
          message: "The file is not valid JSON." }] };
        return;
      }
      try {
        result = { report: await studio.previewImport(
          { operation: "preview-import", baseRevision, dataset: incoming }), dataset: incoming };
      } catch (error) {
        // Import validation issues belong beside the file control, with
        // the unchanged-data guarantee, not in a transient notice.
        if (error instanceof StudioDataError && error.issues?.length) result = { issues: error.issues };
        else throw error;
      }
    });
    return result;
  }

  async function applyImport(preview: { report: ImportReport; dataset: unknown }) {
    if (!reviewEnabled || !draft.data || draft.data.workspaceRevision !== preview.report.baseRevision) return false;
    let applied = false;
    await perform(async () => {
      const { baseRevision, fingerprint } = preview.report;
      const saved = await studio.mutate({ operation: "apply-import", baseRevision, fingerprint, dataset: preview.dataset });
      queryClient.setQueryData(draftQuery.queryKey, saved);
      applied = true;
      setNotice({ kind: "info", message: "طُبّقت المعاينة على المسودة المحفوظة للمراجعة." });
    });
    return applied;
  }

  async function restoreDraft(draftRevision: number) {
    if (!reviewEnabled || !draft.data || draftRevision >= draft.data.revision ||
        !window.confirm("استعادة محتوى المسودة " + draftRevision + " في مراجعة جديدة؟ ستبقى المسودة " +
          draft.data.revision + " في سجل الاستعادة وتظل النسخة المنشورة كما هي.")) return;
    const baseRevision = draft.data.workspaceRevision;
    await perform(async () => {
      const saved = await studio.mutate({ operation: "rollback", baseRevision, draftRevision });
      queryClient.setQueryData(draftQuery.queryKey, saved);
      setNotice({ kind: "info", message: "استُعيدت المراجعة إلى مسودة جديدة." });
    });
  }

  function recordStatus(collection: ReviewDecision["target"]["collection"], id: string) {
    return statuses.get(entityKey(collection, id)) ?? "published";
  }

  function savedRecordStatus(collection: ReviewDecision["target"]["collection"], id: string) {
    const item = reviewItems.find(({ target }) => target.collection === collection && target.id === id);
    return item ? decisions.get(reviewKey(item.target))?.status ?? "draft" : "published";
  }

  async function rollbackPublication() {
    if (!draft.data || !writable || working || conflict || rollbackTarget === undefined || locked.current) return;
    if (!window.confirm("استعادة محتوى النسخة المنشورة " + rollbackTarget + " بدل المراجعة " + published.data?.revision +
      "؟ ستبقى المسودة المحفوظة " + draft.data.revision + " متاحة.")) return;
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

  function reapply(useWorkingCuration = false) {
    if (!conflict || conflict === "stale" || locked.current) return;
    if (conflict.pending.some(record => record.blocked)) return;
    if (!useWorkingCuration && conflict.pending.some(record => record.collection === homeCurationCollection && record.overlapping)) return;
    const candidate = reapplyDraftChanges(conflict.draft.dataset, conflict.pending, useWorkingCuration);
    const checked = validateDataset(candidate);
    if (!checked.ok) {
      setNotice({ kind: "error", message: "تعذّرت إعادة التطبيق بسبب سجلات مرتبطة. بقيت تعديلاتك متاحة.", issues: checked.issues });
      return;
    }
    const active = new StudioEditingSession(conflict.draft);
    attachSession(active);
    stage(active, checked.data);
    acceptLatest(conflict);
    setNotice({ kind: "info", message: "أُعيد تطبيق التعديلات في المحرر." });
  }

  async function discard() {
    if (!session.current || locked.current) return;
    const preserved = conflict && conflict !== "stale" ? conflict.draft : confirmed;
    if (!await session.current.discard(() => window.confirm("تجاهل التعديلات غير المحفوظة؟ ستبقى " +
      (writable ? "المسودة المحفوظة " : "النسخة المنشورة ") + preserved?.revision + " متاحة."))) return;
    setWorking(null);
    attachSession(null);
    if (conflict && conflict !== "stale") acceptLatest(conflict);
    setNotice({ kind: "info", message: "أُهملت التعديلات غير المحفوظة." });
  }

  function download(kind?: "draft" | "published") {
    const snapshot = kind === "draft" ? draft.data : kind === "published" ? published.data : undefined;
    const content = kind ? snapshot?.dataset : dataset;
    if (!content) return;
    try {
      const { filename, file } = studio.exportProposal(content);
      const href = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = href;
      link.download = snapshot ? `historical-map-studio-${snapshot.kind}-${snapshot.revision}.json` : filename;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
      setNotice({ kind: "info", message: "جُهّز ملف JSON للتنزيل." });
    } catch (error) { report(error); }
  }

  return {
    dataset, confirmed, published: published.data, changes, savedChangeCount: savedChanges.length, writable, loadError, reportError: report,
    isLoading: !confirmed && !loadError, dirty: !!working, busy, conflict, notice, issues, publicationBlockers,
    evidence, reviewItems, decisions, pendingReviews, reviewEnabled, recordStatus, savedRecordStatus, statuses, sharedImpactLabels,
    review, previewImport, applyImport, restoreDraft, versionChanged,
    readDraftRevision: studio.readDraftRevision,
    canSave: writable && !!working && !issues.length && !busy && !conflict,
    canPublish: writable && !working && (savedChanges.length > 0 || versionChanged) && !publicationBlockers.length &&
      !!evidence && !evidence.regions.length && !evidence.workbench.length && !evidence.routes.length &&
      !evidence.locations.length && !evidence.curation.length && !pendingReviews && !busy && !conflict,
    changeLabel, changeRecord, stageLocation: (next: StudioDataset, base?: StudioDataset) => stageDataset(next, "location", base),
    stageRegion: (next: StudioDataset, base?: StudioDataset) => stageDataset(next, "region", base),
    stageWorkbench: (next: StudioDataset, base?: StudioDataset) => stageDataset(next, "workbench", base),
    stageRoute: (next: StudioDataset, base?: StudioDataset) => stageDataset(next, "route", base),
    stageBinding: (next: StudioDataset, base?: StudioDataset) => stageDataset(next, "binding", base),
    stageCuration: (next: StudioDataset, base?: StudioDataset) => stageDataset(next, "curation", base),
    setAppearanceDefault, setLocationAppearance, setAtlasDisplay, save, publish, discard, download, loadLatest, reapply,
    rollbackTarget, rollbackIncludesRegions: rollback?.regions || rollback?.atlas,
    rollbackIncludesWorkbench: rollback?.workbench || rollback?.routes || rollback?.bindings || (rollback?.editorial &&
      !draft.data?.history?.find(entry => entry.revision === published.data?.revision)?.locationPublication), rollbackPublication,
    dismissNotice: () => setNotice(undefined),
    retry: () => { void (published.isError ? published.refetch() : draft.refetch()); },
  };
}

export type AdminDraft = ReturnType<typeof useAdminDraft>;
