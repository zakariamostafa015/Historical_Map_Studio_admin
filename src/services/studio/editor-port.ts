import { queryOptions } from "@tanstack/react-query";
import { serializeDataset } from "../../domain/data-transfer";
import { validateDataset } from "../../domain/data-validation";
import { StudioDataError } from "./data-error";
import type { ImportReport, SnapshotKind, StudioOperation, StudioSnapshot } from "./protocol";

type PreviewOperation = Extract<StudioOperation, { operation: "preview-import" }>;
type Mutation = Exclude<StudioOperation, PreviewOperation>;

export type StudioEditorPort = {
  read(kind: SnapshotKind, signal?: AbortSignal): Promise<StudioSnapshot>;
  readDraftRevision(revision: number, signal?: AbortSignal): Promise<StudioSnapshot>;
  mutate(operation: Mutation): Promise<StudioSnapshot>;
  previewImport(operation: PreviewOperation): Promise<ImportReport>;
  exportProposal(input: unknown): { filename: string; file: Blob };
};

export function exportStudioProposal(input: unknown) {
  const checked = validateDataset(input);
  if (!checked.ok) throw new StudioDataError(422, "invalid_dataset", "Resolve data errors before exporting.", checked.issues);
  return {
    filename: `historical-map-studio-v${checked.data.schemaVersion}.json`,
    file: new Blob([serializeDataset(checked.data)], { type: "application/json" }),
  };
}

export const studioQueryRoot = ["studio-data"] as const;

export function editorSnapshotQuery(editor: Pick<StudioEditorPort, "read">, kind: SnapshotKind) {
  return queryOptions({
    queryKey: [...studioQueryRoot, kind],
    queryFn: ({ signal }) => editor.read(kind, signal),
  });
}
