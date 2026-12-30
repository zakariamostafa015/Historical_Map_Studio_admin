import { useDeferredValue, useMemo, useRef, useState } from "react";
import { historicalDateLabel } from "../domain/regions";
import type { CollectionName } from "../domain/studio-data";
import { workbenchCollection, type WorkbenchCollection } from "../domain/workbench";
import { normalizePlaceName } from "../services/places/search";
import { datePrecision, datePrecisions, editorialLabels, workbenchLabels, type DatePrecision, type Entity, type PickerPreferences } from "./admin-entities";
import { collectionGroups, collectionLabels, recordCollator, relationshipTarget } from "./record-discovery";

const pageSize = 60;
type ViewFilter = "all" | "favorites" | "recent";

export function EntityPicker({ entities, selected, activeParent, preferences, onSelect, onAddLocation, onAddRegion, onAddRoute, onAddWorkbench,
  onRouteTools, isLoading, loadError, onRetry, scope, onScopeChange }: {
  entities: Entity[];
  selected: string | null;
  activeParent: string | null;
  preferences: PickerPreferences;
  onSelect: (entity: Entity, origin: HTMLButtonElement) => void;
  onAddLocation?: () => void;
  onAddRegion?: () => void;
  onAddRoute?: () => void;
  onAddWorkbench?: (collection: WorkbenchCollection) => void;
  onRouteTools: () => void;
  isLoading: boolean;
  loadError: boolean;
  onRetry: () => void;
  scope: CollectionName | "";
  onScopeChange: (scope: CollectionName | "") => void;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<ViewFilter>("all");
  const [draftOnly, setDraftOnly] = useState(false);
  const [precision, setPrecision] = useState<DatePrecision | "">("");
  const [limit, setLimit] = useState(pageSize);
  const query = useDeferredValue(normalizePlaceName(search));
  const byKey = useMemo(() => new Map(entities.map(entity => [entity.key, entity])), [entities]);
  const index = useMemo(() => entities.map(entity => ({
    entity,
    id: [entity.record.id, entity.key].map(normalizePlaceName),
    names: [entity.name.ar, entity.name.en ?? "", ...(entity.aliases ?? [])].map(normalizePlaceName),
  })).sort((a, b) => recordCollator.compare(a.entity.name.ar, b.entity.name.ar) || a.entity.key.localeCompare(b.entity.key)), [entities]);
  const results = useMemo(() => {
    const order = new Map((filter === "favorites" ? preferences.favorites : preferences.recentlyEdited).map((key, i) => [key, i]));
    return index.flatMap(item => {
      const { entity, id, names } = item;
      if (scope && entity.collection !== scope || filter !== "all" && !order.has(entity.key) ||
          draftOnly && !entity.isDraft || precision && (!entity.date || datePrecision(entity.date) !== precision)) return [];
      const rank = !query ? 0 : id.includes(query) ? 0 : names.includes(query) ? 1
        : names.some(term => term.includes(query)) || id.some(term => term.includes(query)) ? 2 : -1;
      return rank < 0 ? [] : [{ entity, rank }];
    }).sort((a, b) => a.rank - b.rank || (filter === "recent" ? order.get(a.entity.key)! - order.get(b.entity.key)! : 0))
      .map(item => item.entity);
  }, [index, filter, preferences, scope, draftOnly, query, precision]);

  const scopeLabel = scope ? collectionLabels[scope] : "كل السجلات";
  const filterCount = Number(filter !== "all") + Number(draftOnly) + Number(Boolean(precision));
  const createLocation = (!scope || scope === "locations") && onAddLocation;
  const createRegion = (!scope || scope === "regions") && onAddRegion;
  const createRoute = (!scope || scope === "routes") && onAddRoute;
  const availableCollections: CollectionName[] = scope ? [scope] : collectionGroups.flatMap(group => [...group.collections]);
  const workbench = availableCollections.filter(workbenchCollection);
  const hasCreateActions = createLocation || createRegion || createRoute || onAddWorkbench && workbench.length > 0;
  const hasRouteTools = !scope || scope === "routes" || scope === "shared-route-legs";

  function restartResults() {
    setLimit(pageSize);
    wrapper.current?.closest(".admin-panel-body")?.scrollTo({ top: 0 });
  }

  function changeScope(next: CollectionName | "") {
    onScopeChange(next);
    restartResults();
  }

  function clearFilters() {
    setFilter("all");
    setDraftOnly(false);
    setPrecision("");
    restartResults();
  }

  return (
    <div ref={wrapper} className="admin-stack admin-discovery" aria-busy={isLoading || normalizePlaceName(search) !== query}>
      <label className="admin-field">
        البحث في السجلات
        <input type="search" value={search} placeholder="اسم أو اسم بديل أو معرّف" dir="auto"
          onChange={event => { setSearch(event.target.value); restartResults(); }} />
      </label>
      <label className="admin-field">
        المجموعة
        <select value={scope} onChange={event => changeScope(event.target.value as CollectionName | "")}>
          <option value="">كل السجلات</option>
          {collectionGroups.map(group => <optgroup key={group.label} label={group.label}>
            {group.collections.map(collection => <option key={collection} value={collection}>{collectionLabels[collection]}</option>)}
          </optgroup>)}
        </select>
      </label>
      <div className="admin-actions admin-discovery-actions">
        <details className="admin-change">
          <summary>عوامل التصفية{filterCount > 0 && " (" + filterCount + ")"}</summary>
          <div className="admin-stack">
            <label className="admin-field">
              عرض السجلات
              <select value={filter} onChange={event => { setFilter(event.target.value as ViewFilter); restartResults(); }}>
                <option value="all">الكل</option>
                <option value="favorites">المفضلة</option>
                <option value="recent">المعدلة مؤخراً</option>
              </select>
            </label>
            <label className="admin-checkbox">
              <input type="checkbox" checked={draftOnly} onChange={event => { setDraftOnly(event.target.checked); restartResults(); }} />
              المسودات فقط
            </label>
            <label className="admin-field">
              دقة التاريخ
              <select value={precision} onChange={event => { setPrecision(event.target.value as DatePrecision | ""); restartResults(); }}>
                <option value="">كل درجات الدقة</option>
                {Object.entries(datePrecisions).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            {filterCount > 0 && <button type="button" className="admin-button" onClick={clearFilters}>مسح عوامل التصفية</button>}
          </div>
        </details>
        {(hasCreateActions || hasRouteTools) && <details className="admin-change">
          <summary>{hasCreateActions ? "إضافة وأدوات" : "الأدوات"}</summary>
          <div className="admin-actions">
            {createLocation && <button type="button" className="admin-button" onClick={createLocation}>إضافة موقع</button>}
            {createRegion && <button type="button" className="admin-button" onClick={createRegion}>إضافة إقليم</button>}
            {createRoute && <button type="button" className="admin-button" onClick={createRoute}>إضافة مسار</button>}
            {onAddWorkbench && workbench.map(collection => <button key={collection} type="button" className="admin-button"
              onClick={() => onAddWorkbench(collection)}>{workbenchLabels[collection][0]}</button>)}
            {hasRouteTools && <button type="button" className="admin-button" onClick={onRouteTools}>أدوات المسارات</button>}
          </div>
        </details>}
      </div>
      <div className="admin-discovery-scope">
        <p className="admin-note" role="status">نطاق البحث <strong>{scopeLabel}</strong>
          {!isLoading && !loadError && <span> · {results.length.toLocaleString("ar")} نتيجة</span>}
        </p>
        {scope && <button type="button" className="admin-button" onClick={() => changeScope("")}>البحث في كل السجلات</button>}
      </div>
      {isLoading ? <p role="status">جارٍ تحميل السجلات…</p> : loadError && !entities.length ? (
        <button type="button" className="admin-button" onClick={onRetry}>إعادة تحميل السجلات</button>
      ) : results.length > 0 ? (
        <>
          <ul className="admin-results" aria-label="نتائج البحث">
            {results.slice(0, limit).map(entity => {
              const destination = relationshipTarget(entity, activeParent);
              const parent = destination?.parentKey ? byKey.get(destination.parentKey) : undefined;
              return <li key={entity.key}>
                <button type="button" className="admin-result" aria-pressed={selected === entity.key} data-result-key={entity.key}
                  onClick={event => onSelect(entity, event.currentTarget)}>
                  <span><bdi>{entity.name.ar.trim() || collectionLabels[entity.collection]}</bdi></span>
                  {parent && <span className="admin-result-parent">يفتح في <bdi>{parent.name.ar}</bdi></span>}
                  {destination?.sharedId && !parent && <span className="admin-result-parent">غير مرتبطة بمسار</span>}
                  <small>
                    {collectionLabels[entity.collection]} · {editorialLabels[entity.status]}
                    {entity.date && <> · <bdi>{historicalDateLabel(entity.date)}</bdi></>}
                    {entity.collection === "locations" && "geometry" in entity.record && !entity.record.geometry && " · الموضع غير معروف"}
                  </small>
                </button>
              </li>;
            })}
          </ul>
          {limit < results.length && <button type="button" className="admin-button" onClick={() => setLimit(current => current + pageSize)}>
            عرض المزيد من النتائج
          </button>}
        </>
      ) : (
        <div className="admin-stack">
          <p className="admin-note" role="status">
            {query || draftOnly || precision ? "لا توجد سجلات مطابقة."
              : filter === "favorites" ? "لا توجد سجلات في المفضلة."
              : filter === "recent" ? "لا توجد تعديلات حديثة."
              : "لا توجد سجلات في هذه المجموعة."}
          </p>
          {!!search && <button type="button" className="admin-button" onClick={() => { setSearch(""); restartResults(); }}>مسح البحث</button>}
        </div>
      )}
    </div>
  );
}
