import { safeWebLink } from "../domain/narrative";
import type { StudioDataset } from "../domain/studio-data";

export function MediaDetails({ ids, dataset }: { ids?: string[]; dataset: StudioDataset }) {
  const media = dataset.collections.media.filter(row => ids?.includes(row.id));
  if (!media.length) return null;
  return <section>
    <h3>الوسائط</h3>
    <ul>{media.map(row => {
      const url = row.allowPublicLink ? safeWebLink(row.url) : undefined;
      return <li key={row.id}>
        {url ? <a href={url} rel="noreferrer" target="_blank"><bdi>{row.title.ar}</bdi></a> : <bdi>{row.title.ar}</bdi>}
        <p dir="auto">{row.attribution} · {row.rights} · {row.restrictions}</p>
      </li>;
    })}</ul>
  </section>;
}
