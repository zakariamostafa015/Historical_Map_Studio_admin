import { useDeferredValue, useState } from "react";
import { approximateHistoricalName } from "../domain/historical-names";
import { displayRegionBoundary, historicalDateLabel, regionConfidence,
  type Region, type RegionFilters, type RegionMatch } from "../domain/regions";
import { normalizePlaceName } from "../services/places/search";

export function regionName(name: Region["name"], language: "ar" | "en") {
  return language === "en" ? name.en ?? name.ar : name.ar;
}

export function RegionList({ matches, filters, language, onChoose }: {
  matches: RegionMatch[]; filters: RegionFilters; language: "ar" | "en"; onChoose: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  const query = useDeferredValue(normalizePlaceName(search));
  const records = matches.filter(({ record, naming }) => !query || [record.name,
    ...(filters.year ? naming.matches.map(row => row.alternate.name) : record.alternateNames.map(row => row.name))]
    .some(name => [name.ar, name.en].some(value => value && normalizePlaceName(value).includes(query))));
  const groups = Map.groupBy(records, ({ record }) => record.era ? regionName(record.era, language) : "");
  function choices(rows: RegionMatch[]) {
    return rows.map(({ record, naming }) => <li key={record.id}>
      <button type="button" className="map-action" data-region-id={record.id} onClick={() => onChoose(record.id)}>
        <bdi>{regionName(naming.name, language)}</bdi>
        <small>{historicalDateLabel(record.validDuring)} · {displayRegionBoundary(record)
          ? record.illustrativeBoundary ? "نطاق توضيحي" : regionConfidence[record.confidence] : "حدود غير متاحة"}
          {naming.selected && approximateHistoricalName(naming.selected) && " · فترة الاسم تقريبية"}</small>
      </button>
    </li>);
  }
  return <div className="map-location-list">
    <label>البحث في الأقاليم<input type="search" value={search} dir="auto" onChange={event => setSearch(event.target.value)} /></label>
    {records.length > 0 ? <ul aria-label="سجلات الأقاليم">{[...groups].map(([era, rows]) => era
      ? <li key={era}><h3><bdi>{era}</bdi></h3><ul aria-label={era}>{choices(rows)}</ul></li>
      : choices(rows))}</ul> : <p role="status">لا توجد أقاليم مطابقة.</p>}
  </div>;
}
