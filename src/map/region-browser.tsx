import { useDeferredValue, useId, useMemo, useState, type FormEvent, type ReactNode, type Ref } from "react";
import { approximateHistoricalName } from "../domain/historical-names";
import { overlappingCalendarYears, parseHistoricalYear, type HistoricalCalendar } from "../domain/historical-year";
import {
  dateCertainty, displayRegionBoundary, historicalDateLabel, illustrativeBoundaryLabel, regionConfidence, regionEras,
  type Region, type RegionFilters, type RegionMatch,
} from "../domain/regions";
import type { StudioDataset } from "../domain/studio-data";
import { normalizePlaceName } from "../services/places/search";
import { HistoricalEvidence } from "../shared/historical-evidence";

const calendarLabels = { hijri: "هجري", gregorian: "ميلادي" };
const shortCalendars = { hijri: "هـ", gregorian: "م" };

export function RegionControls({ records, matches, filters, onFilters, language, onLanguage, onBrowse, browseRef, timeline }: {
  records: Region[]; matches: RegionMatch[]; filters: RegionFilters; onFilters: (value: RegionFilters) => void;
  language: "ar" | "en"; onLanguage: (value: "ar" | "en") => void;
  onBrowse?: () => void; browseRef?: Ref<HTMLButtonElement>; timeline?: ReactNode;
}) {
  const yearId = useId();
  const [draft, setDraft] = useState<{ calendar?: HistoricalCalendar; year?: string }>({});
  const [error, setError] = useState(false);
  const eras = useMemo(() => regionEras(records), [records]);
  const hasEra = !filters.era || eras.some(([key]) => key === filters.era);
  const year = filters.year;
  const calendar = draft.calendar ?? year?.calendar ?? "hijri";
  const yearText = draft.year ?? (year?.calendar === calendar ? String(year.year) : "");
  const choices = year && year.calendar !== calendar ? overlappingCalendarYears(year, calendar) : [];
  const boundaries = matches.filter(({ record }) => displayRegionBoundary(record));
  const sourcedBoundaries = boundaries.filter(({ record }) => !record.illustrativeBoundary);
  const activeFilters = !!(filters.era || year);

  function applyYear(event: FormEvent) {
    event.preventDefault();
    if (!yearText.trim()) {
      onFilters({ ...filters, year: undefined });
      setError(false);
      return;
    }
    const value = parseHistoricalYear(yearText);
    if (value === undefined) { setError(true); return; }
    onFilters({ ...filters, year: { calendar, year: value } });
    setDraft({});
    setError(false);
  }

  const eraControl = <label>العصر
    <select value={filters.era ?? ""} onChange={event => onFilters({ ...filters, era: event.target.value || undefined })}>
      <option value="">جميع العصور</option>
      {!hasEra && <option value={filters.era}>{filters.era}</option>}
      {eras.map(([key, name]) => <option key={key} value={key}>{name.ar}</option>)}
    </select>
  </label>;
  const languageControl = <label>لغة الأقاليم
    <select value={language} onChange={event => onLanguage(event.target.value === "en" ? "en" : "ar")}>
      <option value="ar">العربية</option><option value="en">English</option>
    </select>
  </label>;

  return <div className="map-regions-tools">
    <div className="map-region-actions">
      <details className="map-region-filters">
        <summary className="map-action">{timeline ? "الخط الزمني والأقاليم" : "الأقاليم والفترة"}</summary>
        {timeline ? <div className="map-region-form map-timeline-controls">{eraControl}{timeline}{languageControl}</div> :
        <form className="map-region-form" onSubmit={applyYear}>
          {eraControl}
          <label>التقويم
            <select value={calendar} onChange={event => {
              setDraft({ calendar: event.target.value as HistoricalCalendar });
              setError(false);
            }}>
              <option value="hijri">{calendarLabels.hijri}</option>
              <option value="gregorian">{calendarLabels.gregorian}</option>
            </select>
          </label>
          <label htmlFor={yearId}>السنة
            <input id={yearId} value={yearText} placeholder="أي سنة" dir="ltr" autoComplete="off" aria-invalid={error}
              onChange={event => { setDraft({ ...draft, year: event.target.value }); setError(false); }} />
          </label>
          <button type="submit" className="map-action">تطبيق السنة</button>
          {languageControl}
          {error && <p className="map-region-hint" role="alert">أدخل سنة صحيحة غير صفرية.</p>}
          {!!choices.length && <div className="map-region-hint">
            <p>اختر سنة من التداخل التقريبي في التقويم الآخر. تبقى السنة الحالية مفعّلة إلى أن تختار.</p>
            <div className="map-region-actions">{choices.map(value => <button key={value} type="button" className="map-action" onClick={() => {
              onFilters({ ...filters, year: { calendar, year: value } });
              setDraft({});
              setError(false);
            }}><bdi>{value} {shortCalendars[calendar]}</bdi></button>)}</div>
          </div>}
        </form>}
      </details>
      {onBrowse && <button ref={browseRef} type="button" className="map-action" onClick={onBrowse}>اختيار إقليم</button>}
      {activeFilters && <button type="button" className="map-action" onClick={() => { onFilters({}); setDraft({}); setError(false); }}>
        عرض بلا تاريخ
      </button>}
    </div>
    <div className="map-region-status" aria-live="polite">
      {activeFilters ? <>
        <p>{filters.era ?? "جميع العصور"} {year && <>· <bdi>{year.year} {shortCalendars[year.calendar]}</bdi></>}</p>
        {!matches.length ? <p>{filters.era && year ? "لا توجد أقاليم تطابق العصر والسنة معًا. يمكنك تغيير أحدهما أو العودة إلى العرض بلا تاريخ."
          : "لا توجد سجلات أقاليم تغطي الفترة المختارة."}</p>
          : !boundaries.length && <p>تتوفر تسميات وسجلات لهذه الفترة. لا تتوفر حدود مدعومة بالمصادر.</p>}
      </> : <p>عرض بلا تاريخ. قد تمثّل الحدود المعروضة فترات مختلفة.</p>}
      {matches.some(({ time }) => time === "estimated") && <p>بعض المطابقات مبنية على تداخل تقريبي بين التقويمين.</p>}
    </div>
    {!!boundaries.length && <ul className="map-region-legend" aria-label="مفتاح حدود الأقاليم">
      {boundaries.some(({ record }) => record.illustrativeBoundary) &&
        <li data-kind="illustrative">{illustrativeBoundaryLabel.ar} · <bdi lang="en">{illustrativeBoundaryLabel.en}</bdi></li>}
      {sourcedBoundaries.some(({ record }) => record.confidence === "disputed" || record.validDuring.certainty === "disputed") &&
        <li data-kind="disputed">حدود مختلف عليها</li>}
      {sourcedBoundaries.some(({ record, time }) => record.confidence === "approximate" ||
        record.validDuring.certainty === "approximate" || time === "estimated") && <li data-kind="approximate">حدود أو فترة تقريبية</li>}
    </ul>}
  </div>;
}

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
