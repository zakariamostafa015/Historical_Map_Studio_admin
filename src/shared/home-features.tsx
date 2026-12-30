import { ArrowLeft, BookOpen, Calendar, Compass, Flag, MapPin, Mountain, Route, User, Users } from "lucide-react";
import { useEffect, useState } from "react";
import type { FeaturedHomeItem, HomeArtwork } from "../domain/home-curation";
import type { StudioDataset } from "../domain/studio-data";
import { HistoricalEvidence } from "./historical-evidence";

const symbols = { book: BookOpen, calendar: Calendar, compass: Compass, flag: Flag, mountain: Mountain,
  pin: MapPin, route: Route, user: User, users: Users };
const imageTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif"]);

export function HomeVisual({ artwork, allowImages }: { artwork: HomeArtwork; allowImages: boolean }) {
  const media = allowImages ? artwork.media : undefined;
  const url = media?.url;
  const [loaded, setLoaded] = useState<{ url: string; object: string }>();
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    let object: string | undefined;
    void fetch(url, { signal: controller.signal, cache: "no-store", credentials: "omit", redirect: "error",
      referrerPolicy: "no-referrer" }).then(async response => {
      if (!response.ok || !imageTypes.has(response.headers.get("content-type")?.split(";")[0] ?? "")) return;
      const blob = await response.blob();
      if (controller.signal.aborted || blob.size > 8 * 1024 * 1024) return;
      object = URL.createObjectURL(blob);
      setLoaded({ url, object });
    }).catch(() => {});
    return () => {
      controller.abort();
      if (object) URL.revokeObjectURL(object);
    };
  }, [url]);

  const Icon = symbols[artwork.icon];
  if (!media || loaded?.url !== media.url) return <Icon aria-hidden="true" />;
  return <figure className="home-feature-image">
    {/* The already verified image bytes live at a temporary browser URL. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={loaded.object} alt={media.alt} data-crop={media.crop || undefined} onError={() => setLoaded(undefined)} />
    <figcaption dir="auto">{media.attribution}</figcaption>
  </figure>;
}

export function HomeFeatures({ items, dataset, allowImages, onChoose, emphasizeFirst = false }: {
  items: FeaturedHomeItem[]; dataset: StudioDataset; allowImages: boolean | ReadonlySet<string>;
  onChoose: (item: FeaturedHomeItem) => void; emphasizeFirst?: boolean;
}) {
  if (!items.length) return null;
  return <ul className="home-features" aria-label="مختارات الأطلس">{items.map((item, index) => <li className="atlas-home-feature"
    data-lead={emphasizeFirst && index === 0 || undefined} key={item.id}>
    <HomeVisual artwork={item.artwork} allowImages={typeof allowImages === "boolean" ? allowImages :
      !!item.artwork.media && allowImages.has(item.artwork.media.url)} />
    {item.kind === "path" && <p className="home-feature-context">مسار اكتشاف · {item.steps.length.toLocaleString("ar-EG")} خطوات</p>}
    <h3><bdi>{item.title}</bdi></h3>
    {item.description && <p dir="auto">{item.description}</p>}
    <button type="button" className="map-action" data-discovery-focus={`home-item:${item.id}`}
      onClick={() => onChoose(item)}><ArrowLeft aria-hidden="true" />{item.kind === "path" ? "ابدأ الاستكشاف" : "افتح السجل"}<span className="sr-only"> {item.title}</span></button>
    {item.citationIds.length > 0 && <details className="map-history-claims">
      <summary>الاستشهادات</summary><HistoricalEvidence ids={item.citationIds} dataset={dataset} exact />
    </details>}
  </li>)}</ul>;
}
