import type { ReactNode } from "react";
import { canonicalJson, recordContent, type RecordDiff } from "../domain/data-transfer";
import { characterProfileSchema } from "../domain/biography";
import { BiographyDocument } from "../shared/character-profile";
import { recordDependencies } from "../domain/dataset-maintenance";
import { recordReferences, type DataIssue } from "../domain/data-validation";
import { historicalDate } from "../domain/data-values";
import { categoryNames, confidenceNames, historicalDateText } from "../domain/history-presentation";
import { safeWebLink } from "../domain/narrative";
import type { SharedLegConfirmation } from "../domain/route-publication";
import { collectionNames, collectionRecords, type CollectionName, type StudioDataset, type StudioRecord } from "../domain/studio-data";
import { citationFields, workbenchRecordName } from "../domain/workbench";
import { editorialLabels, entityKey } from "./admin-entities";
import { collectionLabels } from "./record-discovery";
import { roleLabels } from "./record-roles";

const fieldLabels: Record<string, string> = {
  name: "الاسم", label: "التسمية", title: "العنوان", category: "الفئة", featureType: "نوع الموقع",
  date: "التاريخ", validDuring: "الفترة التاريخية", era: "العصر", confidence: "درجة اليقين", accuracy: "دقة الموقع",
  notes: "الملاحظات", aliases: "الأسماء الأخرى", alternateNames: "الأسماء التاريخية", biography: "السيرة",
  biographyUrl: "رابط السيرة", profile: "الملف الشخصي", birth: "الميلاد", death: "الوفاة",
  content: "النص", paragraphs: "فقرات الاقتباس", items: "بنود القائمة", ar: "العربية", en: "الإنجليزية",
  summary: "الملخص", detail: "التفاصيل", narrative: "السرد",
  personId: "الشخصية", eventId: "الحدث", locationId: "الموقع", role: "الدور", routeId: "الرحلة",
  fromPersonId: "الطرف الأول", toPersonId: "الطرف الآخر", parentRole: "صفة الوالد",
  fromEventId: "الحدث الذي يبدأ منه الرابط", toEventId: "الحدث المشار إليه",
  disputeId: "مجموعة الأقوال المتعارضة", originalText: "لفظ المصدر",
  segmentId: "المرحلة", segmentIds: "ترتيب المراحل", startLocationId: "موقع البداية", endLocationId: "موقع النهاية",
  waypointIds: "ترتيب الرؤوس", sequence: "الترتيب", sharedLegId: "المرحلة المشتركة", sharedDirection: "اتجاه المرحلة",
  variantOfRouteId: "الرحلة الأصلية", regionIds: "الأقاليم", mediaIds: "الوسائط", regionGroupId: "مجموعة الإقليم",
  interpretation: "نوع التوثيق", travelMode: "وسيلة السفر", status: "حالة الرسم", explanation: "التفسير",
  movementContext: "سياق الرحلة", allowAnimation: "السماح بتشغيل الرحلة", visible: "الظهور",
  geometry: "الهندسة التاريخية", position: "إحداثيات الرأس", centroid: "نقطة المرجع الحديث",
  coordinateProvenance: "دليل الإحداثيات التاريخية", modernReference: "المرجع الحديث", description: "الوصف",
  labelAnchor: "موضع تسمية الإقليم", uncertaintyRadiusMeters: "نطاق عدم اليقين بالأمتار",
  uncertaintyArea: "مساحة عدم اليقين", boundaryEvidence: "دليل الحدود", illustrativeBoundary: "سياق الحدود التصورية",
  citationIds: "استشهادات الادعاء", contextCitationIds: "استشهادات السياق", participationCitationIds: "أدلة المشاركة",
  biographyCitationIds: "استشهادات السيرة", summaryCitationIds: "استشهادات الملخص", detailCitationIds: "استشهادات التفاصيل",
  sourceId: "المصدر", sourceIds: "المصادر", claim: "الادعاء المدعوم", locator: "الموضع في المصدر", quote: "النص المقتبس",
  source: "المعرّف الخارجي", primary: "السجل الأساسي", dependents: "السجلات التابعة", rationale: "سبب المطابقة",
  catalog: "الفهرس", collection: "المجموعة", id: "المعرّف",
  kind: "النوع", authors: "المؤلفون", publisher: "الناشر", publicationDate: "تاريخ النشر", edition: "الطبعة",
  url: "الرابط", rights: "الحقوق", attribution: "نسبة العمل", attributionUrl: "رابط نسبة العمل",
  lastCheckedAt: "آخر تحقق", restrictions: "قيود الاستخدام", allowPublicLink: "السماح بالرابط العام",
  language: "اللغة", script: "نظام الكتابة", appearance: "المظهر", raster: "أداء ألوان الخريطة",
  mapId: "خريطة الأساس", overlayTint: "صبغة الخريطة", seaTint: "صبغة البحر", region: "مظهر الإقليم", layers: "الطبقات",
  locationAppearance: "مظهر المواقع", atlasDisplay: "عرض الأطلس", defaultMapId: "الخريطة الافتراضية",
  mapStyleIdsByMode: "أنماط الخرائط الافتراضية", defaultMapStyleId: "نمط الخريطة الافتراضي",
  defaultLabelStyleId: "نمط التسميات الافتراضي", labelStyleId: "نمط التسمية", color: "اللون", opacity: "العتامة",
  size: "الحجم", fill: "التعبئة", border: "الحد", fillOpacity: "عتامة التعبئة", borderOpacity: "عتامة الحد",
  softBorder: "حد ناعم", dash: "نمط الخط", labelColor: "لون التسمية", labelOpacity: "عتامة التسمية",
  labelSize: "حجم التسمية", haloColor: "لون الهالة", haloWidth: "عرض الهالة", fontFamily: "الخط",
  fontWeight: "وزن الخط", alignment: "المحاذاة", collision: "تداخل التسميات", minZoom: "أدنى مستوى تكبير",
  maxZoom: "أقصى مستوى تكبير", brightnessMin: "أدنى سطوع", brightnessMax: "أقصى سطوع", contrast: "التباين",
  saturation: "التشبع", hueRotate: "تدوير اللون", mode: "نوع الخريطة", calendar: "التقويم", timelineMode: "نمط الخط الزمني",
  editorialStatus: "حالة السجل", reviewer: "المراجع", recordRevision: "مراجعة السجل", recordId: "السجل",
  bounds: "حدود الخريطة", cameraBounds: "حدود الكاميرا", license: "الترخيص", nativeDetailZoom: "دقة الخريطة الأصلية",
};

