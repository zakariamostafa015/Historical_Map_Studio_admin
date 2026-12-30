import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, open, readFile, rename, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { z } from "zod";
import { outsideAppearanceChanges } from "../../domain/appearance";
import { canonicalJson, datasetContentDiff, datasetDiff, previewImport, recordContent } from "../../domain/data-transfer";
import { validateDataset } from "../../domain/data-validation";
import { publicationEvidence, reviewKey } from "../../domain/editorial";
import { curationMediaIds, homeMediaRights, homeRecord, projectHome, type CurationDependency } from "../../domain/home-curation";
import { homeCurationCollection, type HomePlacement, type HomeStep } from "../../domain/home-curation-schema";
import { mapFeaturePublication } from "../../domain/location-publication";
import { sharedLegImpacts } from "../../domain/route-publication";
import { bindingCollection, collectionRecords, datasetSchema, eventRelationCollection, recordSchemas, relationshipCollection, routeStopEventCollection,
  type StudioDataset, type StudioRecord } from "../../domain/studio-data";
import { evidenceReplacementIssues, workbenchContent } from "../../domain/workbench";
import { StudioDataError } from "./data-error";
import { publicDataset } from "./public-dataset";
import { mapFeatureRollback, logEntrySchema, reviewDecisionSchema, workspaceRevision, type DraftChange, type ImportReport, type SnapshotKind, type StudioOperation, type StudioSnapshot } from "./protocol";

const generationId = z.uuid();
const pointerSchema = z.strictObject({ active: generationId });
const generationSchema = z.strictObject({
  id: generationId,
  previous: generationId.nullable(),
  revision: workspaceRevision,
  draft: z.strictObject({ revision: workspaceRevision, dataset: datasetSchema }),
  published: z.strictObject({ revision: workspaceRevision, dataset: datasetSchema }),
  history: z.array(logEntrySchema),
  reviews: z.array(reviewDecisionSchema).optional(),
  writerDatasetFloor: z.literal(7).optional(),
});

type Generation = z.infer<typeof generationSchema>;
type StoredSnapshot = { revision: number; dataset: StudioDataset };
type State = Omit<Generation, "id" | "draft" | "published"> & {
  id: string | null; draft: StoredSnapshot; published: StoredSnapshot;
};

type WorkspaceIO = { beforeActivate?: () => Promise<void>; now?: () => string };

function missing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

async function readJson(path: string): Promise<unknown> {
  const entry = await lstat(path);
  if (!entry.isFile() || entry.isSymbolicLink()) throw new Error("Expected a regular workspace file");
  return JSON.parse(await readFile(path, "utf8"));
}

async function writeNewFile(path: string, value: unknown): Promise<void> {
  const file = await open(path, "wx");
  try {
    await file.writeFile(canonicalJson(value), "utf8");
    await file.sync();
  } finally {
    await file.close();
  }
}

function corruptWorkspace(): StudioDataError {
  return new StudioDataError(500, "corrupt_workspace", "The local workspace could not be read. Preserve its files and follow the recovery instructions.");
}

function snapshot(state: State, kind: SnapshotKind): StudioSnapshot {
  return {
    kind, writable: true, revision: state[kind].revision, workspaceRevision: state.revision,
    dataset: state[kind].dataset,
    ...(kind === "draft" ? { history: state.history, reviews: state.reviews ?? [] } : {}),
  };
}

function getImport(base: StudioDataset, input: unknown) {
  const checked = previewImport(base, input);
  if (checked.ok) return checked;
  const conflict = checked.issues.some(({ code }) => code === "conflicting_id");
  throw new StudioDataError(conflict ? 409 : 422, "invalid_import", "The dataset could not be imported.", checked.issues);
}

function validateCandidate(candidate: StudioDataset): StudioDataset {
  const checked = validateDataset(candidate);
  if (!checked.ok) throw new StudioDataError(422, "invalid_dataset", "The changes would create an invalid dataset.", checked.issues);
  return checked.data;
}

function unchangedWithNewId(before: (HomePlacement | HomeStep)[], after: (HomePlacement | HomeStep)[]) {
  const oldIds = new Set(before.map(({ id }) => id));
  const newIds = new Set(after.map(({ id }) => id));
  const content = (row: HomePlacement | HomeStep) => canonicalJson(Object.fromEntries(Object.entries(row).filter(([key]) => key !== "id")));
  const removed = new Set(before.filter(({ id }) => !newIds.has(id)).map(content));
  return after.some(row => !oldIds.has(row.id) && removed.has(content(row)));
}

