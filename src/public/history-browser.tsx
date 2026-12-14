import { lazy, Suspense, useDeferredValue, useState, type Ref } from "react";
import type { ComparisonPeriod } from "../domain/character-comparison";
import { projectCharacter } from "../domain/character-profile";
import { personClaims } from "../domain/genealogy";
import { relatedEvents, type HistoryLinks } from "../domain/history-links";
import { confidenceNames, historicalDateText } from "../domain/history-presentation";
import { CharacterProfileView } from "../shared/character-profile";
import type { ComparisonLink } from "../shared/character-comparison";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { Claims, EventDetails, MediaDetails } from "../map/event-details";
import type { TimelineView } from "../domain/timeline";
import { RouteDetails, RouteDirectory, RouteList } from "./route-browser";
import { normalizePlaceName } from "../services/places/search";
import { loadComparisonPanel, loadFamilyPanel } from "./load-public-panels";

type Event = StudioRecord<"events">;
type Character = StudioRecord<"characters">;
export type HistoryType = "characters" | "events" | "routes";
export type HistorySelection = { collection: HistoryType; id?: string; routeIds?: string[]; family?: true; comparison?: true };
export type HistoryNavigation = { onChoose: (selection: HistorySelection) => void; onPlace: (id: string) => void; onRegion: (id: string) => void };

const names = { characters: "الشخصيات", events: "الأحداث", routes: "المسارات" };
const FamilyExplorer = lazy(() => loadFamilyPanel().then(module => ({ default: module.FamilyExplorer })));
const CharacterComparison = lazy(() => loadComparisonPanel().then(module => ({ default: module.CharacterComparison })));

