import { useState } from "react";
import { resolveLocationAppearance, type LocationAppearance, type LocationStyleSettings } from "../domain/location-appearance";
import type { StudioDataset } from "../domain/studio-data";
import { categoryName } from "../map/location-presentation";
import { placeCategories } from "../services/places/search";
import { ColorField, NumberField } from "./style-fields";

type Value = number | string | boolean;
type Field = { label: string } & ({ kind: "color" | "boolean" } |
  { kind: "number"; min: number; max: number; step: 1 | "any" } |
  { kind: "select"; choices: Record<string, string> });

const color = (label: string): Field => ({ kind: "color", label });
const number = (label: string, min: number, max: number, step: 1 | "any" = "any"): Field => ({ kind: "number", label, min, max, step });
const select = (label: string, choices: Record<string, string>): Field => ({ kind: "select", label, choices });
const visible: Field = { kind: "boolean", label: "الظهور" };
const markerPaint = {
  color: color("لون العلامة"), size: number("حجم العلامة", 4, 48), opacity: number("عتامة العلامة", 0, 1),
  outlineColor: color("لون إطار العلامة"), outlineWidth: number("عرض إطار العلامة", 0, 8),
};
const markerFields = { ...markerPaint, visible, shape: select("شكل العلامة", { circle: "دائرة", square: "مربع", diamond: "معيّن" }) };
const labelFields = {
  visible, color: color("لون النص"), size: number("حجم النص", 8, 72), fontWeight: number("وزن الخط", 100, 900, 1),
  opacity: number("عتامة النص", 0, 1), haloColor: color("لون الهالة"), haloWidth: number("عرض الهالة", 0, 8),
  minZoom: number("الحد الأدنى للتكبير", 0, 24), maxZoom: number("الحد الأقصى للتكبير", 0, 24),
  priority: number("أولوية التسمية", -100, 100, 1), alignment: select("محاذاة التسمية", { start: "البداية", center: "الوسط", end: "النهاية" }),
  anchor: select("موضع التسمية", { above: "فوق الموضع", below: "تحت الموضع", center: "عند الموضع" }),
  offsetX: number("الإزاحة الأفقية للنص", -48, 48), offsetY: number("الإزاحة الرأسية للنص", -48, 48),
  collision: select("تداخل التسميات", { avoid: "تجنّب التداخل", allow: "السماح بالتداخل" }),
};

function StyleInput({ field, value, onChange }: { field: Field; value: Value; onChange: (value: Value) => void }) {
  if (field.kind === "color") return <ColorField label={field.label} value={String(value)} onChange={onChange} />;
  if (field.kind === "number") return <NumberField {...field} value={Number(value)} onChange={onChange}
    invalid={!Number.isFinite(value) || Number(value) < field.min || Number(value) > field.max} />;
  if (field.kind === "select") return <label className="admin-field">{field.label}
    <select value={String(value)} onChange={event => onChange(event.target.value)}>
      {Object.entries(field.choices).map(([id, name]) => <option value={id} key={id}>{name}</option>)}
    </select>
  </label>;
  return <label className="admin-checkbox">
    <input type="checkbox" checked={!!value} onChange={event => onChange(event.target.checked)} /> {field.label}
  </label>;
}

function Fields<K extends string>({ fields, values, overrides, onChange }: {
  fields: Record<K, Field>;
  values: Record<K, Value>;
  overrides?: Partial<Record<K, Value>>;
  onChange: (key: K, value: Value | undefined) => void;
}) {
  return <div className="admin-style-fields">
    {(Object.keys(fields) as K[]).map(key => <div className="admin-location-style-field" key={key}>
      <StyleInput field={fields[key]} value={values[key]} onChange={value => onChange(key, value)} />
      {overrides?.[key] !== undefined ? <button type="button" className="admin-button"
        aria-label={`استخدام القيمة الموروثة لحقل ${fields[key].label}`} onClick={() => onChange(key, undefined)}>استخدام الموروث</button>
        : <small>موروث</small>}
    </div>)}
  </div>;
}

