import type { StudioDataset, StudioRecord, CollectionName } from "../domain/studio-data";
import type { RecordDiff } from "../domain/data-transfer";
import { adminSections, entityKey, listEntities, type Entity, type RecordEditorialStatus } from "./admin-entities";

export const collectionGroups = [
  { label: "السجلات التاريخية", collections: ["locations", "location-names", "regions", "characters", "relationship-claims", "person-locations",
    "events", "event-participants", "event-locations", "event-relations", "routes", "route-segments", "shared-route-legs", "route-waypoints",
    "route-event-links", "route-stop-event-links"] },
  { label: "المصادر والوسائط", collections: ["sources", "citations", "media"] },
  { label: "الخريطة والمراجعة", collections: ["maps", "map-styles", "label-styles", "settings", "editorial-reviews"] },
] as const satisfies readonly { label: string; collections: readonly CollectionName[] }[];

export const collectionLabels = {
  maps: "خرائط الأساس", "map-styles": "أنماط الخريطة", "label-styles": "أنماط التسميات", settings: "إعدادات الأطلس",
  locations: "المواقع", "location-names": "أسماء المواقع البديلة", regions: "الأقاليم",
  characters: "الشخصيات", "person-locations": "ارتباطات الشخصيات بالمواقع",
  "relationship-claims": "ادعاءات القرابة",
  events: "الأحداث", "event-participants": "مشاركو الأحداث", "event-locations": "مواقع الأحداث",
  "event-relations": "روابط الأحداث",
  routes: "المسارات", "route-segments": "مراحل المسارات", "shared-route-legs": "المراحل المشتركة",
  "route-waypoints": "رؤوس المسارات", "route-event-links": "الأحداث المرتبطة بالمسارات",
  "route-stop-event-links": "أحداث محطات الرحلات",
  sources: "المصادر", citations: "الاستشهادات", media: "الوسائط", "editorial-reviews": "المراجعات",
  "external-identity-bindings": "روابط المعرّفات الخارجية",
  "home-curations": "مختارات واجهة الأطلس",
} satisfies Record<CollectionName, string>;

export const recordCollator = new Intl.Collator("ar", { numeric: true });

