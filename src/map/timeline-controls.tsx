import { useState, type FormEvent } from "react";
import { parseHistoricalYear, stepHistoricalYear, validHistoricalYear, type HistoricalCalendar, type HistoricalYear,
  type HistoricalYearSpan } from "../domain/historical-year";
import { categoryNames, confidenceNames, historicalDateText } from "../domain/history-presentation";
import type { StudioRecord } from "../domain/studio-data";
import type { TimelineFilters, TimelineMode, TimelineView } from "../domain/timeline";
import type { HistoryNavigation } from "./history-browser";
import { RouteList } from "./route-browser";

const yearNumber = new Intl.NumberFormat("ar", { numberingSystem: "arab", useGrouping: false });

export function timelineYearText({ year, calendar }: HistoricalYear) {
  const era = calendar === "hijri" ? (year < 0 ? "ق.هـ" : "هـ") : (year < 0 ? "ق.م" : "م");
  return `${yearNumber.format(Math.abs(year))} ${era}`;
}

type Facets = Pick<TimelineFilters, "personId" | "category" | "routeConfidence">;

export function TimelineControls({ calendar, year, bounds, projected, mode, facets, characters, categories, onCalendar, onYear,
  onMode, onFacets }: {
  calendar: HistoricalCalendar; year?: HistoricalYear; bounds?: HistoricalYearSpan; projected: boolean; mode: TimelineMode;
  facets: Facets; characters: StudioRecord<"characters">[]; categories: string[];
  onCalendar: (calendar: HistoricalCalendar) => void; onYear: (year?: number) => void;
  onMode: (mode: TimelineMode) => void; onFacets: (facets: Facets) => void;
}) {
  const [draft, setDraft] = useState<{ source: HistoricalYear | undefined; value: string }>();
  const [error, setError] = useState(false);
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
          onChange={event => { setDraft({ source: year, value: event.target.value }); setError(false); }} />
      </label>
      <button type="submit" className="map-action">تطبيق السنة</button>
      <button type="button" className="map-action" disabled={previous === undefined || !bounds || previous < bounds.first || !validHistoricalYear(previous)}
        onClick={() => selectYear(previous)}>السنة السابقة</button>
      <button type="button" className="map-action" disabled={next === undefined || !bounds || next > bounds.last || !validHistoricalYear(next)}
        onClick={() => selectYear(next)}>السنة التالية</button>
      {error && <p className="map-region-hint" role="alert">أدخل سنة صحيحة غير صفرية.</p>}
      {bounds && <p className="map-region-hint">نطاق البيانات <bdi>{timelineYearText({ calendar, year: bounds.first })}</bdi>
        {" – "}<bdi>{timelineYearText({ calendar, year: bounds.last })}</bdi></p>}
    </form>
    <label>عرض الخط الزمني
      <select value={mode} onChange={event => onMode(event.target.value as TimelineMode)}>
        <option value="historical-progress">التراكم التاريخي</option><option value="year-snapshot">لقطة السنة</option>
      </select>
    </label>
    <label>الشخصية
      <select value={facets.personId ?? ""} onChange={event => onFacets({ ...facets, personId: event.target.value || undefined })}>
        <option value="">جميع الشخصيات</option>
        {characters.map(person => <option key={person.id} value={person.id}>{person.name.ar}</option>)}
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
    {projected && <p className="map-region-hint">السنة المعروضة تقريبية بعد التحويل بين التقويمين. تبقى تواريخ المصادر كما وردت.</p>}
  </>;
}

export function TimelineEventCards({ events, year, onChoose, hidden }: {
  events: TimelineView["events"]; year: HistoricalYear; onChoose: HistoryNavigation["onChoose"]; hidden: boolean;
}) {
  return <section className="map-location-details" aria-label="أحداث الخط الزمني" hidden={hidden}>
    <h2>أحداث الخط الزمني <bdi>{timelineYearText(year)}</bdi></h2>
    {events.some(entry => entry.estimated) && <p>بعض تواريخ الأحداث تتداخل تقريبًا مع سنوات هذا التقويم.</p>}
    {events.length ? <ul className="map-history-list">
      {events.map(({ record, time, estimated }) => <li key={record.id} className="map-timeline-card" data-timeline-time={time}>
        <button type="button" className="map-action" onClick={() => onChoose({ collection: "events", id: record.id })}>
          <bdi>{record.title.ar}</bdi>
        </button>
        <p className="map-location-alt">{time === "current" ? "في السنة المختارة" : "من السنوات السابقة"} ·{" "}
          <bdi>{historicalDateText(record.date)}</bdi>{estimated && " · تداخل تقريبي"}</p>
        <p dir="auto">{record.summary.ar}</p>
      </li>)}
    </ul> : <p>لا توجد أحداث مؤرخة تطابق العرض الحالي.</p>}
  </section>;
}

export function UndatedTimeline({ view, navigation, hidden }: { view: TimelineView; navigation: HistoryNavigation; hidden: boolean }) {
  const { undatedEvents, undatedRoutes, undatedLocations, undatedRegions } = view;
  if (!(undatedEvents.length || undatedRoutes.length || undatedLocations.length || undatedRegions.length)) return null;
  return <details className="map-location-details map-undated-timeline" hidden={hidden}>
    <summary className="map-action">سجلات غير مؤرخة</summary>
    {undatedEvents.length > 0 && <section><h3>أحداث غير مؤرخة</h3><ul className="map-history-list">
      {undatedEvents.map(({ record }) => <li key={record.id}>
        <button type="button" className="map-action" onClick={() => navigation.onChoose({ collection: "events", id: record.id })}>
          <bdi>{record.title.ar}</bdi>
        </button>
      </li>)}
    </ul></section>}
    {undatedRoutes.length > 0 && <section><h3>مسارات غير مؤرخة</h3>
      <RouteList routes={undatedRoutes.map(entry => entry.record)} onChoose={navigation.onChoose} />
    </section>}
    {undatedLocations.length > 0 && <section><h3>مواقع غير مؤرخة</h3><ul className="map-history-list">
      {undatedLocations.map(record => <li key={record.id}>
        <button type="button" className="map-action" onClick={() => navigation.onPlace(record.id)}><bdi>{record.name.ar}</bdi></button>
      </li>)}
    </ul></section>}
    {undatedRegions.length > 0 && <section><h3>أقاليم غير مؤرخة</h3><ul className="map-history-list">
      {undatedRegions.map(record => <li key={record.id}>
        <button type="button" className="map-action" onClick={() => navigation.onRegion(record.id)}><bdi>{record.name.ar}</bdi></button>
      </li>)}
    </ul></section>}
  </details>;
}
