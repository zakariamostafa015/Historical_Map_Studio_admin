import { lazy, Suspense, useDeferredValue, useState, type Ref } from "react";
import type { ComparisonPeriod } from "../domain/character-comparison";
import { projectCharacter } from "../domain/character-profile";
import { personClaims } from "../domain/genealogy";
import { relatedEvents, type HistoryLinks } from "../domain/history-links";
import { historicalDateText } from "../domain/history-presentation";
import { CharacterIdentity, CharacterProfileView } from "../shared/character-profile";
import type { ComparisonLink } from "../shared/character-comparison";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { EventDetails } from "../map/event-details";
import type { TimelineView } from "../domain/timeline";
import { EventHistoryConnections, PlaceHistoryList, type HistoryPeriod, type HistoryRecordLink } from "../shared/event-place-history";
import { RouteDetails, RouteDirectory, RouteList } from "./route-browser";
import { normalizePlaceName } from "../services/places/search";
import { loadComparisonPanel, loadFamilyPanel } from "./load-public-panels";
export { CharacterDirectory } from "./character-directory";

type Event = StudioRecord<"events">;
type Character = StudioRecord<"characters">;
export type HistoryType = "characters" | "events" | "routes";
export type HistorySelection = { collection: HistoryType; id?: string; routeIds?: string[]; family?: true; claim?: string; comparison?: true };
export type HistoryNavigation = { onChoose: (selection: HistorySelection) => void; onPlace: (id: string) => void; onRegion: (id: string) => void };

const names = { characters: "الشخصيات", events: "الأحداث", routes: "المسارات" };
const FamilyExplorer = lazy(() => loadFamilyPanel().then(module => ({ default: module.FamilyExplorer })));
const CharacterComparison = lazy(() => loadComparisonPanel().then(module => ({ default: module.CharacterComparison })));

function EventList({ events, onChoose }: { events: Event[]; onChoose: HistoryNavigation["onChoose"] }) {
  return <ul className="map-history-list">{events.map(event => <li key={event.id}>
    <button type="button" className="map-action" data-atlas-record-link={`events:${event.id}`} onClick={() => onChoose({ collection: "events", id: event.id })}>
      <bdi>{event.title.ar}</bdi> <small><bdi>{historicalDateText(event.date)}</bdi></small>
    </button>
  </li>)}</ul>;
}

function CharacterList({ people, onChoose }: { people: Character[]; onChoose: HistoryNavigation["onChoose"] }) {
  const names = new Set<string>();
  const duplicates = new Set<string>();
  for (const { name } of people) {
    if (names.has(name.ar)) duplicates.add(name.ar);
    names.add(name.ar);
  }
  return <ul className="map-history-list">{people.map(person => <li key={person.id}>
    <button type="button" className="map-action" data-character-opener={person.id}
      onClick={() => onChoose({ collection: "characters", id: person.id })}>
      <bdi>{person.name.ar}</bdi>
      {duplicates.has(person.name.ar) && <small> · <bdi>{person.aliases[0]?.ar || person.name.en || person.id}</bdi></small>}
    </button>
  </li>)}</ul>;
}

