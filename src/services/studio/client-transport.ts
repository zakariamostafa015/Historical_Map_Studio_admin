import type { SnapshotKind, StudioSnapshot } from "./protocol";
import { readStudioResponse } from "./studio-response";

export async function requestStudio<T>(fetchRequest: typeof fetch, suffix: string, init: RequestInit): Promise<T> {
  const response = await fetchRequest(`/api/studio-data${suffix}`, { cache: "no-store", credentials: "same-origin", ...init });
  return readStudioResponse<T>(response);
}

export function readStudioSnapshot(kind: SnapshotKind, signal?: AbortSignal, fetchRequest: typeof fetch = fetch) {
  return requestStudio<StudioSnapshot>(fetchRequest, `?snapshot=${kind}`, { signal });
}
