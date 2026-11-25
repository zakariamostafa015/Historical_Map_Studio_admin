import { useDeferredValue, useId, useMemo, useState, type Ref } from "react";
import type { DatePoint, HistoricalDate } from "../domain/data-values";
import type { HistoricalLocation } from "../domain/location-appearance";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { normalizePlaceName, placeCategories } from "../services/places/search";

export const locationAccuracy = { precise: "دقيقة", approximate: "تقريبية", disputed: "مختلف عليها", unknown: "غير معروفة" };
export const locationConfidence = { documented: "موثّق", approximate: "تقريبي", disputed: "مختلف عليه", illustrative: "تصوّري", unknown: "غير معروف" };

export function categoryName(id: string) {
  return Object.hasOwn(placeCategories, id) ? placeCategories[id as keyof typeof placeCategories] : id;
}

export function locationName(location: HistoricalLocation, language: "ar" | "en") {
  return language === "en" ? location.name.en ?? location.name.ar : location.name.ar;
}

export function LocationList({ records, aliases, language, selected, onChoose }: {
  records: HistoricalLocation[];
  aliases?: StudioRecord<"location-names">[];
  language: "ar" | "en";
  selected?: string;
  onChoose: (id: string) => void;
}) {
  const searchId = useId();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const search = useDeferredValue(normalizePlaceName(query));
  const index = useMemo(() => {
    const names = new Map<string, string[]>();
    for (const alias of aliases ?? []) {
      const list = names.get(alias.locationId) ?? [];
      list.push(alias.name);
      names.set(alias.locationId, list);
    }
    return records.map(record => ({ record, terms: [record.name.ar, record.name.en ?? "", record.id,
      ...(names.get(record.id) ?? [])].map(normalizePlaceName) }))
      .sort((a, b) => a.record.name.ar.localeCompare(b.record.name.ar, "ar") || a.record.id.localeCompare(b.record.id, "en"));
  }, [records, aliases]);
  const matches = useMemo(() => index.filter(({ terms }) => !search || terms.some(term => term.includes(search))), [index, search]);
  const pageSize = 50;
  const lastPage = Math.max(0, Math.ceil(matches.length / pageSize) - 1);
  const start = Math.min(page, lastPage) * pageSize;

  return <div className="map-location-list">
    <label htmlFor={searchId}>البحث في المواقع التاريخية</label>
    <input id={searchId} type="search" autoComplete="off" dir="auto" value={query}
      onChange={event => { setQuery(event.target.value); setPage(0); }} />
    {matches.length > 0 ? <ul>
      {matches.slice(start, start + pageSize).map(({ record }) => <li key={record.id}>
        <button type="button" className="map-action" aria-pressed={record.id === selected} onClick={() => onChoose(record.id)}>
          <bdi>{locationName(record, language) || "موقع جديد"}</bdi>
          <small>{record.geometry ? categoryName(record.featureType) : "موضع غير معروف"}</small>
        </button>
      </li>)}
    </ul> : <p role="status">لا توجد مواقع مطابقة.</p>}
    {lastPage > 0 && <div className="map-location-actions">
      <button type="button" className="map-action" disabled={start === 0} onClick={() => setPage(start / pageSize - 1)}>الصفحة السابقة</button>
      <span role="status">{start + 1}–{Math.min(start + pageSize, matches.length)} / {matches.length}</span>
      <button type="button" className="map-action" disabled={start / pageSize === lastPage} onClick={() => setPage(start / pageSize + 1)}>الصفحة التالية</button>
    </div>}
  </div>;
}

function formatPoint(point: DatePoint) {
  return [point.year, "month" in point ? point.month : null, "day" in point ? point.day : null].filter(part => part !== null).join(" / ");
}

function periodText(date?: HistoricalDate) {
  if (!date || date.kind === "unknown") return date?.originalText || "غير معروفة";
  const extent = date.kind === "point" ? formatPoint(date.date) : `${formatPoint(date.start)} – ${formatPoint(date.end)}`;
  const certainty = { stated: "", approximate: " (تقريبي)", disputed: " (مختلف عليه)", unknown: " (غير مؤكد)" }[date.certainty];
  return `${date.originalText || extent} · ${date.calendar === "hijri" ? "هجري" : "ميلادي"}${certainty}`;
}

export function LocationDetails({ record, dataset, onClose, onFocus, heading }: {
  record: HistoricalLocation;
  dataset: StudioDataset;
  onClose: () => void;
  onFocus?: () => void;
  heading: Ref<HTMLHeadingElement>;
}) {
  const citations = new Map(dataset.collections.citations.map(citation => [citation.id, citation]));
  const sources = new Map(dataset.collections.sources.map(source => [source.id, source]));
  const aliases = dataset.collections["location-names"].filter(alias => alias.locationId === record.id);
  const historical = [...new Set([...record.citationIds, ...(record.coordinateProvenance?.citationIds ?? []),
    ...aliases.flatMap(alias => alias.citationIds)])];

  function evidence(ids: string[]) {
    return ids.flatMap(id => {
      const citation = citations.get(id);
      if (!citation) return [];
      const source = sources.get(citation.sourceId);
      const href = citation.url ?? (citation.locator.kind === "url" ? citation.locator.value : source?.url);
      const title = source?.title.ar ?? citation.claim.ar;
      return [<li key={id}>
        {href && /^https?:\/\//i.test(href) ? <a href={href}><bdi>{title}</bdi></a> : <bdi>{title}</bdi>}
        <span> · <bdi>{citation.locator.value}</bdi></span>
        {citation.claim.ar !== title && <p dir="auto">{citation.claim.ar}</p>}
      </li>];
    });
  }

  const historyEvidence = evidence(historical);
  const referenceEvidence = evidence(record.modernReference?.citationIds ?? []);
  return <section className="map-location-details" aria-label="تفاصيل الموقع التاريخي">
    <div className="map-location-actions">
      <h2 ref={heading} tabIndex={-1} dir="auto">{record.name.ar}</h2>
      <button type="button" className="map-action" onClick={onClose}>إغلاق تفاصيل الموقع</button>
    </div>
    {record.name.en && <p lang="en" dir="ltr" className="map-location-alt">{record.name.en}</p>}
    <dl>
      <dt>الفئة</dt><dd><bdi>{categoryName(record.featureType)}</bdi></dd>
      <dt>الفترة</dt><dd dir="auto">{periodText(record.validDuring)}</dd>
      <dt>درجة التوثيق</dt><dd>{locationConfidence[record.confidence]}</dd>
      <dt>دقة الموضع</dt><dd>{locationAccuracy[record.accuracy]}</dd>
      {record.coordinateProvenance && <><dt>مصدر الإحداثيات</dt><dd dir="auto">{record.coordinateProvenance.description}</dd></>}
    </dl>
    {record.notes && <p dir="auto">{record.notes.ar}</p>}
    {!record.geometry && <p>الموضع التاريخي غير معروف.</p>}
    {onFocus && <button type="button" className="map-action" onClick={onFocus}>عرض الموقع على الخريطة</button>}
    <h3>الاستشهادات التاريخية</h3>
    {historyEvidence.length > 0 ? <ul>{historyEvidence}</ul> : <p>لا توجد استشهادات تاريخية مرفقة.</p>}
    {referenceEvidence.length > 0 && <details><summary>استشهادات المرجع الحديث</summary><ul>{referenceEvidence}</ul></details>}
  </section>;
}
