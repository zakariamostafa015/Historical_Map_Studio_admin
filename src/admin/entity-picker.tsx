import { useDeferredValue, useMemo, useState } from "react";
import { workbenchCollection, type WorkbenchCollection } from "../domain/workbench";
import { normalizePlaceName } from "../services/places/search";
import {
  adminSections, datePrecision, datePrecisions, editorialLabels, workbenchLabels,
  type AdminSection, type DatePrecision, type Entity, type PickerPreferences,
} from "./admin-entities";

export function DatePrecisionInput({ value, onChange }: {
  value: DatePrecision | "";
  onChange: (value: DatePrecision | "") => void;
}) {
  return (
    <label className="admin-field">
      دقة التاريخ
      <select value={value} onChange={event => onChange(event.target.value as DatePrecision | "")}>
        <option value="">كل درجات الدقة</option>
        {Object.entries(datePrecisions).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
  );
}

export function EntityPicker({ entities, section, selected, preferences, onSection, onSelect, onAddLocation, onAddRegion, onAddRoute, onAddWorkbench, isLoading }: {
  entities: Entity[];
  section: AdminSection;
  selected: string | null;
  preferences: PickerPreferences;
  onSection: (section: AdminSection) => void;
  onSelect: (entity: Entity) => void;
  onAddLocation?: () => void;
  onAddRegion?: () => void;
  onAddRoute?: () => void;
  onAddWorkbench?: (collection: WorkbenchCollection) => void;
  isLoading: boolean;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "favorites" | "recent">("all");
  const [draftOnly, setDraftOnly] = useState(false);
  const [precision, setPrecision] = useState<DatePrecision | "">("");
  const query = useDeferredValue(normalizePlaceName(search));
  const byKey = useMemo(() => new Map(entities.map(entity => [entity.key, entity])), [entities]);
  const terms = useMemo(() => new Map(entities.map(entity => [entity.key,
    [entity.name.ar, entity.name.en ?? "", entity.record.id, ...(entity.aliases ?? [])].map(normalizePlaceName)])), [entities]);
  const keys = filter === "favorites" ? preferences.favorites : preferences.recentlyEdited;
  const sectionEntities = entities.filter(entity => query || entity.section === section);
  const candidates = filter === "all" ? sectionEntities : keys.flatMap(key => byKey.get(key) ?? []);
  const results = candidates.filter(entity =>
    (!query || terms.get(entity.key)?.some(term => term.includes(query))) && (!draftOnly || entity.isDraft) &&
    (!precision || (entity.date && datePrecision(entity.date) === precision)),
  );

  return (
    <div className="admin-stack">
      <nav aria-label="أقسام الإدارة" className="admin-sections">
        {adminSections.map(item => (
          <button key={item.id} type="button" className="admin-button" aria-pressed={section === item}
            onClick={() => {
              setSearch("");
              setFilter("all");
              setPrecision("");
              setDraftOnly(false);
              onSection(item);
            }}>{item.label}</button>
        ))}
      </nav>
      {section.id === "locations" && onAddLocation && <button type="button" className="admin-button admin-primary" onClick={onAddLocation}>إضافة موقع</button>}
      {section.id === "regions" && onAddRegion && <button type="button" className="admin-button admin-primary" onClick={onAddRegion}>إضافة إقليم</button>}
      {section.id === "routes" && onAddRoute && <button type="button" className="admin-button admin-primary" onClick={onAddRoute}>إضافة مسار</button>}
      {onAddWorkbench && section.collections.filter(workbenchCollection).map(collection => (
        <button key={collection} type="button" className="admin-button admin-primary" onClick={() => onAddWorkbench(collection)}>
          {workbenchLabels[collection][0]}
        </button>
      ))}
      <label className="admin-field">
        البحث في السجلات
        <input type="search" value={search} onChange={event => setSearch(event.target.value)} dir="auto" />
      </label>
      <div className="admin-filters">
        <label className="admin-field">
          عرض السجلات
          <select value={filter} onChange={event => { setFilter(event.target.value as typeof filter); setPrecision(""); }}>
            <option value="all">الكل</option>
            <option value="favorites">المفضلة</option>
            <option value="recent">المعدلة مؤخراً</option>
          </select>
        </label>
        <label className="admin-checkbox">
          <input type="checkbox" checked={draftOnly} onChange={event => setDraftOnly(event.target.checked)} />
          المسودات فقط
        </label>
      </div>
      {(precision || candidates.some(entity => entity.date) || ["locations", "regions", "events", "routes"].includes(section.id)) &&
        <DatePrecisionInput value={precision} onChange={setPrecision} />}
      {isLoading ? <p role="status">جارٍ تحميل السجلات…</p> : results.length > 0 ? (
        <ul className="admin-results" aria-label="السجلات">
          {results.map(entity => (
            <li key={entity.key}>
              <button type="button" className="admin-result" aria-pressed={selected === entity.key} onClick={() => onSelect(entity)}>
                <span dir="auto">{entity.name.ar.trim() || entity.record.id}</span>
                <small>
                  {entity.section.label} · {editorialLabels[entity.status]}
                  {entity.collection === "locations" && "geometry" in entity.record && !entity.record.geometry && " · الموضع غير معروف"}
                </small>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="admin-note" role="status">
          {query || draftOnly || precision ? "لا توجد سجلات مطابقة."
            : filter === "favorites" ? "لا توجد سجلات في المفضلة."
            : filter === "recent" ? "لا توجد تعديلات حديثة."
            : section.collections.length ? "لا توجد سجلات في هذا القسم." : "تظهر أدوات هذا القسم في لوحة التفاصيل."}
        </p>
      )}
    </div>
  );
}
