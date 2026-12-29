import { mutationOptions, type QueryClient } from "@tanstack/react-query";
import { readStudioSnapshot, requestStudio } from "./client-transport";
import { editorSnapshotQuery, exportStudioProposal, studioQueryRoot, type StudioEditorPort } from "./editor-port";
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
      method: "POST", headers: { "Content-Type": "application/json", "X-Studio-Writer-Dataset": "7" }, body: JSON.stringify(operation),
    });
  }
  async function mutate(operation: Mutation): Promise<StudioSnapshot> {
    return decodeSnapshot(await post<StudioSnapshot>(operation), "draft");
  }

  return {
    read,
    async readDraftRevision(revision: number, signal?: AbortSignal) {
      const snapshot = await requestStudio<StudioSnapshot>(fetchRequest, `?snapshot=draft&revision=${revision}&acceptDataset=7`, { signal });
      return decodeSnapshot(snapshot, "draft");
    },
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
    exportProposal: exportStudioProposal,
  };
}
