import { collectionRecords, type CollectionName, type StudioRecord } from "../../domain/studio-data";
import type { SnapshotKind, StudioSnapshot } from "./protocol";

type SnapshotReader = (kind: SnapshotKind) => Promise<StudioSnapshot>;
export interface StudioRepository<K extends CollectionName> {
  list(kind?: SnapshotKind): Promise<StudioRecord<K>[]>;
  getById(id: string, kind?: SnapshotKind): Promise<StudioRecord<K> | null>;
}

export function createStudioRepositories(read: SnapshotReader) {
  function collection<K extends CollectionName>(name: K): StudioRepository<K> {
    return {
      async list(kind = "published") {
        return collectionRecords((await read(kind)).dataset, name);
      },
      async getById(id, kind = "published") {
        const records = collectionRecords((await read(kind)).dataset, name);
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
