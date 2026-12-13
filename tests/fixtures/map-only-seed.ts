import { validateDataset } from "../../src/domain/data-validation";
import { v1CollectionNames } from "../../src/domain/studio-data";
import { studioSeed } from "../../src/services/studio/seed";

const { maps, regions, citations, sources } = studioSeed.collections;
const citationIds = new Set([...maps, ...regions].flatMap(record => record.citationIds));
const mapCitations = citations.filter(citation => citationIds.has(citation.id));
const sourceIds = new Set([...maps.map(map => map.sourceId), ...mapCitations.map(citation => citation.sourceId)]);
const dataset = validateDataset({
  schemaVersion: 1,
  collections: {
    ...Object.fromEntries(v1CollectionNames.map(name => [name, []])),
    maps, regions, citations: mapCitations, sources: sources.filter(source => sourceIds.has(source.id)),
  },
});

if (!dataset.ok) throw new Error(JSON.stringify(dataset.issues));
export const mapOnlySeed = dataset.data;