function requireStableHomeIds(before: StudioDataset, next: StudioDataset) {
  const items = homeRecord(before)?.items ?? [];
  const replacement = homeRecord(next)?.items ?? [];
  if (unchangedWithNewId(items, replacement) || replacement.some(item => {
    const prior = items.find(row => row.id === item.id);
    return item.kind === "path" && prior?.kind === "path" && unchangedWithNewId(prior.steps, item.steps);
  })) throw new StudioDataError(422, "id_mismatch", "Keep the existing ID when editing a Home placement or step.");
}

function restoreDataset(current: StudioDataset, backup: StudioDataset, revision: number, at: string): StudioDataset {
  const restored = structuredClone(backup);
  for (const change of datasetDiff(current, restored)) {
    if (!change.after) continue;
    const records = collectionRecords(restored, change.collection);
    const index = records.findIndex(({ id }) => id === change.id);
    const record = records[index];
    records[index] = {
      ...record,
      revision: Math.max(revision + 1, record.revision + 1, (change.before?.revision ?? 0) + 1),
      updatedAt: new Date(Math.max(Date.parse(at), Date.parse(record.updatedAt), Date.parse(change.before?.updatedAt ?? at))).toISOString(),
    };
  }
  return validateCandidate(restored);
}

function editDraft(base: StudioDataset, changes: DraftChange[], nextRevision: number, at: string): StudioDataset {
  const candidate = structuredClone(base);
  const seen = new Set<string>();
  function revised(record: StudioRecord, previous?: StudioRecord) {
    return {
      ...record,
      revision: previous ? Math.max(previous.revision + 1, nextRevision + 1) : nextRevision + 1,
      createdAt: previous?.createdAt ?? at,
      updatedAt: new Date(Math.max(Date.parse(at), Date.parse(previous?.updatedAt ?? at))).toISOString(),
    };
  }
  for (const change of changes) {
    const { collection, id, expectedRevision } = change;
    if (collection === bindingCollection && candidate.schemaVersion === 1) {
      throw new StudioDataError(422, "binding_requires_v2", "Upgrade the draft to version 2 before editing identity bindings.");
    }
    if (collection === relationshipCollection && candidate.schemaVersion < 4) {
      throw new StudioDataError(422, "genealogy_requires_v4", "Upgrade the draft to version 4 before editing family claims.", [
        { collection, recordId: id, path: [], code: "genealogy_requires_v4", message: "Upgrade the draft to version 4." },
      ]);
    }
    if (collection === eventRelationCollection && candidate.schemaVersion < 5) {
      const message = "Upgrade the draft to version 5 before editing event relations.";
      throw new StudioDataError(422, "event_relations_require_v5", message, [
        { collection, recordId: id, path: [], code: "event_relations_require_v5", message },
      ]);
    }
    if (collection === routeStopEventCollection && candidate.schemaVersion < 6) {
      const message = "Upgrade the draft to version 6 before editing journey stop event links.";
      throw new StudioDataError(422, "stop_events_require_v6", message, [
        { collection, recordId: id, path: [], code: "stop_events_require_v6", message },
      ]);
    }
    const key = `${collection}/${id}`;
    if (seen.has(key)) throw new StudioDataError(422, "duplicate_change", "Submit at most one change per record.", [
      { collection, recordId: id, path: ["id"], code: "duplicate_change", message: "This change repeats the same record." },
    ]);
    seen.add(key);

    const records = collectionRecords(candidate, collection);
    const index = records.findIndex((record) => record.id === id);
    const previous = records[index];
    if ((previous?.revision ?? null) !== expectedRevision) {
      throw new StudioDataError(409, "stale_record", "The record changed. Reload before saving.", [
        { collection, recordId: id, path: ["revision"], code: "stale_record", message: "The revision no longer matches." },
      ]);
    }
    if (change.kind === "delete") {
      records.splice(index, 1);
      continue;
    }

    const parsed = recordSchemas[collection].safeParse(change.record);
    if (!parsed.success) throw new StudioDataError(422, "invalid_record", "The record has invalid fields.",
      parsed.error.issues.map(({ path, code, message }) => ({
        collection, recordId: id, path: path.map((part) => typeof part === "symbol" ? String(part) : part), code, message,
      })));
    if (collection === "characters" && candidate.schemaVersion < 3 && "profile" in parsed.data && parsed.data.profile) {
      throw new StudioDataError(422, "profile_requires_v3", "Upgrade the draft to version 3 before editing structured profiles.", [
        { collection, recordId: id, path: ["profile"], code: "profile_requires_v3", message: "Upgrade the draft to version 3." },
      ]);
    }
    if (parsed.data.id !== id) throw new StudioDataError(422, "id_mismatch", "The record ID must match the change target.", [
      { collection, recordId: id, path: ["id"], code: "id_mismatch", message: "Use the target record ID." },
    ]);
    const record = revised(parsed.data, previous);
    if (previous) records[index] = record;
    else records.push(record);
  }
  // Approvals name a leg revision, so changes to a vertex's evidence also
  // advance its owner's revision, even when the coordinates stay the same.
  const priorPoints = new Map(base.collections["route-waypoints"].map(point => [point.id, point]));
  const nextPoints = new Map(candidate.collections["route-waypoints"].map(point => [point.id, point]));
  for (const change of changes) {
    if (change.collection !== "route-waypoints") continue;
    const before = priorPoints.get(change.id);
    const after = nextPoints.get(change.id);
    if (before && after && canonicalJson(recordContent(before)) === canonicalJson(recordContent(after))) continue;
    for (const point of [before, after]) {
      if (!point) continue;
      const collection = point.sharedLegId ? "shared-route-legs" : "route-segments";
      const id = point.sharedLegId ?? point.segmentId;
      const key = `${collection}/${id}`;
      if (seen.has(key)) continue;
      const legs: StudioRecord[] = candidate.collections[collection];
      const index = legs.findIndex(leg => leg.id === id);
      if (index >= 0) legs[index] = revised(legs[index], legs[index]);
      seen.add(key);
    }
  }
  const validated = validateCandidate(candidate);
  if (changes.some(change => change.collection === homeCurationCollection)) requireStableHomeIds(base, validated);
  if (changes.some(change => change.kind === "upsert" && change.expectedRevision !== null &&
    (change.collection === "sources" || change.collection === "citations"))) {
    const evidenceIssues = evidenceReplacementIssues(datasetContentDiff(base, validated), base);
    if (evidenceIssues.length) throw new StudioDataError(422, "linked_evidence_replacement", "Create a replacement for linked evidence.", evidenceIssues);
  }
  return validated;
}

