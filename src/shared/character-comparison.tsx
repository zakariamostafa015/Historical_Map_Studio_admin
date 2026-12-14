import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from "react";
import { comparisonLimit, comparisonRoster, projectComparison, type ComparisonPeriod } from "../domain/character-comparison";
import type { HistoricalDate } from "../domain/data-values";
import { confidenceNames, historicalDateText, roleLabels, timelineYearText } from "../domain/history-presentation";
import { illustrativeRouteWarning, routeInterpretationNames } from "../domain/routes";
import type { CollectionName, StudioDataset, StudioRecord } from "../domain/studio-data";
import { normalizePlaceName } from "../services/places/search";
import { HistoricalEvidence } from "./historical-evidence";

type Character = StudioRecord<"characters">;
export type ComparisonLink = "characters" | "events" | "locations" | "routes";
const roleText = (id: string) => Object.hasOwn(roleLabels, id) ? roleLabels[id] : id;

function PersonName({ person }: { person: Character }) {
  return <span className="comparison-name"><span aria-hidden="true" style={{ backgroundColor: person.color }} />
    <bdi>{person.name.ar}</bdi></span>;
}

function Roster({ people, selectedIds, onChange }: {
  people: Character[]; selectedIds: readonly string[]; onChange: (ids: string[]) => void;
}) {
  const [search, setSearch] = useState("");
  const [candidate, setCandidate] = useState("");
  const list = useRef<HTMLUListElement>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const limitMessage = useRef<HTMLParagraphElement>(null);
  const term = useDeferredValue(normalizePlaceName(search));
  const selected = comparisonRoster(people, selectedIds).people;
  const ids = selected.map(person => person.id);
  const atLimit = selected.length >= comparisonLimit;
  const byName = useMemo(() => Map.groupBy(people, person => person.name.ar), [people]);
  const matches = people.filter(person => !ids.includes(person.id) && (!term || [
    person.name.ar, person.name.en, person.id, ...person.aliases.flatMap(alias => [alias.ar, alias.en]),
  ].some(value => value && normalizePlaceName(value).includes(term))));
  const choice = matches.some(person => person.id === candidate) ? candidate : "";

  function remove(id: string, index: number) {
    onChange(ids.filter(value => value !== id));
    requestAnimationFrame(() => {
      const remaining = list.current?.querySelectorAll<HTMLButtonElement>("button");
      (remaining?.[index] ?? remaining?.[index - 1] ?? searchField.current)?.focus();
    });
  }

  return <div className="comparison-roster">
    <p role="status" tabIndex={-1} ref={limitMessage}>{selected.length} من {comparisonLimit} شخصيات
      {atLimit && " · بلغ الاختيار الحد الأقصى"}</p>
    <ul ref={list} className="comparison-roster-list" aria-label="الشخصيات المختارة">
      {selected.map((person, index) => <li key={person.id}><PersonName person={person} />
        <button type="button" className="studio-button" aria-label={`إزالة ${person.name.ar}`}
          onClick={() => remove(person.id, index)}>إزالة</button>
      </li>)}
    </ul>
    <div className="comparison-picker">
      <label>البحث عن شخصية
        <input ref={searchField} type="search" dir="auto" value={search} disabled={atLimit}
          onChange={event => setSearch(event.target.value)} />
      </label>
      <label>شخصية للإضافة
        <select value={choice} disabled={atLimit || !matches.length} onChange={event => setCandidate(event.target.value)}>
          <option value="">{matches.length ? "اختر شخصية" : "لا توجد شخصيات إضافية مطابقة"}</option>
          {matches.map(person => <option key={person.id} value={person.id}>{person.name.ar}
            {(byName.get(person.name.ar)?.length ?? 0) > 1
              ? ` · ${person.aliases[0]?.ar ?? person.name.en ?? person.id}` : ""}</option>)}
        </select>
      </label>
      <button type="button" className="studio-button" disabled={atLimit || !choice} onClick={() => {
        onChange([...ids, choice]);
        setCandidate("");
        setSearch("");
        requestAnimationFrame(() => (ids.length + 1 === comparisonLimit ? limitMessage.current : searchField.current)?.focus());
      }}>إضافة إلى المقارنة</button>
    </div>
  </div>;
}

