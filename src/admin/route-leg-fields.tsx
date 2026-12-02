import { useState } from "react";
import { endpointMatches, illustrativeRouteWarning, travelModeNames, type Leg, type Location } from "../domain/routes";
import { routeCrossesOcean } from "../domain/route-water";
import type { Area } from "../domain/data-values";
import type { StudioDataset } from "../domain/studio-data";
import { newVertex, vertexPosition, type RouteMapTarget, type VertexForm } from "./route-form";
import { ClaimChoices, ConfidenceField, LocalizedFields, ReferenceField, TextField } from "./workbench-fields";

export function optionalRouteText(value: { ar: string; en?: string }) {
  return value.ar.trim() || value.en?.trim() ? value : undefined;
}

export function moveItem<T>(items: T[], index: number, step: number) {
  const next = items.slice();
  const other = index + step;
  if (other >= 0 && other < next.length) [next[index], next[other]] = [next[other], next[index]];
  return next;
}

export function NamedStop({ label, dataset, value, onChange }: {
  label: string; dataset: StudioDataset; value: string; onChange: (id: string) => void;
}) {
  return <ReferenceField label={label} options={dataset.collections.locations.map(place => ({
    id: place.id, label: place.name.ar + (place.geometry ? "" : " · الموضع غير معروف"),
  }))} value={value} onChange={onChange} />;
}

function VertexList({ legId, vertices, dataset, onChange, onMap, onSplit }: {
  legId: string; vertices: VertexForm[]; dataset: StudioDataset; onChange: (vertices: VertexForm[]) => void;
  onMap: (target: RouteMapTarget) => void; onSplit?: (index: number, place: Location) => void;
}) {
  const [selection, setSelection] = useState("");
  const [placeId, setPlaceId] = useState("");
  const selected = vertices.findIndex(vertex => vertex.record.id === selection);
  const point = selected >= 0 ? vertexPosition(vertices[selected]) : undefined;
  const place = dataset.collections.locations.find(item => item.id === placeId);
  const update = (index: number, vertex: VertexForm) => onChange(vertices.map((item, i) => i === index ? vertex : item));
  const historicalPoint = place?.geometry?.type === "Point" && (place.coordinateProvenance?.citationIds.length || place.citationIds.length) ?
    place.geometry.coordinates : undefined;
  return <fieldset className="admin-stack route-vertices">
    <legend>رؤوس الخط بالترتيب</legend>
    <div className="admin-actions">
      <button type="button" className="admin-button" onClick={() => onChange([...vertices, newVertex()])}>إضافة رأس بالإحداثيات</button>
      <button type="button" className="admin-button" onClick={() => onMap({ legId })}>إضافة وتحريك الرؤوس على الخريطة</button>
    </div>
    {vertices.map((vertex, i) => <div key={vertex.record.id} className="admin-stack admin-detail-group" data-studio-record={vertex.record.id}
      data-studio-related={"route-waypoints:" + vertex.record.id}>
      <div className="admin-actions">
        <strong>الرأس {i + 1}</strong>
        {vertex.record.locationId && <span><bdi>{dataset.collections.locations.find(row => row.id === vertex.record.locationId)?.name.ar}</bdi></span>}
      </div>
      <div className="admin-style-fields">
        <TextField label={`خط طول الرأس ${i + 1}`} value={vertex.fields[0]} ltr onChange={longitude => update(i,
          { ...vertex, fields: [longitude, vertex.fields[1]], record: { ...vertex.record, locationId: undefined } })} />
        <TextField label={`خط عرض الرأس ${i + 1}`} value={vertex.fields[1]} ltr onChange={latitude => update(i,
          { ...vertex, fields: [vertex.fields[0], latitude], record: { ...vertex.record, locationId: undefined } })} />
      </div>
      <div className="admin-actions">
        <button type="button" className="admin-button" aria-label={`تقديم الرأس ${i + 1}`} disabled={!i}
          onClick={() => onChange(moveItem(vertices, i, -1))}>تقديم</button>
        <button type="button" className="admin-button" aria-label={`تأخير الرأس ${i + 1}`} disabled={i === vertices.length - 1}
          onClick={() => onChange(moveItem(vertices, i, 1))}>تأخير</button>
        <button type="button" className="admin-button" onClick={() => onMap({ legId, vertexId: vertex.record.id })}>تحديد موضع الرأس على الخريطة</button>
        <button type="button" className="admin-button" aria-label={`إزالة الرأس ${i + 1}`}
          onClick={() => onChange(vertices.filter(item => item.record.id !== vertex.record.id))}>إزالة</button>
      </div>
    </div>)}
    {vertices.length > 0 && <details className="admin-change">
      <summary>{onSplit ? "التقاط إحداثيات موقع أو تقسيم المرحلة" : "التقاط إحداثيات موقع"}</summary>
      <ReferenceField label="اختر رأسًا" value={selection} options={vertices.map((vertex, i) => ({
        id: vertex.record.id, label: `الرأس ${i + 1}`,
      }))} onChange={setSelection} />
      <NamedStop label="الموقع التاريخي" dataset={dataset} value={placeId} onChange={setPlaceId} />
      <div className="admin-actions">
        <button type="button" className="admin-button" disabled={selected === -1 || !historicalPoint}
          onClick={() => {
            if (!historicalPoint || !place || selected === -1) return;
            const vertex = vertices[selected];
            update(selected, { ...vertex, fields: [String(historicalPoint[0]), String(historicalPoint[1])],
              record: { ...vertex.record, locationId: place.id } });
          }}>استخدام نقطة الموقع التاريخية</button>
        {onSplit && <button type="button" className="admin-button" disabled={selected <= 0 || selected >= vertices.length - 1 ||
          !point || !place || !endpointMatches(place, point)} onClick={() => { if (place) onSplit(selected, place); }}>تقسيم المرحلة عند هذا الموقع</button>}
      </div>
    </details>}
  </fieldset>;
}