export function discoveryEntities(dataset: StudioDataset, changes: RecordDiff[],
  statuses: ReadonlyMap<string, RecordEditorialStatus>): Entity[] {
  const direct = listEntities(dataset, changes, statuses);
  const byKey = new Map(direct.map(entity => [entity.key, entity]));
  const rows = dataset.collections;
  const changesByKey = new Set(changes.map(({ collection, id }) => entityKey(collection, id)));
  const legs = new Map(rows["route-segments"].map(leg => [leg.id, leg]));
  const sharedLegs = new Map(rows["shared-route-legs"].map(leg => [leg.id, leg]));
  const routes = new Map(rows.routes.map(route => [route.id, route]));
  const nameOf = (collection: CollectionName, id: string | null | undefined) =>
    id ? byKey.get(entityKey(collection, id))?.name : undefined;
  const routeSection = adminSections.find(section => section.id === "routes")!;
  const sharedUses = new Map<string, { parentKey: string; legId: string; name: string; sequence: number }[]>();
  for (const leg of rows["route-segments"]) {
    if (!leg.sharedLegId) continue;
    const route = routes.get(leg.routeId);
    if (!route) continue;
    const uses = sharedUses.get(leg.sharedLegId) ?? [];
    uses.push({ parentKey: entityKey("routes", route.id), legId: leg.id, name: route.title.ar, sequence: leg.sequence });
    sharedUses.set(leg.sharedLegId, uses);
  }
  for (const uses of sharedUses.values()) uses.sort((a, b) => recordCollator.compare(a.name, b.name) ||
    a.parentKey.localeCompare(b.parentKey) || a.sequence - b.sequence || a.legId.localeCompare(b.legId));

  function related(collection: CollectionName, record: StudioRecord, name: Entity["name"], relationship: NonNullable<Entity["relationship"]>): Entity {
    const parent = relationship.parentKey ? byKey.get(relationship.parentKey) : undefined;
    const key = entityKey(collection, record.id);
    const status = statuses.get(key) ?? (changesByKey.has(key) ? "draft" : "published");
    const date = "date" in record ? record.date : "validDuring" in record ? record.validDuring : undefined;
    return { key, collection, record, section: parent?.section ?? (collection === "settings" ? adminSections[10] : routeSection),
      name, relationship, date, status, isDraft: status !== "published" };
  }
  const legName = (leg: Pick<StudioRecord<"route-segments">, "startLocationId" | "endLocationId" | "sequence">) => {
    const start = nameOf("locations", leg.startLocationId)?.ar;
    const end = nameOf("locations", leg.endLocationId)?.ar;
    if (start && end) return start + " ← " + end;
    return "المرحلة " + (leg.sequence + 1);
  };
  return [
    ...direct,
    ...rows["location-names"].map(alias => related("location-names", alias, { ar: alias.name }, {
      parentKey: entityKey("locations", alias.locationId),
    })),
    ...rows["event-participants"].map(row => related("event-participants", row,
      nameOf("characters", row.personId) ?? { ar: "مشارك في الحدث" }, { parentKey: entityKey("events", row.eventId) })),
    ...rows["event-locations"].map(row => related("event-locations", row,
      nameOf("locations", row.locationId) ?? { ar: "موقع الحدث" }, { parentKey: entityKey("events", row.eventId) })),
    ...(rows["event-relations"] ?? []).map(row => related("event-relations", row, {
      ar: [nameOf("events", row.fromEventId)?.ar, nameOf("events", row.toEventId)?.ar].filter(Boolean).join(" ← "),
    }, { parentKey: entityKey("events", row.fromEventId) })),
    ...rows["person-locations"].map(row => related("person-locations", row,
      nameOf("locations", row.locationId) ?? { ar: "موقع مرتبط بالشخصية" }, { parentKey: entityKey("characters", row.personId) })),
    ...(rows["relationship-claims"] ?? []).map(row => related("relationship-claims", row, {
      ar: [nameOf("characters", row.fromPersonId)?.ar, nameOf("characters", row.toPersonId)?.ar].filter(Boolean).join(" · "),
    }, { parentKey: entityKey("characters", row.toPersonId) })),
    ...rows["route-segments"].map(leg => related("route-segments", leg, { ar: legName(leg) }, {
      parentKey: entityKey("routes", leg.routeId), legId: leg.id,
    })),
    ...rows["shared-route-legs"].map(leg => related("shared-route-legs", leg, leg.title, {
      sharedId: leg.id, uses: sharedUses.get(leg.id),
    })),
    ...rows["route-waypoints"].map(point => {
      const leg = point.segmentId ? legs.get(point.segmentId) : undefined;
      const shared = point.sharedLegId ? sharedLegs.get(point.sharedLegId) : undefined;
      const name = nameOf("locations", point.locationId);
      const title = "الرأس " + (point.sequence + 1);
      return related("route-waypoints", point, { ar: title + (name ? " · " + name.ar : ""), en: name?.en }, {
        parentKey: leg && entityKey("routes", leg.routeId),
        legId: leg?.id, sharedId: shared?.id, uses: shared && sharedUses.get(shared.id),
      });
    }),
    ...rows["route-event-links"].map(row => related("route-event-links", row,
      nameOf("events", row.eventId) ?? { ar: "حدث مرتبط بالمسار" }, { parentKey: entityKey("routes", row.routeId) })),
    ...(rows["route-stop-event-links"] ?? []).map(row => related("route-stop-event-links", row, {
      ar: [nameOf("events", row.eventId)?.ar, nameOf("locations", row.locationId)?.ar].filter(Boolean).join(" · "),
    }, { parentKey: entityKey("routes", row.routeId), legId: row.segmentId })),
    ...rows.settings.map(row => related("settings", row, row.atlasDisplay?.title ?? { ar: "إعدادات الأطلس" }, {})),
  ];
}

export function relationshipTarget(entity: Entity, activeKey: string | null) {
  const relationship = entity.relationship;
  if (!relationship) return;
  const use = relationship.uses?.find(item => item.parentKey === activeKey) ?? relationship.uses?.[0];
  return use ? { ...relationship, parentKey: use.parentKey, legId: use.legId } : relationship;
}