function sameClosure(before: CurationDependency[] | undefined, current: CurationDependency[]) {
  return before !== undefined && canonicalJson(before) === canonicalJson(current);
}

function recordReview(input: Extract<StudioOperation, { operation: "review" }>, state: State, at: string) {
  const { dataset: draft } = state.draft;
  const { dataset: published } = state.published;
  const evidence = publicationEvidence(datasetContentDiff(published, draft), published, draft);
  const active = new Set(evidence.items.map(({ target }) => reviewKey(target)));
  const reviews = new Map((state.reviews ?? []).map(review => [reviewKey(review.target), review]));
  const seen = new Set<string>();
  const reviewer = input.reviewer.trim();
  const notes = input.notes?.trim() || undefined;
  if (!reviewer || (input.decision === "reject" && !notes) || (input.decision === "approve" && !input.checklistConfirmed)) {
    throw new StudioDataError(422, "incomplete_review", "Enter the reviewer and confirm the checklist or provide a reason for rejection.");
  }
  for (const target of input.targets) {
    const key = reviewKey(target);
    if (!active.has(key)) throw new StudioDataError(409, "stale_record", "The saved review target changed.");
    if (seen.has(key)) throw new StudioDataError(422, "duplicate_review_target", "Each record may be reviewed once per request.");
    seen.add(key);
    const curation = target.collection === homeCurationCollection && target.kind === "upsert";
    const decision = reviews.get(key);
    const stale = decision && curation && !sameClosure(decision.curationClosure, evidence.curationClosure);
    if (stale && input.decision === "approve") {
      throw new StudioDataError(409, "review_stale", "A Home dependency changed. Submit the current candidate for review again.");
    }
    const previous = stale && input.decision === "submit" ? undefined : decision?.status;
    if (input.decision === "submit" ? previous && previous !== "rejected" : previous !== "in-review") {
      throw new StudioDataError(422, "invalid_review_transition", "Submit the saved record for review before making a decision.");
    }
    if (input.decision === "approve") {
      const issues = [...evidence.workbench, ...evidence.locations, ...evidence.regions, ...evidence.routes, ...evidence.curation]
        .filter(issue => issue.collection === target.collection && issue.recordId === target.id);
      if (issues.length) throw new StudioDataError(422, "invalid_review_evidence", "Resolve the record's evidence issues before approval.", issues);
    }
    const status = { submit: "in-review", approve: "approved", reject: "rejected" } as const;
    reviews.set(key, { target, status: status[input.decision], reviewer, notes, at,
      ...(curation && { curationClosure: stale && input.decision === "reject" ? decision.curationClosure : evidence.curationClosure }) });
  }
  return [...reviews.values()];
}

