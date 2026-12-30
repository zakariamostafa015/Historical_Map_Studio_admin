import { useDeferredValue, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { comparisonLimit, comparisonRoster, projectComparison, type ComparisonPeriod } from "../domain/character-comparison";
import type { HistoricalDate } from "../domain/data-values";
import type { RelationshipClaim } from "../domain/genealogy";
import { confidenceNames, historicalDateText, roleLabels, timelineYearText } from "../domain/history-presentation";
import { illustrativeRouteWarning, routeInterpretationNames } from "../domain/routes";
import type { CollectionName, StudioDataset, StudioRecord } from "../domain/studio-data";
import { normalizePlaceName } from "../services/places/search";
import { HistoricalEvidence } from "./historical-evidence";

type Character = StudioRecord<"characters">;
type Participant = StudioRecord<"event-participants">;
type EditLink = (collection: CollectionName, id: string) => ReactNode;
export type ComparisonLink = "characters" | "events" | "locations" | "routes";

const numbers = new Intl.NumberFormat("ar", { numberingSystem: "arab", useGrouping: false });
const participantLabels: Record<string, string> = {
  leader: "قائد", support: "مساندة", participant: "مشارك", negotiator: "مفاوض", subject: "موضوع الحدث",
  witness: "شاهد", associated: "مرتبط بالحدث",
};
const roleText = (id: string) => Object.hasOwn(roleLabels, id) ? roleLabels[id] : "دور مرتبط";
const participantText = (id: string) => Object.hasOwn(participantLabels, id) ? participantLabels[id] : roleText(id);
const columnCount = (count: number) => ({ "--comparison-columns": Math.max(2, count) }) as CSSProperties;
const sectionNames = { events: "الأحداث", kinship: "القرابة والنسب", places: "الأماكن", journeys: "الرحلات" };

function PersonName({ person }: { person: Character }) {
  return <span className="comparison-name">
    <span className="comparison-medallion" aria-hidden="true" style={{ borderColor: person.color }}>
      {Array.from(person.name.ar.replace(/^ال/u, ""))[0]}
    </span>
    <bdi>{person.name.ar}</bdi>
  </span>;
}

function Roster({ people, selectedIds, onChange, personLink }: {
  people: Character[]; selectedIds: readonly string[]; onChange: (ids: string[]) => void; personLink?: (person: Character) => ReactNode;
}) {
  const [search, setSearch] = useState("");
  const [candidate, setCandidate] = useState("");
  const [slot, setSlot] = useState<number>();
  const dialog = useRef<HTMLDialogElement>(null);
  const manage = useRef<HTMLButtonElement>(null);
  const searchField = useRef<HTMLInputElement>(null);
  const title = useId();
  const term = useDeferredValue(normalizePlaceName(search));
  const selected = comparisonRoster(people, selectedIds).people;
  const ids = selected.map(person => person.id);
  const atLimit = selected.length >= comparisonLimit;
  const adding = slot === undefined;
  const blocked = atLimit && adding;
  const byName = useMemo(() => Map.groupBy(people, person => person.name.ar), [people]);
  const matches = people.filter(person => !ids.includes(person.id) && (!term || [
    person.name.ar, person.name.en, person.id, ...person.aliases.flatMap(alias => [alias.ar, alias.en]),
  ].some(value => value && normalizePlaceName(value).includes(term))));
  const choice = matches.some(person => person.id === candidate) ? candidate : "";

  function resetPicker() {
    setSlot(undefined);
    setCandidate("");
    setSearch("");
  }

  return <div className="comparison-roster">
    <ul className="comparison-roster-list" style={columnCount(selected.length)} aria-label="الشخصيات المختارة">
      {selected.map(person => <li key={person.id}><PersonName person={person} /></li>)}
    </ul>
    <button ref={manage} type="button" className="studio-button studio-button-primary" onClick={() => dialog.current?.showModal()}>
      إدارة القائمة · {numbers.format(selected.length)} من {numbers.format(comparisonLimit)}
    </button>
    <dialog className="comparison-dialog" ref={dialog} aria-labelledby={title} onClose={resetPicker}
      onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }}>
      <header><h3 id={title}>إدارة قائمة المقارنة</h3>
        <button type="button" className="studio-button" onClick={() => dialog.current?.close()}>إغلاق</button>
      </header>
      <ul className="comparison-manage-list" aria-label="تعديل الشخصيات المختارة">
        {selected.map((person, index) => <li key={person.id}>
          <PersonName person={person} />
          <div className="comparison-actions">
            {personLink?.(person)}
            <button type="button" className="studio-button" aria-label={`استبدال ${person.name.ar}`}
              onClick={() => { resetPicker(); setSlot(index); requestAnimationFrame(() => searchField.current?.focus()); }}>استبدال</button>
            <button type="button" className="studio-button" aria-label={`إزالة ${person.name.ar}`}
              onClick={() => { onChange(ids.filter(id => id !== person.id)); dialog.current?.close(); manage.current?.focus(); }}>إزالة</button>
          </div>
        </li>)}
      </ul>
      {blocked && <p role="status">بلغ الاختيار الحد الأقصى. استبدل إحدى الشخصيات الحالية.</p>}
      {slot !== undefined && <p>استبدال <bdi>{selected[slot]?.name.ar}</bdi></p>}
      <div className="comparison-picker">
        <label>البحث عن شخصية
          <input ref={searchField} type="search" dir="auto" value={search} disabled={blocked}
            onChange={event => setSearch(event.target.value)} />
        </label>
        <label>شخصية {adding ? "للإضافة" : "للاستبدال"}
          <select value={choice} disabled={blocked || !matches.length} onChange={event => setCandidate(event.target.value)}>
            <option value="">{matches.length ? "اختر شخصية" : "لا توجد شخصيات إضافية مطابقة"}</option>
            {matches.map(person => <option key={person.id} value={person.id}>{person.name.ar}
              {(byName.get(person.name.ar)?.length ?? 0) > 1 ? ` · ${person.aliases[0]?.ar ?? person.name.en ?? person.id}` : ""}</option>)}
          </select>
        </label>
        <button type="button" className="studio-button studio-button-primary" disabled={blocked || !choice} onClick={() => {
          onChange(adding ? [...ids, choice] : ids.with(slot, choice));
          dialog.current?.close();
          manage.current?.focus();
        }}>{adding ? "إضافة إلى المقارنة" : "استبدال في المقارنة"}</button>
      </div>
    </dialog>
  </div>;
}

