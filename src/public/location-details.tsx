import type { ReactNode, Ref } from "react";
import type { DatePoint, HistoricalDate } from "../domain/data-values";
import type { HistoricalLocation } from "../domain/location-appearance";
import type { StudioDataset } from "../domain/studio-data";
import { HistoricalEvidence } from "../shared/historical-evidence";
import { HomeVisual } from "../shared/home-features";
import { LocationSymbol } from "../map/location-symbol";
import { categoryName, locationAccuracy, locationConfidence } from "../map/location-presentation";
import { publicMediaUrl, type HomeArtwork } from "../domain/home-curation";

function formatPoint(point: DatePoint) {
  return [point.year, "month" in point ? point.month : null, "day" in point ? point.day : null].filter(part => part !== null).join(" / ");
}

function periodText(date?: HistoricalDate) {
  if (!date || date.kind === "unknown") return date?.originalText || "غير معروفة";
  const extent = date.kind === "point" ? formatPoint(date.date) : `${formatPoint(date.start)} – ${formatPoint(date.end)}`;
  const certainty = { stated: "", approximate: " (تقريبي)", disputed: " (مختلف عليه)", unknown: " (غير مؤكد)" }[date.certainty];
  return `${date.originalText || extent} · ${date.calendar === "hijri" ? "هجري" : "ميلادي"}${certainty}`;
}

export function LocationDetails({ record, dataset, onClose, onFocus, heading, children, onCollapse, displayName, artwork, allowImages = false }: {
  record: HistoricalLocation;
  dataset: StudioDataset;
  onClose: () => void;
  onFocus?: () => void;
  onCollapse?: () => void;
  displayName?: { label: string; approximate: boolean };
  artwork?: HomeArtwork;
  allowImages?: boolean;
  heading: Ref<HTMLHeadingElement>;
  children?: ReactNode;
}) {
  const aliases = dataset.collections["location-names"].filter(alias => alias.locationId === record.id);
  const historical = [...new Set(record.citationIds)];
  const positionEvidence = record.coordinateProvenance?.citationIds ?? [];
  const referenceEvidence = record.modernReference?.citationIds ?? [];
  const mediaLinks = dataset.collections.media.flatMap(asset => {
    const url = asset.allowPublicLink && asset.editorialStatus !== "rejected" && record.mediaIds?.includes(asset.id) && publicMediaUrl(asset.url);
    return url ? [{ asset, url }] : [];
  });
  return <section className="map-location-details" aria-label="تفاصيل الموقع التاريخي">
    <div className="map-location-actions">
      <LocationSymbol category={record.featureType} />
      <h2 ref={heading} tabIndex={-1} dir="auto">{displayName?.label ?? record.name.ar}</h2>
      {onCollapse && <button type="button" className="map-action" onClick={onCollapse}>طي التفاصيل</button>}
    </div>
    {record.name.en && <p lang="en" dir="ltr" className="map-location-alt">{record.name.en}</p>}
    {displayName && <p>الاسم في السنة المعروضة{displayName.approximate ? " · تحديد تقريبي" : ""}</p>}
    {artwork?.media && <div className="atlas-place-media"><HomeVisual artwork={artwork} allowImages={allowImages} /></div>}
    <dl>
      <dt>الفئة</dt><dd><bdi>{categoryName(record.featureType)}</bdi></dd>
      <dt>الفترة</dt><dd dir="auto">{periodText(record.validDuring)}</dd>
      <dt>درجة التوثيق</dt><dd>{locationConfidence[record.confidence]}</dd>
      <dt>دقة الموضع</dt><dd>{locationAccuracy[record.accuracy]}</dd>
    </dl>
    {record.notes && <p dir="auto">{record.notes.ar}</p>}
    {!record.geometry && <p>الموضع التاريخي غير معروف.</p>}
    {onFocus && <button type="button" className="map-action" onClick={onFocus}>عرض الموقع على الخريطة</button>}
    <details className="atlas-place-evidence"><summary>الشواهد التاريخية</summary>
      <HistoricalEvidence ids={historical} dataset={dataset} />
    </details>
    {record.coordinateProvenance && <details className="atlas-place-evidence"><summary>دليل الموضع التاريخي</summary>
      <p dir="auto">{record.coordinateProvenance.description}</p>
      <HistoricalEvidence ids={positionEvidence} dataset={dataset} />
    </details>}
    {record.modernReference && <details className="atlas-place-evidence"><summary>المرجع الحديث</summary>
      <p dir="auto">{record.modernReference.name.ar}</p>
      <HistoricalEvidence ids={referenceEvidence} dataset={dataset} />
    </details>}
    {aliases.length > 0 && <details className="atlas-place-evidence"><summary>الأسماء التاريخية والبديلة</summary>
      <ul>{aliases.map(alias => <li key={alias.id}><bdi>{alias.name}</bdi> · {periodText(alias.validDuring)}
        {alias.citationIds.length > 0 && <HistoricalEvidence ids={alias.citationIds} dataset={dataset} compact />}</li>)}</ul>
    </details>}
    {mediaLinks.length > 0 && <details className="atlas-place-evidence"><summary>الوسائط والإسناد</summary>
      <ul>{mediaLinks.map(({ asset, url }) => <li key={asset.id}><a href={url} target="_blank" rel="noreferrer">{asset.title.ar}</a>
        <p dir="auto">{asset.attribution} · {asset.rights}</p></li>)}</ul>
    </details>}
    {children}
    <button type="button" className="map-action" onClick={onClose}>إغلاق تفاصيل الموقع</button>
  </section>;
}
