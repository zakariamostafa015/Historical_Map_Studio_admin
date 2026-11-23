import { mutationOptions, queryOptions, type QueryClient } from "@tanstack/react-query";
import { serializeDataset } from "../../domain/data-transfer";
import { validateDataset } from "../../domain/data-validation";
import { StudioDataError } from "./data-error";
import type { ErrorResponse, ImportReport, SnapshotKind, StudioOperation, StudioSnapshot } from "./protocol";
import { createStudioRepositories } from "./repositories";

type PreviewOperation = Extract<StudioOperation, { operation: "preview-import" }>;
type Mutation = Exclude<StudioOperation, PreviewOperation>;
const queryRoot = ["studio-data"] as const;

export function createStudioClient(fetchRequest: typeof fetch = fetch) {
  async function request<T>(suffix: string, init: RequestInit): Promise<T> {
    const response = await fetchRequest(`/api/studio-data${suffix}`, { cache: "no-store", credentials: "same-origin", ...init });
    if (!response.ok) {
      const error: Partial<ErrorResponse> = await response.json().catch(() => ({}));
      throw new StudioDataError(response.status, error.code ?? "request_failed", error.message ?? "The request failed.", error.issues);
    }
    return response.json();
  }

  function read(kind: SnapshotKind, signal?: AbortSignal): Promise<StudioSnapshot> {
    return request(`?snapshot=${kind}`, { signal });
  }

  function post<T>(operation: StudioOperation): Promise<T> {
    return request("", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(operation) });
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
