import { safeWebLink } from "../domain/narrative";
import type { StudioDataset } from "../domain/studio-data";

export function HistoricalEvidence({ ids, dataset, exact = false }: { ids: string[]; dataset: StudioDataset; exact?: boolean }) {
  const index = new Map(dataset.collections.citations.map(row => [row.id, row]));
  const citations = [...new Set(ids)].flatMap(id => index.get(id) ?? []);
  if (!citations.length) return <p>لا توجد استشهادات مسجّلة.</p>;
  const sources = new Map(dataset.collections.sources.map(row => [row.id, row]));
  return <ul className="historical-evidence">{citations.map(citation => {
    const source = sources.get(citation.sourceId);
    const title = source?.title.ar ?? citation.claim.ar;
    const href = safeWebLink(citation.url) ?? (citation.locator.kind === "url" ? safeWebLink(citation.locator.value) : undefined)
      ?? safeWebLink(source?.url);
    return <li key={citation.id}>
      {href ? <a href={href} rel="noreferrer" target="_blank"><bdi>{title}</bdi></a> : <bdi>{title}</bdi>}
      {" · "}<bdi>{citation.locator.value}</bdi>
      {(exact || title !== citation.claim.ar) && <p dir="auto">{citation.claim.ar}</p>}
      {exact && citation.claim.en && <p lang="en" dir="ltr">{citation.claim.en}</p>}
      {exact && citation.quote && <blockquote dir="auto">{citation.quote}</blockquote>}
      {source?.attribution && <small dir="auto">{source.attribution}</small>}
    </li>;
  })}</ul>;
}
