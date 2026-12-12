import { useDeferredValue, useId, useMemo, useState } from "react";
import type { HistoricalLocation } from "../domain/location-appearance";
import type { StudioRecord } from "../domain/studio-data";
import { normalizePlaceName } from "../services/places/search";
import { categoryName, locationName } from "./location-presentation";

export type LocationListProps = {
  records: HistoricalLocation[];
  aliases?: StudioRecord<"location-names">[];
  language: "ar" | "en";
  selected?: string;
  onChoose: (id: string) => void;
  paginationFirst?: boolean;
};

export function LocationList({ records, aliases, language, selected, onChoose, paginationFirst = false }: LocationListProps) {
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

  const pagination = lastPage > 0 && <div className="map-location-actions">
      <button type="button" className="map-action" disabled={start === 0} onClick={() => setPage(start / pageSize - 1)}>الصفحة السابقة</button>
      <span role="status">{start + 1}–{Math.min(start + pageSize, matches.length)} / {matches.length}</span>
      <button type="button" className="map-action" disabled={start / pageSize === lastPage} onClick={() => setPage(start / pageSize + 1)}>الصفحة التالية</button>
    </div>;

  return <div className="map-location-list">
    <label htmlFor={searchId}>البحث في المواقع التاريخية</label>
    <input id={searchId} type="search" autoComplete="off" dir="auto" value={query}
      onChange={event => { setQuery(event.target.value); setPage(0); }} />
    {paginationFirst && pagination}
    {matches.length > 0 ? <ul>
      {matches.slice(start, start + pageSize).map(({ record }) => <li key={record.id}>
        <button type="button" className="map-action" aria-pressed={record.id === selected} onClick={() => onChoose(record.id)}>
          <bdi>{locationName(record, language) || "موقع جديد"}</bdi>
          <small>{record.geometry ? categoryName(record.featureType) : "موضع غير معروف"}</small>
        </button>
      </li>)}
    </ul> : <p role="status">لا توجد مواقع مطابقة.</p>}
    {!paginationFirst && pagination}
  </div>;
}
