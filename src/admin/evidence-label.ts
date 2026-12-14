import type { StudioDataset } from "../domain/studio-data";
import type { EvidenceUse } from "../domain/workbench";
import { collectionLabels } from "./record-discovery";

export function evidenceRecordLabel(use: EvidenceUse, dataset: StudioDataset) {
  const rows = dataset.collections;
  if (use.collection === "relationship-claims") {
    const claim = rows["relationship-claims"]?.find(row => row.id === use.id);
    if (claim) return [claim.fromPersonId, claim.toPersonId]
      .map(id => rows.characters.find(row => row.id === id)?.name.ar ?? id).join(" · ");
  }
  if (use.collection === "event-relations") {
    const link = rows["event-relations"]?.find(row => row.id === use.id);
    if (link) return [link.fromEventId, link.toEventId]
      .map(id => rows.events.find(row => row.id === id)?.title.ar ?? id).join(" ← ");
  }
  if (use.collection === "event-participants" || use.collection === "event-locations") {
    const link = rows[use.collection].find(item => item.id === use.id);
    if (link) {
      const event = rows.events.find(item => item.id === link.eventId)?.title.ar;
      const relation = "personId" in link ? rows.characters.find(item => item.id === link.personId)?.name.ar
        : rows.locations.find(item => item.id === link.locationId)?.name.ar;
      return [event, relation].filter(Boolean).join(" · ") || collectionLabels[use.collection];
    }
  }
  if (use.collection === "person-locations") {
    const link = rows["person-locations"].find(item => item.id === use.id);
    if (link) return [rows.characters.find(item => item.id === link.personId)?.name.ar,
      rows.locations.find(item => item.id === link.locationId)?.name.ar].filter(Boolean).join(" · ") || collectionLabels[use.collection];
  }
  if (use.collection === "route-segments" || use.collection === "route-event-links" || use.collection === "route-stop-event-links") {
    const link = rows[use.collection]?.find(item => item.id === use.id);
    if (link) {
      const route = rows.routes.find(item => item.id === link.routeId)?.title.ar;
      const subject = "eventId" in link ? rows.events.find(item => item.id === link.eventId)?.title.ar
        : [link.startLocationId, link.endLocationId].map(id => rows.locations.find(item => item.id === id)?.name.ar).filter(Boolean).join(" ← ");
      const stop = "stopKind" in link ? rows.locations.find(item => item.id === link.locationId)?.name.ar : undefined;
      return [route, subject, stop].filter(Boolean).join(" · ") || collectionLabels[use.collection];
    }
  }
  return use.name === use.id ? collectionLabels[use.collection] : use.name;
}

const fields: Record<string, string> = {
  citationIds: "الادعاء الرئيس", sourceId: "المصدر المرتبط", sourceIds: "المصادر المرجعية",
  biographyCitationIds: "السيرة", profile: "الملف الشخصي", biography: "السيرة المنسّقة", birth: "الميلاد", death: "الوفاة",
  participationCitationIds: "مشاركة الشخصية", summaryCitationIds: "ملخص الحدث",
  detailCitationIds: "تفاصيل الحدث", narrative: "قسم السرد", alternateNames: "الاسم التاريخي",
  boundaryEvidence: "أدلة الحدود", illustrativeBoundary: "سياق النطاق التوضيحي",
  modernReference: "المرجع الحديث", coordinateProvenance: "الإحداثيات التاريخية",
};

export function evidenceUseLabel(use: EvidenceUse, dataset: StudioDataset) {
  const field = fields[String(use.path[0])] ?? collectionLabels[use.collection];
  return [evidenceRecordLabel(use, dataset), field, typeof use.path[1] === "number" ? use.path[1] + 1 : undefined]
    .filter(Boolean).join(" · ");
}
