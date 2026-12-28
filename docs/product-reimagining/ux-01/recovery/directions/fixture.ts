import { validateDataset } from "../../../../../src/domain/data-validation";
import { collectionNames, type StudioRecord, type StudioDataset } from "../../../../../src/domain/studio-data";
import type { HistoricalDate, Position } from "../../../../../src/domain/data-values";

const stamp = "2026-12-27T00:00:00.000Z";
const metadata = (id: string, citationId = "demo-context") => ({
  id, schemaVersion: 1 as const, revision: 1, createdAt: stamp, updatedAt: stamp,
  editorialStatus: "published" as const, citationIds: [citationId],
});
const ar = (value: string) => ({ ar: value });
const source = "demo-ledger";
const year = (value: number, certainty: "stated" | "approximate" = "stated"): HistoricalDate => ({
  kind: "point", calendar: "hijri", certainty, date: { precision: "year", year: value },
  originalText: certainty === "approximate" ? `نحو سنة ${value} هـ` : `سنة ${value} هـ`,
});
const unknown: HistoricalDate = { kind: "unknown", calendar: null, originalText: null, certainty: "unknown" };
const range: HistoricalDate = { kind: "range", calendar: "hijri", certainty: "approximate",
  start: { precision: "year", year: 193 }, end: { precision: "year", year: 194 }, originalText: "نحو ١٩٣–١٩٤ هـ" };

const labels = [
  ["عمران الوادي"],
  ["نادر", "باسل", "أروى", "مروان", "فريدة"],
  ["راشد", "هيثم", "سليم", "مها", "خولة"],
  ["جابر", "سراج", "موسى", "رُبى", "مَيْ"],
  ["داود", "فارس", "هادي", "نُهى", "ليلى"],
  ["مراد", "إياد", "أيمن", "رنا", "دانية"],
  ["عاصم", "جلال", "عثمان", "هناء", "يُسر"],
  ["سالم بن عاصم", "مريم بنت عاصم", "راوية بنت جلال", "خالد بن جلال"],
];
const generations = labels.map((names, level) => names.map((name, column) => ({
  id: `demo-p-${level}-${column}`, name, level, column,
})));
export const subjects = generations[7].map(row => row.id);
export const firstRoot = generations[0][0].id;
export const independent = "demo-stranger";
export const capital = "demo-gate";
export const featuredEvent = "demo-council";
export const featuredJourney = "demo-crossing";
const firstPerson = subjects[0];
const secondPerson = subjects[1];
const land = [39.72, 21.58] satisfies Position;
const gate = [41.14, 23.38] satisfies Position;
const oasis = [42.34, 25.16] satisfies Position;
const palette = ["#08765e", "#a34426", "#255ca6", "#813984"];
const itinerary = [[...land], [39.93, 21.98], [40.31, 22.30], [40.57, 22.75], [40.91, 23.03], [...gate]] as Position[];

