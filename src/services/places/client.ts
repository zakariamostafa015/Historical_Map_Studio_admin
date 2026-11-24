import { offlineCatalog } from "./offline-catalog";
import { createOfflinePlaceProvider, type PlaceSearchProvider } from "./search";

let offlineProvider: PlaceSearchProvider | undefined;

export const placeSearch: PlaceSearchProvider = {
  async search(query, signal) {
    signal?.throwIfAborted();
    offlineProvider ??= createOfflinePlaceProvider(offlineCatalog);
    return offlineProvider.search(query, signal);
  },
};
