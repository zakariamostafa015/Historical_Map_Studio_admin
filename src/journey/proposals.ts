// Easy-admin proposals -> advanced-admin draft records.
// Production stays read-only: import validates and converts proposals into
// draft records (editorialStatus in-review) for the advanced reviewer to
// apply/publish with the separate publish permission. Nothing writes here.

export interface EasyProposal {
  kind: string;
  summary: string;
  status?: string;
  payload: Record<string, unknown>;
}

export interface DraftPatch {
  generatedAt: string;
  editorialStatus: "in-review";
  collections: Record<string, Record<string, unknown>[]>;
  journeyWaypoints: { eventId: string; waypoints: unknown }[];
  summaries: string[];
}

const KINDS = new Set(["place", "event", "character", "relation", "border", "journey", "media", "citation"]);

export function parseProposalsFile(text: string): EasyProposal[] {
  const parsed = JSON.parse(text) as { proposals?: unknown };
  if (!Array.isArray(parsed.proposals)) throw new Error("الملف لا يحتوي قائمة مقترحات.");
  return parsed.proposals.map((entry, index) => {
    const proposal = entry as EasyProposal;
    if (!proposal || !KINDS.has(proposal.kind) || typeof proposal.payload !== "object" || !proposal.payload) {
      throw new Error(`المقترح رقم ${index + 1} غير صالح.`);
    }
    return proposal;
  });
}

const ar = (value: unknown) => ({ ar: String(value ?? "") });

export function proposalsToDraftPatch(proposals: EasyProposal[], now = new Date()): DraftPatch {
  const collections: Record<string, Record<string, unknown>[]> = {
    locations: [], events: [], characters: [], "relationship-claims": [],
    regions: [], media: [], citations: [],
    "event-participants": [], "event-locations": [], "location-names": [],
  };
  const journeyWaypoints: DraftPatch["journeyWaypoints"] = [];
  const base = {
    editorialStatus: "in-review", revision: 1, schemaVersion: 1,
    createdAt: now.toISOString(), updatedAt: now.toISOString(),
  };
  for (const proposal of proposals) {
    const p = proposal.payload;
    switch (proposal.kind) {
      case "place": {
        collections.locations.push({
          ...base, id: p.id, name: ar(p.name), featureType: p.kind,
          geometry: p.coord ? { type: "Point", coordinates: p.coord } : null,
          notes: ar(p.notes), citationIds: p.citationIds ?? [], icon: p.icon ?? "none",
        });
        for (const name of (p.alternativeNames as string[]) ?? []) {
          collections["location-names"].push({
            ...base, id: `${p.id}-alt-${name}`, locationId: p.id, name,
            language: "ar", script: "Arab", citationIds: p.citationIds ?? [],
          });
        }
        break;
      }
      case "event": {
        collections.events.push({
          ...base, id: p.id, title: ar(p.title), summary: ar(p.story),
          category: p.category, date: p.date, citationIds: p.citationIds ?? [],
          mediaIds: p.mediaIds ?? [], detail: p.detail ? ar(p.detail) : undefined,
          readings: p.readings ?? undefined,
        });
        if (p.placeId) {
          collections["event-locations"].push({
            ...base, id: `${p.id}-location`, eventId: p.id,
            locationId: p.placeId, role: "destination", citationIds: p.citationIds ?? [],
          });
        }
        for (const personId of (p.participantIds as string[]) ?? []) {
          collections["event-participants"].push({
            ...base, id: `${p.id}-${personId}`, eventId: p.id, personId,
            citationIds: p.citationIds ?? [],
          });
        }
        break;
      }
      case "character":
        collections.characters.push({
          ...base, id: p.id, name: ar(p.name), biography: ar(p.bio),
          plateName: ar(p.plateName), plateTitle: ar(p.plateTitle),
          plateColor: p.color, citationIds: p.citationIds ?? [],
          image: p.imageUrl ? { url: p.imageUrl, attribution: p.imageAttribution ?? "" } : null,
        });
        break;
      case "relation":
        collections["relationship-claims"].push({
          ...base, id: p.id, fromPersonId: p.fromId, toPersonId: p.toId,
          kind: p.kind, parentRole: p.parentRole ?? null, citationIds: p.citationIds ?? [],
        });
        break;
      case "border":
        collections.regions.push({
          ...base, id: p.id, name: ar(p.name), theme: p.theme,
          geometry: { type: "Polygon", coordinates: [p.polygon] },
          citationIds: p.citationIds ?? [],
        });
        break;
      case "media":
        collections.media.push({
          ...base, schemaVersion: 2, id: p.id, kind: "image", title: ar(p.title),
          url: p.url, attribution: p.attribution ?? "", rights: p.rights ?? "",
        });
        break;
      case "citation":
        collections.citations.push({
          ...base, id: p.id, sourceId: p.sourceId, claim: ar(p.claim),
          locator: { kind: "page", value: String(p.locator ?? "") },
        });
        break;
      case "journey":
        journeyWaypoints.push({ eventId: String(p.eventId), waypoints: p.waypoints ?? [] });
        break;
    }
  }
  return {
    generatedAt: now.toISOString(), editorialStatus: "in-review",
    collections, journeyWaypoints,
    summaries: proposals.map((proposal) => proposal.summary),
  };
}
