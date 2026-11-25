import { useState } from "react";
import type { CoordinateFields } from "./location-form";
import { changeRing, coordinateFields, emptyRing, ringCanClose, type RegionMapTarget, type RegionForm } from "./region-form";

function Coordinates({ value, label, onChange }: { value: CoordinateFields; label: string; onChange: (next: CoordinateFields) => void }) {
  return <div className="admin-style-fields" role="group" aria-label={label}>
    <label className="admin-field">خط الطول
      <input value={value.longitude} dir="ltr" inputMode="text" onChange={event => onChange({ ...value, longitude: event.target.value })} />
    </label>
    <label className="admin-field">خط العرض
      <input value={value.latitude} dir="ltr" inputMode="text" onChange={event => onChange({ ...value, latitude: event.target.value })} />
    </label>
  </div>;
}

export function RegionGeometry({ form, onChange, onMap }: {
  form: RegionForm; onChange: (form: RegionForm) => void; onMap: (target: RegionMapTarget) => void;
}) {
  const [error, setError] = useState("");
  function update(next: RegionForm) {
    setError("");
    onChange({ ...next, dirty: true });
  }

  return <>
    <fieldset className="admin-stack">
      <legend>موضع تسمية الإقليم</legend>
      <p className="admin-note">يمكن عرض اسم الإقليم عند موضع إرشادي دون رسم حدود.</p>
      <Coordinates value={form.anchor} label="إحداثيات التسمية" onChange={anchor => update({ ...form, anchor })} />
      <div className="admin-actions">
        <button type="button" className="admin-button" onClick={() => onMap({ kind: "anchor" })}>تحديد موضع التسمية على الخريطة</button>
        {(form.anchor.longitude || form.anchor.latitude) && <button type="button" className="admin-button"
          onClick={() => update({ ...form, anchor: coordinateFields() })}>مسح موضع التسمية</button>}
      </div>
    </fieldset>
    <fieldset className="admin-stack">
      <legend>هندسة الحدود الاختيارية</legend>
      <p className="admin-note">استخدم إحداثيات WGS 84 بالترتيب خط الطول ثم العرض. يمكن أن يضم الجزء حلقة خارجية وفتحات داخلية.</p>
      <div className="admin-actions">
        <button type="button" className="admin-button" onClick={() => update({ ...form, polygons: [...form.polygons, [emptyRing()]] })}>
          إضافة جزء للمضلع
        </button>
        {!!form.polygons.length && <button type="button" className="admin-button"
          onClick={() => update({ ...form, polygons: [], record: { ...form.record, boundaryEvidence: undefined } })}>مسح هندسة الحدود</button>}
      </div>
      {form.polygons.map((polygon, part) => <fieldset key={part} className="admin-stack">
        <legend>الجزء {part + 1}</legend>
        <div className="admin-actions">
          <button type="button" className="admin-button" onClick={() => update({ ...form, polygons: form.polygons.map((rings, index) =>
            index === part ? [...rings, emptyRing()] : rings) })}>إضافة فتحة للجزء {part + 1}</button>
          <button type="button" className="admin-button"
            onClick={() => update({ ...form, polygons: form.polygons.filter((_, index) => index !== part) })}>إزالة الجزء {part + 1}</button>
        </div>
        {polygon.map((ring, index) => {
          const target = { part, ring: index };
          const title = index === 0 ? "الحلقة الخارجية" : `الفتحة ${index}`;
          return <fieldset className="admin-stack admin-change" key={index}>
            <legend>{title}</legend>
            <div className="admin-actions">
              <button type="button" className="admin-button" onClick={() => onMap({ ...target, kind: "append" })}>إضافة رؤوس من الخريطة</button>
              <button type="button" className="admin-button" onClick={() => update(changeRing(form, target, previous => ({
                closed: false, vertices: [...previous.vertices, coordinateFields()],
              })))}>إضافة رأس يدويًا</button>
              <button type="button" className="admin-button" disabled={ring.closed} onClick={() => {
                if (!ringCanClose(ring)) { setError(`الجزء ${part + 1}، ${title}. أدخل ثلاثة رؤوس صالحة ومميزة على الأقل وتحقّق من تقاطع الأضلاع.`); return; }
                update(changeRing(form, target, previous => ({ ...previous, closed: true })));
              }}>{ring.closed ? "الحلقة مغلقة" : "إغلاق الحلقة"}</button>
              {index > 0 && <button type="button" className="admin-button" onClick={() => update({
                ...form, polygons: form.polygons.map((rings, pi) => pi === part ? rings.filter((_, ri) => ri !== index) : rings),
              })}>إزالة الفتحة {index}</button>}
            </div>
            {ring.vertices.map((fields, vertex) => <div className="admin-stack admin-region-vertex" key={vertex}>
              <Coordinates value={fields} label={`الرأس ${vertex + 1}، الجزء ${part + 1}، ${title}`}
                onChange={next => update(changeRing(form, target, previous => ({ ...previous,
                  vertices: previous.vertices.map((item, offset) => offset === vertex ? next : item),
                })))} />
              <div className="admin-actions">
                <button type="button" className="admin-button" onClick={() => onMap({ ...target, kind: "move", vertex })}>نقل الرأس {vertex + 1} على الخريطة</button>
                <button type="button" className="admin-button" onClick={() => update(changeRing(form, target, previous => ({
                  ...previous, closed: previous.closed && previous.vertices.length > 3,
                  vertices: previous.vertices.filter((_, offset) => offset !== vertex),
                })))}>إزالة الرأس {vertex + 1}</button>
              </div>
            </div>)}
          </fieldset>;
        })}
      </fieldset>)}
      {error && <p role="alert" className="admin-field-error">{error}</p>}
    </fieldset>
  </>;
}
