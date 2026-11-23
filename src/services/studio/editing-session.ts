import { datasetDiff, type RecordDiff } from "../../domain/data-transfer";
import type { StudioDataset, StudioRecord } from "../../domain/studio-data";
import type { DraftChange, StudioOperation, StudioSnapshot } from "./protocol";

type Save = (command: Extract<StudioOperation, { operation: "edit" }>) => Promise<StudioSnapshot>;
type ConfirmDiscard = () => boolean | Promise<boolean>;

function toDraftChange(change: RecordDiff): DraftChange {
  const { collection, id, after, before } = change;
  if (after) return { kind: "upsert", collection, id, expectedRevision: before?.revision ?? null, record: after };
  if (!before) throw new Error("A deleted record must exist in the original draft.");
  return { kind: "delete", collection, id, expectedRevision: before.revision };
}

function rebase(snapshot: StudioDataset, laterEdits: RecordDiff[]): StudioDataset {
  const draft = structuredClone(snapshot);
  for (const { collection, id, after } of laterEdits) {
    const records: StudioRecord[] = draft.collections[collection];
    const index = records.findIndex((record) => record.id === id);
    if (after && index < 0) records.push(after);
    else if (after) records[index] = after;
    else if (index >= 0) records.splice(index, 1);
  }
  return draft;
}

export class StudioEditingSession {
  private base: StudioSnapshot;
  private working: StudioDataset;
  private dirty = false;
  private saving = false;
  private readonly unloadBindings = new Set<() => void>();

  constructor(initial: StudioSnapshot) {
    this.base = structuredClone(initial);
    this.working = structuredClone(initial.dataset);
  }

  get hasUnsavedChanges(): boolean {
    return this.dirty;
  }

  get dataset(): StudioDataset {
    return structuredClone(this.working);
  }

  preview(): RecordDiff[] {
    return datasetDiff(this.base.dataset, this.working);
  }

  edit(next: StudioDataset): void {
    this.setWorking(structuredClone(next));
  }

  private setWorking(next: StudioDataset): void {
    this.working = next;
    const dirty = this.preview().length > 0;
    if (dirty !== this.dirty) {
      this.dirty = dirty;
      for (const update of this.unloadBindings) update();
    }
  }

  watchBrowserUnload(target: EventTarget): () => void {
    const guard = (event: Event) => {
      event.preventDefault();
      (event as BeforeUnloadEvent).returnValue = true;
    };
    const update = () => {
      if (this.dirty) target.addEventListener("beforeunload", guard);
      else target.removeEventListener("beforeunload", guard);
    };
    this.unloadBindings.add(update);
    update();
    return () => {
      this.unloadBindings.delete(update);
      target.removeEventListener("beforeunload", guard);
    };
  }

  async discard(confirm: ConfirmDiscard): Promise<boolean> {
    if (this.saving) return false;
    if (!this.dirty) return true;
    const working = this.working;
    if (!await confirm() || this.saving || this.working !== working) return false;
    this.setWorking(structuredClone(this.base.dataset));
    return true;
  }

  async navigate(next: () => void, confirm: ConfirmDiscard): Promise<boolean> {
    if (!await this.discard(confirm)) return false;
    next();
    return true;
  }

  async save(send: Save): Promise<StudioSnapshot> {
    if (this.saving) throw new Error("A draft save is already in progress.");
    const changes = this.preview().map(toDraftChange);
    if (!changes.length) return structuredClone(this.base);
    const submitted = this.working;
    this.saving = true;
    try {
      const saved = await send({ operation: "edit", baseRevision: this.base.workspaceRevision, changes });
      const pending = datasetDiff(submitted, this.working);
      this.base = structuredClone(saved);
      this.setWorking(rebase(this.base.dataset, pending));
      return saved;
    } finally {
      this.saving = false;
    }
  }
}
