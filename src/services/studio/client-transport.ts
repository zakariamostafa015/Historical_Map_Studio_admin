import { StudioDataError } from "./data-error";
import type { ErrorResponse, SnapshotKind, StudioSnapshot } from "./protocol";

export async function requestStudio<T>(fetchRequest: typeof fetch, suffix: string, init: RequestInit): Promise<T> {
  const response = await fetchRequest(`/api/studio-data${suffix}`, { cache: "no-store", credentials: "same-origin", ...init });
  if (!response.ok) {
    const error: Partial<ErrorResponse> = await response.json().catch(() => ({}));
    throw new StudioDataError(response.status, error.code ?? "request_failed",
      error.message ?? "The request failed.", error.issues);
  }
  return response.json();
}

export function readStudioSnapshot(kind: SnapshotKind, signal?: AbortSignal, fetchRequest: typeof fetch = fetch) {
  return requestStudio<StudioSnapshot>(fetchRequest, `?snapshot=${kind}`, { signal });
}
