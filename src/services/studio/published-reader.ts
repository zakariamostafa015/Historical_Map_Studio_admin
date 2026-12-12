import type { StudioDataset } from "../../domain/studio-data";
import { StudioDataError } from "./data-error";
import { readStudioResponse } from "./studio-response";

type PublishedSnapshot = { revision: number; dataset: StudioDataset };

export type PublishedReader = {
  readPublished(signal?: AbortSignal): Promise<PublishedSnapshot>;
};

export function createPublishedReader(fetchRequest: typeof fetch = fetch): PublishedReader {
  return {
    async readPublished(signal) {
      const response = await fetchRequest("/api/studio-data?snapshot=published", {
        cache: "no-store", credentials: "same-origin", signal,
      });
      const snapshot = await readStudioResponse<(PublishedSnapshot & { kind?: unknown }) | null>(response);
      if (snapshot?.kind !== "published") {
        throw new StudioDataError(502, "invalid_snapshot", "Expected a published snapshot.");
      }
      return { revision: snapshot.revision, dataset: snapshot.dataset };
    },
  };
}
