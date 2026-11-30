import { Fragment, useDeferredValue, useState, type Ref } from "react";
import { relatedEvents, type HistoryLinks } from "../domain/history-links";
import { categoryNames, confidenceNames, historicalDateText } from "../domain/history-presentation";
import { parseNarrative, safeWebLink, type NarrativeBlock } from "../domain/narrative";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { HistoricalEvidence } from "../shared/historical-evidence";
import type { TimelineView } from "../domain/timeline";
import { RouteDetails, RouteDirectory, RouteList } from "./route-browser";

type Event = StudioRecord<"events">;
type Character = StudioRecord<"characters">;
export type HistoryType = "characters" | "events" | "routes";
export type HistorySelection = { collection: HistoryType; id?: string; routeIds?: string[] };
export type HistoryNavigation = { onChoose: (selection: HistorySelection) => void; onPlace: (id: string) => void; onRegion: (id: string) => void };

const names = { characters: "الشخصيات", events: "الأحداث", routes: "المسارات" };
function normalize(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/\p{M}|ـ/gu, "").replace(/[أإآٱ]/g, "ا").trim();
}

function EventList({ events, onChoose }: { events: Event[]; onChoose: HistoryNavigation["onChoose"] }) {
  return <ul className="map-history-list">{events.map(event => <li key={event.id}>
    <button type="button" className="map-action" onClick={() => onChoose({ collection: "events", id: event.id })}>
      <bdi>{event.title.ar}</bdi> <small><bdi>{historicalDateText(event.date)}</bdi></small>
    </button>
  </li>)}</ul>;
}

function CharacterList({ people, onChoose }: { people: Character[]; onChoose: HistoryNavigation["onChoose"] }) {
  return <ul className="map-history-list">{people.map(person => <li key={person.id}>
    <button type="button" className="map-action" onClick={() => onChoose({ collection: "characters", id: person.id })}>
      <bdi>{person.name.ar}</bdi>
    </button>
  </li>)}</ul>;
}

