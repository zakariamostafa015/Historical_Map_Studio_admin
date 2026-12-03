import { useId } from "react";
import type { Position } from "../domain/data-values";
import { formatCoordinates } from "../map/map-config";
import { readDecimal, readLocationPoint, readLocationPolygon } from "./location-draft";
import { looksReversed, type CoordinateFields, type LocationForm, type MapTarget } from "./location-form";

export function LocationPointFields({ label, value, onChange, onMap, onPreview }: {
  label: string; value: CoordinateFields; onChange: (value: CoordinateFields) => void;
  onMap: () => void; onPreview: (value: Position) => void;
}) {
  const point = readLocationPoint(value.longitude, value.latitude);
  const invalid = !!(value.longitude.trim() || value.latitude.trim()) && !point;
  const longitude = readDecimal(value.longitude);
  const latitude = readDecimal(value.latitude);
  const zero = longitude === 0 && latitude === 0;
  const badLongitude = invalid && (longitude === undefined || Math.abs(longitude) > 180 || zero);
  const badLatitude = invalid && (latitude === undefined || Math.abs(latitude) > 90 || zero);
  const errorId = useId();
  return (
    <fieldset className="admin-stack" data-studio-field="coordinates">
      <legend>{label} <bdi dir="ltr">WGS 84</bdi></legend>
      <div className="admin-style-fields">
        <label className="admin-field">خط الطول (شرق / غرب)
          <input dir="ltr" inputMode="decimal" value={value.longitude} aria-invalid={badLongitude} aria-describedby={badLongitude ? errorId : undefined}
            onChange={event => onChange({ ...value, longitude: event.target.value })} />
        </label>
        <label className="admin-field">خط العرض (شمال / جنوب)
          <input dir="ltr" inputMode="decimal" value={value.latitude} aria-invalid={badLatitude} aria-describedby={badLatitude ? errorId : undefined}
            onChange={event => onChange({ ...value, latitude: event.target.value })} />
        </label>
      </div>
      {invalid && <p id={errorId} className="admin-field-error">أدخل الإحداثيين ضمن النطاق. خط الطول ±180° وخط العرض ±90°.</p>}
      {point && looksReversed(...point) && <p role="status" className="admin-note">النقطة خارج نطاق الخريطة الإقليمية. راجع ترتيب خط الطول والعرض.</p>}
      <div className="admin-actions">
        <button type="button" className="admin-button" onClick={onMap}>تحديد على الخريطة</button>
        <button type="button" className="admin-button" disabled={!point} onClick={() => { if (point) onPreview(point); }}>معاينة النقطة</button>
      </div>
    </fieldset>
  );
}

function editableRings(raw: string) {
  if (!raw.trim()) return [];
  try {
    const value = JSON.parse(raw);
    if (value?.type !== "Polygon" || !Array.isArray(value.coordinates)) return;
    const rings = value.coordinates as unknown[];
    if (!rings.every(Array.isArray)) return;
    return rings.map(ring => {
      if (!ring.every(point => Array.isArray(point) && point.length === 2 &&
        point.every(item => typeof item === "number" || typeof item === "string"))) throw new Error();
      const closed = ring.length > 2 && JSON.stringify(ring[0]) === JSON.stringify(ring.at(-1));
      return (closed ? ring.slice(0, -1) : ring).map(point => point.map(String) as [string, string]);
    });
  } catch { /* The raw editor keeps incomplete input available. */ }
}

