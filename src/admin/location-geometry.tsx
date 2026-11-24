import type { Position } from "../domain/data-values";
import { formatCoordinates } from "../map/map-config";
import { readLocationPoint, readLocationPolygon } from "./location-draft";
import { looksReversed, type CoordinateFields, type LocationForm, type MapTarget } from "./location-form";

export function LocationPointFields({ label, value, onChange, onMap, onPreview }: {
  label: string; value: CoordinateFields; onChange: (value: CoordinateFields) => void;
  onMap: () => void; onPreview: (value: Position) => void;
}) {
  const point = readLocationPoint(value.longitude, value.latitude);
  const invalid = !!(value.longitude.trim() && value.latitude.trim()) && !point;
  return (
    <fieldset className="admin-stack">
      <legend>{label} <bdi dir="ltr">WGS 84</bdi></legend>
      <div className="admin-style-fields">
        <label className="admin-field">خط الطول (شرق / غرب)
          <input dir="ltr" inputMode="decimal" value={value.longitude} aria-invalid={invalid}
            onChange={event => onChange({ ...value, longitude: event.target.value })} />
        </label>
        <label className="admin-field">خط العرض (شمال / جنوب)
          <input dir="ltr" inputMode="decimal" value={value.latitude} aria-invalid={invalid}
            onChange={event => onChange({ ...value, latitude: event.target.value })} />
        </label>
      </div>
      {invalid && <p role="status" className="admin-field-error">تحقّق من الترتيب والنطاق. خط الطول ±180° وخط العرض ±90°.</p>}
      {point && looksReversed(...point) && <p role="status" className="admin-note">النقطة خارج نطاق الخريطة الإقليمية. راجع ترتيب خط الطول والعرض.</p>}
      <div className="admin-actions">
        <button type="button" className="admin-button" onClick={onMap}>تحديد على الخريطة</button>
        <button type="button" className="admin-button" disabled={!point} onClick={() => { if (point) onPreview(point); }}>معاينة النقطة</button>
      </div>
    </fieldset>
  );
}

export function LocationAreaFields({ label, target, form, onChange, onMap, onPreview }: {
  label: string; target: "area" | "uncertainty"; form: LocationForm; onChange: (value: LocationForm) => void;
  onMap: (target: MapTarget) => void; onPreview: (geometry: NonNullable<ReturnType<typeof readLocationPolygon>>) => void;
}) {
  const area = readLocationPolygon(form[target]);
  return (
    <fieldset className="admin-stack">
      <legend>{label}</legend>
      <label className="admin-field">مضلع GeoJSON
        <textarea dir="ltr" rows={3} value={form[target]} aria-invalid={!!form[target].trim() && !area}
          onChange={event => onChange({ ...form, [target]: event.target.value, dirty: true })} />
      </label>
      <p className="admin-note">أدخل مضلعًا مغلقًا أو حدّد ثلاثة رؤوس أو أكثر على الخريطة.</p>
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