export class StudioWorkspace {
  private queue: Promise<unknown> = Promise.resolve();
  private readonly root: string;
  private readonly pointer: string;
  private readonly initial: State;

  constructor(root: string, seed: StudioDataset, private readonly io: WorkspaceIO = {}) {
    this.root = resolve(root);
    this.pointer = join(this.root, "active.json");
    this.initial = { id: null, previous: null, revision: 0, draft: { revision: 0, dataset: seed },
      published: { revision: 0, dataset: seed }, history: [], ...(seed.schemaVersion === 7 && { writerDatasetFloor: 7 }) };
  }

  private async checkRoot(): Promise<boolean> {
    try {
      const entry = await lstat(this.root);
      if (!entry.isDirectory() || entry.isSymbolicLink()) throw new Error("Expected a regular workspace directory");
      return true;
    } catch (error) {
      if (missing(error)) return false;
      throw error;
    }
  }

  private async readGeneration(id: string): Promise<Generation> {
    const generation = generationSchema.parse(await readJson(join(this.root, `generation-${generationId.parse(id)}.json`)));
    if (generation.id !== id || generation.history.length !== generation.revision
        || generation.history.at(-1)?.revision !== generation.revision
        || generation.draft.revision > generation.revision || generation.published.revision > generation.revision
        || (!generation.writerDatasetFloor && [generation.draft, generation.published].some(head => head.dataset.schemaVersion === 7))
        || !validateDataset(generation.draft.dataset).ok || !validateDataset(generation.published.dataset).ok) {
      throw corruptWorkspace();
    }
    return generation;
  }

  private async load(): Promise<State> {
    try {
      if (!await this.checkRoot()) return this.initial;
      const pointer = await readJson(this.pointer).catch((error: unknown) => {
        if (missing(error)) return undefined;
        throw error;
      });
      if (pointer === undefined) return this.initial;
      const active = await this.readGeneration(pointerSchema.parse(pointer).active);
      if (active.previous && !active.writerDatasetFloor) {
        const previous = await this.readGeneration(active.previous);
        if (previous.writerDatasetFloor) throw corruptWorkspace();
      }
      return active;
    } catch {
      throw corruptWorkspace();
    }
  }

  private async commit(next: State): Promise<void> {
    await mkdir(this.root, { recursive: true });
    await this.checkRoot();
    const id = randomUUID();
    const generation = join(this.root, `generation-${id}.json`);
    const temporaryPointer = join(dirname(this.pointer), `active-${id}.tmp`);
    try {
      await writeNewFile(generation, { ...next, id });
      await writeNewFile(temporaryPointer, { active: id });
      await this.io.beforeActivate?.();
      await rename(temporaryPointer, this.pointer);
    } catch (error) {
      // A process interruption can leave an unreferenced generation. Only the
      // active pointer and its predecessor chain determine committed history.
      await Promise.allSettled([rm(temporaryPointer, { force: true }), rm(generation, { force: true })]);
      throw error;
    }
  }