function Evidence({ ids, dataset, editLink, label = "استشهادات السجل" }: {
  ids: string[]; dataset: StudioDataset; editLink?: EditLink; label?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [open, setOpen] = useState(false);
  const evidence = dataset.collections.citations.filter(row => ids.includes(row.id) && row.editorialStatus !== "rejected"
    && !!row.locator.value.trim() && dataset.collections.sources.some(source => source.id === row.sourceId && source.editorialStatus !== "rejected"));
  if (!evidence.length) return <small className="comparison-meta">لا يوجد استشهاد مسجّل بموضع محدد.</small>;
  return <>
    <button type="button" className="studio-button" aria-haspopup="dialog" onClick={() => {
      setOpen(true);
      dialog.current?.showModal();
    }}>{label}</button>
    <dialog className="comparison-dialog" ref={dialog} aria-labelledby={title} onClose={() => setOpen(false)} data-editor-return-to-trigger
      onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }}>
      <header><h3 id={title}>الشواهد والمصادر</h3>
        <button type="button" className="studio-button" onClick={() => dialog.current?.close()}>إغلاق</button>
      </header>
      {open && <>
        <HistoricalEvidence ids={evidence.map(row => row.id)} dataset={dataset} exact linkToAtlas={false} />
        {editLink && <ul className="comparison-records">{evidence.map(row => <li key={row.id}>
          <p><bdi>{row.locator.value}</bdi></p>
          <div className="comparison-actions" onClick={() => dialog.current?.close()}>
            {editLink("citations", row.id)}{editLink("sources", row.sourceId)}
          </div>
        </li>)}</ul>}
      </>}
    </dialog>
  </>;
}

function DateLabel({ date, estimated }: { date: HistoricalDate; estimated?: boolean }) {
  return <p className="comparison-meta"><bdi>{historicalDateText(date).replace(/[0-9]/g, digit => numbers.format(Number(digit)))}</bdi>
    {estimated && " · مطابقة السنة تقريبية في التقويم الآخر"}
    {date.originalText && <> · <bdi>{date.originalText}</bdi></>}</p>;
}

function relationshipLabel(claim: RelationshipClaim) {
  if (claim.kind === "spouse") return "صلة زوجية";
  return claim.parentRole === "father" ? "أب" : claim.parentRole === "mother" ? "أم" : "صلة والدية";
}