export function LocationAreaFields({ label, target, form, onChange, onMap, onPreview }: {
  label: string; target: "area" | "uncertainty"; form: LocationForm; onChange: (value: LocationForm) => void;
  onMap: (target: MapTarget) => void; onPreview: (geometry: NonNullable<ReturnType<typeof readLocationPolygon>>) => void;
}) {
  const area = readLocationPolygon(form[target]);
  const invalid = !!form[target].trim() && !area;
  const help = useId();
  const rings = editableRings(form[target]);
  function write(next: [string, string][][]) {
    const coordinates = next.map(ring => {
      const vertices = ring.map(point => point.map(raw => readDecimal(raw) ?? raw));
      return vertices.length < 3 ? vertices : [...vertices, vertices[0]];
    });
    onChange({ ...form, [target]: next.length ? JSON.stringify({ type: "Polygon", coordinates }) : "", dirty: true });
  }
  return (
    <fieldset className="admin-stack">
      <legend>{label}</legend>
      {rings?.map((ring, index) => <fieldset key={index} className="admin-stack" data-studio-index={index}>
        <legend>{index ? "فتحة " + index : "الحلقة الخارجية"}</legend>
        {ring.map((point, vertex) => <div key={vertex} className="admin-stack">
          <div className="admin-style-fields">
            {["خط الطول", "خط العرض"].map((coordinate, axis) => <label key={coordinate} className="admin-field">
              {coordinate} · الرأس {vertex + 1}
              <input dir="ltr" inputMode="decimal" value={point[axis]} onChange={event => write(rings.map((other, r) =>
                index !== r ? other : ring.map((previous, v) => v !== vertex ? previous
                  : axis === 0 ? [event.target.value, previous[1]] : [previous[0], event.target.value])))} />
            </label>)}
          </div>
          <button type="button" className="admin-button" onClick={() => write(rings.map((other, r) =>
            r === index ? ring.filter((_, v) => v !== vertex) : other))}>إزالة الرأس {vertex + 1}</button>
        </div>)}
        <div className="admin-actions">
          <button type="button" className="admin-button" onClick={() => write(rings.map((other, r) =>
            r === index ? [...ring, ["", ""]] : other))}>إضافة رأس بالإحداثيات</button>
          {index > 0 && <button type="button" className="admin-button" onClick={() => write(rings.filter((_, r) => r !== index))}>إزالة الفتحة</button>}
        </div>
      </fieldset>)}
      {rings && <button type="button" className="admin-button" onClick={() => write([...rings, [["", ""]]])}>
        {rings.length ? "إضافة فتحة" : "إدخال الإحداثيات يدويًا"}
      </button>}
      <details className="admin-change" open={!rings || undefined}>
        <summary>إحداثيات GeoJSON المتقدمة</summary>
        <label className="admin-field" data-studio-field="coordinates">مضلع GeoJSON
          <textarea dir="ltr" rows={3} value={form[target]} aria-invalid={invalid} aria-describedby={help}
            onChange={event => onChange({ ...form, [target]: event.target.value, dirty: true })} />
        </label>
      </details>
      <p id={help} className={invalid ? "admin-field-error" : "admin-note"}>أدخل ثلاثة رؤوس صالحة ومميزة على الأقل لكل حلقة.</p>
      <div className="admin-actions">
        <button type="button" className="admin-button" onClick={() => onMap(target)}>رسم مضلع على الخريطة</button>
        <button type="button" className="admin-button" disabled={!area} onClick={() => { if (area) onPreview(area); }}>معاينة المضلع</button>
      </div>
    </fieldset>
  );
}

export function DrawnVertices({ vertices, onUndo, onFinish, onCancel }: {
  vertices: Position[]; onUndo: () => void; onFinish: () => void; onCancel: () => void;
}) {
  return (
    <div className="admin-actions" role="group" aria-label="رسم المضلع">
      <p role="status">{vertices.length} رؤوس{vertices.length > 0 && <> · <bdi dir="ltr">{formatCoordinates(vertices.at(-1)!)}</bdi></>}</p>
      <button type="button" className="admin-button" disabled={!vertices.length} onClick={onUndo}>تراجع عن آخر رأس</button>
      <button type="button" className="admin-button" disabled={vertices.length < 3} onClick={onFinish}>إغلاق المضلع</button>
      <button type="button" className="admin-button" onClick={onCancel}>إلغاء الرسم</button>
    </div>
  );
}