export function HistoryDirectory({ collection, dataset, timeline, onChoose }: {
  collection: Exclude<HistoryType, "routes">; dataset: StudioDataset; timeline: TimelineView; onChoose: HistoryNavigation["onChoose"];
}) {
  const [query, setQuery] = useState("");
  const search = useDeferredValue(normalize(query));
  const has = (...values: (string | undefined)[]) => !search || values.some(value => value && normalize(value).includes(search));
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

function Claims({ label, ids, dataset }: { label: string; ids?: string[]; dataset: StudioDataset }) {
  return <details className="map-history-claims">
    <summary>{label} ({ids?.length ?? 0})</summary>
    <HistoricalEvidence ids={ids ?? []} dataset={dataset} />
  </details>;
}

function MediaDetails({ ids, dataset }: { ids?: string[]; dataset: StudioDataset }) {
  const media = dataset.collections.media.filter(row => ids?.includes(row.id));
  if (!media.length) return null;
  return <section>
    <h3>الوسائط</h3>
    <ul>{media.map(row => {
      const url = row.allowPublicLink ? safeWebLink(row.url) : undefined;
      return <li key={row.id}>
        {url ? <a href={url} rel="noreferrer" target="_blank"><bdi>{row.title.ar}</bdi></a> : <bdi>{row.title.ar}</bdi>}
        <p dir="auto">{row.attribution} · {row.rights} · {row.restrictions}</p>
      </li>;
    })}</ul>
  </section>;
}

function RichText({ value }: { value: string }) {
  const blocks = parseNarrative(value);
  if (!blocks?.length) return <p dir="auto">{value}</p>;
  const nodes: { type: "heading" | "paragraph" | "list"; blocks: NarrativeBlock[] }[] = [];
  for (const block of blocks) {
    const last = nodes.at(-1);
    if (block.type === "item" && last?.type === "list") last.blocks.push(block);
    else nodes.push({ type: block.type === "item" ? "list" : block.type, blocks: [block] });
  }
  function inline(block: NarrativeBlock) {
    return block.content.map((part, index) => part.href ? <a key={index} href={part.href} rel="noreferrer" target="_blank">{part.text}</a>
      : part.mark === "strong" ? <strong key={index}>{part.text}</strong>
        : part.mark === "emphasis" ? <em key={index}>{part.text}</em> : <Fragment key={index}>{part.text}</Fragment>);
  }
  return <div className="map-history-narrative">{nodes.map((node, index) =>
    node.type === "list" ? <ul key={index}>{node.blocks.map((block, item) => <li dir="auto" key={item}>{inline(block)}</li>)}</ul>
      : node.type === "heading" ? <h4 dir="auto" key={index}>{inline(node.blocks[0])}</h4>
        : <p dir="auto" key={index}>{inline(node.blocks[0])}</p>)}</div>;
}

export function EventDetails({ record, dataset, links, navigation }: {
  record: Event; dataset: StudioDataset; links: HistoryLinks; navigation?: HistoryNavigation;
}) {
  return <>
    <dl>
      <dt>الفئة</dt><dd>{Object.hasOwn(categoryNames, record.category) ? categoryNames[record.category] : record.category}</dd>
      <dt>تاريخ المصدر</dt><dd><bdi>{historicalDateText(record.date)}</bdi></dd>
      {record.date.originalText && <><dt>النص الأصلي</dt><dd dir="auto">{record.date.originalText}</dd></>}
      <dt>درجة التوثيق</dt><dd>{confidenceNames[record.confidence]}</dd>
    </dl>
    <Claims label="استشهادات الحدث وتاريخه" ids={record.citationIds} dataset={dataset} />
    <h3>الملخص</h3>
    <p dir="auto">{record.summary.ar}</p>
    {record.summary.en && <p lang="en" dir="ltr">{record.summary.en}</p>}
    <Claims label="استشهادات الملخص" ids={record.summaryCitationIds} dataset={dataset} />
    {record.detail && <section>
      <h3>التفاصيل</h3><p dir="auto">{record.detail.ar}</p>
      {record.detail.en && <p lang="en" dir="ltr">{record.detail.en}</p>}
      <Claims label="استشهادات التفاصيل" ids={record.detailCitationIds} dataset={dataset} />
    </section>}
    {record.narrative?.map(section => <section key={section.id} className="map-history-section">
      {section.heading && <h3 dir="auto">{section.heading.ar}</h3>}
      <RichText value={section.body.ar} />
      {section.body.en && <details><summary lang="en">English</summary><div lang="en" dir="ltr">
        {section.heading?.en && <h3>{section.heading.en}</h3>}<RichText value={section.body.en} />
      </div></details>}
      <Claims label="استشهادات القسم" ids={section.citationIds} dataset={dataset} />
    </section>)}
    {navigation && <EventConnections record={record} dataset={dataset} links={links} navigation={navigation} />}
    <MediaDetails ids={record.mediaIds} dataset={dataset} />
  </>;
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
        <button type="button" className="map-action" onClick={() => navigation.onChoose({ collection: "characters", id: person.id })}>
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

function CharacterDetails({ record, dataset, links, navigation }: {
  record: Character; dataset: StudioDataset; links: HistoryLinks; navigation: HistoryNavigation;
}) {
  const events = relatedEvents(links, links.participantsByPerson.get(record.id));
  const places = links.placesByPerson.get(record.id) ?? [];
  const biography = safeWebLink(record.biographyUrl);
  const routes = dataset.collections.routes.filter(route => route.visible && route.personId === record.id);
  return <>
    {record.aliases.length > 0 && <p>الأسماء البديلة {record.aliases.map(name => name.ar + (name.en ? " (" + name.en + ")" : "")).join("، ")}</p>}
    <Claims label="استشهادات هوية الشخصية" ids={record.citationIds} dataset={dataset} />
    {(record.biography || biography) && <section>
      <h3>السيرة</h3>
      {record.biography && <p dir="auto">{record.biography.ar}</p>}
      {record.biography?.en && <p lang="en" dir="ltr">{record.biography.en}</p>}
      {biography && <a href={biography} rel="noreferrer" target="_blank">فتح السيرة</a>}
      <Claims label="استشهادات السيرة" ids={record.biographyCitationIds} dataset={dataset} />
    </section>}
    {events.length > 0 && <section><h3>الأحداث المرتبطة</h3><EventList events={events} onChoose={navigation.onChoose} /></section>}
    {routes.length > 0 && <section><h3>المسارات المرتبطة</h3><RouteList routes={routes} onChoose={navigation.onChoose} /></section>}
    {places.length > 0 && <section><h3>ارتباطات الشخصية بالمواقع</h3><ul className="map-history-list">{places.map(row => {
      const place = links.places.get(row.locationId);
      return place && <li key={row.id}>
        <button type="button" className="map-action" onClick={() => navigation.onPlace(place.id)}>
          <bdi>{place.name.ar}</bdi> · <bdi>{row.role}</bdi>
        </button>
        <p><bdi>{historicalDateText(row.date)}</bdi> · {confidenceNames[row.confidence]}{!place.geometry && " · الموضع غير معروف"}</p>
        <Claims label="استشهادات الارتباط" ids={row.citationIds} dataset={dataset} />
      </li>;
    })}</ul></section>}
    <MediaDetails ids={record.mediaIds} dataset={dataset} />
  </>;
}

export function HistoryPanel({ selection, dataset, links, navigation, heading, onBack, onClose, timeline, hasYear, onFocusRoute }: {
  selection: HistorySelection; dataset: StudioDataset; links: HistoryLinks; navigation: HistoryNavigation;
  heading: Ref<HTMLHeadingElement>; onBack?: () => void; onClose: () => void;
  timeline: TimelineView; hasYear: boolean; onFocusRoute?: () => void;
}) {
  const event = selection.collection === "events" && selection.id ? links.events.get(selection.id) : undefined;
  const character = selection.collection === "characters" && selection.id ? links.people.get(selection.id) : undefined;
  const route = selection.collection === "routes" && selection.id ? dataset.collections.routes.find(row => row.visible && row.id === selection.id) : undefined;
  const title = event?.title ?? character?.name ?? route?.title;
  const eventMatch = event && timeline.events.find(entry => entry.record.id === event.id);
  const routeMatch = route && timeline.routes.find(entry => entry.record.id === route.id);
  const routeInView = !!routeMatch || (!hasYear && timeline.undatedRoutes.some(entry => entry.record.id === route?.id));
  return <section className="map-location-details" aria-label={names[selection.collection]}>
    <div className="map-location-actions">
      <h2 tabIndex={-1} ref={heading} dir="auto">
        {character && <span className="map-character-color" style={{ backgroundColor: character.color }} aria-hidden="true" />}
        {title?.ar ?? names[selection.collection]}
      </h2>
      <button type="button" className="map-action" onClick={onClose}>إغلاق {names[selection.collection]}</button>
    </div>
    {title?.en && <p lang="en" dir="ltr" className="map-location-alt">{title.en}</p>}
    {onBack && <button type="button" className="map-action" onClick={onBack}>رجوع إلى السجل السابق</button>}
    {event ? <>
      {!eventMatch && <p>هذا الحدث خارج النتائج المؤرخة للعرض الحالي.</p>}
      {eventMatch?.estimated && <p>مطابقة السنة تقريبية في التقويم الآخر.</p>}
      <EventDetails record={event} dataset={dataset} links={links} navigation={navigation} />
    </>
      : character ? <CharacterDetails record={character} dataset={dataset} links={links} navigation={navigation} />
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