function patch<T extends object>(group: T | undefined, key: keyof T, value: unknown): T | undefined {
  const next = { ...group, [key]: value } as T;
  if (value === undefined) delete next[key];
  return Object.keys(next).length ? next : undefined;
}

export function LocationStyleFields({ value, styles, category, onChange }: {
  value?: LocationAppearance;
  styles?: LocationStyleSettings;
  category: string;
  onChange: (style: LocationAppearance | undefined) => void;
}) {
  const resolved = resolveLocationAppearance(styles, category, value);
  const { marker, label } = resolved;
  const shape = marker.shape === "diamond" ? "rotate(45deg)" : undefined;

  function change(group: keyof LocationAppearance, next: LocationAppearance[typeof group]) {
    onChange(patch(value, group, next));
  }

  return <div className="admin-stack">
    <div className="admin-location-style-sample" aria-label="عينة مظهر الموقع">
      {marker.visible && <span aria-hidden="true" style={{ inlineSize: marker.size, blockSize: marker.size, opacity: marker.opacity,
        background: marker.color, border: `${marker.outlineWidth}px solid ${marker.outlineColor}`,
        borderRadius: marker.shape === "circle" ? "50%" : 0, transform: shape }} />}
      {label.visible && <span style={{ color: label.color, opacity: label.opacity, fontSize: label.size, fontWeight: label.fontWeight,
        WebkitTextStroke: `${label.haloWidth * 2}px ${label.haloColor}`, paintOrder: "stroke fill" }}>اسم الموقع</span>}
    </div>
    <details className="admin-change" open>
      <summary>العلامة</summary>
      <Fields<keyof typeof markerFields> fields={markerFields} values={marker} overrides={value?.marker}
        onChange={(key, next) => change("marker", patch(value?.marker, key, next))} />
      {(["hovered", "selected"] as const).map(state => <details key={state} className="admin-change">
        <summary>{state === "hovered" ? "العلامة عند مرور المؤشر" : "العلامة عند الاختيار"}</summary>
        <Fields fields={markerPaint} values={marker[state]} overrides={value?.marker?.[state]}
          onChange={(key, next) => change("marker", patch(value?.marker, state, patch(value?.marker?.[state], key, next)))} />
      </details>)}
    </details>
    <details className="admin-change">
      <summary>تسمية الموقع</summary>
      <Fields fields={labelFields} values={label} overrides={value?.label}
        onChange={(key, next) => change("label", patch(value?.label, key, next))} />
      {label.minZoom > label.maxZoom && <p className="admin-field-error" role="alert">يجب ألا يقل الحد الأقصى للتكبير عن الحد الأدنى.</p>}
    </details>
    {value && <button type="button" className="admin-button" onClick={() => onChange(undefined)}>إزالة تجاوزات المظهر</button>}
  </div>;
}

export function SharedLocationStyles({ dataset, disabled, onChange }: {
  dataset: StudioDataset;
  disabled: boolean;
  onChange: (value: LocationStyleSettings | undefined) => void;
}) {
  const [category, setCategory] = useState("");
  const styles = dataset.collections.settings[0]?.locationAppearance;
  const options = Array.from(new Set([...Object.keys(placeCategories), ...Object.keys(styles?.byCategory ?? {}),
    ...dataset.collections.locations.map(record => record.featureType)]));
  const current = options.includes(category) ? category : "";
  const inherited = current ? { defaults: styles?.defaults } : undefined;

  function update(value: LocationAppearance | undefined) {
    const next = current ? patch(styles, "byCategory", patch(styles?.byCategory, current, value)) : patch(styles, "defaults", value);
    onChange(next);
  }

  return <fieldset className="admin-stack" disabled={disabled}>
    <legend>أنماط المواقع المشتركة</legend>
    <label className="admin-field">نطاق النمط
      <select value={current} onChange={event => setCategory(event.target.value)}>
        <option value="">الافتراضي لجميع المواقع</option>
        {options.map(id => <option key={id} value={id}>{categoryName(id)}</option>)}
      </select>
    </label>
    <LocationStyleFields key={current} value={current ? styles?.byCategory?.[current] : styles?.defaults}
      styles={inherited} category={current} onChange={update} />
  </fieldset>;
}