export function HistoryDirectory({ collection, dataset, timeline, onChoose, sharedEvents }: {
  collection: Exclude<HistoryType, "routes">; dataset: StudioDataset; timeline: TimelineView; onChoose: HistoryNavigation["onChoose"];
  sharedEvents?: { enabled: boolean; onChange: (enabled: boolean) => void };
}) {
  const [query, setQuery] = useState("");
  const search = useDeferredValue(normalizePlaceName(query));
  const has = (...values: (string | undefined)[]) => !search || values.some(value => value && normalizePlaceName(value).includes(search));
  const results = dataset.collections[collection];
  const eventMatches = ({ record }: TimelineView["events"][number]) => has(record.id, record.title.ar, record.title.en);
  const events = collection === "events" ? timeline.events.filter(eventMatches).map(entry => entry.record) : [];
  const undatedEvents = collection === "events" ? timeline.undatedEvents.filter(eventMatches).map(entry => entry.record) : [];
  const characters = collection === "characters" ? dataset.collections.characters.filter(person =>
    has(person.id, person.explorerId, person.name.ar, person.name.en, ...person.aliases.flatMap(name => [name.ar, name.en]))) : [];
  return <div className="map-location-list">
    {!!results.length && <label>البحث في {names[collection]}
      <input type="search" dir="auto" value={query} onChange={event => setQuery(event.target.value)} />
    </label>}
    {collection === "events" && sharedEvents && <label className="map-action">
      <input type="checkbox" checked={sharedEvents.enabled} onChange={event => sharedEvents.onChange(event.target.checked)} />
      الأحداث المشتركة فقط
    </label>}
    {!events.length && !undatedEvents.length && !characters.length && <p role="status">{results.length ? "لا توجد نتائج مطابقة." : "لا توجد سجلات منشورة في هذا القسم."}</p>}
    {events.length > 0 && <EventList events={events} onChoose={onChoose} />}
    {undatedEvents.length > 0 && <section><h3>أحداث غير مؤرخة</h3><EventList events={undatedEvents} onChoose={onChoose} /></section>}
    {characters.length > 0 && <CharacterList people={characters} onChoose={onChoose} />}
  </div>;
}

function historyRecordLink(navigation: HistoryNavigation): HistoryRecordLink {
  return function RecordLink(collection, id, label, contextId) {
    return <button type="button" className="map-action"
      data-atlas-record-link={[collection, id, contextId].filter(Boolean).join(":")} data-character-opener={collection === "characters" ? id : undefined}
      onClick={() => collection === "locations" ? navigation.onPlace(id) : collection === "regions" ? navigation.onRegion(id)
        : navigation.onChoose({ collection, id })}><bdi>{label}</bdi></button>;
  };
}