const collections: Partial<StudioDataset["collections"]> = {
  sources: [{
    id: source, schemaVersion: 1, revision: 1, createdAt: stamp, updatedAt: stamp, editorialStatus: "published",
    kind: "dataset", title: ar("دفتر الوادي · سجل توضيحي"), authors: ["فريق العرض"],
    rights: "بيانات خيالية أُنشئت لاختبار واجهة الأطلس", notes: "لا يمثل هذا السجل مرجعًا تاريخيًا.",
  }],
  characters: [...generations.flat(), { id: independent, name: "نَجْد الرحّالة", level: 0, column: 1 }].map(row => ({
    ...metadata(row.id), name: { ar: row.name, ...(row.id === firstPerson && { en: "Salim ibn Asim" }) },
    color: palette[(row.level === 7 ? row.column : row.level + row.column) % palette.length],
    aliases: row.id === firstPerson ? [{ ar: "دليل الوادي", en: "Valley guide" }, ar("ابن الوادي")] : [],
    biography: ar(row.id === firstPerson
      ? "دليل في وادي السدر في هذا المثال الخيالي. رافق مريم في الرحلة إلى باب الوادي، حيث اجتمع أهل القافلة لتسجيل ما وصل من أخبار."
      : row.id === secondPerson
        ? "تتتبّع مريم روايات الأسرة وتدوّن أخبار القافلة. يربط دفتر العرض اسمها برحلة باب الوادي ومجلس السدر."
        : row.level === 7 ? "إحدى شخصيات سجل الوادي. تظهر صلاتها الأسرية في الشجرة، وتُعرض الأنشطة المرتبطة بها في سجل الأحداث."
          : row.id === independent ? "شخصية مستقلة في دفتر العرض. لا يورد السجل صلة نسب مثبتة بينها وبين أسرة الوادي."
            : "شخصية في سجل النسب التوضيحي. تُقرأ علاقاتها مع مواضع الشواهد في الشجرة."),
    biographyCitationIds: ["demo-context"],
  })),
  locations: [
    ["demo-valley", "وادي السدر", land], [capital, "باب الوادي", gate], ["demo-oasis", "واحة النخيل", oasis],
    ["demo-lost", "منزل القافلة المفقود", null],
  ].map(([id, name, coordinates]) => ({
    ...metadata(id as string, "demo-place"), name: ar(name as string), featureType: "landmark",
    geometry: coordinates ? { type: "Point", coordinates: coordinates as Position } : null,
    confidence: coordinates ? "approximate" : "unknown", accuracy: coordinates ? "approximate" : "unknown",
    modernReference: null, coordinateProvenance: coordinates ? { description: "إحداثيات توضيحية ضمن الخريطة الجغرافية", citationIds: ["demo-place"] } : null,
    uncertaintyRadiusMeters: coordinates ? 14000 : null, uncertaintyArea: null,
    notes: ar(coordinates ? "موضع تقريبي خاص بالعرض. الإحداثيات للتجربة التفاعلية." : "يذكر دفتر العرض الاسم دون إحداثيات."),
  })),
  regions: [{
    ...metadata("demo-region", "demo-place"), name: ar("إقليم الوادي"), era: ar("زمن القوافل"),
    validDuring: range, alternateNames: [], geometry: null, labelAnchor: { type: "Point", coordinates: [40.11, 24.11] },
    minZoom: 3, maxZoom: 12, softBorder: true, confidence: "approximate",
    notes: ar("اسم إقليمي في العرض دون حدود مرسومة."),
  }],
  events: [
    { id: featuredEvent, label: "مجلس السدر", date: year(193), category: "political",
      summary: "اجتمع أهل القافلة عند باب الوادي ودوّنت مريم ما اتفق عليه الحاضرون." },
    { id: "demo-letter", label: "رسالة باب الوادي", date: year(193, "approximate"), category: "other",
      summary: "تتصل الرسالة بالمجلس وترد في بطاقة مستقلة عند الموضع نفسه." },
    { id: "demo-market", label: "سوق الواحة", date: range, category: "other",
      summary: "سوق موسمي يورده الدفتر في نطاق زمني تقريبي." },
    { id: "demo-arrival", label: "عودة القافلة", date: year(194), category: "migration",
      summary: "يذكر الدفتر العودة في السنة التالية." },
    { id: "demo-account", label: "رواية منزل القافلة", date: unknown, category: "other",
      summary: "رواية باسم موضع لم يتحدد موقعه أو تاريخ الواقعة فيه." },
  ].map(({ id, label, date, category, summary }) => ({
    ...metadata(id, "demo-event"), title: ar(label), summary: ar(summary), detail: ar("بطاقة خيالية لاختبار عرض التاريخ والأدوار والشواهد والحركة بين السجلات."),
    confidence: date.certainty === "stated" ? "documented" : date.certainty === "unknown" ? "unknown" : "approximate",
    date, category, regionIds: ["demo-region"],
  })),
  "event-participants": [firstPerson, secondPerson, subjects[2], subjects[3]].flatMap((personId, index) => [
    { ...metadata(`demo-role-${index}`, "demo-event"), eventId: featuredEvent, personId, role: index === 1 ? "witness" : "participant" },
    { ...metadata(`demo-role-other-${index}`, "demo-event"), eventId: index < 2 ? "demo-letter" : "demo-market", personId, role: "participant" },
  ]),
  "event-locations": [capital, capital, "demo-oasis", "demo-oasis", "demo-lost"].map((locationId, index) => ({
    ...metadata(`demo-event-place-${index}`, "demo-event"), locationId,
    eventId: [featuredEvent, "demo-letter", "demo-market", "demo-arrival", "demo-account"][index],
    role: "site", confidence: index === 4 ? "unknown" : "documented",
  })),
  "person-locations": subjects.map((personId, index) => ({
    ...metadata(`demo-person-place-${index}`, "demo-place"), personId, locationId: index < 3 ? capital : "demo-lost",
    role: "visited", date: index < 3 ? year(193) : unknown, confidence: index < 3 ? "approximate" : "unknown",
  })),
  routes: [firstPerson, secondPerson].map((personId, index) => ({
    ...metadata(index ? "demo-crossing-mariam" : featuredJourney, "demo-journey"), personId,
    title: ar(index ? "رحلة مريم إلى باب الوادي" : "من الوادي إلى الواحة"), date: year(193), sourceIds: [source],
    confidence: "illustrative", interpretation: "illustrative",
    explanation: ar("مسار تصوري للتوضيح، وليس طريقًا تاريخيًا موثقًا."), visible: true, allowAnimation: true,
    segmentIds: index ? ["demo-mariam-leg"] : ["demo-salim-leg", "demo-undrawn"],
    participationCitationIds: ["demo-event"], regionIds: ["demo-region"],
  })),
  "shared-route-legs": [{
    ...metadata("demo-shared-leg", "demo-journey"), title: ar("درب الوادي التصوّري"), status: "drawn",
    startLocationId: "demo-valley", endLocationId: capital, geometry: { type: "LineString", coordinates: itinerary },
    waypointIds: itinerary.map((_, index) => "demo-waypoint-" + index), confidence: "illustrative", explanation: ar("شكل توضيحي للاختبار فقط."),
  }],
  "route-waypoints": itinerary.map((position, index) => ({
    ...metadata("demo-waypoint-" + index, "demo-journey"), sharedLegId: "demo-shared-leg",
    sequence: index, position, confidence: "illustrative",
    ...(index === 0 ? { locationId: "demo-valley" } : index === itinerary.length - 1 ? { locationId: capital } : {}),
  })),
  "route-segments": [
    ...["demo-salim-leg", "demo-mariam-leg"].map((id, index) => ({
      ...metadata(id, "demo-event"), routeId: index ? "demo-crossing-mariam" : featuredJourney, sequence: 0,
      startLocationId: "demo-valley", endLocationId: capital, geometry: null, waypointIds: [],
      confidence: "documented" as const, status: "shared" as const, sharedLegId: "demo-shared-leg", sharedDirection: "forward" as const,
    })),
    { ...metadata("demo-undrawn", "demo-journey"), routeId: featuredJourney, sequence: 1, startLocationId: capital,
      endLocationId: "demo-oasis", geometry: null, waypointIds: [], status: "undrawn", confidence: "documented",
      explanation: ar("لا يرسم دفتر العرض خطًا يصل المحطتين.") },
  ],
  "route-event-links": [featuredJourney, "demo-crossing-mariam"].map((routeId, index) => ({
    ...metadata(`demo-route-event-${index}`, "demo-event"), routeId, eventId: featuredEvent,
  })),
  "event-relations": [{ ...metadata("demo-linked-events", "demo-event"), fromEventId: featuredEvent, toEventId: "demo-letter" }],
  "route-stop-event-links": [{
    ...metadata("demo-stop-council", "demo-event"), routeId: featuredJourney, eventId: featuredEvent, segmentId: "demo-salim-leg",
    locationId: capital, confidence: "documented", stopKind: "end",
  }, {
    ...metadata("demo-stop-market", "demo-event"), routeId: featuredJourney, eventId: "demo-market", segmentId: "demo-undrawn",
    locationId: "demo-oasis", confidence: "documented", stopKind: "end",
  }],
};

