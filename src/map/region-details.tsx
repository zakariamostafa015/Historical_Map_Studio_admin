import { useDeferredValue, useId, useState, type ReactNode, type Ref } from "react";
import { approximateHistoricalName } from "../domain/historical-names";
import {
  dateCertainty, displayRegionBoundary, historicalDateLabel, illustrativeBoundaryLabel, regionConfidence,
  type Region, type RegionFilters, type RegionMatch,
} from "../domain/regions";
import type { StudioDataset } from "../domain/studio-data";
import { normalizePlaceName } from "../services/places/search";
import { HistoricalEvidence } from "../shared/historical-evidence";

function regionName(name: Region["name"], language: "ar" | "en") {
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

export function RegionDetails({ match, dataset, filters, language, heading, onClose, onFocusBoundary, children }: {
  match: RegionMatch; dataset: StudioDataset; filters: RegionFilters; language: "ar" | "en";
  heading: Ref<HTMLHeadingElement>; onClose: () => void; onFocusBoundary?: () => void;
  children?: ReactNode;
}) {
  const { record, time, naming } = match;
  const titleId = useId();
  const timingByName = new Map(naming.matches.map(({ alternate, timing }) => [alternate, timing]));
  const activeNames = record.alternateNames.filter(name =>
    name !== naming.selected?.alternate && (!filters.year || timingByName.has(name)));
  const inactiveNames = filters.year ? record.alternateNames.filter(name => !timingByName.has(name)) : [];
  const hasBoundary = displayRegionBoundary(record);
  const date = record.validDuring;
  const projection = date.kind !== "unknown" ? date.estimatedOverlap : undefined;
  function nameEvidence(alternate: Region["alternateNames"][number]) {
    const period = alternate.validDuring;
    const estimated = period.kind !== "unknown" ? period.estimatedOverlap : undefined;
    return <>
      <p>{historicalDateLabel(period)} · {dateCertainty[period.certainty]}</p>
      {period.kind !== "unknown" && period.originalText && <p dir="auto">{period.originalText}</p>}
      {timingByName.get(alternate) === "estimated" && <p>التداخل بين التقويمين تقريبي.
        {estimated && estimated.calendar === filters.year?.calendar && <> <bdi>{estimated.method}</bdi></>}</p>}
      {alternate.explanation && <p dir="auto">{alternate.explanation.ar}</p>}
      <HistoricalEvidence ids={alternate.citationIds} dataset={dataset} />
    </>;
  }
  function names(items: Region["alternateNames"]) {
    return <ul>{items.map((alternate, index) => <li key={index}>
      <bdi>{alternate.name.ar}</bdi> {alternate.name.en && <bdi lang="en">{alternate.name.en}</bdi>}
      {nameEvidence(alternate)}
    </li>)}</ul>;
  }
  return <section className="map-location-details" aria-labelledby={titleId}>
    <div className="map-location-actions">
      <h2 id={titleId} ref={heading} tabIndex={-1}><bdi>{regionName(naming.name, language)}</bdi></h2>
      <button type="button" className="map-action" onClick={onClose}>إغلاق تفاصيل الإقليم</button>
    </div>
    <dl>
      {naming.selected && <><dt>الاسم الأساسي</dt><dd><bdi>{regionName(record.name, language)}</bdi></dd></>}
      {record.era && <><dt>العصر</dt><dd>{record.era.ar}</dd></>}
      <dt>الفترة المسجّلة</dt><dd>{historicalDateLabel(date)} · {dateCertainty[date.certainty]}</dd>
      {date.kind !== "unknown" && date.originalText && <><dt>نص المصدر</dt><dd dir="auto">{date.originalText}</dd></>}
      <dt>الثقة</dt><dd>{regionConfidence[record.confidence]}</dd>
    </dl>
    {time === "estimated" && <p>مطابقة السنة تقريبية. {projection && projection.calendar === filters.year?.calendar
      ? projection.method : "تستند إلى التقويم الهجري الحسابي."}</p>}
    {record.notes && <p dir="auto">{record.notes.ar}</p>}
    {naming.selected && <>
      <h3>الاسم التاريخي المعروض</h3>
      {approximateHistoricalName(naming.selected) && <p>فترة استعمال الاسم المعروض تقريبية.</p>}
      {nameEvidence(naming.selected.alternate)}
    </>}
    {naming.fallback === "conflict" && <p>تتداخل فترات استعمال عدة أسماء في هذه السنة. يظهر الاسم الأساسي حتى يُحدّد اسم مفضّل واحد.</p>}
    {naming.fallback === "uncertain" && <p>يظهر الاسم الأساسي لأن فترة استعمال الاسم الآخر أو أدلته غير كافية لاختياره.</p>}
    <h3>الحدود</h3>
    {hasBoundary && onFocusBoundary && <button type="button" className="map-action" onClick={onFocusBoundary}>إظهار الحدود على الخريطة</button>}
    {hasBoundary && record.illustrativeBoundary ? <>
      <p className="map-route-warning">{illustrativeBoundaryLabel.ar} · <bdi lang="en">{illustrativeBoundaryLabel.en}</bdi></p>
      <p>{record.illustrativeBoundary.explanation.ar}</p>
      {record.illustrativeBoundary.explanation.en && <p lang="en" dir="ltr">{record.illustrativeBoundary.explanation.en}</p>}
      <h4>مراجع السياق الجغرافي</h4>
      <HistoricalEvidence ids={record.illustrativeBoundary.contextCitationIds} dataset={dataset} />
    </> : hasBoundary && record.boundaryEvidence ? <>
      <p>{record.confidence === "disputed" || date.certainty === "disputed" ? "الحدود أو فترتها محل خلاف."
        : record.confidence === "approximate" || date.certainty === "approximate" || time === "estimated"
          ? "عرض تقريبي للحدود أو لفترتها." : "تمثيل مبسّط للحدود المسجّلة."}</p>
      <p>{record.boundaryEvidence.explanation.ar}</p>
      <HistoricalEvidence ids={record.boundaryEvidence.citationIds} dataset={dataset} />
    </> : <p>لا تتوفر حدود مدعومة بأدلة وفترة مسجّلة لهذا العرض. موضع التسمية إرشادي عند توفره.</p>}
    <h3>مصادر الإقليم</h3>
    <HistoricalEvidence ids={record.citationIds} dataset={dataset} />
    {!!activeNames.length && <><h3>الأسماء الأخرى</h3>{names(activeNames)}</>}
    {!!inactiveNames.length && <details><summary>أسماء في فترات أخرى أو غير معروفة</summary>{names(inactiveNames)}</details>}
    {children}
  </section>;
}