const terms: Record<string, string> = {
  ...confidenceNames, ...editorialLabels, ...categoryNames,
  precise: "دقيق", "stops-only": "محطات بلا خط مرسوم", sea: "بحري", land: "برّي",
  drawn: "مرسومة", undrawn: "بلا خط مرسوم", shared: "مشتركة", forward: "الاتجاه الأصلي", reverse: "اتجاه معاكس",
  historical: "تاريخية", reference: "مرجعية", hijri: "هجري", gregorian: "ميلادي",
  ...roleLabels, participant: "مشارك", witness: "شاهد", leader: "قائد",
  nearby: "بالقرب من الحدث", origin: "نقطة البداية",
  residence: "إقامة", visit: "زيارة", stop: "محطة",
  parentage: "نسب", spouse: "زواج", father: "الأب", mother: "الأم",
};

const locatorNames = {
  page: "صفحة", section: "قسم", narration: "رواية", "archive-id": "معرّف أرشيفي",
  "dataset-version": "إصدار البيانات", url: "رابط",
};

type RecordLink = { collection: CollectionName; id: string };

export function reviewSnapshot(label: string, dataset: StudioDataset, overlay: RecordDiff[] = []) {
  const records = new Map<string, StudioRecord>();
  for (const collection of collectionNames) {
    for (const record of collectionRecords(dataset, collection)) records.set(entityKey(collection, record.id), record);
  }
  for (const { collection, id, after } of overlay) {
    const key = entityKey(collection, id);
    if (after) records.set(key, after);
    else records.delete(key);
  }
  return { label, dataset, records };
}