function EventList({ events, onChoose }: { events: Event[]; onChoose: HistoryNavigation["onChoose"] }) {
  return <ul className="map-history-list">{events.map(event => <li key={event.id}>
    <button type="button" className="map-action" onClick={() => onChoose({ collection: "events", id: event.id })}>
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

export function HistoryDirectory({ collection, dataset, timeline, onChoose }: {
  collection: Exclude<HistoryType, "routes">; dataset: StudioDataset; timeline: TimelineView; onChoose: HistoryNavigation["onChoose"];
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
    {!events.length && !undatedEvents.length && !characters.length && <p>{results.length ? "لا توجد نتائج مطابقة." : "لا توجد سجلات منشورة في هذا القسم."}</p>}
    {events.length > 0 && <EventList events={events} onChoose={onChoose} />}
    {undatedEvents.length > 0 && <section><h3>أحداث غير مؤرخة</h3><EventList events={undatedEvents} onChoose={onChoose} /></section>}
    {characters.length > 0 && <CharacterList people={characters} onChoose={onChoose} />}
  </div>;
}

function EventConnections({ record, dataset, links, navigation }: {
  record: Event; dataset: StudioDataset; links: HistoryLinks; navigation: HistoryNavigation;
}) {
  const people = links.participantsByEvent.get(record.id) ?? [];
  const places = links.placesByEvent.get(record.id) ?? [];
  const regions = record.regionIds ?? [];
  const routeIds = new Set(links.routesByEvent.get(record.id)?.map(link => link.routeId));
  const routes = dataset.collections.routes.filter(route => route.visible && routeIds.has(route.id));
  return <>
    {routes.length > 0 && <section><h3>المسارات المرتبطة</h3><RouteList routes={routes} onChoose={navigation.onChoose} /></section>}
    {people.length > 0 && <section><h3>المشاركون</h3><ul className="map-history-list">{people.map(row => {
      const person = links.people.get(row.personId);
      return person && <li key={row.id}>
        <button type="button" className="map-action" data-character-opener={person.id}
          onClick={() => navigation.onChoose({ collection: "characters", id: person.id })}>
          <bdi>{person.name.ar}</bdi> · <bdi>{row.role}</bdi>
        </button>
        <Claims label="استشهادات المشاركة" ids={row.citationIds} dataset={dataset} />
      </li>;
    })}</ul></section>}
    {places.length > 0 && <section><h3>المواقع المرتبطة</h3><ul className="map-history-list">{places.map(row => {
      const place = links.places.get(row.locationId);
      return place && <li key={row.id}>
        <button type="button" className="map-action" onClick={() => navigation.onPlace(place.id)}>
          <bdi>{place.name.ar}</bdi> · <bdi>{row.role}</bdi>
        </button>
        <p>{confidenceNames[row.confidence]}{!place.geometry && " · الموضع غير معروف"}</p>
        <Claims label="استشهادات العلاقة" ids={row.citationIds} dataset={dataset} />
      </li>;
    })}</ul></section>}
    {regions.length > 0 && <section><h3>فترات الأقاليم</h3><ul className="map-history-list">{regions.map(id => {
      const region = links.regions.get(id);
      return region && <li key={id}>
        <button type="button" className="map-action" onClick={() => navigation.onRegion(id)}>
          <bdi>{region.name.ar}</bdi>{region.era && <> · <bdi>{region.era.ar}</bdi></>} · <bdi>{historicalDateText(region.validDuring)}</bdi>
        </button>
      </li>;
    })}</ul></section>}
  </>;
}

export function HistoryPanel({ selection, dataset, links, navigation, heading, onBack, onClose, timeline, hasYear, onFocusRoute, familyId,
  onCompare, comparison }: {
  selection: HistorySelection; dataset: StudioDataset; links: HistoryLinks; navigation: HistoryNavigation;
  heading: Ref<HTMLHeadingElement>; onBack?: () => void; onClose: () => void;
  timeline: TimelineView; hasYear: boolean; onFocusRoute?: () => void; familyId?: string;
  onCompare: (id: string) => void;
  comparison?: { ids: readonly string[]; period: ComparisonPeriod; revision: number; onChange: (ids: string[]) => void;
    onNavigate: (collection: ComparisonLink, id: string) => void };
}) {
  const event = selection.collection === "events" && selection.id ? links.events.get(selection.id) : undefined;
  const profile = selection.collection === "characters" && selection.id ? projectCharacter(dataset, selection.id, links) : undefined;
  const character = profile?.person;
  const route = selection.collection === "routes" && selection.id ? dataset.collections.routes.find(row => row.visible && row.id === selection.id) : undefined;
  const title = event?.title ?? character?.name ?? route?.title;
  const eventMatch = event && timeline.events.find(entry => entry.record.id === event.id);
  const routeMatch = route && timeline.routes.find(entry => entry.record.id === route.id);
  const routeInView = !!routeMatch || (!hasYear && timeline.undatedRoutes.some(entry => entry.record.id === route?.id));
  const viewName = selection.comparison ? "مقارنة الشخصيات" : selection.family ? "شجرة القرابة" : names[selection.collection];
  return <section className="map-location-details" aria-label={viewName}>
    <div className="map-location-actions">
      <h2 tabIndex={-1} ref={heading} dir="auto">
        {character && <span className="map-character-color" style={{ backgroundColor: character.color }} aria-hidden="true" />}
        {selection.family ? "شجرة القرابة" + (title ? " · " + title.ar : "") : title?.ar ?? viewName}
      </h2>
      <button type="button" className="map-action" onClick={onClose}>إغلاق {viewName}</button>
    </div>
    {title?.en && <p lang="en" dir="ltr" className="map-location-alt">{title.en}</p>}
    {onBack && <button type="button" className="map-action" onClick={onBack}>رجوع إلى السجل السابق</button>}
    {character && <button type="button" className="map-action" data-comparison-opener={selection.family ? "family" : "profile"}
      onClick={() => onCompare(character.id)}>قارن هذه الشخصية</button>}
    {comparison && <div hidden={!selection.comparison} data-comparison-revision={comparison.revision}>
      <Suspense fallback={<p role="status">جارٍ تحميل المقارنة…</p>}>
        <CharacterComparison dataset={dataset} rosterIds={comparison.ids} period={comparison.period}
          onRosterChange={comparison.onChange} onNavigate={comparison.onNavigate} />
      </Suspense>
    </div>}
    {familyId && <div hidden={!selection.family}><Suspense fallback={<p role="status">جارٍ تحميل شجرة القرابة…</p>}>
      <FamilyExplorer key={familyId} personId={familyId} dataset={dataset}
        onProfile={id => navigation.onChoose({ collection: "characters", id })} />
    </Suspense></div>}
    {selection.family || selection.comparison ? null : event ? <>
      {!eventMatch && <p>هذا الحدث خارج النتائج المؤرخة للعرض الحالي.</p>}
      {eventMatch?.estimated && <p>مطابقة السنة تقريبية في التقويم الآخر.</p>}
      <EventDetails record={event} dataset={dataset}>
        <EventConnections record={event} dataset={dataset} links={links} navigation={navigation} />
      </EventDetails>
    </>
      : profile ? <>
        <CharacterProfileView key={profile.person.id} profile={profile} dataset={dataset}
          onFamily={personClaims(dataset, profile.person.id).length ? () => navigation.onChoose({ collection: "characters", id: profile.person.id, family: true }) : undefined}
          onNavigate={(collection, id) =>
          collection === "locations" ? navigation.onPlace(id) : navigation.onChoose({ collection, id })} />
        <MediaDetails ids={profile.person.mediaIds} dataset={dataset} />
      </>
        : route ? <RouteDetails route={route} dataset={dataset} inView={routeInView} estimated={routeMatch?.estimated}
          navigation={navigation} onFocus={onFocusRoute} />
          : selection.collection === "routes" ? <RouteDirectory dataset={dataset} timeline={timeline} hasYear={hasYear}
            ids={selection.routeIds} onChoose={navigation.onChoose} />
            : <HistoryDirectory key={selection.collection} collection={selection.collection} dataset={dataset} timeline={timeline} onChoose={navigation.onChoose} />}
  </section>;
}

export function RelatedHistory({ collection, id, links, onChoose, timeline, routes }: {
  collection: "locations" | "regions"; id: string; links: HistoryLinks; onChoose: HistoryNavigation["onChoose"]; timeline?: TimelineView;
  routes?: StudioRecord<"routes">[];
}) {
  const events = relatedEvents(links, collection === "locations" ? links.eventsByPlace.get(id) : links.eventsByRegion.get(id));
  const people = collection === "locations" ? [...new Set(links.peopleByPlace.get(id)?.map(row => row.personId))]
    .flatMap(id => links.people.get(id) ?? []) : [];
  const eventIds = new Set(timeline?.events.map(entry => entry.record.id));
  const visibleEvents = timeline ? events.filter(event => eventIds.has(event.id)) : events;
  const otherEvents = timeline ? events.filter(event => !eventIds.has(event.id)) : [];
  return <>
    {visibleEvents.length > 0 && <section><h3>الأحداث المرتبطة</h3><EventList events={visibleEvents} onChoose={onChoose} /></section>}
    {otherEvents.length > 0 && <details className="map-history-claims"><summary>أحداث مرتبطة خارج النتائج المؤرخة</summary>
      <EventList events={otherEvents} onChoose={onChoose} /></details>}
    {!!routes?.length && <section><h3>المسارات المرتبطة في العرض الحالي</h3><RouteList routes={routes} onChoose={onChoose} /></section>}
    {people.length > 0 && <section><h3>الشخصيات المرتبطة</h3><CharacterList people={people} onChoose={onChoose} /></section>}
  </>;
}
