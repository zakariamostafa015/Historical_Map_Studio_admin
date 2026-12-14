import { useState } from "react";
import { historicalYearAnchor, historicalYearAtAnchor, parseHistoricalYear, type HistoricalCalendar } from "../domain/historical-year";
import { historyLinks } from "../domain/history-links";
import { historicalDateText } from "../domain/history-presentation";
import type { StudioDataset } from "../domain/studio-data";
import type { TimelineMode } from "../domain/timeline";
import type { StudioSnapshot } from "../services/studio/protocol";
import { EventHistoryConnections, HistoryPeriodStatus, PlaceHistoryList, type HistoryRecordLink } from "../shared/event-place-history";
import { adminMapPreview, type AdminPreviewMode } from "./admin-preview";
import { RelatedRecordButton } from "./record-reference";

const snapshotNames = { working: "نسخة العمل الحالية", saved: "المسودة المحفوظة", published: "النسخة المنشورة" };
const recordLink: HistoryRecordLink = (collection, id, label) =>
  <RelatedRecordButton collection={collection} id={id}><bdi>{label}</bdi></RelatedRecordButton>;

export function AdminHistoryPreview({ subject, id, relatedIds = [], working, confirmed, published }: {
  subject: "events" | "locations"; id: string; relatedIds?: readonly string[]; working: () => StudioDataset | undefined;
  confirmed?: StudioSnapshot; published?: StudioSnapshot;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AdminPreviewMode>("working");
  const [calendarChoice, setCalendar] = useState<HistoricalCalendar>();
  const [modeChoice, setTimelineMode] = useState<TimelineMode>();
  const [anchor, setAnchor] = useState<number>();
  const [yearText, setYearText] = useState<string>();
  const [invalidYear, setInvalidYear] = useState(false);
  const [endpoint, setEndpoint] = useState<string>();
  const active = open ? adminMapPreview(mode, { dataset: mode === "working" ? working() : undefined, confirmed, published }) : undefined;
  const dataset = active?.dataset;
  const settings = dataset?.collections.settings[0];
  const calendar = calendarChoice ?? settings?.calendar ?? "hijri";
  const timelineMode = modeChoice ?? settings?.timelineMode ?? "historical-progress";
  const year = anchor === undefined ? undefined : historicalYearAtAnchor(anchor, calendar);
  const period = { calendar, mode: timelineMode, year };
  const revision = active?.revision ?? (mode === "working" ? confirmed?.revision : undefined);
  const links = dataset && historyLinks(dataset.collections);
  const eventOptions = subject === "events" ? [...new Set([id, ...relatedIds.filter(Boolean)])] : [];
  const event = links?.events.get(endpoint && eventOptions.includes(endpoint) ? endpoint : id);
  const place = links?.places.get(id);
  const label = subject === "events" ? "معاينة روابط الحدث" : "معاينة تاريخ الموقع";

  function applyYear() {
    if (!yearText?.trim()) { setAnchor(undefined); setYearText(undefined); setInvalidYear(false); return; }
    const value = parseHistoricalYear(yearText);
    if (value === undefined) { setInvalidYear(true); return; }
    setAnchor(historicalYearAnchor({ year: value, calendar }));
    setYearText(undefined);
    setInvalidYear(false);
  }

  return <details className="admin-change" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{label}</summary>
    {open && <div className="admin-stack">
      <label className="admin-field">نسخة معاينة التاريخ
        <select value={mode} onChange={event => setMode(event.target.value as AdminPreviewMode)}>
          <option value="working">{snapshotNames.working}</option>
          <option value="saved" disabled={confirmed?.kind !== "draft"}>{snapshotNames.saved}</option>
          <option value="published" disabled={!published}>{snapshotNames.published}</option>
        </select>
      </label>
      <p className="admin-note" role="status">{snapshotNames[mode]} · {mode === "working" ? "المراجعة الأساسية" : "المراجعة"} <bdi>{revision ?? "غير متاحة"}</bdi></p>
      {dataset && links ? <>
        <label className="admin-field">تقويم المعاينة<select value={calendar} onChange={event => {
          setCalendar(event.target.value as HistoricalCalendar); setYearText(undefined); setInvalidYear(false);
        }}><option value="hijri">هجري</option><option value="gregorian">ميلادي</option></select></label>
        <label className="admin-field">سنة المعاينة<input dir="ltr" placeholder="أي سنة" aria-invalid={invalidYear}
          value={yearText ?? (year ? String(year.year) : "")} onChange={event => setYearText(event.target.value)}
          onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); applyYear(); } }} /></label>
        <div className="admin-actions"><button type="button" className="admin-button" disabled={yearText === undefined} onClick={applyYear}>تطبيق سنة المعاينة</button></div>
        {invalidYear && <p role="alert" className="admin-field-error">أدخل سنة صحيحة غير صفرية.</p>}
        <label className="admin-field">نمط معاينة الخط الزمني<select value={timelineMode}
          onChange={event => setTimelineMode(event.target.value as TimelineMode)}>
          <option value="historical-progress">التراكم التاريخي</option><option value="year-snapshot">لقطة السنة</option>
        </select></label>
        {eventOptions.length > 1 && <label className="admin-field">حدث المعاينة
          <select value={endpoint && eventOptions.includes(endpoint) ? endpoint : id} onChange={event => setEndpoint(event.target.value)}>
            {eventOptions.map(eventId => <option key={eventId} value={eventId}>
              {links.events.get(eventId)?.title.ar ?? eventId}</option>)}
          </select>
        </label>}
        {subject === "events" && event ? <section className="admin-profile-preview">
          <h3><bdi>{event.title.ar}</bdi></h3>
          <p><bdi>{historicalDateText(event.date)}</bdi> <HistoryPeriodStatus date={event.date} period={period} /></p>
          <EventHistoryConnections event={event} dataset={dataset} links={links} period={period} link={recordLink} />
        </section> : subject === "locations" && place ? <section className="admin-profile-preview">
          <h3><bdi>{place.name.ar}</bdi></h3>
          {!place.geometry && <p>الموضع التاريخي غير معروف.</p>}
          <PlaceHistoryList placeId={id} dataset={dataset} links={links} period={period} link={recordLink} />
        </section> : <p>السجل غير متاح في هذه النسخة.</p>}
      </> : <p>{mode === "working" ? "أكمل الحقول المطلوبة لعرض نسخة العمل." : "نسخة المعاينة غير متاحة."}</p>}
    </div>}
  </details>;
}
