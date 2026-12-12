import type { ReactNode, Ref } from "react";
import type { DatePoint, HistoricalDate } from "../domain/data-values";
import type { HistoricalLocation } from "../domain/location-appearance";
import type { StudioDataset } from "../domain/studio-data";
import { HistoricalEvidence } from "../shared/historical-evidence";
import { categoryName, locationAccuracy, locationConfidence } from "../map/location-presentation";

function formatPoint(point: DatePoint) {
  return [point.year, "month" in point ? point.month : null, "day" in point ? point.day : null].filter(part => part !== null).join(" / ");
}

function periodText(date?: HistoricalDate) {
  if (!date || date.kind === "unknown") return date?.originalText || "غير معروفة";
  const extent = date.kind === "point" ? formatPoint(date.date) : `${formatPoint(date.start)} – ${formatPoint(date.end)}`;
  const certainty = { stated: "", approximate: " (تقريبي)", disputed: " (مختلف عليه)", unknown: " (غير مؤكد)" }[date.certainty];
  return `${date.originalText || extent} · ${date.calendar === "hijri" ? "هجري" : "ميلادي"}${certainty}`;
}

export function LocationDetails({ record, dataset, onClose, onFocus, heading, children }: {
  record: HistoricalLocation;
  dataset: StudioDataset;
  onClose: () => void;
  onFocus?: () => void;
  heading: Ref<HTMLHeadingElement>;
  children?: ReactNode;
}) {
  const aliases = dataset.collections["location-names"].filter(alias => alias.locationId === record.id);
  const historical = [...new Set([...record.citationIds, ...(record.coordinateProvenance?.citationIds ?? []),
    ...aliases.flatMap(alias => alias.citationIds)])];

  const referenceEvidence = record.modernReference?.citationIds ?? [];
  return <section className="map-location-details" aria-label="تفاصيل الموقع التاريخي">
    <div className="map-location-actions">
      <h2 ref={heading} tabIndex={-1} dir="auto">{record.name.ar}</h2>
      <button type="button" className="map-action" onClick={onClose}>إغلاق تفاصيل الموقع</button>
    </div>
    {record.name.en && <p lang="en" dir="ltr" className="map-location-alt">{record.name.en}</p>}
    <dl>
      <dt>الفئة</dt><dd><bdi>{categoryName(record.featureType)}</bdi></dd>
      <dt>الفترة</dt><dd dir="auto">{periodText(record.validDuring)}</dd>
      <dt>درجة التوثيق</dt><dd>{locationConfidence[record.confidence]}</dd>
      <dt>دقة الموضع</dt><dd>{locationAccuracy[record.accuracy]}</dd>
      {record.coordinateProvenance && <><dt>مصدر الإحداثيات</dt><dd dir="auto">{record.coordinateProvenance.description}</dd></>}
    </dl>
    {record.notes && <p dir="auto">{record.notes.ar}</p>}
    {!record.geometry && <p>الموضع التاريخي غير معروف.</p>}
    {onFocus && <button type="button" className="map-action" onClick={onFocus}>عرض الموقع على الخريطة</button>}
    <h3>الاستشهادات التاريخية</h3>
    <HistoricalEvidence ids={historical} dataset={dataset} />
    {referenceEvidence.length > 0 && <details><summary>استشهادات المرجع الحديث</summary>
      <HistoricalEvidence ids={referenceEvidence} dataset={dataset} />
    </details>}
    {children}
  </section>;
}
