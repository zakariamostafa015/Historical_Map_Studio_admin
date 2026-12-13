import { mutationOptions, type QueryClient } from "@tanstack/react-query";
import { serializeDataset } from "../../domain/data-transfer";
import { validateDataset } from "../../domain/data-validation";
import { readStudioSnapshot, requestStudio } from "./client-transport";
import { StudioDataError } from "./data-error";
import { editorSnapshotQuery, studioQueryRoot, type StudioEditorPort } from "./editor-port";
import type { ImportReport, SnapshotKind, StudioOperation, StudioSnapshot } from "./protocol";
import { createStudioRepositories } from "./repositories";
import { decodeSnapshot } from "./snapshot-response";

type PreviewOperation = Parameters<StudioEditorPort["previewImport"]>[0];
type Mutation = Parameters<StudioEditorPort["mutate"]>[0];

export function createStudioClient(fetchRequest: typeof fetch = fetch) {
  function read(kind: SnapshotKind, signal?: AbortSignal): Promise<StudioSnapshot> {
    return readStudioSnapshot(kind, signal, fetchRequest);
  }

  function post<T>(operation: StudioOperation): Promise<T> {
    return requestStudio(fetchRequest, "", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(operation),
    });
  }
  async function mutate(operation: Mutation): Promise<StudioSnapshot> {
    return decodeSnapshot(await post<StudioSnapshot>(operation), "draft");
  }

  return {
    read,
    repositories: createStudioRepositories(read),
    previewImport: (operation: PreviewOperation) => post<ImportReport>(operation),
    mutate,
    snapshotQuery: (kind: SnapshotKind) => editorSnapshotQuery({ read }, kind),
    mutationOptions: (queryClient: QueryClient) => mutationOptions({
      mutationFn: mutate,
      async onSuccess() {
        await queryClient.invalidateQueries({ queryKey: studioQueryRoot });
      },
    }),
    exportProposal(input: unknown) {
      const checked = validateDataset(input);
      if (!checked.ok) throw new StudioDataError(422, "invalid_dataset", "Resolve data errors before exporting.", checked.issues);
      return {
        filename: `historical-map-studio-v${checked.data.schemaVersion}.json`,
        file: new Blob([serializeDataset(checked.data)], { type: "application/json" }),
      };
    },
  };
}
