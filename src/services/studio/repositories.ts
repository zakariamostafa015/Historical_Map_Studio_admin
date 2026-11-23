import type { CollectionName, StudioDataset } from "../../domain/studio-data";
import type { SnapshotKind, StudioSnapshot } from "./protocol";

type SnapshotReader = (kind: SnapshotKind) => Promise<StudioSnapshot>;
type RecordFor<K extends CollectionName> = StudioDataset["collections"][K][number];

export interface StudioRepository<K extends CollectionName> {
  list(kind?: SnapshotKind): Promise<StudioDataset["collections"][K]>;
  getById(id: string, kind?: SnapshotKind): Promise<RecordFor<K> | null>;
}

export function createStudioRepositories(read: SnapshotReader) {
  function collection<K extends CollectionName>(name: K): StudioRepository<K> {
    return {
      async list(kind = "published") {
        return (await read(kind)).dataset.collections[name];
      },
      async getById(id, kind = "published") {
        const records: RecordFor<K>[] = (await read(kind)).dataset.collections[name];
        return records.find((record) => record.id === id) ?? null;
      },
    };
  }

  return {
    mapConfig: collection("maps"),
    location: collection("locations"),
    region: collection("regions"),
    person: collection("characters"),
    event: collection("events"),
    route: collection("routes"),
    source: collection("sources"),
    review: collection("editorial-reviews"),
    collection,
  };
}
