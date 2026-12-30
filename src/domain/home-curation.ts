import { homeCurationCollection, type HomeCuration, type HomeIcon, type HomeTarget, type HomeVisual } from "./home-curation-schema";
import type { DataIssue } from "./data-validation";
import type { DiscoveryTarget } from "./discovery";
import { collectionRecords, type CollectionName, type StudioDataset, type StudioRecord } from "./studio-data";
import { citationFields } from "./workbench";

export type CurationDependency = { collection: CollectionName; id: string; revision: number };
export type HomeMedia = { url: string; alt: string; attribution: string; crop: boolean; offline: boolean };
export type HomeArtwork = { icon: HomeIcon; media?: HomeMedia };
export type CuratedStep = { id: string; target: DiscoveryTarget; title: string; description?: string;
  locationId?: string; citationIds: string[]; artwork: HomeArtwork };
export type FeaturedHomeItem = { id: string; title: string; description?: string; citationIds: string[]; artwork: HomeArtwork } &
  ({ kind: "record"; target: DiscoveryTarget } | { kind: "path"; steps: CuratedStep[] });

const kinds = { characters: "character", events: "event", locations: "place", routes: "journey" } as const;
const icons = { characters: "user", events: "calendar", locations: "pin", routes: "route" } as const;

export function homeRecord(dataset: StudioDataset) {
  return collectionRecords(dataset, homeCurationCollection)[0];
}

export function publicMediaUrl(value: string) {
  const url = URL.canParse(value) ? new URL(value) : undefined;
  if (!url || url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash) return;
  const labels = url.hostname.split(".");
  const suffix = labels.at(-1);
  if (labels.length < 2 || !suffix || !/^[a-z]{2,}$/.test(suffix) ||
      ["example", "internal", "invalid", "lan", "local", "localhost", "onion", "test"].includes(suffix) ||
      !labels.every(label => /^[a-z0-9-]+$/.test(label))) return;
  return url.href;
}

export function legacyMedia(asset: StudioRecord<"media">): Extract<StudioRecord<"media">, { schemaVersion: 1 }> {
  if (asset.schemaVersion === 1) return asset;
  const copy: Extract<StudioRecord<"media">, { schemaVersion: 1 }> & { homeUse?: typeof asset.homeUse } = { ...asset, schemaVersion: 1 };
  delete copy.homeUse;
  return copy;
}

export function locatedCitation(dataset: StudioDataset, id: string) {
  const citation = dataset.collections.citations.find(row => row.id === id);
  if (!citation?.locator.value.trim() || citation.editorialStatus === "rejected") return;
  const source = dataset.collections.sources.find(row => row.id === citation.sourceId && row.editorialStatus !== "rejected");
  if (source) return { citation, source };
}

export function homeMediaRights(dataset: StudioDataset, id: string) {
  const asset = dataset.collections.media.find(row => row.id === id);
  if (asset?.schemaVersion !== 2 || asset.kind !== "image" || !asset.allowPublicLink ||
      asset.editorialStatus === "rejected" || !asset.attribution.trim()) return;
  const url = publicMediaUrl(asset.url);
  const source = dataset.collections.sources.find(row => row.id === asset.sourceId && row.editorialStatus !== "rejected");
  const proof = asset.homeUse.citationIds.map(id => locatedCitation(dataset, id));
  if (!url || !source || !proof.length || !proof.every(row => row !== undefined)) return;
  return { asset, source, url, proof };
}