export function HistoryPanel({ selection, dataset, links, navigation, heading, onBack, onClose, timeline, period, onFocusRoute, familyId, eventYearLabel, onEventYear,
  onCompare, comparison, onFocusEvent, eventPlaceStatus }: {
  selection: HistorySelection; dataset: StudioDataset; links: HistoryLinks; navigation: HistoryNavigation;
  heading: Ref<HTMLHeadingElement>; onBack?: () => void; onClose: () => void;
  timeline: TimelineView; period: HistoryPeriod; onFocusRoute?: () => void; familyId?: string;
  eventYearLabel?: string; onEventYear?: () => void;
  onFocusEvent?: () => void; eventPlaceStatus?: "mapped" | "unlocated" | "none";
  onCompare: (id: string) => void;
  comparison?: { ids: readonly string[]; period: ComparisonPeriod; revision: number; offline?: boolean; onChange: (ids: string[]) => void;
    onNavigate: (collection: ComparisonLink, id: string) => void };
}) {
  const event = selection.collection === "events" && selection.id ? links.events.get(selection.id) : undefined;
  const profile = selection.collection === "characters" && selection.id ? projectCharacter(dataset, selection.id, links) : undefined;
  const character = profile?.person;
  const route = selection.collection === "routes" && selection.id ? dataset.collections.routes.find(row => row.visible && row.id === selection.id) : undefined;
  const title = event?.title ?? character?.name ?? route?.title;
  const eventMatch = event && timeline.events.find(entry => entry.record.id === event.id);
  const eventUndated = event && timeline.undatedEvents.some(entry => entry.record.id === event.id);
  const routeIds = event && new Set(links.routesByEvent.get(event.id)?.map(link => link.routeId));
  const eventRoutes = routeIds?.size ? dataset.collections.routes.filter(route => route.visible && routeIds.has(route.id)) : [];
  const routeMatch = route && timeline.routes.find(entry => entry.record.id === route.id);
  const routeInView = !!routeMatch || (!period.year && timeline.undatedRoutes.some(entry => entry.record.id === route?.id));
  const viewName = selection.comparison ? "مقارنة الشخصيات" : selection.family ? "شجرة القرابة" : names[selection.collection];
  const readingProfile = profile && !selection.family && !selection.comparison;
  const [stayedOutside, setStayedOutside] = useState<string>();
  const outsideKey = event && eventYearLabel ? event.id + ":" + eventYearLabel : undefined;
  return <section className={selection.family ? "map-location-details family-history-panel" :
    selection.comparison ? "map-location-details comparison-history-panel" : "map-location-details"} aria-label={viewName}>
    <div className="map-location-actions">
      {!readingProfile && <h2 tabIndex={-1} ref={heading} dir="auto">
        {character && <span className="map-character-color" style={{ backgroundColor: character.color }} aria-hidden="true" />}
        {selection.family ? "شجرة القرابة" + (title ? " · " + title.ar : "") : title?.ar ?? viewName}
      </h2>}
      {onBack && <button type="button" className="map-action" onClick={onBack} aria-label="رجوع إلى السجل السابق">
        {selection.family ? "رجوع" : "رجوع إلى السجل السابق"}</button>}
      {selection.family && character && <button type="button" className="map-action" data-comparison-opener="family"
        aria-label="قارن هذه الشخصية" onClick={() => onCompare(character.id)}>قارن الشخصية</button>}
      <button type="button" className="map-action" onClick={onClose} aria-label={`إغلاق ${viewName}`}>
        {selection.family ? "إغلاق" : selection.comparison ? "الخريطة" : `إغلاق ${viewName}`}</button>
    </div>
    {readingProfile ? <CharacterIdentity person={profile.person} heading={heading} />
      : !selection.family && title?.en && <p lang="en" dir="ltr" className="map-location-alt">{title.en}</p>}
    {character && !selection.family && <button type="button" className="map-action" data-comparison-opener="profile"
      onClick={() => onCompare(character.id)}>قارن هذه الشخصية</button>}
    {comparison && <div hidden={!selection.comparison} data-comparison-revision={comparison.revision}>
      <Suspense fallback={<p role="status">جارٍ تحميل المقارنة…</p>}>
        <CharacterComparison dataset={dataset} rosterIds={comparison.ids} period={comparison.period}
          onRosterChange={comparison.onChange} onNavigate={comparison.onNavigate} offline={comparison.offline} />
      </Suspense>
    </div>}
    {familyId && <div className="family-history-content" hidden={!selection.family}><Suspense fallback={<p role="status">جارٍ تحميل شجرة القرابة…</p>}>
      <FamilyExplorer key={familyId} personId={familyId} dataset={dataset} claimId={selection.claim} overview
        onProfile={id => navigation.onChoose({ collection: "characters", id })} />
    </Suspense></div>}
    {selection.family || selection.comparison ? null : event ? <>
      {!eventMatch && !eventUndated && <p>هذا الحدث خارج نتائج العرض الحالي.</p>}
      {eventYearLabel && stayedOutside !== outsideKey && <div className="map-event-time-choice" role="group" aria-label="اختيار زمن الحدث">
        <p>هذا الحدث خارج السنة المختارة. لن يتغيّر الزمن إلا باختيارك، ويمكنك الرجوع بعد الانتقال.</p>
        <button type="button" className="map-action" data-discovery-focus="event-year" onClick={onEventYear}>
          الانتقال إلى سنة الحدث <bdi>{eventYearLabel}</bdi>
        </button>
        <button type="button" className="map-action" onClick={() => setStayedOutside(outsideKey)}>
          البقاء في السنة الحالية
        </button>
      </div>}
      {eventYearLabel && stayedOutside === outsideKey && <p role="status">بقيت في السنة الحالية؛ الحدث خارج نتائجها.</p>}
      {eventPlaceStatus === "mapped" && onFocusEvent && <button type="button" className="map-action"
        data-discovery-focus="event-map" onClick={onFocusEvent}>إظهار مواقع الحدث على الخريطة</button>}
      {eventPlaceStatus === "unlocated" && <p>مواضع هذا الحدث غير مرسومة؛ لا تُعرض له علامة على الخريطة حتى لا يُخترع موضع.</p>}
      {eventPlaceStatus === "none" && <p>لا موقع مرتبطًا مسجلًا لهذا الحدث؛ لا تُعرض له علامة على الخريطة.</p>}
      {eventMatch?.estimated && <p>مطابقة السنة تقريبية في التقويم الآخر.</p>}
      <EventDetails record={event} dataset={dataset}>
        {!!eventRoutes.length && <section><h3>المسارات المرتبطة</h3><RouteList routes={eventRoutes} onChoose={navigation.onChoose} /></section>}
        <EventHistoryConnections event={event} dataset={dataset} links={links} period={period} link={historyRecordLink(navigation)} />
      </EventDetails>
    </>
      : profile ?
        <CharacterProfileView key={profile.person.id} profile={profile} dataset={dataset}
          onFamily={personClaims(dataset, profile.person.id).length ? () => navigation.onChoose({ collection: "characters", id: profile.person.id, family: true }) : undefined}
          onNavigate={(collection, id) =>
          collection === "locations" ? navigation.onPlace(id) : navigation.onChoose({ collection, id })} />
        : route ? <RouteDetails route={route} dataset={dataset} inView={routeInView} estimated={routeMatch?.estimated}
          navigation={navigation} onFocus={onFocusRoute} />
          : selection.collection === "routes" ? <RouteDirectory dataset={dataset} timeline={timeline} hasYear={!!period.year}
            ids={selection.routeIds} onChoose={navigation.onChoose} />
            : <HistoryDirectory key={selection.collection} collection={selection.collection} dataset={dataset} timeline={timeline} onChoose={navigation.onChoose} />}
  </section>;
}

