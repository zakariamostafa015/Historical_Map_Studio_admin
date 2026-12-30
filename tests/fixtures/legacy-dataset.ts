import { validateDataset } from "../../src/domain/data-validation";
import { v1CollectionNames, type StudioDataset } from "../../src/domain/studio-data";
import { studioSeed } from "../../src/services/studio/seed";

// Technical projection for version-upgrade tests only: the canonical
// dataset in data/ reduced to the v1 contract at runtime. It is not a
// stored dataset and nobody sees it; the app always serves data/ itself.
function projectToV1(dataset: StudioDataset): StudioDataset {
  const collections: Record<string, Array<Record<string, unknown>>> = Object.fromEntries(
    v1CollectionNames.map(name => [name, structuredClone(dataset.collections[name] ?? [])]));
  for (const person of collections.characters as Array<Record<string, unknown>>) delete person.profile;
  collections.media = (collections.media as Array<Record<string, unknown>>).map(asset => {
    const rest = { ...asset };
    delete rest.homeUse;
    return { ...rest, schemaVersion: 1 };
  });
  const checked = validateDataset({ schemaVersion: 1, collections });
  if (!checked.ok) throw new Error(JSON.stringify(checked.issues));
  return checked.data;
}

export const legacyV1Dataset = projectToV1(studioSeed);
