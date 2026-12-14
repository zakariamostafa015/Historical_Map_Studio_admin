import { comparisonHash, comparisonIdsFromHash } from "../domain/character-comparison";
import { stableId } from "../domain/data-values";
import { discoveryKinds, type DiscoveryKind, type DiscoveryTarget } from "../domain/discovery";

export type AtlasLink = DiscoveryTarget & { citation?: string };
export type ParsedAtlasLink = { target: AtlasLink } | { roster: string[] } | { unavailable: DiscoveryKind };

function validId(value: string | undefined) {
  return stableId.safeParse(value).success;
}

export function atlasHash(link: AtlasLink | { roster: readonly string[] }) {
  if ("roster" in link) return comparisonHash(link.roster);
  return `#${link.kind}=${link.id}${link.claim ? `&claim=${link.claim}` : ""}${link.citation ? `&citation=${link.citation}` : ""}`;
}

export function parseAtlasHash(hash: string): ParsedAtlasLink | undefined {
  const roster = comparisonIdsFromHash(hash);
  if (roster) return { roster };
  const [prefix] = hash.slice(1).split("=", 1);
  const kind = discoveryKinds.find(value => value === prefix);
  if (!kind) return;
  if (hash.length > 330) return { unavailable: kind };
  const [head, ...details] = hash.slice(1).split("&");
  const id = head.slice(kind.length + 1);
  if (!validId(id)) return { unavailable: kind };
  let claim: string | undefined;
  let citation: string | undefined;
  for (const detail of details) {
    const [key, value, ...extra] = detail.split("=");
    if (!validId(value) || extra.length) return { unavailable: kind };
    if (kind === "family" && key === "claim" && !claim) claim = value;
    else if (key === "citation" && !citation) citation = value;
    else return { unavailable: kind };
  }
  return { target: { kind, id, ...(claim && { claim }), ...(citation && { citation }) } };
}
