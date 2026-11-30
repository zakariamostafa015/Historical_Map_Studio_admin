import assert from "node:assert/strict";

const localized = (ar, en) => ({ ar, en });
const disclaimer = localized("الخط مرسوم يدويًا لاختبار محرّر المسارات. لا تمثّل رؤوسه أثر الطريق التاريخي.",
  "This line was hand-drawn to test the Route Builder. Its vertices do not represent a verified historical path.");
const addNote = (previous, note) => localized([previous?.ar, note.ar].filter(Boolean).join(" "), [previous?.en, note.en].filter(Boolean).join(" "));
const unique = values => [...new Set(values)];
export const sourceId = "source-phase09-illustrative-route-qa";
export const routeIds = {
  prophet: "journey-prophet-hijrah", abu: "journey-abu-bakr-hijrah", gap: "journey-abu-bakr-interrupted",
  hudaybiyyah: "journey-prophet-hudaybiyyah", alternative: "journey-prophet-hudaybiyyah-qa-variant",
};

export function routeAcceptanceData(baseline) {
  const next = structuredClone(baseline);
  const { collections: rows } = next;
  const date = baseline.collections.routes[0].createdAt;
  const metadata = id => ({ id, schemaVersion: 1, createdAt: date, updatedAt: date, revision: 1, editorialStatus: "draft" });
  const reviewTargets = [];
  function get(collection, id) {
    const record = rows[collection].find(item => item.id === id);
    assert.ok(record, `${collection}/${id}`);
    return record;
  }
  function point(id) {
    const { geometry } = get("locations", id);
    assert.equal(geometry?.type, "Point");
    return geometry.coordinates;
  }
  function cite(key, locator, claim) {
    const id = `evidence-phase09-qa-${key}`;
    rows.citations.push({ ...metadata(id), sourceId, locator: { kind: "section", value: locator }, claim: addNote(claim, disclaimer) });
    return id;
  }
  rows.sources.push({ ...metadata(sourceId), kind: "dataset",
    title: localized("بيانات اختبار هندسة المسارات — المرحلة التاسعة", "Phase 09 Route Geometry QA Data"),
    authors: ["Historical Map Studio"], attribution: "Historical Map Studio · Phase 09 acceptance data",
    rights: "Original schematic test polylines for local editing and display. No historical trace or source geometry was reproduced.",
    notes: disclaimer.en,
  });

  function draw(collection, leg, vertices, citation, extraNote = disclaimer) {
    assert.equal(leg.geometry, null);
    const points = [point(leg.startLocationId), ...vertices, point(leg.endLocationId)];
    leg.status = "drawn";
    leg.confidence = "illustrative";
    leg.geometry = { type: "LineString", coordinates: points };
    leg.citationIds = [citation];
    leg.explanation = addNote(leg.explanation, extraNote);
    const owner = collection === "shared-route-legs" ? "sharedLegId" : "segmentId";
    leg.waypointIds = points.map((position, sequence) => {
      const id = `${leg.id}-qa-vertex-${sequence + 1}`;
      rows["route-waypoints"].push({ ...metadata(id), [owner]: leg.id, sequence, position, confidence: "illustrative", citationIds: [citation] });
      return id;
    });
    reviewTargets.push({ collection, id: leg.id });
  }
  for (const { id, vertices, key, description } of [
    { id: "shared-hijrah-mecca-thawr", vertices: [[39.8323, 21.4085], [39.844, 21.3933]], key: "mecca-thawr",
      description: localized("مثال قصير يربط نقطتي مكة وثور.", "Short demo connecting the Mecca and Thawr map anchors.") },
    { id: "shared-hijrah-thawr-quba", vertices: [[39.79, 21.40], [39.57, 21.62], [39.43, 21.93], [39.22, 22.28],
      [39.12, 22.67], [39.10, 23.06], [39.15, 23.48], [39.34, 23.90], [39.55, 24.22]], key: "thawr-quba",
    description: localized("مثال طويل قابل لإعادة الاستخدام بين ثور وقباء.", "Long reusable demo between the Thawr and Quba map anchors.") },
  ]) {
    const leg = get("shared-route-legs", id);
    // The documented stop evidence belongs to use of the leg in each itinerary.
    for (const use of rows["route-segments"].filter(segment => segment.sharedLegId === leg.id)) {
      use.citationIds = unique([...use.citationIds, ...leg.citationIds]);
    }
    draw("shared-route-legs", leg, vertices, cite(key, `Shared sample / ${key}`, description));
  }

  function label(route, note = disclaimer) {
    route.interpretation = "illustrative";
    route.confidence = "illustrative";
    route.sourceIds = unique([...route.sourceIds, sourceId]);
    route.explanation = addNote(route.explanation, note);
    reviewTargets.push({ collection: "routes", id: route.id });
  }
  function independent(route, leg, key, vertices, description, note) {
    route.citationIds = unique([...route.citationIds, ...leg.citationIds]);
    draw("route-segments", leg, vertices, cite(key, `Independent sample / ${key}`, description), note);
  }
  const prophet = get("routes", routeIds.prophet);
  label(prophet);
  independent(prophet, get("route-segments", prophet.segmentIds.at(-1)), "quba-medina",
    [[39.6152, 24.4486], [39.6127, 24.4587]], localized("مثال قصير من قباء إلى مرجع المدينة على الخريطة.",
      "Short demo from Quba to the Medina map anchor."));
  label(get("routes", routeIds.abu));
  const hudaybiyyah = get("routes", routeIds.hudaybiyyah);
  const hudayLeg = get("route-segments", hudaybiyyah.segmentIds[0]);
  const alternative = { ...structuredClone(hudaybiyyah), ...metadata(routeIds.alternative),
    title: localized("مسير الحديبية — بديل تصوري للاختبار", "Hudaybiyyah journey — illustrative test variant"),
    variantOfRouteId: hudaybiyyah.id, segmentIds: [`${routeIds.alternative}-leg-1`],
  };
  const altLeg = { ...structuredClone(hudayLeg), ...metadata(alternative.segmentIds[0]), routeId: alternative.id };
  const splitNote = localized("نقطة قباء على الخط البديل معدّة لاختبار التقسيم ولا تُسجّل محطة في رحلة الحديبية.",
    "The Quba vertex on this alternative is a split-test anchor. It records no Hudaybiyyah stop.");
  label(hudaybiyyah);
  independent(hudaybiyyah, hudayLeg, "medina-hudaybiyyah",
    [[39.65, 24.18], [39.8, 23.74], [39.82, 23.28], [39.93, 22.8], [39.96, 22.29], [39.84, 21.92], [39.72, 21.66]],
    localized("خط تجريبي أول بين المدينة والحديبية.", "Primary demo between the Medina and Hudaybiyyah map anchors."));
  label(alternative, addNote(disclaimer, splitNote));
  independent(alternative, altLeg, "hudaybiyyah-alternative",
    [point("location-quba"), [39.51, 24.18], [39.35, 23.77], [39.42, 23.29], [39.51, 22.77], [39.62, 22.41], [39.53, 22.1], [39.57, 21.75]],
    localized("خط تجريبي بديل بمسار هندسي مختلف.", "Alternative demo with different sample geometry."), addNote(disclaimer, splitNote));
  rows.routes.push(alternative);
  rows["route-segments"].push(altLeg);
  const link = rows["route-event-links"].find(row => row.routeId === hudaybiyyah.id);
  rows["route-event-links"].push({ ...link, ...metadata(`link-${routeIds.alternative}`), routeId: alternative.id });
  return { next, reviewTargets };
}