export function LegFields<T extends Leg>({ leg, vertices, dataset, ocean, onChange, onVertices, onMap, onSplit, lockedStops, illustrativeRoute }: {
  leg: T; vertices: VertexForm[]; dataset: StudioDataset; ocean: Area[] | null | undefined;
  onChange: (leg: T) => void; onVertices: (vertices: VertexForm[]) => void; onMap: (target: RouteMapTarget) => void;
  onSplit?: (index: number, place: Location) => void; lockedStops?: boolean; illustrativeRoute?: boolean;
}) {
  const points = vertices.map(vertexPosition);
  const valid = points.length > 1 && points.every(point => point !== undefined);
  const water = leg.status === "drawn" && leg.travelMode !== "sea" && valid && ocean && routeCrossesOcean(points, ocean);
  return <>
    <div className="admin-style-fields">
      {lockedStops ? <p>محطتا الأصل المشترك ثابتتان. عدّل المحطات في نسخة مستقلة عند الحاجة.</p> : <>
        <NamedStop label="بداية المرحلة" dataset={dataset} value={leg.startLocationId} onChange={startLocationId => onChange({ ...leg, startLocationId })} />
        <NamedStop label="نهاية المرحلة" dataset={dataset} value={leg.endLocationId} onChange={endLocationId => onChange({ ...leg, endLocationId })} />
      </>}
      <label className="admin-field">حالة الرسم
        <select value={leg.status} onChange={event => onChange({ ...leg, status: event.target.value as "drawn" | "undrawn" })}>
          <option value="undrawn">مرحلة غير مرسومة</option><option value="drawn">مرحلة مرسومة يدويًا</option>
        </select>
      </label>
      <label className="admin-field">وسيلة العبور
        <select value={leg.travelMode ?? "unknown"} onChange={event => onChange({ ...leg, travelMode: event.target.value as Leg["travelMode"] })}>
          {Object.entries(travelModeNames).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <ConfidenceField value={leg.confidence} onChange={confidence => onChange({ ...leg, confidence })} />
    </div>
    <LocalizedFields label="ملاحظة البحث للمرحلة" value={leg.explanation} optional area
      onChange={value => onChange({ ...leg, explanation: optionalRouteText(value) })} />
    <ClaimChoices dataset={dataset} label="استشهادات المرحلة" ids={leg.citationIds} onChange={citationIds => onChange({ ...leg, citationIds })} />
    {leg.status === "drawn" && <>
      {(illustrativeRoute || leg.confidence === "illustrative") && <p className="admin-note map-route-warning">{illustrativeRouteWarning}</p>}
      {water && <p className="admin-notice" role="status">قد يمر الخط بمياه مفتوحة وفق مرجع Natural Earth الحديث والتقريبي. راجع وسيلة العبور ومصادرها.</p>}
      {ocean === null && leg.travelMode !== "sea" && <p className="admin-note">تعذّر تحميل المرجع التقريبي للمياه.</p>}
      <VertexList legId={leg.id} vertices={vertices} dataset={dataset} onChange={onVertices} onMap={onMap} onSplit={onSplit} />
    </>}
  </>;
}
