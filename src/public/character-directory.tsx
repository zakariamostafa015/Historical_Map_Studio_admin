import { useDeferredValue, useMemo, type Ref } from "react";
import { discoveryPeriods, discoveryQueryLimit, initialDiscoverySearch, searchDiscovery,
  type DiscoveryIndex, type DiscoverySearchState } from "../domain/discovery";
import { dateInPeriod } from "../domain/historical-period";
import { historicalDateText, roleLabels } from "../domain/history-presentation";
import { historyLinks } from "../domain/history-links";
import type { StudioDataset } from "../domain/studio-data";
import { CharacterMedallion } from "../shared/character-profile";

export function CharacterDirectory({ dataset, index, search, onSearch, unlocated, onUnlocated, onChoose, input }: {
  dataset: StudioDataset; index: DiscoveryIndex; search: DiscoverySearchState;
  onSearch: (search: DiscoverySearchState) => void; unlocated: boolean; onUnlocated: (value: boolean) => void;
  onChoose: (id: string) => void; input?: Ref<HTMLInputElement>;
}) {
  const { query, period, limit } = search;
  const term = useDeferredValue(query);
  const busy = term !== query;
  const projections = useMemo(() => {
    const rows = dataset.collections;
    const links = historyLinks(rows);
    const routeOwners = new Map(rows.routes.filter(route => route.visible).map(route => [route.id, route.personId]));
    const routeDates = Map.groupBy(rows.routes.filter(route => route.visible), route => route.personId);
    const drawnLegs = new Set(rows["shared-route-legs"].filter(row => row.geometry).map(row => row.id));
    const mapped = new Set(rows["person-locations"].filter(row => links.places.get(row.locationId)?.geometry).map(row => row.personId));
    for (const leg of rows["route-segments"]) {
      const owner = routeOwners.get(leg.routeId);
      if (owner && (leg.geometry || leg.sharedLegId && drawnLegs.has(leg.sharedLegId) ||
          links.places.get(leg.startLocationId)?.geometry || links.places.get(leg.endLocationId)?.geometry)) mapped.add(owner);
    }
    return new Map(rows.characters.map(person => {
      const roles = links.participantsByPerson.get(person.id) ?? [];
      const stays = links.placesByPerson.get(person.id) ?? [];
      const dates = [...roles.flatMap(role => links.events.get(role.eventId)?.date ?? []), ...stays.map(stay => stay.date),
        ...(routeDates.get(person.id) ?? []).map(route => route.date)];
      const context = roles.find(role => links.events.has(role.eventId));
      return [person.id, { person, dates, context, event: context && links.events.get(context.eventId), unmapped: !mapped.has(person.id) }] as const;
    }));
  }, [dataset]);
  const selectedPeriod = discoveryPeriods.find(row => row.id === period);
  const results = useMemo(() => searchDiscovery(index, term, { kind: "character" }).flatMap(result => {
    const row = projections.get(result.target.id);
    if (!row || (unlocated && !row.unmapped) || (selectedPeriod && !row.dates.some(date => dateInPeriod(date, selectedPeriod)))) return [];
    return [{ result, ...row }];
  }), [index, term, projections, unlocated, selectedPeriod]);

  return <section className="character-directory" aria-label="دليل الشخصيات">
    <div className="character-directory-query">
      <h3>دليل الشخصيات</h3>
      <label>البحث في الشخصيات
        <input type="search" dir="auto" maxLength={discoveryQueryLimit} value={query} ref={input} data-discovery-focus="search"
          onChange={event => onSearch({ ...search, query: event.target.value, limit: initialDiscoverySearch.limit })}
          onKeyDown={event => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing || busy || !results[0]) return;
            event.preventDefault();
            event.currentTarget.closest(".character-directory")?.querySelector<HTMLButtonElement>("[data-character-opener]")?.click();
          }} />
      </label>
      <details open={period || unlocated ? true : undefined}>
        <summary>تصفية النتائج</summary>
        <label>الحقبة بحسب السجلات المرتبطة
          <select value={period ?? ""} onChange={event => onSearch({ ...search, limit: initialDiscoverySearch.limit,
            period: discoveryPeriods.find(row => row.id === event.target.value)?.id })}>
            <option value="">كل الحقب</option>
            {discoveryPeriods.map(row => <option key={row.id} value={row.id}>{row.label}</option>)}
          </select>
        </label>
        <label className="character-directory-check"><input type="checkbox" checked={unlocated} onChange={event => {
          onUnlocated(event.target.checked);
          onSearch({ ...search, limit: initialDiscoverySearch.limit });
        }} /> بدون موضع على الخريطة</label>
      </details>
    </div>
    <div className="character-directory-results" aria-busy={busy}>
      <p role="status">{busy ? "جارٍ تحديث النتائج…" : !projections.size ? "لا توجد شخصيات منشورة."
        : results.length ? "النتائج: " + results.length.toLocaleString("ar-EG") : "لا توجد نتائج مطابقة."}</p>
      {!busy && !results.length && !!projections.size && <button type="button" className="map-action" onClick={() => {
        onUnlocated(false);
        onSearch(initialDiscoverySearch);
      }}>مسح البحث والتصفية</button>}
      <ul>{results.slice(0, limit).map(({ person, result, context, event, unmapped }) => <li key={person.id}>
        <button type="button" className="character-directory-row" data-character-opener={person.id}
          onClick={event => {
            event.currentTarget.focus({ preventScroll: true });
            onChoose(person.id);
          }}>
          <CharacterMedallion name={person.name.ar} />
          <span><strong><bdi>{person.name.ar}</bdi></strong>
            {result.matched && <small>{result.owner.field === "aliases" ? "مطابق عبر الاسم البديل: " : "مطابق عبر: "}
              <bdi>{result.matched}</bdi></small>}
            {result.disambiguate && <small><bdi>{person.name.en || person.aliases[0]?.ar || person.id}</bdi> · <bdi dir="ltr">{person.id}</bdi></small>}
            {person.profile?.birth && <small>الميلاد · <bdi>{historicalDateText(person.profile.birth.date)}</bdi></small>}
            {person.profile?.death && <small>الوفاة · <bdi>{historicalDateText(person.profile.death.date)}</bdi></small>}
            {context && event && <small><bdi>{event.title.ar}</bdi> · <bdi>{Object.hasOwn(roleLabels, context.role)
              ? roleLabels[context.role] : context.role}</bdi></small>}
            {unmapped && <small>بدون موضع على الخريطة</small>}
          </span>
          <span className="character-directory-chevron" aria-hidden="true">‹</span>
        </button>
      </li>)}</ul>
      {!busy && results.length > limit && <button type="button" className="map-action"
        onClick={() => onSearch({ ...search, limit: limit + initialDiscoverySearch.limit })}>عرض نتائج إضافية</button>}
    </div>
  </section>;
}