function Evidence({ ids, dataset, children, label = "استشهادات السجل" }: {
  ids: string[]; dataset: StudioDataset; children?: ReactNode; label?: string;
}) {
  const [open, setOpen] = useState(false);
  return <details className="comparison-evidence" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>{label}</summary>
    {open && <><HistoricalEvidence ids={ids} dataset={dataset} exact />{children}</>}
  </details>;
}

function DateLabel({ date, estimated }: { date: HistoricalDate; estimated?: boolean }) {
  return <p><bdi>{historicalDateText(date)}</bdi>{estimated && " · مطابقة السنة تقريبية في التقويم الآخر"}
    {date.originalText && <> · <bdi>{date.originalText}</bdi></>}</p>;
}

export function CharacterComparison({ dataset, rosterIds, period, onRosterChange, onNavigate, editLink, rosterPeople }: {
  dataset: StudioDataset; rosterIds: readonly string[]; period: ComparisonPeriod;
  onRosterChange: (ids: string[]) => void;
  onNavigate?: (collection: ComparisonLink, id: string) => void;
  editLink?: (collection: CollectionName, id: string) => ReactNode;
  rosterPeople?: Character[];
}) {
  const comparison = useMemo(() => projectComparison(dataset, rosterIds, period), [dataset, rosterIds, period]);
  const { unavailable, overLimit } = comparisonRoster(dataset.collections.characters, rosterIds);
  const { people, events, places, journeys, sharedLegs, ancestry, personById } = comparison;
  const personName = (id: string) => {
    const person = personById.get(id);
    return person ? <PersonName person={person} /> : <bdi>{id}</bdi>;
  };
  const recordLink = (collection: ComparisonLink, id: string, name: string) => onNavigate
    ? <button type="button" className="studio-button" data-comparison-target={collection + "/" + id}
      onClick={() => onNavigate(collection, id)}><bdi>{name}</bdi></button>
    : <bdi>{name}</bdi>;
  const edit = (collection: CollectionName, id: string) => editLink?.(collection, id);
  const sharedLabel = (shared: boolean) => <small className="comparison-meta">{shared ? "مشترك" : "شخصية واحدة"}</small>;
  const placesFor = (entries: (typeof places)[number]["dated"], label: string) => entries.length ? <div>
    <h5>{label}</h5>
    <ul className="comparison-contributors">{entries.map(({ stay, timing }) => <li key={stay.id}>
      {personName(stay.personId)} · <bdi>{roleText(stay.role)}</bdi>
      <DateLabel date={stay.date} estimated={timing.estimated} />
      <small>{confidenceNames[stay.confidence]}</small>
      <Evidence ids={stay.citationIds} dataset={dataset}>{edit("person-locations", stay.id)}</Evidence>
    </li>)}</ul>
  </div> : null;

  return <div className="character-comparison">
    <Roster people={rosterPeople ?? dataset.collections.characters} selectedIds={rosterIds} onChange={onRosterChange} />
    {unavailable && <p role="status">بعض الشخصيات المختارة غير متاحة في هذه النسخة.</p>}
    {overLimit && <p role="status">عُرضت أول {comparisonLimit} شخصيات متاحة.</p>}
    {people.length < 2 ? <p>اختر شخصيتين متاحتين على الأقل لعرض المقارنة.</p> : <>
      <p className="comparison-meta">{period.year
        ? <>{period.mode === "historical-progress" ? "التدرّج التاريخي" : "عرض سنة محددة"} · <bdi>{timelineYearText(period.year)}</bdi></>
        : "جميع الفترات المسجّلة"}</p>
      <section className="comparison-section">
        <h3>الأحداث</h3>
        {!events.length && <p>لا توجد أدوار مسجّلة للشخصيات في هذه الفترة.</p>}
        {!!events.length && !events.some(row => row.shared) && <p>لا توجد أحداث مشتركة في هذه الفترة.</p>}
        <ul className="comparison-records">{events.map(({ record, timing, participants, shared }) => <li key={record.id} data-comparison-event={record.id}>
          <h4>{recordLink("events", record.id, record.title.ar)}</h4>
          {sharedLabel(shared)} · <small>{confidenceNames[record.confidence]}</small>
          <DateLabel date={record.date} estimated={timing.estimated} />
          <Evidence ids={record.citationIds} dataset={dataset} label="استشهادات الحدث">{edit("events", record.id)}</Evidence>
          <ul className="comparison-contributors">{participants.map(role => <li key={role.id} data-comparison-role={role.id}>
            {personName(role.personId)} · <bdi>{roleText(role.role)}</bdi>
            <Evidence ids={role.citationIds} dataset={dataset} label="استشهادات الدور">{edit("event-participants", role.id)}</Evidence>
          </li>)}</ul>
        </li>)}</ul>
      </section>
      <section className="comparison-section">
        <h3>الأماكن</h3>
        {!places.length && <p>لا توجد ارتباطات أماكن مسجّلة في هذه الفترة.</p>}
        {!!places.length && !places.some(row => row.shared) && <p>لا توجد أماكن مشتركة في هذه الفترة.</p>}
        <ul className="comparison-records">{places.map(({ record, shared, dated, undated }) => <li key={record.id}>
          <h4>{recordLink("locations", record.id, record.name.ar)}</h4>
          {sharedLabel(shared)}
          {!record.geometry && <p>الموضع التاريخي غير معروف.</p>}
          {placesFor(dated, "ارتباطات مؤرخة")}
          {placesFor(undated, "ارتباطات غير مؤرخة")}
        </li>)}</ul>
      </section>
      <section className="comparison-section">
        <h3>الرحلات</h3>
        {!journeys.length && <p>لا توجد رحلات ظاهرة للشخصيات في هذه الفترة.</p>}
        <ul className="comparison-records">{journeys.map(({ record, timing }) => <li key={record.id}>
          <h4>{recordLink("routes", record.id, record.title.ar)}</h4>
          {personName(record.personId)} · <small>{routeInterpretationNames[record.interpretation]} · {confidenceNames[record.confidence]}</small>
          <DateLabel date={record.date} estimated={timing.estimated} />
          {(record.interpretation === "illustrative" || record.confidence === "illustrative") && <p>{illustrativeRouteWarning}</p>}
          <Evidence ids={record.citationIds} dataset={dataset} label="استشهادات الرحلة">{edit("routes", record.id)}</Evidence>
          <Evidence ids={record.participationCitationIds ?? []} dataset={dataset} label="استشهادات مشاركة المسافر" />
        </li>)}</ul>
        {!!journeys.length && <h4>مراحل طريق مشتركة</h4>}
        {!!journeys.length && !sharedLegs.length && <p>لا توجد مراحل طريق مشتركة مسجّلة في هذه الفترة.</p>}
        <ul className="comparison-records">{sharedLegs.map(({ record, uses }) => <li key={record.id}>
          <h5><bdi>{record.title.ar}</bdi> · <small>{confidenceNames[record.confidence]}</small></h5>
          <Evidence ids={record.citationIds} dataset={dataset}>{edit("shared-route-legs", record.id)}</Evidence>
          <ul className="comparison-contributors">{uses.map(({ route, segment, personId }) => <li key={segment.id}>
            {personName(personId)} · <bdi>{route.title.ar}</bdi> · <small>{confidenceNames[segment.confidence]}</small>
            <Evidence ids={segment.citationIds} dataset={dataset} label="استشهادات استخدام المرحلة">{edit("route-segments", segment.id)}</Evidence>
          </li>)}</ul>
        </li>)}</ul>
      </section>
      <section className="comparison-section">
        <h3>أقرب الأسلاف المشتركين</h3>
        {!ancestry.length && <p>لا يظهر سلف مشترك للجميع في روابط النسب الموثّقة المتاحة.</p>}
        <ul className="comparison-records">{ancestry.map(({ id, paths }) => <li key={id}>
          <h4>{recordLink("characters", id, personById.get(id)?.name.ar ?? id)}</h4>
          <ul className="comparison-contributors">{paths.map((path, index) => <li key={people[index].id}>
            {personName(people[index].id)}
            {path.length ? <ol className="comparison-lineage">{path.map(edge => <li key={edge.id}>
              <bdi>{personById.get(edge.fromPersonId)?.name.ar}</bdi>
              {" ← "}<bdi>{personById.get(edge.toPersonId)?.name.ar}</bdi>
              <Evidence ids={edge.citationIds} dataset={dataset} label="استشهادات النسب">{edit("relationship-claims", edge.id)}</Evidence>
            </li>)}</ol> : <p>السلف هو الشخصية المختارة.</p>}
          </li>)}</ul>
        </li>)}</ul>
      </section>
    </>}
  </div>;
}
