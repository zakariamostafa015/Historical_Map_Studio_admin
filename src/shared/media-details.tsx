import { publicMediaUrl } from "../domain/home-curation";
import type { StudioDataset } from "../domain/studio-data";

/** Visitor media list: a link only when rights allow a public link to a
 *  safe URL; otherwise the illustrated/text fallback is the title with
 *  its attribution, never a bare or restricted URL. */
export function MediaDetails({ ids, dataset }: { ids?: string[]; dataset: StudioDataset }) {
  const media = dataset.collections.media.filter(row => ids?.includes(row.id) && row.editorialStatus !== "rejected");
  if (!media.length) return null;
  return <section>
    <h3>الوسائط</h3>
    <ul>{media.map(row => {
      const url = row.allowPublicLink ? publicMediaUrl(row.url) : undefined;
      const title = row.title.ar.trim() || "وسائط مرتبطة";
      return <li key={row.id}>
        {url ? <a href={url} rel="noreferrer" target="_blank"><bdi>{title}</bdi></a> : <bdi>{title}</bdi>}
        <p dir="auto">{row.attribution.trim() || "النسبة غير مسجلة"} · {row.rights} · {row.restrictions}</p>
      </li>;
    })}</ul>
  </section>;
}
