import type { ReactNode } from "react";
import type { HistoricalDate } from "../domain/data-values";
import { confidenceNames } from "../domain/history-presentation";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { CitationChoices } from "./location-evidence";
import { LocationDateFields } from "./location-date";
import { OptionsField } from "./record-reference";
import { roleLabels } from "./record-roles";

type Localized = { ar: string; en?: string };
export { OptionsField, ReferenceField } from "./record-reference";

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

export function ClaimChoices({ dataset, label = "استشهادات الادعاء", ids, onChange, required = true }: {
  dataset: StudioDataset; label?: string; ids?: string[]; required?: boolean; onChange: (ids: string[]) => void;
}) {
  return <CitationChoices required={required} label={label} dataset={dataset} value={ids ?? []} onChange={onChange} />;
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
  const denied = dataset.collections.media.filter(row => value?.includes(row.id) && !row.allowPublicLink);
  return <div className="admin-stack">
    <OptionsField collection="media" label="الوسائط المرتبطة" options={dataset.collections.media.map(row => ({ id: row.id,
      label: row.title.ar + " · " + row.rights + (row.allowPublicLink ? "" : " · دون رابط عام"),
      search: row.title.en }))} value={value ?? []} onChange={onChange} empty="أضف سجل وسائط من قسم المصادر والوسائط." />
    {!!denied.length && <p className="admin-note" role="status">
      بديل العرض: «<bdi>{denied.map(row => row.title.ar).join("، ")}</bdi>» لا تسمح حقوقها برابط عام،
      فيرى الزائر العنوان والنسبة فقط دون رابط أو تضمين.
    </p>}
  </div>;
}

type Relation = Pick<StudioRecord<"event-participants">, "id" | "role" | "citationIds">;

const rolesByCollection = {
  "event-participants": ["participant", "leader", "subject", "support", "negotiator", "witness",
    "present-at-badr", "commander", "combatant", "travel-companion", "provisioning", "traveler", "narrator", "scribe"],
  "event-locations": ["site", "context", "origin", "stop", "departure", "destination", "attested-stop", "primary-site", "associated-site", "reported-site"],
  "person-locations": ["attested-presence", "arrival", "associated"],
};

export function RelationFields<T extends Relation>({ collection, title, addLabel, rows, onChange, create, dataset, children }: {
  collection: "event-participants" | "event-locations" | "person-locations";
  title: string; addLabel: string; rows: T[]; onChange: (rows: T[]) => void; create: () => T;
  dataset: StudioDataset; children: (row: T, update: (values: Partial<T>) => void) => ReactNode;
}) {
  return <fieldset className="admin-stack">
    <legend>{title}</legend>
    {rows.map((row, index) => {
      const update = (values: Partial<T>) => onChange(rows.map(item => item.id === row.id ? { ...row, ...values } : item));
      const linked = "personId" in row && collection === "event-participants"
        ? dataset.collections.characters.find(item => item.id === row.personId)?.name.ar
        : "locationId" in row ? dataset.collections.locations.find(item => item.id === row.locationId)?.name.ar : undefined;
      const roles = rolesByCollection[collection];
      const role = Object.hasOwn(roleLabels, row.role) ? roleLabels[row.role] : row.role ? "دور مخصّص" : "الدور مطلوب";
      return <details key={row.id} className="admin-change admin-detail-group" data-studio-record={row.id}
        data-studio-related={collection + ":" + row.id} open={!linked || !row.role || undefined}>
        <summary><bdi>{linked || title + " " + (index + 1)}</bdi> · {role} · {row.citationIds.length
          ? "استشهادات (" + row.citationIds.length + ")" : "الدليل غير مرفق"}</summary>
        <div className="admin-stack">
          {children(row, update)}
          <label className="admin-field">الدور
            <select data-studio-field="role" value={roles.includes(row.role) ? row.role : row.role ? "custom" : ""}
              onChange={event => {
                if (event.target.value === "custom") {
                  const details = event.currentTarget.closest("details")?.querySelector<HTMLDetailsElement>("[data-custom-role]");
                  if (details) { details.open = true; details.querySelector("input")?.focus(); }
                } else update({ role: event.target.value } as Partial<T>);
              }}>
              <option value="">اختر دورًا</option>
              {roles.map(value => <option value={value} key={value}>{roleLabels[value]}</option>)}
              <option value="custom">دور مخصّص</option>
            </select>
          </label>
          <details className="admin-change" data-custom-role="">
            <summary>رمز الدور والمعرّف الثابت</summary>
            <TextField label="معرّف الدور" ltr value={row.role} required onChange={role => update({ role } as Partial<T>)} />
            <bdi dir="ltr">{row.id}</bdi>
          </details>
          <ClaimChoices dataset={dataset} label="استشهادات العلاقة" ids={row.citationIds}
            onChange={citationIds => update({ citationIds } as Partial<T>)} />
          <button type="button" className="admin-button" onClick={() => onChange(rows.filter(item => item.id !== row.id))}>إزالة العلاقة</button>
        </div>
      </details>;
    })}
    <button type="button" className="admin-button" onClick={() => onChange([...rows, create()])}>{addLabel}</button>
  </fieldset>;
}

export function SourceDate({ value, onChange, label = "تاريخ المصدر", draftKey }: { value: HistoricalDate; onChange: (date: HistoricalDate) => void; label?: string; draftKey?: string }) {
  return <LocationDateFields draftKey={draftKey} label={label} value={value} onChange={date => { if (date) onChange(date); }} />;
}
