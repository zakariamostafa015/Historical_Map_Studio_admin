import type { ReactNode } from "react";
import type { HistoricalDate } from "../domain/data-values";
import { confidenceNames } from "../domain/history-presentation";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { CitationChoices } from "./location-evidence";
import { LocationDateFields } from "./location-date";

type Localized = { ar: string; en?: string };
type Option = { id: string; label: string };

export function TextField({ label, value, onChange, ltr, area, required, url }: {
  label: string; value?: string; onChange: (value: string) => void; ltr?: boolean; area?: boolean; required?: boolean; url?: boolean;
}) {
  return <label className="admin-field">{label}
    {area ? <textarea rows={3} dir={ltr ? "ltr" : "auto"} required={required} value={value ?? ""} onChange={event => onChange(event.target.value)} />
      : <input dir={ltr ? "ltr" : "auto"} required={required} value={value ?? ""} type={url ? "url" : "text"}
        onChange={event => onChange(event.target.value)} />}
  </label>;
}

export function LocalizedFields({ label, value, onChange, area, optional }: {
  label: string; value?: Localized; onChange: (value: Localized) => void; area?: boolean; optional?: boolean;
}) {
  return <div className={area ? "admin-stack" : "admin-style-fields"}>
    <TextField label={label + " بالعربية"} value={value?.ar} required={!optional} area={area}
      onChange={ar => onChange({ ...value, ar })} />
    <TextField label={label + " بالإنجليزية"} value={value?.en} ltr area={area}
      onChange={en => onChange({ ar: value?.ar ?? "", en: en || undefined })} />
  </div>;
}

export function ReferenceField({ label, options, value, onChange }: {
  label: string; options: Option[]; value: string; onChange: (value: string) => void;
}) {
  return <label className="admin-field">{label}
    <select value={value} required onChange={event => onChange(event.target.value)}>
      <option value="">اختر سجلًا</option>
      {options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
    </select>
  </label>;
}

export function OptionsField({ label, options, value, onChange, empty }: {
  label: string; options: Option[]; value: string[]; onChange: (value: string[]) => void; empty: string;
}) {
  return <details className="admin-change">
    <summary>{label} ({value.length})</summary>
    {options.length ? options.map(option => <label className="admin-checkbox" key={option.id}>
      <input type="checkbox" checked={value.includes(option.id)} onChange={event =>
        onChange(event.target.checked ? [...value, option.id] : value.filter(id => id !== option.id))} />
      <bdi>{option.label}</bdi>
    </label>) : <p className="admin-note">{empty}</p>}
  </details>;
}

export function ClaimChoices({ dataset, label = "استشهادات الادعاء", ids, onChange }: {
  dataset: StudioDataset; label?: string; ids?: string[]; onChange: (ids: string[]) => void;
}) {
  return <CitationChoices label={label} citations={dataset.collections.citations} value={ids ?? []} onChange={onChange} />;
}

export function ConfidenceField({ value, onChange }: {
  value: keyof typeof confidenceNames; onChange: (value: keyof typeof confidenceNames) => void;
}) {
  return <label className="admin-field">درجة التوثيق
    <select value={value} onChange={event => onChange(event.target.value as keyof typeof confidenceNames)}>
      {Object.entries(confidenceNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select>
  </label>;
}

export function MediaChoices({ dataset, value, onChange }: {
  dataset: StudioDataset; value?: string[]; onChange: (ids: string[]) => void;
}) {
  return <OptionsField label="الوسائط المرتبطة" options={dataset.collections.media.map(row => ({ id: row.id,
    label: row.title.ar + " · " + row.rights }))} value={value ?? []} onChange={onChange} empty="أضف سجل وسائط من قسم المصادر والوسائط." />;
}

type Relation = Pick<StudioRecord<"event-participants">, "id" | "role" | "citationIds">;

export function RelationFields<T extends Relation>({ collection, title, addLabel, rows, onChange, create, dataset, children }: {
  collection: "event-participants" | "event-locations" | "person-locations";
  title: string; addLabel: string; rows: T[]; onChange: (rows: T[]) => void; create: () => T;
  dataset: StudioDataset; children: (row: T, update: (values: Partial<T>) => void) => ReactNode;
}) {
  return <fieldset className="admin-stack">
    <legend>{title}</legend>
    {rows.map((row, index) => {
      const update = (values: Partial<T>) => onChange(rows.map(item => item.id === row.id ? { ...row, ...values } : item));
      return <fieldset key={row.id} className="admin-stack admin-detail-group" data-studio-record={row.id}
        data-studio-related={collection + ":" + row.id}>
        <legend>{title} {index + 1}</legend>
        {children(row, update)}
        <TextField label="معرّف الدور" ltr value={row.role} required onChange={role => update({ role } as Partial<T>)} />
        <ClaimChoices dataset={dataset} label="استشهادات العلاقة" ids={row.citationIds}
          onChange={citationIds => update({ citationIds } as Partial<T>)} />
        <button type="button" className="admin-button" onClick={() => onChange(rows.filter(item => item.id !== row.id))}>إزالة العلاقة</button>
      </fieldset>;
    })}
    <button type="button" className="admin-button" onClick={() => onChange([...rows, create()])}>{addLabel}</button>
  </fieldset>;
}

export function SourceDate({ value, onChange }: { value: HistoricalDate; onChange: (date: HistoricalDate) => void }) {
  return <LocationDateFields label="تاريخ المصدر" value={value} onChange={date => { if (date) onChange(date); }} />;
}
