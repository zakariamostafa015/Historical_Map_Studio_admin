import { validateDataset } from "../../src/domain/data-validation";
import type { HistoricalDate, Position } from "../../src/domain/data-values";
import type { Route, RouteSegment, RouteWaypoint, SharedLeg } from "../../src/domain/routes";
import type { StudioDataset } from "../../src/domain/studio-data";
import { studioSeed } from "../../src/services/studio/seed";
import valley from "./valley-of-the-narrative.json";

const time = "2026-11-29T00:00:00.000Z";
export const routeMetadata = (id: string) => ({ id, schemaVersion: 1 as const, createdAt: time, updatedAt: time,
  revision: 1, editorialStatus: "draft" as const });
const unknownDate: HistoricalDate = { kind: "unknown", calendar: null, originalText: null, certainty: "unknown" };
export const valleyRouteIds = {
  narrator: "qa-route-narrator", scribe: "qa-route-scribe", return: "qa-route-return", alternate: "qa-route-alternative",
  shared: "qa-route-shared", archive: "qa-valley-archive", courtyard: "qa-valley-courtyard", unlocated: "qa-valley-unlocated",
} as const;
export const valleyRouteNames = {
  narrator: "رحلة الراوي التجريبية", scribe: "رحلة الكاتبة التجريبية", return: "عودة الراوي غير المؤرخة",
  alternate: "رواية الوادي البديلة", shared: "مرحلة الوادي المشتركة",
} as const;

export function makeValleyRoutes(workshop = false): StudioDataset {
  const checked = validateDataset(valley);
  if (!checked.ok) throw new Error(JSON.stringify(checked.issues));
  const data = checked.data;
  const { collections } = data;
  const ids = valleyRouteIds;
  const names = valleyRouteNames;
  const from: Position = [40.62, 22.9];
  const to: Position = [40.72, 22.94];
  const evidence = { kind: "section" as const, value: "Phase 09 fictional route scenario" };
  const claims = {
    context: "qa-route-context", narrator: "qa-route-person-narrator", scribe: "qa-route-person-scribe",
    geometry: "qa-route-trace", usage: "qa-route-use", gap: "qa-route-gap", alternative: "qa-route-disputed-trace",
  };
  for (const id of Object.values(claims)) collections.citations.push({ ...routeMetadata(id), sourceId: collections.sources[0].id,
    claim: { ar: `ادعاء ضمن بيانات الاختبار الخيالية ${id}` }, locator: evidence });
  const date: HistoricalDate = { kind: "point", calendar: "hijri", certainty: "stated", originalText: "٦ هـ",
    date: { precision: "year", year: 6 } };
  function route(id: string, title: string, personId: string, personCitation: string, details: Partial<Route> = {}): Route {
    return { ...routeMetadata(id), title: { ar: title }, personId, date, movementContext: { ar: "رحلة اختبارية في وادي السرد." },
      citationIds: [claims.context], participationCitationIds: [personCitation], sourceIds: [], regionIds: [collections.regions[0].id],
      confidence: "approximate", interpretation: "approximate", allowAnimation: false, visible: true, segmentIds: [],
      ...details };
  }
  function leg(route: Route, suffix: string, start: string, end: string, details: Partial<RouteSegment> = {}) {
    const id = `${route.id}-${suffix}`;
    const segment: RouteSegment = { ...routeMetadata(id), routeId: route.id, startLocationId: start, endLocationId: end,
      sequence: route.segmentIds.length, geometry: null, waypointIds: [], status: "undrawn", citationIds: [claims.gap],
      confidence: "documented", travelMode: "land", ...details };
    route.segmentIds.push(id);
    collections["route-segments"].push(segment);
    return segment;
  }
  function trace(record: SharedLeg | RouteSegment, coordinates: Position[]) {
    record.geometry = { type: "LineString", coordinates };
    record.status = "drawn";
    coordinates.forEach((position, sequence) => {
      const point: RouteWaypoint = { ...routeMetadata(`${record.id}-v${sequence}`), confidence: record.confidence, citationIds: [],
        position, sequence, ...("routeId" in record ? { segmentId: record.id } : { sharedLegId: record.id }) };
      record.waypointIds.push(point.id);
      collections["route-waypoints"].push(point);
    });
  }
  const shared: SharedLeg = { ...routeMetadata(ids.shared), title: { ar: names.shared }, startLocationId: ids.archive, endLocationId: ids.courtyard,
    status: "drawn", geometry: null, waypointIds: [], confidence: "documented", citationIds: [claims.geometry], travelMode: "land" };
  trace(shared, [from, [40.67, 22.915], to]);
  collections["shared-route-legs"].push(shared);
  const narrator = route(ids.narrator, names.narrator, "qa-valley-narrator", claims.narrator, { interpretation: "documented", confidence: "documented" });
  const scribe = route(ids.scribe, names.scribe, "qa-valley-scribe", claims.scribe);
  leg(narrator, "first", ids.archive, ids.courtyard, { status: "shared", sharedLegId: shared.id, sharedDirection: "forward", citationIds: [claims.usage] });
  let lastStop: string = ids.courtyard;
  if (workshop) {
    const lookout = "qa-valley-lookout";
    const lookoutPosition: Position = [40.77, 22.975];
    const courtyard = collections.locations.find(record => record.id === ids.courtyard)!;
    collections.locations.push({ ...courtyard, ...routeMetadata(lookout),
      name: { ar: "مرصد الوادي الخيالي", en: "Fictional Valley Lookout" },
      geometry: { type: "Point", coordinates: lookoutPosition }, modernReference: null,
      coordinateProvenance: { description: "Synthetic Phase 09 fixture coordinates.", citationIds: [claims.geometry] } });
    trace(leg(narrator, "lookout", ids.courtyard, lookout, { citationIds: [claims.geometry] }),
      [to, [40.745, 22.953], lookoutPosition]);
    lastStop = lookout;
    collections.settings.push({ ...routeMetadata("studio-settings"), defaultMapId: "natural-earth-ii",
      calendar: "hijri", language: "ar", timelineMode: "historical-progress", atlasDisplay: {
        title: { ar: "بيانات اختبار خيالية", en: "Fictional QA Data" },
        initialCamera: { center: [40.69, 22.94], zoom: 10 },
      } });
  }
  leg(narrator, "gap", lastStop, ids.unlocated);
  leg(scribe, "first", ids.courtyard, ids.archive, { status: "shared", sharedLegId: shared.id, sharedDirection: "reverse", citationIds: [claims.usage] });
  const back = route(ids.return, names.return, "qa-valley-narrator", claims.narrator, { date: unknownDate, interpretation: "stops-only" });
  leg(back, "gap", ids.unlocated, ids.archive);
  const alternate = route(ids.alternate, names.alternate, "qa-valley-narrator", claims.narrator,
    { date: { ...date, date: { precision: "year", year: 61 } }, regionIds: [collections.regions[1].id],
      confidence: "disputed", interpretation: "disputed", variantOfRouteId: narrator.id,
      explanation: { ar: "رواية اختبارية بديلة ذات مراحل مختلفة." } });
  trace(leg(alternate, "loop", ids.archive, ids.archive, { confidence: "disputed", citationIds: [claims.alternative] }),
    [from, [40.67, 22.96], to, from]);
  collections.routes.push(narrator, scribe, back, alternate);
  for (const route of [narrator, scribe]) collections["route-event-links"].push({
    ...routeMetadata(`${route.id}-event`), routeId: route.id, eventId: "qa-valley-founding-record", citationIds: [claims.context],
  });
  return data;
}

