import { mutationOptions, queryOptions, type QueryClient } from "@tanstack/react-query";
import { serializeDataset } from "../../domain/data-transfer";
import { validateDataset } from "../../domain/data-validation";
import { readStudioSnapshot, requestStudio } from "./client-transport";
import { StudioDataError } from "./data-error";
import type { ImportReport, SnapshotKind, StudioOperation, StudioSnapshot } from "./protocol";
import { createStudioRepositories } from "./repositories";

type PreviewOperation = Extract<StudioOperation, { operation: "preview-import" }>;
type Mutation = Exclude<StudioOperation, PreviewOperation>;
const queryRoot = ["studio-data"] as const;

export function createStudioClient(fetchRequest: typeof fetch = fetch) {
  function read(kind: SnapshotKind, signal?: AbortSignal): Promise<StudioSnapshot> {
    return readStudioSnapshot(kind, signal, fetchRequest);
  }

  function post<T>(operation: StudioOperation): Promise<T> {
    return requestStudio(fetchRequest, "", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(operation),
    });
  }

  return {
    read,
    repositories: createStudioRepositories(read),
    previewImport: (operation: PreviewOperation) => post<ImportReport>(operation),
    mutate: (operation: Mutation) => post<StudioSnapshot>(operation),
    snapshotQuery: (kind: SnapshotKind) => queryOptions({
      queryKey: [...queryRoot, kind],
      queryFn: ({ signal }) => read(kind, signal),
    }),
    mutationOptions: (queryClient: QueryClient) => mutationOptions({
      mutationFn: (operation: Mutation) => post<StudioSnapshot>(operation),
      async onSuccess() {
        await queryClient.invalidateQueries({ queryKey: queryRoot });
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