export function CharacterComparison({ dataset, rosterIds, period, onRosterChange, onNavigate, editLink, rosterPeople, offline }: {
  dataset: StudioDataset; rosterIds: readonly string[]; period: ComparisonPeriod;
  onRosterChange: (ids: string[]) => void;
  onNavigate?: (collection: ComparisonLink, id: string) => void;
  editLink?: EditLink; rosterPeople?: Character[]; offline?: boolean;
}) {
  const comparison = useMemo(() => projectComparison(dataset, rosterIds, period), [dataset, rosterIds, period]);
  const { unavailable, overLimit } = comparisonRoster(dataset.collections.characters, rosterIds);
  const { people, events, places, journeys, sharedLegs, ancestry, sharedAncestors, direct, personById } = comparison;
  const [sharedOnly, setSharedOnly] = useState(false);
  const id = useId();
  const eventsInView = [...events.filter(row => row.shared), ...events.filter(row => !row.shared && !sharedOnly)];
  const olderDirectPaths = ancestry.filter(row => people.some(person => person.id === row.id) && row.paths.some(path => path.length > 1));
  const personName = (id: string) => {
    const person = personById.get(id);
    return person ? <PersonName person={person} /> : <bdi>{id}</bdi>;
  };
  const recordLink = (collection: ComparisonLink, id: string, name: string) => onNavigate
    ? <button type="button" className="studio-button comparison-record-link" data-comparison-target={collection + "/" + id}
      onClick={() => onNavigate(collection, id)}><bdi>{name}</bdi></button>
    : <bdi>{name}</bdi>;
  const edit = (collection: CollectionName, id: string) => editLink?.(collection, id);
  const media = (ids: string[] = []) => ids.length > 0 && editLink && <div className="comparison-actions">
    {ids.map(id => <span key={id}>{edit("media", id)}</span>)}
  </div>;
  const evidenceFor = (ids: string[], collection: CollectionName, recordId: string, label?: string) => <div className="comparison-actions">
    <Evidence ids={ids} dataset={dataset} editLink={editLink} label={label} />
    {edit(collection, recordId)}
  </div>;
  const sharedLabel = (shared: boolean) => <small className="comparison-pill">{shared ? "مشترك" : "شخصية واحدة"}</small>;
  const placesFor = (entries: (typeof places)[number]["dated"], label: string) => entries.length ? <div>
    <h5>{label}</h5>
    <ul className="comparison-contributors">{entries.map(({ stay, timing }) => <li key={stay.id}>
      {personName(stay.personId)} · <bdi>{roleText(stay.role)}</bdi>
      <DateLabel date={stay.date} estimated={timing.estimated} />
      <small>{confidenceNames[stay.confidence]}</small>
      {evidenceFor(stay.citationIds, "person-locations", stay.id)}
    </li>)}</ul>
  </div> : null;

  const participant = (role: Participant) => <div key={role.id} data-comparison-role={role.id}>
    <p className="comparison-meta">{participantText(role.role)}</p>
    {evidenceFor(role.citationIds, "event-participants", role.id, "استشهادات الدور")}
  </div>;

  const eventCard = ({ record, timing, participants, shared, sites }: (typeof events)[number]) => {
    const roles = Map.groupBy(participants, role => role.personId);
    return <li key={record.id} data-comparison-event={record.id}>
      <header className="comparison-card-heading">{sharedLabel(shared)} <h4>{recordLink("events", record.id, record.title.ar)}</h4></header>
      <div className="comparison-actions comparison-event-context">
        <DateLabel date={record.date} estimated={timing.estimated} />
        {record.confidence !== "documented" && record.date.certainty !== record.confidence && <small>{confidenceNames[record.confidence]}</small>}
        {evidenceFor(record.citationIds, "events", record.id, "استشهادات الحدث")}
      </div>
      {media(record.mediaIds)}
      {sites.length > 0 && <details className="comparison-more">
        <summary>مواضع الحدث · {numbers.format(sites.length)}
          {sites.some(({ place }) => !place.geometry) && " · موضع بلا إحداثيات"}</summary>
        <ul className="comparison-contributors">{sites.map(({ association, place }) => <li key={association.id}>
          {recordLink("locations", place.id, place.name.ar)}{!place.geometry && <small> · بلا إحداثيات</small>}
          {editLink && evidenceFor(association.citationIds, "event-locations", association.id, "استشهادات الموضع")}
        </li>)}</ul>
      </details>}
      <ul className="comparison-contributors comparison-matrix" style={columnCount(people.length)}>{people.map(person => <li
        key={person.id} data-no-role={!roles.has(person.id) || undefined}>
        <PersonName person={person} />
        {roles.get(person.id)?.map(participant) ?? <p className="comparison-meta">لا يوجد دور مسجّل في هذا الحدث.</p>}
      </li>)}</ul>
    </li>;
  };

  const ancestryCard = ({ id, paths }: (typeof ancestry)[number]) => <li key={id}>
    <h4>{recordLink("characters", id, personById.get(id)?.name.ar ?? id)}</h4>
    <ul className="comparison-contributors">{paths.map((path, index) => <li key={people[index].id}>
      {personName(people[index].id)}
      {path.length ? <ol className="comparison-lineage">{path.map(edge => <li key={edge.id}>
        <bdi>{personById.get(edge.fromPersonId)?.name.ar}</bdi>
        {" ← "}<bdi>{personById.get(edge.toPersonId)?.name.ar}</bdi>
        {evidenceFor(edge.citationIds, "relationship-claims", edge.id, "استشهادات النسب")}
      </li>)}</ol> : <p>هذه الشخصية طرف الصلة.</p>}
    </li>)}</ul>
  </li>;

  return <div className="character-comparison">
    <Roster people={rosterPeople ?? dataset.collections.characters} selectedIds={rosterIds}
      onChange={onRosterChange} personLink={editLink && (person => <>
        {edit("characters", person.id)}{media(person.mediaIds)}
      </>)} />
    {unavailable && <p role="status">بعض الشخصيات المختارة غير متاحة في هذه النسخة.</p>}
    {overLimit && <p role="status">عُرضت أول {numbers.format(comparisonLimit)} شخصيات متاحة.</p>}
    {offline && <p className="comparison-meta" role="status">عرض دون اتصال · البيانات المحفوظة على هذا الجهاز.</p>}
    {people.length < 2 ? <p>اختر شخصيتين متاحتين على الأقل لعرض المقارنة.</p> : <div className="comparison-reading">
      <aside className="comparison-summary" aria-label="ملخّص المقارنة">
        <h3>ملخّص المقارنة</h3>
        <p>أحداث مشتركة <strong>{numbers.format(events.filter(row => row.shared).length)}</strong> · رحلات مسجّلة <strong>{numbers.format(journeys.length)}</strong></p>
        <p className="comparison-meta">{period.year
          ? <>{period.mode === "historical-progress" ? "التدرّج التاريخي" : "عرض سنة محددة"} · <bdi>{timelineYearText(period.year)}</bdi></>
          : "جميع الفترات المسجّلة"}</p>
        <nav aria-label="أقسام المقارنة">{Object.entries(sectionNames).map(([section, title]) => <button type="button" className="studio-button"
          key={section} onClick={() => {
            const target = document.getElementById(id + "-" + section);
            target?.scrollIntoView({ block: "start" });
            target?.focus({ preventScroll: true });
          }}>{section === "kinship" ? "النسب" : title}</button>)}</nav>
      </aside>
      <div className="comparison-main">
        <section className="comparison-section" id={id + "-events"} tabIndex={-1} aria-label={sectionNames.events}>
          <header className="comparison-card-heading"><h3>{sectionNames.events}</h3>
            <button type="button" className="studio-button" aria-pressed={sharedOnly} onClick={() => setSharedOnly(!sharedOnly)}>
              الأحداث المشتركة فقط</button>
          </header>
          {!events.length && <p>لا توجد أدوار مسجّلة للشخصيات في هذه الفترة.</p>}
          {!!events.length && !events.some(row => row.shared) && <p>لا توجد أحداث مشتركة في هذه الفترة.</p>}
          <ul className="comparison-records">{eventsInView.slice(0, 2).map(eventCard)}</ul>
          {eventsInView.length > 2 && <details className="comparison-more">
            <summary>أحداث إضافية · {numbers.format(eventsInView.length - 2)}</summary>
            <ul className="comparison-records">{eventsInView.slice(2).map(eventCard)}</ul>
          </details>}
        </section>
        <section className="comparison-section" id={id + "-kinship"} tabIndex={-1} aria-label={sectionNames.kinship}>
          <h3>{sectionNames.kinship}</h3>
          <h4>الصلات المباشرة</h4>
          {!direct.length && !olderDirectPaths.length && <p>لا تظهر صلة مباشرة موثّقة في الروابط المتاحة.</p>}
          <ul className="comparison-records">{direct.map(claim => <li key={claim.id} data-comparison-claim={claim.id}>
            <h5>{relationshipLabel(claim)} · {confidenceNames[claim.confidence]}</h5>
            <div className="comparison-actions">{personName(claim.fromPersonId)} <span aria-hidden="true">{claim.kind === "spouse" ? "↔" : "←"}</span>
              {personName(claim.toPersonId)}</div>
            {claim.validDuring && <DateLabel date={claim.validDuring} />}
            {evidenceFor(claim.citationIds, "relationship-claims", claim.id, "شاهد الصلة")}
          </li>)}{olderDirectPaths.map(ancestryCard)}</ul>
          <h4>أقرب الأسلاف المشتركين</h4>
          {!sharedAncestors.length && <p>لا يظهر سلف مشترك أعلى من الشخصيات المختارة في الروابط المتاحة.</p>}
          <ul className="comparison-records">{sharedAncestors.map(ancestryCard)}</ul>
        </section>
        <section className="comparison-section" id={id + "-places"} tabIndex={-1} aria-label={sectionNames.places}>
          <h3>{sectionNames.places}</h3>
          {!places.length && <p>لا توجد ارتباطات أماكن مسجّلة في هذه الفترة.</p>}
          {!!places.length && !places.some(row => row.shared) && <p>لا توجد أماكن مشتركة في هذه الفترة.</p>}
          <ul className="comparison-records">{places.map(({ record, shared, dated, undated }) => <li key={record.id}>
            <header className="comparison-card-heading">{sharedLabel(shared)}<h4>{recordLink("locations", record.id, record.name.ar)}</h4></header>
            {!record.geometry && <p>الموضع التاريخي غير معروف.</p>}
            {evidenceFor(record.citationIds, "locations", record.id, "استشهادات المكان")}
            {media(record.mediaIds)}
            {placesFor(dated, "ارتباطات مؤرخة")}
            {placesFor(undated, "ارتباطات غير مؤرخة")}
          </li>)}</ul>
        </section>
        <section className="comparison-section" id={id + "-journeys"} tabIndex={-1} aria-label={sectionNames.journeys}>
          <h3>{sectionNames.journeys}</h3>
          {!journeys.length && <p>لا توجد رحلات ظاهرة للشخصيات في هذه الفترة.</p>}
          <ul className="comparison-records">{journeys.map(({ record, timing, legs }) => <li key={record.id}>
            <h4>{recordLink("routes", record.id, record.title.ar)}</h4>
            {personName(record.personId)} · <small>{routeInterpretationNames[record.interpretation]} · {confidenceNames[record.confidence]}</small>
            <DateLabel date={record.date} estimated={timing.estimated} />
            {record.interpretation !== "stops-only" && legs.some(leg => !leg.coordinates) && <small>تضم الرحلة مراحل بلا خط مرسوم.</small>}
            {(record.interpretation === "illustrative" || record.confidence === "illustrative") && <p>{illustrativeRouteWarning}</p>}
            {evidenceFor(record.citationIds, "routes", record.id, "استشهادات الرحلة")}
            <Evidence ids={record.participationCitationIds ?? []} dataset={dataset} editLink={editLink} label="استشهادات مشاركة المسافر" />
          </li>)}</ul>
          {!!journeys.length && <h4>مراحل طريق مشتركة</h4>}
          {!!journeys.length && !sharedLegs.length && <p>لا توجد مراحل طريق مشتركة مسجّلة في هذه الفترة.</p>}
          <ul className="comparison-records">{sharedLegs.map(({ record, uses }) => <li key={record.id}>
            <h5><bdi>{record.title.ar}</bdi> · <small>{confidenceNames[record.confidence]}</small></h5>
            {!record.geometry && <small>مرحلة معروفة بلا خط مرسوم.</small>}
            {evidenceFor(record.citationIds, "shared-route-legs", record.id)}
            <ul className="comparison-contributors">{uses.map(({ route, segment, personId }) => <li key={segment.id}>
              {personName(personId)} · <bdi>{route.title.ar}</bdi> · <small>{confidenceNames[segment.confidence]}</small>
              {evidenceFor(segment.citationIds, "route-segments", segment.id, "استشهادات استخدام المرحلة")}
            </li>)}</ul>
          </li>)}</ul>
        </section>
      </div>
    </div>}
  </div>;
}
