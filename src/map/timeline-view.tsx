import { useId, useState, type FormEvent, type ReactNode } from "react";
import { parseHistoricalYear, stepHistoricalYear, validHistoricalYear, type HistoricalCalendar, type HistoricalYear,
  type HistoricalYearSpan } from "../domain/historical-year";
import { categoryNames, confidenceNames, historicalDateText, timelineYearText } from "../domain/history-presentation";
import type { TimelineFilters, TimelineMode, TimelineView } from "../domain/timeline";

export { timelineYearText } from "../domain/history-presentation";

type Facets = Pick<TimelineFilters, "personIds" | "category" | "routeConfidence" | "sharedEventsOnly">;

export function TimelineControls({ calendar, year, bounds, projected, mode, facets, categories, onCalendar, onYear,
  onMode, onFacets, eraControl, onOverview }: {
  calendar: HistoricalCalendar; year?: HistoricalYear; bounds?: HistoricalYearSpan; projected: boolean; mode: TimelineMode;
  facets: Facets; categories: string[];
  onCalendar: (calendar: HistoricalCalendar) => void; onYear: (year?: number) => void;
  eraControl?: ReactNode; onOverview?: () => void;
  onMode: (mode: TimelineMode) => void; onFacets: (facets: Facets) => void;
}) {
  const [draft, setDraft] = useState<{ source: HistoricalYear | undefined; value: string }>();
  const [error, setError] = useState(false);
  const errorId = useId();
  const yearText = draft?.source === year ? draft?.value ?? (year ? String(year.year) : "") : year ? String(year.year) : "";
  const previous = year ? stepHistoricalYear(year.year, -1) : undefined;
  const next = year ? stepHistoricalYear(year.year, 1) : undefined;

  function selectYear(value?: number) {
    setDraft(undefined);
    setError(false);
    onYear(value);
  }

  function applyYear(event: FormEvent) {
    event.preventDefault();
    if (!yearText.trim()) { selectYear(); return; }
    const value = parseHistoricalYear(yearText);
    if (value === undefined) { setError(true); return; }
    selectYear(value);
  }

  return <>
    {eraControl}
    <form className="map-timeline-year" onSubmit={applyYear}>
      <label>التقويم
        <select value={calendar} onChange={event => {
          setDraft(undefined);
          setError(false);
          onCalendar(event.target.value as HistoricalCalendar);
        }}>
          <option value="hijri">هجري</option><option value="gregorian">ميلادي</option>
        </select>
      </label>
      <label>السنة
        <input value={yearText} placeholder="أي سنة" dir="ltr" autoComplete="off" aria-invalid={error}
          aria-describedby={error ? errorId : undefined}
          onChange={event => { setDraft({ source: year, value: event.target.value }); setError(false); }} />
      </label>
      <button type="submit" className="map-action">تطبيق السنة</button>
      <button type="button" className="map-action" disabled={previous === undefined || !bounds || previous < bounds.first || !validHistoricalYear(previous)}
        onClick={() => selectYear(previous)}>السنة السابقة</button>
      <button type="button" className="map-action" disabled={next === undefined || !bounds || next > bounds.last || !validHistoricalYear(next)}
        onClick={() => selectYear(next)}>السنة التالية</button>
      {onOverview && <button type="button" className="map-action" onClick={() => {
        setDraft(undefined);
        setError(false);
        onOverview();
      }}>عرض بلا تاريخ</button>}
      {error && <p id={errorId} className="map-region-hint studio-field-error" role="alert">أدخل سنة صحيحة غير صفرية.</p>}
      {bounds && <p className="map-region-hint">نطاق البيانات <bdi>{timelineYearText({ calendar, year: bounds.first })}</bdi>
        {" – "}<bdi>{timelineYearText({ calendar, year: bounds.last })}</bdi></p>}
    </form>
    {projected && <p className="map-region-hint">السنة المعروضة تقريبية بعد التحويل بين التقويمين. تبقى تواريخ المصادر كما وردت.</p>}
    <label>عرض الخط الزمني
      <select value={mode} onChange={event => onMode(event.target.value as TimelineMode)}>
        <option value="historical-progress">التراكم التاريخي</option><option value="year-snapshot">لقطة السنة</option>
      </select>
    </label>
    <label>فئة الحدث
      <select value={facets.category ?? ""} onChange={event => onFacets({ ...facets, category: event.target.value || undefined })}>
        <option value="">جميع فئات الأحداث</option>
        {categories.map(category => <option key={category} value={category}>
          {Object.hasOwn(categoryNames, category) ? categoryNames[category] : category}
        </option>)}
      </select>
    </label>
    <label>توثيق المسار
      <select value={facets.routeConfidence ?? ""} onChange={event => onFacets({ ...facets,
        routeConfidence: (event.target.value || undefined) as Facets["routeConfidence"] })}>
        <option value="">جميع درجات التوثيق</option>
        {Object.entries(confidenceNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
    </label>
  </>;
}

export function TimelineEventCards({ events, year, onChoose, hidden, participantSummaryFor, placeStatusFor }: {
  events: TimelineView["events"]; year?: HistoricalYear; onChoose: (eventId: string) => void; hidden: boolean;
  participantSummaryFor?: (eventId: string) => string | undefined;
  placeStatusFor?: (eventId: string) => "mapped" | "unlocated" | "none";
}) {
  return <section className="map-location-details" aria-label="أحداث الخط الزمني" hidden={hidden}>
    <h2>أحداث الخط الزمني{year && <> <bdi>{timelineYearText(year)}</bdi></>}</h2>
    {!year && <p className="map-location-alt">قائمة الأحداث وفق الحقبة والفئة المختارتين. اختر سنة للقطة أو التدرّج التاريخي.</p>}
    {events.some(entry => entry.estimated) && <p>بعض تواريخ الأحداث تتداخل تقريبًا مع سنوات هذا التقويم.</p>}
    {events.length ? <ul className="map-history-list">
      {events.map(({ record, time, estimated }) => {
        const participants = participantSummaryFor?.(record.id);
        const placeStatus = placeStatusFor?.(record.id);
        return <li key={record.id} className="map-timeline-card" data-timeline-time={time}>
          <button type="button" className="map-action" onClick={() => onChoose(record.id)}>
            <bdi>{record.title.ar}</bdi>
          </button>
          <p className="map-location-alt">{time === "current" ? "في السنة المختارة" : time === "earlier" ? "من السنوات السابقة" : "ضمن العرض الحالي"} ·{" "}
            <bdi>{historicalDateText(record.date)}</bdi>{estimated && " · تداخل تقريبي"}
            {placeStatus === "unlocated" && " · الموضع غير مرسوم على الخريطة"}
            {placeStatus === "none" && " · لا موقع مرتبطًا مسجلًا"}</p>
          {participants && <p className="map-location-alt">المشاركون: <bdi>{participants}</bdi></p>}
          <p dir="auto">{record.summary.ar}</p>
        </li>;
      })}
    </ul> : <p>لا توجد أحداث مؤرخة تطابق العرض الحالي.</p>}
  </section>;
}