export function projectHome(dataset: StudioDataset) {
  const home = homeRecord(dataset);
  const dependencies = new Map<string, CurationDependency>();
  const issues: DataIssue[] = [];
  const items: FeaturedHomeItem[] = [];
  if (!home) return { items, issues, closure: [] as CurationDependency[] };

  function depend(collection: CollectionName, record: StudioRecord) {
    dependencies.set(`${collection}/${record.id}`, { collection, id: record.id, revision: record.revision });
  }
  function issue(path: DataIssue["path"], code: string, message: string) {
    const item = typeof path[1] === "number" ? home!.items[path[1]] : undefined;
    const step = item?.kind === "path" && typeof path[3] === "number" ? item.steps[path[3]] : undefined;
    const subject = [item?.id, step?.id].filter(Boolean).join("/");
    issues.push({ collection: homeCurationCollection, recordId: home!.id, path, code, message: subject ? `${subject}: ${message}` : message });
  }
  function evidence(ids: readonly string[], path: DataIssue["path"]) {
    return [...new Set(ids)].filter(id => {
      const found = locatedCitation(dataset, id);
      if (!found) {
        issue(path, "citation_missing", `Add a visible source and exact locator for '${id}'.`);
        return false;
      }
      depend("citations", found.citation);
      depend("sources", found.source);
      return true;
    });
  }
  function artwork(visual: HomeVisual | undefined, icon: HomeIcon, path: DataIssue["path"]): HomeArtwork {
    if (!visual) return { icon };
    if (visual.kind === "icon") return { icon: visual.key };
    const rights = homeMediaRights(dataset, visual.mediaId);
    if (!rights) {
      issue([...path, "mediaId"], "media_embed_denied", "Choose an icon or an image with approved Home rights and an exact locator.");
      return { icon: visual.fallbackIcon };
    }
    const { asset, source, url } = rights;
    depend("media", asset);
    depend("sources", source);
    evidence([...asset.citationIds, ...asset.homeUse.citationIds], [...path, "mediaId"]);
    return { icon: visual.fallbackIcon, media: { url, alt: visual.alt.ar, attribution: asset.attribution,
      crop: asset.homeUse.crop, offline: asset.homeUse.offline } };
  }
  function resolve(target: HomeTarget, path: DataIssue["path"]) {
    const record = dataset.collections[target.collection].find(row => row.id === target.id);
    if (!record || record.editorialStatus === "rejected" || ("visible" in record && !record.visible)) {
      issue(path, "target_unpublished", `Choose an eligible record in the candidate publication instead of '${target.id}'.`);
      return;
    }
    depend(target.collection, record);
    const ids = citationFields(record).flatMap(field => field.ids);
    if ("sourceIds" in record) {
      for (const id of record.sourceIds) {
        const source = dataset.collections.sources.find(row => row.id === id && row.editorialStatus !== "rejected");
        if (source) depend("sources", source);
        else issue(path, "dependency_invalid", `Choose an available journey source for '${id}'.`);
      }
      const traveler = dataset.collections.characters.find(row => row.id === record.personId && row.editorialStatus !== "rejected");
      if (!traveler) {
        issue(path, "dependency_invalid", "Choose a journey with an eligible traveler.");
        return;
      }
      depend("characters", traveler);
      for (const segment of dataset.collections["route-segments"].filter(row => record.segmentIds.includes(row.id))) {
        depend("route-segments", segment);
        ids.push(...segment.citationIds);
        const shared = segment.sharedLegId && dataset.collections["shared-route-legs"].find(row => row.id === segment.sharedLegId);
        if (shared) {
          depend("shared-route-legs", shared);
          ids.push(...shared.citationIds);
        }
        const geometry = shared || segment;
        const placeIds = new Set([geometry.startLocationId, geometry.endLocationId]);
        for (const point of dataset.collections["route-waypoints"].filter(row => geometry.waypointIds.includes(row.id))) {
          depend("route-waypoints", point);
          ids.push(...point.citationIds);
          if (point.locationId) placeIds.add(point.locationId);
        }
        for (const id of placeIds) {
          const place = dataset.collections.locations.find(row => row.id === id && row.editorialStatus !== "rejected");
          if (!place) {
            issue(path, "dependency_invalid", `Choose a journey with an available stop instead of '${id}'.`);
            return;
          }
          depend("locations", place);
          ids.push(...(place.coordinateProvenance?.citationIds ?? []));
        }
      }
    }
    let locationId = "geometry" in record ? record.id : undefined;
    if (target.collection === "events") {
      const connection = dataset.collections["event-locations"].find(row => row.eventId === record.id &&
        row.confidence === "documented" && row.editorialStatus !== "rejected" &&
        row.citationIds.length && row.citationIds.every(id => locatedCitation(dataset, id)) &&
        dataset.collections.locations.some(place => place.id === row.locationId &&
          place.editorialStatus !== "rejected" && place.geometry));
      const place = connection && dataset.collections.locations.find(row =>
        row.id === connection.locationId && row.editorialStatus !== "rejected" && row.geometry);
      if (connection && place) {
        depend("event-locations", connection);
        depend("locations", place);
        ids.push(...connection.citationIds, ...(place.coordinateProvenance?.citationIds ?? []));
        locationId = place.id;
      }
    }
    const targetEvidence = evidence(ids, path);
    if (!targetEvidence.length) {
      issue(path, "dependency_invalid", `Add exact evidence for the selected record '${target.id}'.`);
      return;
    }
    return { title: ("title" in record ? record.title : record.name).ar, locationId,
      target: { kind: kinds[target.collection], id: target.id }, citationIds: targetEvidence };
  }

  depend(homeCurationCollection, home);
  home.items.forEach((item, index) => {
    const path = ["items", index];
    const citations = evidence(item.citationIds ?? [], [...path, "citationIds"]);
    const description = item.description?.ar;
    if (item.kind === "record") {
      const record = resolve(item.target, [...path, "target"]);
      const visual = artwork(item.visual, icons[item.target.collection], [...path, "visual"]);
      if (record) items.push({ kind: "record", id: item.id, title: item.title?.ar ?? record.title, description,
        target: record.target, artwork: visual, citationIds: [...new Set([...citations, ...record.citationIds])] });
      return;
    }
    const visual = artwork(item.visual, "compass", [...path, "visual"]);
    const steps = item.steps.flatMap((step, i): CuratedStep[] => {
      const field = [...path, "steps", i];
      const record = resolve(step.target, [...field, "target"]);
      const proof = evidence(step.citationIds ?? [], [...field, "citationIds"]);
      const image = artwork(step.visual, icons[step.target.collection], [...field, "visual"]);
      return record ? [{ ...record, id: step.id, description: step.introduction.ar, artwork: image,
        citationIds: [...new Set([...proof, ...record.citationIds])] }] : [];
    });
    if (steps.length >= 2) items.push({ kind: "path", id: item.id, title: item.title.ar, description, artwork: visual, steps, citationIds: citations });
    else issue([...path, "steps"], "dependency_invalid", "Keep at least two eligible steps in this guided path.");
  });
  return { items, issues, closure: [...dependencies.values()].sort((a, b) =>
    a.collection.localeCompare(b.collection, "en") || a.id.localeCompare(b.id, "en")) };
}

export function curationMediaIds(home: HomeCuration | undefined) {
  return new Set(home?.items.flatMap(item => [item.visual, ...(item.kind === "path" ? item.steps.map(step => step.visual) : [])]
    .flatMap(visual => visual?.kind === "media" ? [visual.mediaId] : [])));
}

export function curationDependencies(dataset: StudioDataset, collection: CollectionName, id: string) {
  const home = homeRecord(dataset);
  if (!home || collection === homeCurationCollection) return [];
  function uses(item: HomeCuration["items"][number]) {
    return projectHome({ ...dataset, collections: { ...dataset.collections, [homeCurationCollection]: [{ ...home!, items: [item] }] } })
      .closure.some(row => row.collection === collection && row.id === id);
  }
  return home.items.flatMap(item => {
    if (item.kind === "record") return uses(item) ? [{ itemId: item.id, stepId: undefined }] : [];
    return [
      ...(uses({ ...item, steps: [] }) ? [{ itemId: item.id, stepId: undefined }] : []),
      ...item.steps.filter(step => uses({ ...item, citationIds: undefined, visual: undefined, steps: [step] }))
        .map(step => ({ itemId: item.id, stepId: step.id })),
    ];
  });
}
