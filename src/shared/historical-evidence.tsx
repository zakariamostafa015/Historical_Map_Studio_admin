import { createContext, useContext, type ReactNode } from "react";
import { safeWebLink } from "../domain/narrative";
import type { StudioDataset } from "../domain/studio-data";

const HistoricalEvidenceNavigation = createContext<{ open: (id: string) => void; ids: ReadonlySet<string> } | undefined>(undefined);

export function HistoricalEvidenceScope({ ids, onOpen, children }: {
  ids?: ReadonlySet<string>; onOpen: (id: string) => void; children: ReactNode;
}) {
  return <HistoricalEvidenceNavigation.Provider value={ids ? { open: onOpen, ids } : undefined}>{children}</HistoricalEvidenceNavigation.Provider>;
}

export function HistoricalEvidence({ ids, dataset, exact = false, compact = false, linkToAtlas = true }: {
  ids: string[]; dataset: StudioDataset; exact?: boolean; compact?: boolean; linkToAtlas?: boolean;
}) {
  const atlasNavigation = useContext(HistoricalEvidenceNavigation);
  const navigation = linkToAtlas ? atlasNavigation : undefined;
  const index = new Map(dataset.collections.citations.map(row => [row.id, row]));
  const citations = [...new Set(ids)].flatMap(id => index.get(id) ?? []);
  if (!citations.length) return <p>لا توجد استشهادات مسجّلة.</p>;
  const sources = new Map(dataset.collections.sources.map(row => [row.id, row]));
  return <ul className="historical-evidence">{citations.map(citation => {
    const source = sources.get(citation.sourceId);
    const title = source?.title.ar ?? citation.claim.ar;
    const href = safeWebLink(citation.url) ?? (citation.locator.kind === "url" ? safeWebLink(citation.locator.value) : undefined)
      ?? safeWebLink(source?.url);
    if (compact && navigation?.ids.has(citation.id)) return <li key={citation.id}>
      <button type="button" className="map-action mini-genealogy-source" data-discovery-focus={`citation:${citation.id}`}
        onClick={() => navigation.open(citation.id)}>
        <span className="sr-only">عرض نص الاستشهاد </span><bdi>{title}</bdi> · <bdi>{citation.locator.value}</bdi>
      </button>
    </li>;
    return <li key={citation.id}>
      {href ? <a href={href} rel="noreferrer" target="_blank"><bdi>{title}</bdi></a> : <bdi>{title}</bdi>}
      {" · "}<bdi>{citation.locator.value}</bdi>
      {exact && source?.edition && <p className="map-location-alt" dir="auto">{source.edition}</p>}
      {!compact && (exact || title !== citation.claim.ar) && <p dir="auto">{citation.claim.ar}</p>}
      {exact && citation.claim.en && <p lang="en" dir="ltr">{citation.claim.en}</p>}
      {exact && citation.quote && <blockquote dir="auto">{citation.quote}</blockquote>}
      {!compact && source?.attribution && <small dir="auto">{source.attribution}</small>}
      {navigation?.ids.has(citation.id) && <button type="button" className="map-action" data-discovery-focus={`citation:${citation.id}`}
        onClick={() => navigation.open(citation.id)}>عرض نص الاستشهاد</button>}
    </li>;
  })}</ul>;
}