export function makeHijrahStops(): StudioDataset {
  const data = structuredClone(studioSeed);
  const { collections: rows } = data;
  const sourceId = "qa-hijrah-bukhari";
  const sourceUrl = "https://sunnah.com/bukhari/63/130";
  rows.sources.push({ ...routeMetadata(sourceId), kind: "primary-text", title: { ar: "صحيح البخاري" },
    authors: ["محمد بن إسماعيل البخاري"], url: sourceUrl, rights: "Citation and link only" });
  const cite = (suffix: string, ar: string, narration = "3905", url = sourceUrl) => {
    const id = `qa-hijrah-cite-${suffix}`;
    rows.citations.push({ ...routeMetadata(id), sourceId, claim: { ar }, locator: { kind: "narration", value: narration }, url });
    return id;
  };
  const mecca = "qa-hijrah-mecca", thawr = "qa-hijrah-thawr", medina = "qa-hijrah-medina";
  const dates = { ...unknownDate, originalText: "الهجرة إلى المدينة" } satisfies HistoricalDate;
  const stops = cite("stops", "يذكر حديث عائشة مكة وغار ثور في سياق الهجرة.");
  const arrival = cite("arrival", "يذكر خبر الهجرة قدوم النبي ﷺ وأبي بكر إلى المدينة.", "3906", "https://sunnah.com/bukhari/63/131");
  for (const [id, ar, citation] of [[mecca, "مكة المكرمة", stops], [thawr, "غار ثور", stops], [medina, "المدينة", arrival]]) {
    rows.locations.push({ ...routeMetadata(id), name: { ar }, featureType: id === thawr ? "cave" : "city",
      citationIds: [citation], confidence: "documented", modernReference: null, coordinateProvenance: null,
      uncertaintyArea: null, uncertaintyRadiusMeters: null, geometry: null, accuracy: "unknown" });
  }
  const eventId = "qa-hijrah-event";
  rows.events.push({ ...routeMetadata(eventId), title: { ar: "الهجرة إلى المدينة" }, summary: { ar: "رافق أبو بكر النبي ﷺ في الهجرة." },
    category: "migration", date: dates, confidence: "documented", citationIds: [stops, arrival], summaryCitationIds: [stops] });
  for (const [key, ar, color] of [["prophet", "النبي محمد ﷺ", "#175545"], ["abu-bakr", "أبو بكر الصديق", "#8f530b"]]) {
    const personId = `qa-hijrah-${key}`;
    const participation = cite(key, `مشاركة ${ar} في الهجرة كما وردت في رواية عائشة.`);
    const routeId = `${personId}-route`;
    rows.characters.push({ ...routeMetadata(personId), name: { ar }, color, aliases: [], citationIds: [participation] });
    rows["event-participants"].push({ ...routeMetadata(`${personId}-role`), role: "traveller", eventId, personId, citationIds: [participation] });
    const route: Route = { ...routeMetadata(routeId), personId, title: { ar: `الهجرة · ${ar}` }, date: dates, sourceIds: [sourceId],
      movementContext: { ar: "محطات الهجرة الواردة في الحديث." }, confidence: "documented", citationIds: [stops, arrival],
      participationCitationIds: [participation], interpretation: "stops-only", visible: true, allowAnimation: false, segmentIds: [] };
    for (const [sequence, [startLocationId, endLocationId, refs]] of [[mecca, thawr, stops], [thawr, medina, arrival]].entries()) {
      const id = `${routeId}-leg-${sequence}`;
      route.segmentIds.push(id);
      rows["route-segments"].push({ ...routeMetadata(id), routeId, sequence, startLocationId, endLocationId,
        geometry: null, status: "undrawn", waypointIds: [], confidence: "documented", citationIds: [refs] });
    }
    rows.routes.push(route);
    rows["route-event-links"].push({ ...routeMetadata(`${routeId}-event`), routeId, eventId, citationIds: [participation] });
  }
  return data;
}