export function RelatedHistory({ id, links, onChoose, timeline }: {
  id: string; links: HistoryLinks; onChoose: HistoryNavigation["onChoose"]; timeline?: TimelineView;
}) {
  const events = relatedEvents(links, links.eventsByRegion.get(id));
  const undatedIds = new Set(timeline?.undatedEvents.map(entry => entry.record.id));
  const eventIds = new Set(timeline?.events.map(entry => entry.record.id));
  const visibleEvents = timeline ? events.filter(event => eventIds.has(event.id)) : events;
  const undatedEvents = timeline ? events.filter(event => undatedIds.has(event.id)) : [];
  const otherEvents = timeline ? events.filter(event => !eventIds.has(event.id) && !undatedIds.has(event.id)) : [];
  return <>
    {visibleEvents.length > 0 && <section><h3>الأحداث المرتبطة</h3><EventList events={visibleEvents} onChoose={onChoose} /></section>}
    {undatedEvents.length > 0 && <section><h3>أحداث غير مؤرخة</h3><EventList events={undatedEvents} onChoose={onChoose} /></section>}
    {otherEvents.length > 0 && <details className="map-history-claims"><summary>أحداث مرتبطة خارج النتائج المؤرخة</summary>
      <EventList events={otherEvents} onChoose={onChoose} /></details>}
  </>;
}

export function LocationHistory({ id, eventId, dataset, links, navigation, period, routes }: {
  id: string; eventId?: string; dataset: StudioDataset; links: HistoryLinks; navigation: HistoryNavigation; period: HistoryPeriod;
  routes?: StudioRecord<"routes">[];
}) {
  return <>
    <PlaceHistoryList placeId={id} contextEventId={eventId} dataset={dataset} links={links} period={period} link={historyRecordLink(navigation)} />
    {!!routes?.length && <section><h3>المسارات المرتبطة في العرض الحالي</h3><RouteList routes={routes} onChoose={navigation.onChoose} /></section>}
  </>;
}