  private async previousDataset(state: State, kind: SnapshotKind, revision: number): Promise<StudioDataset> {
    if (revision > state[kind].revision) throw new StudioDataError(404, "unknown_revision", "No saved snapshot has that revision.");
    let generation = state;
    const seen = new Set<string>();
    try {
      while (generation.id && generation.revision >= revision && !seen.has(generation.id)) {
        if (generation[kind].revision === revision) return generation[kind].dataset;
        if (!generation.previous) {
          // Both initial snapshots shared the same seed. The oldest generation
          // can retain that original seed even after a newer app is installed.
          if (revision === 0 && generation.published.revision === 0) return generation.published.dataset;
          break;
        }
        seen.add(generation.id);
        const previous = await this.readGeneration(generation.previous);
        if (previous.revision !== generation.revision - 1) throw corruptWorkspace();
        generation = previous;
      }
    } catch {
      throw corruptWorkspace();
    }
    if (revision === 0 && !state.id) return this.initial[kind].dataset;
    throw new StudioDataError(404, "unknown_revision", "No saved snapshot has that revision.");
  }

  async read(kind: SnapshotKind, revision?: number): Promise<StudioSnapshot> {
    const state = await this.load();
    const current = snapshot(state, kind);
    if (revision === undefined || revision === current.revision) return structuredClone(current);
    const dataset = await this.previousDataset(state, kind, revision);
    return structuredClone({ ...current, revision, dataset, history: undefined, reviews: undefined });
  }

  private requireWriterVersion(state: State, capability: number) {
    if (capability < Math.max(state.writerDatasetFloor ?? 6, state.draft.dataset.schemaVersion, state.published.dataset.schemaVersion)) {
      throw new StudioDataError(409, "unsupported_writer_version", "This workspace requires a Dataset v7 editor.");
    }
  }

  async checkWriterVersion(capability: number) {
    this.requireWriterVersion(await this.load(), capability);
  }

  async run(operation: StudioOperation, capability = 6): Promise<StudioSnapshot | ImportReport> {
    const task = this.queue.then(() => operation.operation === "preview-import"
      ? this.apply(operation, capability)
      : this.withWriteLock(operation, capability));
    this.queue = task.catch(() => {});
    return task;
  }

  private async withWriteLock(operation: StudioOperation, capability: number): Promise<StudioSnapshot | ImportReport> {
    await this.checkWriterVersion(capability);
    await mkdir(this.root, { recursive: true });
    await this.checkRoot();
    const lockPath = join(this.root, "write.lock");
    const lock = await open(lockPath, "wx").catch((error: unknown) => {
      if (error instanceof Error && "code" in error && error.code === "EEXIST") {
        throw new StudioDataError(409, "workspace_busy", "Another editor is saving, or an interrupted save left a lock.");
      }
      throw error;
    });
    try {
      await lock.writeFile(canonicalJson({ pid: process.pid, startedAt: new Date().toISOString() }));
      return await this.apply(operation, capability);
    } finally {
      await lock.close();
      await rm(lockPath);
    }
  }

