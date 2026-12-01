import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { historicalYearAnchor, historicalYearAtAnchor, playbackYearAnchor, type HistoricalAnchor, type HistoricalCalendar, type HistoricalYear }
  from "../domain/historical-year";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import type { Position } from "../domain/data-values";
import { deriveTimeline, timelineIndex, type TimelineFilters, type TimelineMode } from "../domain/timeline";
import { JourneyControls, JourneyTimelineCards, useJourneyEnvironment } from "../map/journey-controls";
import { createJourneyPlayback, type JourneyPlayback } from "../map/journey-playback";
import { routeFeatures } from "../map/route-features";
import { TimelineControls, TimelineEventCards } from "../map/timeline-controls";

const EventDetails = dynamic(() => import("../map/history-browser.tsx").then(module => module.EventDetails));
const JourneyStory = dynamic(() => import("../map/journey-story.tsx").then(module => module.JourneyStory));

export function useAdminJourney(dataset: StudioDataset | undefined, previewRouteId: string | undefined, writable: boolean) {
  const [calendarChoice, setCalendar] = useState<HistoricalCalendar>();
  const [modeChoice, setMode] = useState<TimelineMode>();
  const [anchor, setAnchor] = useState<HistoricalAnchor>();
  const [facets, setFacets] = useState<Omit<TimelineFilters, "year" | "era">>({});
  const [eventId, setEventId] = useState<string>();
  const [temporary, setTemporary] = useState(false);
  const [focus, setFocus] = useState<{ playback: JourneyPlayback; points: Position[] }>();
  const allowTemporary = process.env.NODE_ENV === "development" && writable;
  const heading = useRef<HTMLHeadingElement>(null);
  const origin = useRef<HTMLElement | null>(null);
  const calendar = calendarChoice ?? dataset?.collections.settings[0]?.calendar ?? "hijri";
  const mode = modeChoice ?? dataset?.collections.settings[0]?.timelineMode ?? "historical-progress";
  const index = useMemo(() => dataset && timelineIndex(dataset.collections, previewRouteId), [dataset, previewRouteId]);
  const playback = useMemo(() => dataset && index ? createJourneyPlayback(dataset, index, calendar, mode, facets, allowTemporary && temporary) : undefined,
    [dataset, index, calendar, mode, facets, allowTemporary, temporary]);
  useJourneyEnvironment(playback);
  const year = useMemo(() => anchor ? historicalYearAtAnchor(anchor.day, calendar) : undefined, [anchor, calendar]);
  const preview = useMemo(() => year && index ? deriveTimeline(index, { ...facets, year }, mode, calendar) : undefined,
    [year, index, facets, mode, calendar]);
  const lines = useMemo(() => dataset && preview ? routeFeatures(dataset, preview.routes.map(({ record }) => record),
    previewRouteId, index?.routes) : undefined, [dataset, preview, previewRouteId, index]);
  const event = eventId ? index?.links.events.get(eventId) : undefined;
  if (!playback || !dataset || !index) return undefined;

  function selectYear(next: HistoricalYear) {
    setAnchor(previous => playbackYearAnchor(previous, next));
  }
  function revealEvent(record: StudioRecord<"events">) {
    origin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    playback?.pause();
    setEventId(record.id);
    requestAnimationFrame(() => heading.current?.focus());
  }

  return {
    playback, lines, focus: focus?.playback === playback ? focus : undefined,
    controls: <>
      <details className="map-region-filters admin-journey-filters">
        <summary className="map-action">الخط الزمني لمعاينة الرحلات</summary>
        <div className="map-region-form map-timeline-controls">
          <TimelineControls calendar={calendar} year={year} bounds={playback.bounds} projected={!!anchor && anchor.calendar !== calendar}
            mode={mode} facets={facets}
            categories={[...new Set(dataset.collections.events.map(record => record.category))].sort()}
            onCalendar={value => { playback.reset(); setEventId(undefined); setCalendar(value); }}
            onYear={value => {
              playback.reset();
              setEventId(undefined);
              setAnchor(value === undefined ? undefined : { day: historicalYearAnchor({ calendar, year: value }), calendar });
            }}
            onMode={value => { playback.reset(); setEventId(undefined); setMode(value); }}
            onFacets={value => { playback.reset(); setEventId(undefined); setFacets(value); }} />
        </div>
      </details>
      <JourneyControls playback={playback} year={year} onYear={selectYear} detailsOpen={!!event}
        onFit={points => setFocus({ playback, points })}
        onPeople={personIds => { playback.reset(); setFacets(previous => ({ ...previous, personIds })); }}
        demo={allowTemporary ? { label: "تشغيل مؤقت للمسارات في المعاينة", enabled: temporary,
          onChange: enabled => { playback.reset(); setTemporary(enabled); } } : undefined} />
    </>,
    story: <JourneyStory playback={playback} hidden={!!event} onEvent={revealEvent} />,
    details: <>
      {year && preview && <JourneyTimelineCards playback={playback}>
        <TimelineEventCards year={year} events={preview.events} hidden={!!event}
          onChoose={({ id }) => { const record = id && index.links.events.get(id); if (record) revealEvent(record); }} />
      </JourneyTimelineCards>}
      {event && <section className="map-location-details" aria-label="تفاصيل الحدث في المعاينة">
        <div className="map-location-actions">
          <h2 ref={heading} tabIndex={-1}><bdi>{event.title.ar}</bdi></h2>
          <button type="button" className="map-action" onClick={() => {
            setEventId(undefined);
            requestAnimationFrame(() => origin.current?.focus());
          }}>إغلاق تفاصيل الحدث</button>
        </div>
        <EventDetails record={event} dataset={dataset} links={index.links} />
      </section>}
    </>,
  };
}
