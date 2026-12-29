import type { SnapshotKind, StudioSnapshot } from "./protocol";
import { readStudioResponse } from "./studio-response";
import { decodeSnapshot } from "./snapshot-response";

export async function requestStudio<T>(fetchRequest: typeof fetch, suffix: string, init: RequestInit): Promise<T> {
  const response = await fetchRequest(`/api/studio-data${suffix}`, { cache: "no-store", credentials: "same-origin", ...init });
  return readStudioResponse<T>(response);
}

export async function readStudioSnapshot(kind: SnapshotKind, signal?: AbortSignal, fetchRequest: typeof fetch = fetch) {
  return decodeSnapshot(await requestStudio<StudioSnapshot>(fetchRequest, `?snapshot=${kind}&acceptDataset=7`, {
    signal, headers: { "X-Studio-Writer-Dataset": "7" },
  }), kind);
}
