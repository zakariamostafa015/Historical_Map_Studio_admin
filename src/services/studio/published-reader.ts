import type { StudioDataset } from "../../domain/studio-data";
import { readStudioResponse } from "./studio-response";
import { decodeSnapshot } from "./snapshot-response";

type PublishedSnapshot = { revision: number; dataset: StudioDataset; offline?: boolean };

export type PublishedReader = {
  readPublished(signal?: AbortSignal): Promise<PublishedSnapshot>;
};

export function createPublishedReader(fetchRequest: typeof fetch = fetch): PublishedReader {
  return {
    async readPublished(signal) {
      const response = await fetchRequest("/api/studio-data?snapshot=published&acceptDataset=7", {
        cache: "no-store", credentials: "same-origin", signal,
      });
      const { revision, dataset } = decodeSnapshot(await readStudioResponse<PublishedSnapshot | null>(response), "published");
      return { revision, dataset, ...(response.headers.get("X-Studio-Offline-Snapshot") === "1" && { offline: true }) };
    },
  };
}