export type ReviewSnapshot = ReturnType<typeof reviewSnapshot>;
export type ComparisonPair = { before: ReviewSnapshot; after: ReviewSnapshot };
export type ReviewIssueHandler = (issue: DataIssue) => void;

function snapshotRecord(snapshot: ReviewSnapshot, { collection, id }: RecordLink) {
  return snapshot.records.get(entityKey(collection, id));
}

export function reviewRecordName(snapshot: ReviewSnapshot, link: RecordLink, record = snapshotRecord(snapshot, link)): string {
  if (!record) return link.id;
  const name = workbenchRecordName(record);
  if (name !== link.id) return name;
  function related(collection: CollectionName, id: string) {
    const row = snapshotRecord(snapshot, { collection, id });
    return row ? workbenchRecordName(row) : id;
  }
  if ("startLocationId" in record && "endLocationId" in record) {
    return [related("locations", record.startLocationId), related("locations", record.endLocationId)].join(" · ");
  }
  if ("primary" in record) return `${record.source.id} ← ${related(record.primary.collection, record.primary.id)}`;
  if ("fromPersonId" in record) return [related("characters", record.fromPersonId), related("characters", record.toPersonId)].join(" · ");
  if ("fromEventId" in record) return [related("events", record.fromEventId), related("events", record.toEventId)].join(" ← ");
  const subjects = [
    "eventId" in record && related("events", record.eventId),
    "personId" in record && related("characters", record.personId),
    "locationId" in record && record.locationId && related("locations", record.locationId),
    "routeId" in record && related("routes", record.routeId),
  ].filter(Boolean);
  if (subjects.length) return subjects.join(" · ");
  if (link.collection === "route-waypoints" && "sequence" in record) return "رأس " + record.sequence;
  return collectionLabels[link.collection];
}

export function reviewFieldName(path: DataIssue["path"]) {
  const names = path.flatMap(part => typeof part === "number" ? [String(part + 1)]
    : Object.hasOwn(fieldLabels, part) ? [fieldLabels[part]] : []);
  return names.length ? names.join(" · ") : "بيانات السجل";
}

