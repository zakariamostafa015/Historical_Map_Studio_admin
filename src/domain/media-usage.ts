import { homeMediaRights, homeRecord, publicMediaUrl } from "./home-curation";
import type { CollectionName, StudioDataset, StudioRecord } from "./studio-data";

// UX-10: one reconciled view of where a media asset is used, what its
// rights actually allow a visitor to see, and what replacing it would
// touch. Pure projections over the canonical dataset; no schema change.
// Linking permission alone never implies embed, crop or offline rights.

export type MediaUse =
  | { kind: "record"; collection: "characters" | "events" | "locations"; id: string; name: string }
  | { kind: "home"; itemId: string; stepId?: string; title: string; alt: string; fallbackIcon: string };

export type MediaRightsIssue =
  | "rejected" | "missing-attribution" | "missing-rights" | "missing-restrictions"
  | "public-link-denied" | "invalid-public-url" | "embed-denied" | "crop-denied"
  | "offline-denied" | "missing-source" | "missing-rights-proof";

export type MediaDisplay = {
  /** A visitor may follow a link to the asset (title + attribution otherwise). */
  publicLink: boolean;
  /** The asset may be embedded in the Atlas home artwork. */
  embed: boolean;
  crop: boolean;
  offline: boolean;
  issues: MediaRightsIssue[];
};

const recordName = (record: StudioRecord) =>
  "name" in record && typeof record.name === "object" ? record.name.ar
    : "title" in record ? record.title.ar : record.id;

export function mediaUsages(dataset: StudioDataset, mediaId: string): MediaUse[] {
  const rows = dataset.collections;
  const uses: MediaUse[] = [];
  for (const collection of ["characters", "events", "locations"] as const) {
    for (const record of rows[collection]) {
      if (record.mediaIds?.includes(mediaId)) {
        uses.push({ kind: "record", collection, id: record.id, name: recordName(record) });
      }
    }
  }
  const home = homeRecord(dataset);
  for (const item of home?.items ?? []) {
    const title = item.title?.ar ?? item.id;
    if (item.visual?.kind === "media" && item.visual.mediaId === mediaId) {
      uses.push({ kind: "home", itemId: item.id, title, alt: item.visual.alt.ar,
        fallbackIcon: item.visual.fallbackIcon });
    }
    if (item.kind === "path") {
      for (const step of item.steps) {
        if (step.visual?.kind === "media" && step.visual.mediaId === mediaId) {
          uses.push({ kind: "home", itemId: item.id, stepId: step.id, title,
            alt: step.visual.alt.ar, fallbackIcon: step.visual.fallbackIcon });
        }
      }
    }
  }
  return uses;
}

export function mediaDisplay(dataset: StudioDataset, asset: StudioRecord<"media">): MediaDisplay {
  const issues: MediaRightsIssue[] = [];
  if (asset.editorialStatus === "rejected") issues.push("rejected");
  if (!asset.attribution.trim()) issues.push("missing-attribution");
  if (!asset.rights.trim()) issues.push("missing-rights");
  if (!asset.restrictions.trim()) issues.push("missing-restrictions");
  if (!dataset.collections.sources.some(row => row.id === asset.sourceId && row.editorialStatus !== "rejected")) {
    issues.push("missing-source");
  }
  const url = publicMediaUrl(asset.url);
  if (!asset.allowPublicLink) issues.push("public-link-denied");
  else if (!url) issues.push("invalid-public-url");
  const publicLink = !!asset.allowPublicLink && !!url && asset.editorialStatus !== "rejected";
  const home = homeMediaRights(dataset, asset.id);
  const embed = !!home;
  if (!embed) {
    issues.push("embed-denied");
    if (asset.schemaVersion === 2 && asset.homeUse.embed &&
        !asset.homeUse.citationIds.length) issues.push("missing-rights-proof");
  }
  const crop = embed && asset.schemaVersion === 2 && asset.homeUse.crop;
  const offline = embed && asset.schemaVersion === 2 && asset.homeUse.offline;
  if (embed && !crop) issues.push("crop-denied");
  if (embed && !offline) issues.push("offline-denied");
  return { publicLink, embed, crop, offline, issues };
}

export type MediaReplacementImpact = {
  uses: MediaUse[];
  /** Rights the current asset grants that the replacement does not. */
  lostRights: ("publicLink" | "embed" | "crop" | "offline")[];
  /** True when a home artwork would fall back to its illustrated icon. */
  homeFallsBack: boolean;
  replacementIssues: MediaRightsIssue[];
};

export function mediaReplacementImpact(dataset: StudioDataset, fromId: string, toId: string):
  MediaReplacementImpact | undefined {
  const from = dataset.collections.media.find(row => row.id === fromId);
  const to = dataset.collections.media.find(row => row.id === toId);
  if (!from || !to || fromId === toId) return;
  const before = mediaDisplay(dataset, from);
  const after = mediaDisplay(dataset, to);
  const uses = mediaUsages(dataset, fromId);
  return {
    uses,
    lostRights: (["publicLink", "embed", "crop", "offline"] as const)
      .filter(right => before[right] && !after[right]),
    homeFallsBack: uses.some(use => use.kind === "home") && before.embed && !after.embed,
    replacementIssues: after.issues,
  };
}

/** Swap every dependent use to the replacement; alt text and the
 *  illustrated fallback icon of each home artwork are preserved. The
 *  replaced asset record itself stays in the library. */
export function applyMediaReplacement(dataset: StudioDataset, fromId: string, toId: string): StudioDataset {
  const next = structuredClone(dataset);
  const rows = next.collections;
  for (const collection of ["characters", "events", "locations"] as const) {
    for (const record of rows[collection]) {
      if (record.mediaIds?.includes(fromId)) {
        record.mediaIds = [...new Set(record.mediaIds.map(id => id === fromId ? toId : id))];
      }
    }
  }
  const home = homeRecord(next);
  for (const item of home?.items ?? []) {
    if (item.visual?.kind === "media" && item.visual.mediaId === fromId) item.visual.mediaId = toId;
    if (item.kind === "path") {
      for (const step of item.steps) {
        if (step.visual?.kind === "media" && step.visual.mediaId === fromId) step.visual.mediaId = toId;
      }
    }
  }
  return next;
}

export const mediaUseCollectionLabel: Record<MediaUse["kind"] | "characters" | "events" | "locations", string> = {
  record: "سجل مرتبط", home: "مختارات واجهة الأطلس",
  characters: "الشخصيات", events: "الأحداث", locations: "المواقع",
};

export type { CollectionName };
