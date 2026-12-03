import { useDeferredValue, useState, type ReactNode } from "react";
import type { CollectionName, StudioDataset } from "../domain/studio-data";
import { normalizePlaceName } from "../services/places/search";
import { useEditorLinks } from "./editor-view";

type Option = { id: string; label: string; search?: string };
const canCreate = new Set<CollectionName>(["locations", "regions", "characters", "events", "sources", "citations", "media"]);

export function locationOptions({ collections }: StudioDataset): Option[] {
  const aliases = new Map<string, string[]>();
  for (const item of collections["location-names"]) {
    const names = aliases.get(item.locationId) ?? [];
    names.push(item.name);
    aliases.set(item.locationId, names);
  }
  return collections.locations.map(place => ({ id: place.id,
    label: place.name.ar + (place.geometry ? "" : " · الموضع غير معروف"),
    search: [place.name.en, ...(aliases.get(place.id) ?? [])].filter(Boolean).join(" ") }));
}

export function RelatedRecordButton({ collection, id, children }: { collection: CollectionName; id: string; children: ReactNode }) {
  const links = useEditorLinks();
  return links && id ? <button type="button" className="admin-button" onClick={event => links.open(collection, id, event.currentTarget)}>{children}</button> : null;
}

function optionMatches(option: Option, query: string) {
  return normalizePlaceName([option.label, option.search, option.id].filter(Boolean).join(" ")).includes(query);
}

export function ReferenceField({ label, options, value, onChange, collection }: {
  label: string; options: Option[]; value: string; onChange: (id: string) => void; collection?: CollectionName;
}) {
  const [filtering, setFiltering] = useState(false);
  const [query, setQuery] = useState("");
  const term = useDeferredValue(normalizePlaceName(query));
  const links = useEditorLinks();
  const results = options.filter(option => option.id === value || optionMatches(option, term));
  return <div className="admin-stack">
    {filtering && <label className="admin-field">بحث في {label}
      <input type="search" dir="auto" autoFocus value={query} onChange={event => setQuery(event.target.value)} />
      {!results.some(option => optionMatches(option, term)) && <small className="admin-note">لا توجد سجلات مطابقة.</small>}
    </label>}
    <label className="admin-field">{label}
      <select value={value} required onChange={event => { onChange(event.target.value); setFiltering(false); setQuery(""); }}>
        <option value="">اختر سجلًا</option>
        {value && !options.some(option => option.id === value) && <option value={value}>السجل المرتبط غير متاح</option>}
        {results.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
    </label>
    {(options.length > 1 || collection && links) && <div className="admin-actions">
      {options.length > 1 && <button type="button" className="admin-button" aria-pressed={filtering}
        onClick={() => { setFiltering(!filtering); setQuery(""); }}>بحث في الخيارات</button>}
      {collection && options.some(option => option.id === value) && <RelatedRecordButton collection={collection} id={value}>فتح السجل المرتبط</RelatedRecordButton>}
      {collection && links && canCreate.has(collection) && <button type="button" className="admin-button"
        onClick={event => links.create(collection, onChange, event.currentTarget)}>إنشاء سجل وربطه</button>}
    </div>}
  </div>;
}

export function OptionsField({ label, options, value, onChange, empty, collection }: {
  label: string; options: Option[]; value: string[]; onChange: (value: string[]) => void; empty: string; collection?: CollectionName;
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(12);
  const term = useDeferredValue(normalizePlaceName(query));
  const selected = new Set(value);
  const matches = options.filter(option => !selected.has(option.id) && optionMatches(option, term));
  const visible = [...options.filter(option => selected.has(option.id)), ...matches.slice(0, limit)];
  return <details className="admin-change">
    <summary>{label} ({value.length})</summary>
    {options.length ? <div className="admin-stack">
      {options.length > 5 && <label className="admin-field">بحث في {label}
        <input type="search" value={query} dir="auto" onChange={event => { setQuery(event.target.value); setLimit(12); }} />
      </label>}
      {visible.map(option => <div className="admin-stack" key={option.id}>
        <label className="admin-checkbox">
          <input type="checkbox" checked={selected.has(option.id)} onChange={event =>
            onChange(event.target.checked ? [...value, option.id] : value.filter(id => id !== option.id))} />
          <bdi>{option.label}</bdi>
        </label>
        {collection && selected.has(option.id) &&
          <RelatedRecordButton collection={collection} id={option.id}>فتح <bdi>{option.label}</bdi></RelatedRecordButton>}
      </div>)}
      {term && !matches.length && <p className="admin-note" role="status">لا توجد نتائج مطابقة إضافية.</p>}
      {matches.length > limit && <button type="button" className="admin-button" onClick={() => setLimit(limit + 12)}>عرض نتائج أخرى</button>}
    </div> : <p className="admin-note">{empty}</p>}
  </details>;
}
