import { useId, useMemo, useState, type FormEvent, type Ref } from "react";
import { overlappingCalendarYears, parseHistoricalYear, type HistoricalCalendar } from "../domain/historical-year";
import {
  displayRegionBoundary, illustrativeBoundaryLabel, regionEras,
  type Region, type RegionFilters, type RegionMatch,
} from "../domain/regions";

const calendarLabels = { hijri: "هجري", gregorian: "ميلادي" };
const shortCalendars = { hijri: "هـ", gregorian: "م" };

export function RegionControls({ records, matches, filters, onFilters, language, onLanguage, onBrowse, browseRef }: {
  records: Region[]; matches: RegionMatch[]; filters: RegionFilters; onFilters: (value: RegionFilters) => void;
  language: "ar" | "en"; onLanguage: (value: "ar" | "en") => void;
  onBrowse?: () => void; browseRef?: Ref<HTMLButtonElement>;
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
        <summary className="map-action">الأقاليم والفترة</summary>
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
        </form>
      </details>
      {onBrowse && <button ref={browseRef} type="button" className="map-action" onClick={onBrowse}>اختيار إقليم</button>}
      {activeFilters && <button type="button" className="map-action" onClick={() => { onFilters({}); setDraft({}); setError(false); }}>
        عرض بلا تاريخ
      </button>}
    </div>
    <RegionPeriodNotes matches={matches} filters={filters} />
  </div>;
}

export function RegionPeriodNotes({ matches, filters, showPeriod = true }: {
  matches: RegionMatch[]; filters: RegionFilters; showPeriod?: boolean;
}) {
  const { year } = filters;
  const activeFilters = !!(filters.era || year);
  const boundaries = matches.filter(({ record }) => displayRegionBoundary(record));
  const sourcedBoundaries = boundaries.filter(({ record }) => !record.illustrativeBoundary);
  return <>
    <div className="map-region-status" aria-live="polite">
      {activeFilters ? <>
        {showPeriod && <p>{filters.era ?? "جميع العصور"} {year && <>· <bdi>{year.year} {shortCalendars[year.calendar]}</bdi></>}</p>}
        {!matches.length ? <p>{filters.era && year ? "لا توجد أقاليم تطابق العصر والسنة معًا. يمكنك تغيير أحدهما أو العودة إلى العرض بلا تاريخ."
          : "لا توجد سجلات أقاليم تغطي الفترة المختارة."}</p>
          : !boundaries.length && <p>تتوفر تسميات وسجلات لهذه الفترة. لا تتوفر حدود مدعومة بالمصادر.</p>}
      </> : showPeriod && <p>عرض بلا تاريخ. قد تمثّل الحدود المعروضة فترات مختلفة.</p>}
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
  </>;
}
