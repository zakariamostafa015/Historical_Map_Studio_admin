import { useRef, useState } from "react";
import type { Position } from "../domain/data-values";
import { readRouteGeoJson, routeGeoJsonLimit } from "../domain/route-geojson";
import { endpointMatches, sameRoutePosition, type Location } from "../domain/routes";
import { formatCoordinates } from "../map/map-config";
import { ReferenceField } from "./workbench-fields";

export type RouteImportPart = { points: Position[]; start: string; end: string };

export function RouteImport({ places, onApply }: { places: Location[]; onApply: (parts: RouteImportPart[]) => void }) {
  const [parts, setParts] = useState<RouteImportPart[]>([]);
  const [error, setError] = useState("");
  const request = useRef(0);
  const options = (point: Position) => places.filter(place => endpointMatches(place, point))
    .map(place => ({ id: place.id, label: place.name.ar }));
  const complete = parts.length > 0 && parts.every(part => part.start && part.end);
  const gaps = parts.some((part, index) => index > 0 && part.start && parts[index - 1].end &&
    (part.start !== parts[index - 1].end || !sameRoutePosition(part.points[0], parts[index - 1].points.at(-1)!)));
  async function load(file?: File) {
    const token = ++request.current;
    setError("");
    setParts([]);
    if (!file) return;
    if (file.size > routeGeoJsonLimit) { setError("حجم الملف يتجاوز ٤ ميبيبايت."); return; }
    try {
      const parsed = readRouteGeoJson(await file.text());
      if (token !== request.current) return;
      if ("error" in parsed) { setError(parsed.error); return; }
      setParts(parsed.parts.map(points => ({ points, start: "", end: "" })));
    } catch {
      if (token === request.current) setError("تعذّر فتح الملف.");
    }
  }
  return <details className="admin-change">
    <summary>استيراد GeoJSON</summary>
    <label className="admin-field">ملف GeoJSON
      <input type="file" accept=".geojson,.json,application/geo+json,application/json" onChange={event => void load(event.target.files?.[0])} />
    </label>
    {error && <p role="alert" className="admin-field-error">{error}</p>}
    {parts.map(({ points, start, end }, index) => {
      const first = options(points[0]);
      const last = options(points.at(-1)!);
      const update = (values: Partial<RouteImportPart>) => setParts(current => current.map((item, i) => i === index ? { ...item, ...values } : item));
      return <fieldset key={index} className="admin-stack admin-detail-group">
        <legend>الجزء {index + 1} · {points.length} رؤوس</legend>
        <p><bdi dir="ltr">{formatCoordinates(points[0])}</bdi> ← <bdi dir="ltr">{formatCoordinates(points.at(-1)!)}</bdi></p>
        <ReferenceField label={`بداية الجزء ${index + 1}`} options={first} value={start} onChange={id => update({ start: id })} />
        <ReferenceField label={`نهاية الجزء ${index + 1}`} options={last} value={end} onChange={id => update({ end: id })} />
        {(!first.length || !last.length) && <p className="admin-field-error">أضف أو تحقّق من الموضع التاريخي عند طرف الخط قبل استيراده.</p>}
      </fieldset>;
    })}
    {gaps && <p className="admin-note">توجد أجزاء غير متصلة. أضف مرحلة غير مرسومة بين الأجزاء قبل حفظ المسار.</p>}
    {!!parts.length && <button type="button" className="admin-button" disabled={!complete} onClick={() => {
      onApply(parts);
      setParts([]);
    }}>إضافة الأجزاء بالترتيب المعروض</button>}
  </details>;
}