const claims: StudioRecord<"relationship-claims">[] = [];
function relation(fromPersonId: string, toPersonId: string, extra: { kind: "spouse" } |
  { kind: "parentage"; parentRole?: "father" | "mother"; disputeId?: string }) {
  const id = "demo-claim-" + (claims.length + 1);
  claims.push({ ...metadata(id, id), fromPersonId, toPersonId,
    confidence: "disputeId" in extra && extra.disputeId ? "disputed" : "documented", ...extra });
}
for (const generation of generations.slice(1, -1)) for (const { id, level, column } of generation) {
  relation(generations[level - 1][level === 1 ? 0 : column % 3].id, id, { kind: "parentage", parentRole: "father" });
}
subjects.forEach((id, index) => {
  relation(generations[6][index < 2 ? 0 : 1].id, id, { kind: "parentage", parentRole: "father" });
  relation(generations[6][index < 2 ? 3 : 4].id, id, { kind: "parentage", parentRole: "mother" });
});
relation(generations[6][0].id, generations[6][3].id, { kind: "spouse" });
relation(generations[6][1].id, generations[6][4].id, { kind: "spouse" });
relation(independent, subjects[0], { kind: "parentage", disputeId: "demo-dispute" });
collections["relationship-claims"] = claims;
collections.citations = [
  ["demo-context", "بطاقة الشخصيات", "أسماء وشخصيات خيالية لعرض الاستكشاف"],
  ["demo-place", "دليل المواضع، فقرة ٢", "موضع أو اسم توضيحي"],
  ["demo-event", "بطاقة المجلس، فقرة ٢", "ارتباط الحدث والمشاركين والموضع داخل العينة"],
  ["demo-journey", "صحيفة الرحلة، المحطتان ١–٢", "مقطع تمثيلي وفجوة غير مرسومة"],
  ...claims.map((claim, index) => [claim.id, `باب الأسرة، القيد ${index + 1}`, claim.kind === "spouse" ? "زوجية في العينة" : "أبوة أو أمومة في العينة"]),
].map(([id, value, claim]) => ({
  id, schemaVersion: 1, revision: 1, createdAt: stamp, updatedAt: stamp, editorialStatus: "published",
  sourceId: source, claim: ar(claim), locator: { kind: "section", value },
}));

function freeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
const result = validateDataset({
  schemaVersion: 6, collections: Object.fromEntries(collectionNames.map(name => [name, collections[name] ?? []])),
});
if (!result.ok) throw new Error("Invalid recovery fixture: " + JSON.stringify(result.issues));
export const dataset = freeze(result.data);