function plain(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function scalar(value: unknown, field: string): ReactNode {
  if (value === undefined) return "غير مُدخل";
  if (value === null) return /geometry|uncertaintyArea|centroid|labelAnchor/.test(field) ? "لا توجد هندسة مسجلة" : "غير محدد";
  if (value === "") return "نص فارغ";
  if (typeof value === "boolean") return field === "visible" ? (value ? "ظاهر" : "مخفي") : (value ? "نعم" : "لا");
  if (typeof value === "string" && Object.hasOwn(terms, value) &&
      ["category", "confidence", "accuracy", "editorialStatus", "interpretation", "travelMode", "status", "sharedDirection", "mode", "calendar", "role"].includes(field)) return terms[value];
  if (typeof value === "string" || typeof value === "number") return <bdi>{value}</bdi>;
  if (Array.isArray(value)) {
    if (!value.length) return "قائمة فارغة";
    if (field === "position") return <Coordinates value={value} />;
    return <ol>{value.map((entry, index) => <li key={index}>{scalar(entry, field)}</li>)}</ol>;
  }
  if (!plain(value)) return "غير محدد";
  if (typeof value.ar === "string") return <><bdi>{value.ar}</bdi>{typeof value.en === "string" && <bdi lang="en">{value.en}</bdi>}</>;
  if (typeof value.kind === "string" && "calendar" in value) {
    const date = historicalDate.safeParse(value);
    if (date.success) return <><bdi>{historicalDateText(date.data)}</bdi>{date.data.originalText && <small><bdi>{date.data.originalText}</bdi></small>}</>;
  }
  if (value.type === "Point" && Array.isArray(value.coordinates)) return <Coordinates value={value.coordinates} />;
  if (value.type === "LineString" && Array.isArray(value.coordinates)) return <>خط من {value.coordinates.length} رؤوس</>;
  if (value.type === "Polygon" && Array.isArray(value.coordinates)) return <>مضلع من {value.coordinates.length} حلقات</>;
  if (value.type === "MultiPolygon" && Array.isArray(value.coordinates)) return <>{value.coordinates.length} مضلعات</>;
  if (!Object.keys(value).length) return "لا توجد إعدادات";
  return <dl className="admin-review-properties">{Object.entries(value).map(([key, entry]) =>
    <div key={key}><dt>{Object.hasOwn(fieldLabels, key) ? fieldLabels[key] : <bdi dir="ltr">{key}</bdi>}</dt><dd>{scalar(entry, key)}</dd></div>)}</dl>;
}

function Coordinates({ value }: { value: unknown[] }) {
  return <><span>خط الطول، خط العرض</span> <bdi dir="ltr">{value.join(", ")}</bdi></>;
}

function geometryVertex(value: unknown, address: number[]): number[] | undefined {
  let part = value;
  for (const index of address) part = Array.isArray(part) ? part[index] : undefined;
  return Array.isArray(part) && part.every(point => typeof point === "number") ? part : undefined;
}

function firstDifferentVertex(before: unknown, after: unknown, address: number[] = []): number[] | undefined {
  if (!Array.isArray(before) || !Array.isArray(after) || canonicalJson(before) === canonicalJson(after)) return undefined;
  if (before.every(value => typeof value === "number") && after.every(value => typeof value === "number")) return address;
  for (let index = 0; index < Math.max(before.length, after.length); index++) {
    if (canonicalJson(before[index]) === canonicalJson(after[index])) continue;
    if (index >= before.length || index >= after.length) return undefined;
    const child = firstDifferentVertex(before[index], after[index], [...address, index]);
    if (child) return child;
  }
}

function GeometryChange({ before, after, pair }: { before: unknown; after: unknown; pair: ComparisonPair }) {
  if (!plain(before) || !plain(after) || before.type === "Point" || before.type !== after.type) return null;
  const address = firstDifferentVertex(before.coordinates, after.coordinates);
  if (!address) return null;
  const left = geometryVertex(before.coordinates, address);
  const right = geometryVertex(after.coordinates, address);
  if (!left || !right) return null;
  return <div className="admin-stack admin-review-vertex">
    <p>أول رأس مختلف بترتيب الهندسة · <bdi dir="ltr">{address.map(index => index + 1).join(" / ")}</bdi></p>
    <ComparisonValues pair={pair} before={<Coordinates value={left} />} after={<Coordinates value={right} />} />
  </div>;
}

function comparedValue(value: unknown, field: string, collection: CollectionName, snapshot: ReviewSnapshot) {
  if (collection === "characters" && field === "profile") {
    const result = characterProfileSchema.safeParse(value);
    if (!result.success) return scalar(value, field);
    const { biography, birth, death } = result.data;
    return <div className="admin-stack">
      {birth && <p>الميلاد · <bdi>{historicalDateText(birth.date)}</bdi>{birth.date.originalText && <> · <bdi>{birth.date.originalText}</bdi></>}</p>}
      {death && <p>الوفاة · <bdi>{historicalDateText(death.date)}</bdi>{death.date.originalText && <> · <bdi>{death.date.originalText}</bdi></>}</p>}
      {biography && <BiographyDocument blocks={biography.ar} language="ar" dataset={snapshot.dataset} />}
      {biography?.en && <BiographyDocument blocks={biography.en} language="en" dataset={snapshot.dataset} />}
    </div>;
  }
  const reference = recordReferences[collection]?.find(([key]) => key === field)?.[1];
  if (reference && typeof value === "string") return <bdi>{reviewRecordName(snapshot, { collection: reference, id: value })}</bdi>;
  if (reference && Array.isArray(value) && value.length) return <ol>{value.map((id, index) =>
    <li key={index}><bdi>{reviewRecordName(snapshot, { collection: reference, id })}</bdi></li>)}</ol>;
  return scalar(value, field);
}

export function ComparisonValues({ pair, before, after }: { pair: ComparisonPair; before: ReactNode; after: ReactNode }) {
  return <dl className="admin-review-values">
    <div><dt>{pair.before.label}</dt><dd>{before}</dd></div>
    <div><dt>{pair.after.label}</dt><dd>{after}</dd></div>
  </dl>;
}

function CitationList({ ids, snapshot }: { ids: string[]; snapshot: ReviewSnapshot }) {
  if (!ids.length) return <p>لا توجد استشهادات مرتبطة.</p>;
  return <ul className="admin-review-citations">{ids.map(id => {
    const citation = snapshotRecord(snapshot, { collection: "citations", id });
    if (!citation || !("locator" in citation)) return <li key={id}>استشهاد غير متاح · <bdi dir="ltr">{id}</bdi></li>;
    const source = snapshotRecord(snapshot, { collection: "sources", id: citation.sourceId });
    const sourceName = source ? workbenchRecordName(source) : citation.sourceId;
    const href = safeWebLink(citation.url) ?? (citation.locator.kind === "url" ? safeWebLink(citation.locator.value) : undefined)
      ?? safeWebLink(source && "url" in source ? source.url : undefined);
    return <li key={id}>
      {href ? <a target="_blank" rel="noreferrer" href={href}><bdi>{sourceName}</bdi></a> : <strong><bdi>{sourceName}</bdi></strong>}
      <span>{locatorNames[citation.locator.kind]} <bdi>{citation.locator.value}</bdi></span>
      <p><bdi>{citation.claim.ar}</bdi>{citation.claim.en && <bdi lang="en">{citation.claim.en}</bdi>}</p>
      {source && "attribution" in source && <small><bdi>{source.attribution}</bdi></small>}
    </li>;
  })}</ul>;
}

function recordCitations(record: StudioRecord | null) {
  if (!record) return new Map<string, { name: string; ids: string[] }>();
  const fields = "locator" in record ? [{ path: ["claim"], ids: [record.id] }] : citationFields(record);
  return new Map(fields.filter(({ ids }) => ids.length).map(({ path, ids }) =>
    [JSON.stringify(path), { name: reviewFieldName(path), ids }]));
}

export function RecordComparison({ change, pair, fields }: { change: RecordDiff; pair: ComparisonPair; fields?: string[] }) {
  const { collection, before, after } = change;
  const prior = before ? recordContent(before, ["id", "schemaVersion"]) : {};
  const next = after ? recordContent(after, ["id", "schemaVersion"]) : {};
  const candidates = [...new Set([...Object.keys(prior), ...Object.keys(next)])];
  const changed = candidates.filter(field => (fields?.length ? fields.some(path => path.split(".")[0] === field) : true) &&
    canonicalJson(prior[field]) !== canonicalJson(next[field]));
  const leftCitations = recordCitations(before);
  const rightCitations = recordCitations(after);
  const evidenceKeys = [...new Set([...leftCitations.keys(), ...rightCitations.keys()])];

  return <div className="admin-review-comparison admin-stack">
    {changed.length ? <div className="admin-stack">
      <h4>الحقول المتغيرة</h4>
      {changed.map(field => <section className="admin-review-field" key={field}>
        <h5>{Object.hasOwn(fieldLabels, field) ? fieldLabels[field] : <bdi dir="ltr">{field}</bdi>}</h5>
        <ComparisonValues pair={pair} before={before ? comparedValue(prior[field], field, collection, pair.before) : "السجل غير موجود"}
          after={after ? comparedValue(next[field], field, collection, pair.after) : "السجل غير موجود"} />
        {["geometry", "uncertaintyArea"].includes(field) && <GeometryChange before={prior[field]} after={next[field]} pair={pair} />}
      </section>)}
    </div> : <p className="admin-note">لا توجد حقول مختلفة في هذه المقارنة.</p>}
    {evidenceKeys.length > 0 && <section className="admin-stack">
      <h4>الادعاءات ومصادرها</h4>
      {evidenceKeys.map(key => <div className="admin-review-field" key={key}>
        <h5>{(rightCitations.get(key) ?? leftCitations.get(key))?.name}</h5>
        <ComparisonValues pair={pair}
          before={before ? <CitationList ids={leftCitations.get(key)?.ids ?? []} snapshot={pair.before} /> : "السجل غير موجود"}
          after={after ? <CitationList ids={rightCitations.get(key)?.ids ?? []} snapshot={pair.after} /> : "السجل غير موجود"} />
      </div>)}
    </section>}
    <details className="admin-change">
      <summary>القيم الدقيقة للسجل</summary>
      <ComparisonValues pair={pair} before={before ? <pre dir="ltr">{canonicalJson(before)}</pre> : "السجل غير موجود"}
        after={after ? <pre dir="ltr">{canonicalJson(after)}</pre> : "السجل غير موجود"} />
    </details>
  </div>;
}

export function changeKind({ before, after }: RecordDiff) {
  if (!before) return { key: "added", label: "إضافة" };
  if (!after) return { key: "deleted", label: "حذف" };
  if (before === after) return { key: "related", label: "سجل مرتبط يتطلب المراجعة" };
  return { key: "changed", label: "تعديل" };
}

const impactLabels = { characters: "الشخصيات المرتبطة", events: "الأحداث المرتبطة", routes: "الرحلات المرتبطة" };

function relatedImpact(snapshot: ReviewSnapshot, links: RecordLink[]) {
  const related = new Map<string, RecordLink>();
  function add(collection: CollectionName, id: string) {
    related.set(entityKey(collection, id), { collection, id });
  }
  for (const link of links) {
    if (Object.hasOwn(impactLabels, link.collection)) add(link.collection, link.id);
    const record = snapshotRecord(snapshot, link);
    if (!record) continue;
    if ("personId" in record) add("characters", record.personId);
    if ("fromPersonId" in record) {
      add("characters", record.fromPersonId);
      add("characters", record.toPersonId);
    }
    if ("eventId" in record) add("events", record.eventId);
    if ("routeId" in record) add("routes", record.routeId);
    const sharedId = link.collection === "shared-route-legs" ? link.id : "sharedLegId" in record ? record.sharedLegId : undefined;
    if (sharedId) {
      for (const segment of snapshot.dataset.collections["route-segments"]) {
        if (segment.sharedLegId === sharedId) add("routes", segment.routeId);
      }
    }
    if ("segmentId" in record && record.segmentId) {
      const segment = snapshotRecord(snapshot, { collection: "route-segments", id: record.segmentId });
      if (segment && "routeId" in segment) add("routes", segment.routeId);
    }
  }
  for (const link of related.values()) {
    if (link.collection !== "routes") continue;
    const route = snapshotRecord(snapshot, link);
    if (route && "personId" in route) add("characters", route.personId);
    for (const entry of snapshot.dataset.collections["route-event-links"]) {
      if (entry.routeId === link.id) add("events", entry.eventId);
    }
  }
  return [...related.values()];
}

function ImpactGroups({ entries, snapshot }: { entries: RecordLink[]; snapshot: ReviewSnapshot }) {
  return <dl className="admin-review-impact-groups">{Object.entries(impactLabels).map(([collection, label]) => {
    const matches = entries.filter(entry => entry.collection === collection);
    return matches.length > 0 && <div key={collection}>
      <dt>{label}</dt>
      <dd><ul>{matches.map(link => <li key={link.id}><bdi>{reviewRecordName(snapshot, link)}</bdi></li>)}</ul></dd>
    </div>;
  })}</dl>;
}

export function DeletionImpact({ change, snapshot }: { change: RecordDiff; snapshot: ReviewSnapshot }) {
  if (!change.before || change.after) return null;
  const references = recordDependencies(snapshot.dataset, change.collection, change.id);
  const related = relatedImpact(snapshot, [change, ...references]).filter(link => link.collection !== change.collection || link.id !== change.id);
  return <div className="admin-review-impact">
    <strong>أثر حذف السجل</strong>
    {references.length ? <p>كان لهذا السجل {references.length} من الارتباطات في {snapshot.label}.</p> : <p>لا توجد سجلات أخرى تشير إليه مباشرة.</p>}
    {related.length > 0 && <ImpactGroups entries={related} snapshot={snapshot} />}
    {references.length > 0 && <details>
      <summary>السجلات التي تشير إليه ({references.length})</summary>
      <ul>{references.map(link => <li key={entityKey(link.collection, link.id)}>
        {collectionLabels[link.collection]} · <bdi>{reviewRecordName(snapshot, link)}</bdi> · <bdi dir="ltr">{link.id}</bdi>
      </li>)}</ul>
    </details>}
  </div>;
}

export function SharedRouteImpact({ impact, pair }: { impact: SharedLegConfirmation; pair: ComparisonPair }) {
  const leg = { collection: "shared-route-legs", id: impact.legId } as const;
  const snapshot = snapshotRecord(pair.after, leg) ? pair.after : pair.before;
  const events = new Map<string, { label: string; id: string }>();
  const stops = new Map<string, string>();
  for (const { dataset, records, label } of [pair.before, pair.after]) {
    for (const link of dataset.collections["route-event-links"]) {
      if (!impact.usages.some(use => use.routeId === link.routeId)) continue;
      const event = records.get(entityKey("events", link.eventId));
      if (event) events.set(link.eventId, { label: workbenchRecordName(event) || label, id: link.eventId });
    }
    for (const link of dataset.collections["route-stop-event-links"] ?? []) {
      if (!impact.usages.some(use => use.segmentId === link.segmentId)) continue;
      const event = dataset.collections.events.find(event => event.id === link.eventId);
      const place = dataset.collections.locations.find(place => place.id === link.locationId);
      stops.set(link.id, `${event?.title.ar ?? link.eventId} · ${place?.name.ar ?? link.locationId}`);
    }
  }
  const name = (collection: CollectionName, id: string) => {
    const link: RecordLink = { collection, id };
    return reviewRecordName(snapshotRecord(pair.after, link) ? pair.after : pair.before, link);
  };
  return <div className="admin-review-impact">
    <strong>أثر المرحلة المشتركة · <bdi>{reviewRecordName(snapshot, leg)}</bdi></strong>
    {impact.usages.length > 0 ? <ul>{impact.usages.map(({ routeId, personId, segmentId }) =>
      <li key={[routeId, personId, segmentId].join("/")}>
        <strong><bdi>{name("routes", routeId)}</bdi></strong> · <bdi>{name("characters", personId)}</bdi>
        <small>المرحلة: <bdi>{name("route-segments", segmentId)}</bdi></small>
      </li>)}</ul> : <p>لا توجد رحلات مرتبطة بهذه المرحلة.</p>}
    {events.size > 0 && <>
      <strong>الأحداث المرتبطة بهذه الرحلات</strong>
      <ul>{[...events.values()].map(event => <li key={event.id}><bdi>{event.label}</bdi></li>)}</ul>
    </>}
    {stops.size > 0 && <>
      <strong>ارتباطات الأحداث بمحطات المرحلة المشتركة</strong>
      <ul>{[...stops].map(([id, label]) => <li key={id}><bdi>{label}</bdi></li>)}</ul>
    </>}
  </div>;
}