  private async apply(input: StudioOperation, capability: number): Promise<StudioSnapshot | ImportReport> {
    const state = await this.load();
    this.requireWriterVersion(state, capability);
    if (input.baseRevision !== state.revision) {
      throw new StudioDataError(409, "stale_workspace", "The workspace changed. Reload or preview the import again.");
    }

    const { operation } = input;
    const revision = state.revision + 1;
    const at = this.io.now?.() ?? new Date().toISOString();
    let draft = state.draft.dataset;
    let published = state.published;
    let reviews = state.reviews ?? [];
    let featureScope: ReturnType<typeof mapFeaturePublication>;
    let workbenchPublication = false;
    let bindingsPublication = false;
    let changedRecords: number;
    if (operation === "review") {
      reviews = recordReview(input, state, at);
      changedRecords = input.targets.length;
    } else if (operation === "preview-import" || operation === "apply-import") {
      const imported = getImport(draft, input.dataset);
      if (imported.data.schemaVersion === 7 && capability < 7 ||
          state.writerDatasetFloor === 7 && (input.dataset as StudioDataset).schemaVersion < 7) {
        throw new StudioDataError(409, "unsupported_writer_version", "Import a v7 dataset with a v7 editor.");
      }
      if (imported.data.schemaVersion === 7 && draft.schemaVersion !== 7 &&
          (draft.schemaVersion !== 6 || imported.diff.length > 0)) {
        throw new StudioDataError(422, "invalid_import", "Activate from a verified v6 draft with empty Home curation.");
      }
      const fingerprint = createHash("sha256").update(canonicalJson({ revision: state.revision, base: draft, dataset: input.dataset })).digest("hex");
      if (operation === "preview-import") return { baseRevision: state.revision, fingerprint, diff: imported.diff,
        fromVersion: draft.schemaVersion, toVersion: imported.data.schemaVersion };
      if (input.fingerprint !== fingerprint) {
        throw new StudioDataError(409, "stale_preview", "Preview this version of the import before applying it.");
      }
      changedRecords = imported.diff.length;
      draft = imported.data;
    } else if (operation === "publish") {
      draft = validateCandidate(draft);
      const changes = datasetContentDiff(state.published.dataset, draft);
      const evidence = publicationEvidence(changes, state.published.dataset, draft);
      if (evidence.curation.length) throw new StudioDataError(422, "invalid_curation", "Resolve Home eligibility before publishing.", evidence.curation);
      const workbenchIssues = evidence.workbench.filter(issue => issue.code !== "linked_evidence_replacement");
      if (workbenchIssues.length) throw new StudioDataError(422, "missing_workbench_evidence", "Review the claims before publishing.", workbenchIssues);
      const routeIssues = evidence.routes;
      if (routeIssues.length) throw new StudioDataError(422, "missing_route_evidence", "Review the routes before publishing.", routeIssues);
      featureScope = mapFeaturePublication(changes, draft, published.dataset);
      const appearanceBlockers = input.appearanceOnly
        ? outsideAppearanceChanges(changes, state.published.dataset.collections.maps.find(map => map.mode === "historical")?.id) : [];
      if (input.appearanceOnly && draft.schemaVersion !== published.dataset.schemaVersion && draft.schemaVersion === 7) {
        throw new StudioDataError(422, "mixed_publication", "Dataset v7 activation needs a reviewed publication.");
      }
      const unrelated = [...new Set([...appearanceBlockers, ...(featureScope?.blockers ?? [])])];
      if (unrelated.length) throw new StudioDataError(422, "mixed_publication", "Review unrelated changes before publishing.", unrelated.map(({ collection, id }) => ({
        collection, recordId: id, path: [], code: "mixed_publication", message: "This record is outside the publication scope.",
      })));
      const regionIssues = evidence.regions;
      if (regionIssues.length) throw new StudioDataError(422, "missing_region_evidence", "Review the region evidence before publishing.", regionIssues);
      const evidenceIssues = evidence.workbench.filter(issue => issue.code === "linked_evidence_replacement");
      if (evidenceIssues.length) throw new StudioDataError(422, "linked_evidence_replacement", "Create a replacement for linked evidence.", evidenceIssues);
      if (evidence.locations.length) throw new StudioDataError(422, "missing_location_evidence", "Review the place claims and coordinates before publishing.", evidence.locations);
      if (evidence.items.some(({ target }) => {
        if (target.collection !== homeCurationCollection || target.kind !== "upsert") return false;
        const decision = reviews.find(review => review.status === "approved" && reviewKey(review.target) === reviewKey(target));
        return decision && !sameClosure(decision.curationClosure, evidence.curationClosure);
      })) throw new StudioDataError(409, "review_stale", "Review the current Home dependencies before publishing.");
      const approved = new Set(reviews.filter(review => review.status === "approved").map(review => reviewKey(review.target)));
      const unapproved = evidence.items.filter(({ target }) => !approved.has(reviewKey(target)));
      if (unapproved.length) throw new StudioDataError(422, "unapproved_publication", "Approve every saved change before publishing.",
        unapproved.map(({ target }) => ({ collection: target.collection, recordId: target.id, path: ["editorialStatus"],
          code: "unapproved_publication", message: "Approve this saved revision before publishing." })));
      publicDataset(draft, 7);
      workbenchPublication = changes.some(({ collection }) => workbenchContent(collection) &&
        (!featureScope || collection !== "sources" && collection !== "citations"));
      bindingsPublication = draft.schemaVersion !== published.dataset.schemaVersion || changes.some(change => change.collection === bindingCollection);
      published = { revision, dataset: draft };
      changedRecords = changes.length;
    } else if (operation === "rollback-publication") {
      const target = mapFeatureRollback(state.history, published.revision);
      if (target?.revision !== input.publishedRevision) {
        throw new StudioDataError(409, "invalid_rollback", "The current publication has no eligible map feature rollback.");
      }
      const previous = await this.previousDataset(state, "published", input.publishedRevision);
      const restoredHome = projectHome(previous);
      // Compare rights content only: a revision/timestamp bump from an
      // edit that restored the published rights is not a revocation.
      const rightsContent = (rights: ReturnType<typeof homeMediaRights>) => rights && canonicalJson({
        asset: recordContent(rights.asset), source: recordContent(rights.source), url: rights.url,
        proof: rights.proof.map(row => row && { citation: recordContent(row.citation), source: recordContent(row.source) }),
      });
      const revoked = [...curationMediaIds(homeRecord(previous))].some(id => {
        const before = rightsContent(homeMediaRights(previous, id));
        const current = rightsContent(homeMediaRights(published.dataset, id));
        const working = rightsContent(homeMediaRights(draft, id));
        return !before || before !== current || current !== working;
      });
      if (restoredHome.issues.length || revoked) {
        throw new StudioDataError(422, "invalid_curation", "The prior publication includes unavailable Home evidence or media rights.", restoredHome.issues);
      }
      const changes = datasetContentDiff(previous, published.dataset);
      const scope = mapFeaturePublication(changes, published.dataset);
      if (!target.editorial && !target.bindings && (scope ? scope.blockers.length > 0 : !target.workbench && !target.routes && !target.atlas)) {
        throw new StudioDataError(422, "mixed_publication", "The publication includes unrelated changes.");
      }
      const restored = restoreDataset(published.dataset, previous, revision, at);
      publicDataset(restored, 7);
      published = { revision, dataset: restored };
      changedRecords = changes.length;
    } else {
      if (operation === "edit") {
        const next = editDraft(draft, input.changes, revision, at);
        const impacts = sharedLegImpacts(draft, next);
        if (canonicalJson(impacts) !== canonicalJson(input.sharedLegConfirmations ?? [])) {
          throw new StudioDataError(409, "shared_leg_confirmation", "Review and confirm the current shared leg usages.", impacts.map(({ legId }) => ({
            collection: "shared-route-legs", recordId: legId, path: ["geometry"], code: "shared_leg_confirmation",
            message: "Confirm the journeys and characters affected by this edit.",
          })));
        }
        draft = next;
      }
      else {
        if (input.draftRevision >= state.draft.revision) throw new StudioDataError(409, "invalid_rollback", "Choose an earlier saved draft revision.");
        draft = restoreDataset(draft, await this.previousDataset(state, "draft", input.draftRevision), revision, at);
      }
      changedRecords = datasetDiff(state.draft.dataset, draft).length;
    }
    if (!changedRecords && operation !== "rollback" && draft.schemaVersion === state.draft.dataset.schemaVersion &&
        published.dataset.schemaVersion === state.published.dataset.schemaVersion) return structuredClone(snapshot(state, "draft"));

    if (operation === "rollback" || published !== state.published) reviews = [];
    else if (operation !== "review" && reviews.length) {
      const evidence = publicationEvidence(datasetContentDiff(published.dataset, draft), published.dataset, draft);
      const active = new Set(evidence.items.map(({ target }) => reviewKey(target)));
      reviews = reviews.filter(review => active.has(reviewKey(review.target)));
    }
    const draftChanged = operation !== "review" && published === state.published;

    const next: State = {
      id: null,
      previous: state.id,
      revision,
      draft: draftChanged ? { revision, dataset: draft } : state.draft,
      published,
      reviews,
      ...((state.writerDatasetFloor === 7 || draft.schemaVersion === 7 || published.dataset.schemaVersion === 7) && { writerDatasetFloor: 7 }),
      history: [...state.history, {
        revision, operation, at, changedRecords,
        draftRevision: draftChanged ? revision : state.draft.revision,
        publishedRevision: published.revision,
        ...(featureScope?.locations ? { locationPublication: true } : {}),
        ...(featureScope?.regions ? { regionPublication: true } : {}),
        ...(workbenchPublication ? { workbenchPublication: true } : {}),
        ...(featureScope?.routes ? { routePublication: true } : {}),
        ...(featureScope?.atlas ? { atlasPublication: true } : {}),
        ...(bindingsPublication ? { bindingsPublication: true } : {}),
        ...(operation === "publish" ? { editorialPublication: true } : {}),
      }],
    };
    await this.commit(next);
    return structuredClone(snapshot(next, "draft"));
  }
}
