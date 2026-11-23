"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { datasetDiff } from "../domain/data-transfer";
import { localized } from "../domain/data-values";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { createStudioClient } from "../services/studio/client";
import { StudioDataError } from "../services/studio/data-error";
import { StudioEditingSession } from "../services/studio/editing-session";
import type { StudioSnapshot } from "../services/studio/protocol";
import { entityKey } from "./admin-entities";

const studio = createStudioClient();
const publishedQuery = studio.snapshotQuery("published");
const draftQuery = studio.snapshotQuery("draft");
const querySettings = { staleTime: Infinity, retry: false, refetchOnWindowFocus: false };
type MapRecord = StudioRecord<"maps">;
type Notice = { kind: "info" | "error"; message: string; issues?: StudioDataError["issues"] };
type ConflictReview = {
  draft: StudioSnapshot;
  published: StudioSnapshot;
  pending: Pick<MapRecord, "id" | "label">[];
};

function replaceLabels(dataset: StudioDataset, updates: Map<string, MapRecord["label"]>): StudioDataset {
  return {
    ...dataset,
    collections: {
      ...dataset.collections,
      maps: dataset.collections.maps.map(record => {
        const label = updates.get(record.id);
        return label ? { ...record, label } : record;
      }),
    },
  };
}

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
  const changes = useMemo(() => publishedDataset && dataset ? datasetDiff(publishedDataset, dataset) : [],
    [publishedDataset, dataset]);
  const savedChanges = useMemo(() => publishedDataset && draft.data ? datasetDiff(publishedDataset, draft.data.dataset) : [],
    [publishedDataset, draft.data]);
  const validLabels = !working || working.collections.maps.every(record => localized.safeParse(record.label).success);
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

  function changeLabel(id: string, label: MapRecord["label"]) {
    if (!confirmed || !dataset || locked.current || conflict) return;
    if (!session.current) attachSession(new StudioEditingSession(confirmed));
    const active = session.current;
    if (active) stage(active, replaceLabels(dataset, new Map([[id, label]])));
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
    if (!active || !working || !draft.data || !writable || !validLabels || conflict) return;
    const previous = draft.data;
    const candidate = working;
    const editedKeys = active.preview().map(({ collection, id }) => entityKey(collection, id));
    await perform(async () => {
      const saved = await active.save(async command => {
        await queryClient.cancelQueries({ queryKey: draftQuery.queryKey });
        queryClient.setQueryData(draftQuery.queryKey, { ...previous, dataset: candidate });
        try { return await studio.mutate(command); }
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
    if (!draft.data || !writable || working || conflict || !savedChanges.length || locked.current) return;
    if (!window.confirm("هل تريد نشر المسودة المحفوظة في مساحة العمل المحلية؟")) return;
    const baseRevision = draft.data.workspaceRevision;
    await perform(async () => {
      const saved = await studio.mutate({ operation: "publish", baseRevision });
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
      const latestMaps = new Map(latestDraft.dataset.collections.maps.map(record => [record.id, record.label]));
      const pending = (session.current?.preview() ?? []).flatMap(({ collection, id, before, after }) => {
        if (collection !== "maps" || !before || !after || !("label" in before) || !("label" in after)) return [];
        const latest = latestMaps.get(id);
        if (!latest) return [{ id, label: after.label }];
        const ar = before.label.ar === after.label.ar ? latest.ar : after.label.ar;
        const en = before.label.en === after.label.en ? latest.en : after.label.en;
        return [{ id, label: en === undefined ? { ar } : { ar, en } }];
      });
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
    const latestIds = new Set(conflict.draft.dataset.collections.maps.map(record => record.id));
    if (conflict.pending.some(record => !latestIds.has(record.id))) return;
    const active = new StudioEditingSession(conflict.draft);
    attachSession(active);
    const updates = new Map(conflict.pending.map(record => [record.id, record.label]));
    stage(active, replaceLabels(conflict.draft.dataset, updates));
    acceptLatest(conflict);
    setNotice({ kind: "info", message: "أُعيد تطبيق الأسماء في المحرر." });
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
    isLoading: !confirmed && !loadError, dirty: !!working, busy, conflict, notice, validLabels,
    canSave: writable && !!working && validLabels && !busy && !conflict,
    canPublish: writable && !working && savedChanges.length > 0 && !busy && !conflict,
    changeLabel, save, publish, discard, download, loadLatest, reapply,
    dismissNotice: () => setNotice(undefined),
    retry: () => { void (published.isError ? published.refetch() : draft.refetch()); },
  };
}

export type AdminDraft = ReturnType<typeof useAdminDraft>;
