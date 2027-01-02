// Journey model (2027 redesign): a character EVENT timeline, not a calendar.
// Time only exists where an event exists — empty months/years never appear.
// Pure functions over a small DTO so the server component owns data loading
// (via the existing seed/service layer) and React never imports data/*.json.

export type Coord = [number, number];

export interface JourneyCharacter {
  id: string;
  name: string;
  /** Historical name-plate text (calligraphic medallion; never a face). */
  plateName: string;
  plateTitle: string;
  bio: string;
  color: string;
  /** Historical photo when one exists; null = calligraphy name plate. */
  image: { url: string; attribution: string; generated?: boolean } | null;
  status: string;
  citationIds: string[];
}

/** Split a full name into plate name + title (e.g. عمر / بن الخطاب). */
const FIXED_PLATES: Record<string, [string, string]> = {
  "prophet-muhammad": ["محمد ﷺ", "رسول الله"],
  "abu-bakr-al-siddiq": ["أبو بكر", "الصديق"],
  "umar-ibn-al-khattab": ["عمر", "بن الخطاب"],
  "ali-ibn-abi-talib": ["علي", "بن أبي طالب"],
  "uthman-ibn-affan": ["عثمان", "بن عفان"],
};
export function namePlate(id: string, name: string): { plateName: string; plateTitle: string } {
  const fixed = FIXED_PLATES[id];
  if (fixed) return { plateName: fixed[0], plateTitle: fixed[1] };
  const match = name.match(/^(.*?)\s+(بن|بنت)\s+(.+)$/);
  if (match) return { plateName: match[1], plateTitle: `${match[2]} ${match[3]}` };
  const parts = name.split(/\s+/);
  return parts.length > 1
    ? { plateName: parts[0], plateTitle: parts.slice(1).join(" ") }
    : { plateName: name, plateTitle: "" };
}

/** Medallion diameter (px) proportional to map zoom: compact name-only far
 *  away (~41px), ~45 default, ~59 mid, max ~80 close with title shown. */
export function medallionSizeAtZoom(zoom: number): number {
  const stops: [number, number][] = [[3.2, 41], [4.35, 45], [6, 59], [8, 80]];
  if (zoom <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (zoom <= stops[i][0]) {
      const [z0, s0] = stops[i - 1]; const [z1, s1] = stops[i];
      return Math.round(s0 + ((s1 - s0) * (zoom - z0)) / (z1 - z0));
    }
  }
  return 80;
}

export interface JourneyPlace {
  id: string;
  name: string;
  kind: string;
  coord: Coord | null;
  notes: string;
  eventCount: number;
  status: string;
  citationIds: string[];
  alternativeNames: string[];
  /** Distinct visitor icon key (kaaba|mosque|mountain|cave|battle|star|none). */
  icon: string;
}

export interface JourneySource { id: string; title: string; status: string }
export interface JourneyCitation {
  id: string; sourceId: string; sourceTitle: string;
  locator: string; claim: string; status: string;
}
export interface JourneyMedia {
  id: string; title: string; url: string; attribution: string; rights: string; status: string;
}
export const PLACE_ICONS: Record<string, string> = {
  none: "بدون أيقونة", kaaba: "الكعبة", mosque: "مسجد", mountain: "جبل",
  cave: "غار", battle: "معركة", star: "نجمة", well: "بئر",
};
export const STATUS_LABELS: Record<string, string> = {
  draft: "مسودة", "in-review": "قيد المراجعة", approved: "معتمد",
  published: "منشور", rejected: "مرفوض",
};
export function statusLabel(status: string): string { return STATUS_LABELS[status] ?? status; }

export interface JourneyEvent {
  id: string;
  title: string;
  story: string;
  category: string;
  dateLabel: string;
  /** Fractional CE year used only for ordering; never shown as a calendar. */
  sortKey: number;
  approximate: boolean;
  placeIds: string[];
  /** Primary place (destination first) — where participants end up. */
  placeId: string | null;
  participantIds: string[];
  /** Only actual travelers move; order-givers/stayers never travel. */
  travelerIds: string[];
  sourceLabel: string;
  sourceLabels: string[];
  image: { url: string; attribution: string; generated?: boolean } | null;
  status: string;
  citationIds: string[];
  mediaIds: string[];
  /** Admin-edited journey waypoints into this event's place (avoid sea). */
  waypoints: Coord[];
  detail: string;
  verses: { reference: string; text: string }[];
  hadith: { reference: string; text: string }[];
  poetry: { reference: string; text: string }[];
  sourceTexts: { sourceId: string; sourceTitle: string; locator: string; text: string }[];
}

export interface JourneyRelation {
  id: string;
  fromId: string;
  toId: string;
  kind: string;
  parentRole: string | null;
  status: string;
  citationIds: string[];
}

export interface JourneyBorder {
  id: string;
  name: string;
  theme: string;
  /** Inclusive CE-year window in which this snapshot is shown. */
  fromKey: number;
  toKey: number;
  polygon: Coord[];
  illustrative: boolean;
  status: string;
  citationIds: string[];
}

export interface JourneyData {
  characters: JourneyCharacter[];
  places: JourneyPlace[];
  events: JourneyEvent[];
  relations: JourneyRelation[];
  borders: JourneyBorder[];
  sources: JourneySource[];
  citations: JourneyCitation[];
  media: JourneyMedia[];
}

/** Luminous palette: sand land, turquoise sea, emerald + coral. No gold. */
export const PALETTE = {
  land: "#f2d492",
  landEdge: "#d9a75f",
  sea: "#2fb3a6",
  seaDeep: "#1d8f96",
  emerald: "#0e7a5f",
  coral: "#e85d4a",
  ink: "#21312b",
  paper: "#fff8ec",
} as const;

/** Character colors: rich, harmonious, never gold/pale. Assigned by id hash
 *  unless the character is one of the four defaults with a fixed color. */
const CHARACTER_COLORS = ["#0e7a5f", "#e85d4a", "#147d9e", "#7a4fa3", "#c2457a", "#2e7d32", "#b3541e", "#38618c"];
const FIXED_COLORS: Record<string, string> = {
  "prophet-muhammad": "#0e7a5f",
  "abu-bakr-al-siddiq": "#147d9e",
  "umar-ibn-al-khattab": "#c2452e",
  "ali-ibn-abi-talib": "#3b4fa0",
  "uthman-ibn-affan": "#0e7c86",
};

export function characterColor(id: string): string {
  if (FIXED_COLORS[id]) return FIXED_COLORS[id];
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return CHARACTER_COLORS[hash % CHARACTER_COLORS.length];
}

export const DEFAULT_CHARACTER_IDS = [
  "prophet-muhammad",
  "abu-bakr-al-siddiq",
  "umar-ibn-al-khattab",
  "ali-ibn-abi-talib",
];
export const MAX_CHARACTERS = 4;

/** Event-type strip colors + Arabic labels for the dynamic card. */
export const CATEGORY_META: Record<string, { label: string; color: string; pattern: string }> = {
  battle: { label: "غزوة / معركة", color: "#e85d4a", pattern: "stripes" },
  migration: { label: "هجرة / رحلة", color: "#147d9e", pattern: "waves" },
  religious: { label: "حدث ديني", color: "#0e7a5f", pattern: "arches" },
  political: { label: "حدث سياسي", color: "#7a4fa3", pattern: "diamonds" },
  death: { label: "وفاة", color: "#5b6b63", pattern: "dots" },
  other: { label: "حدث", color: "#b3541e", pattern: "grid" },
  birth: { label: "ميلاد", color: "#2e7d32", pattern: "arches" },
  marriage: { label: "زواج", color: "#c2457a", pattern: "diamonds" },
  revelation: { label: "وحي", color: "#0e7a5f", pattern: "arches" },
  treaty: { label: "صلح / عهد", color: "#147d9e", pattern: "waves" },
  delegation: { label: "وفد", color: "#7a4fa3", pattern: "diamonds" },
  expedition: { label: "سرية", color: "#d96c2c", pattern: "stripes" },
  pilgrimage: { label: "حج / عمرة", color: "#0e7c86", pattern: "arches" },
  personal: { label: "حدث شخصي", color: "#38618c", pattern: "dots" },
};
export function categoryMeta(category: string) {
  return CATEGORY_META[category] ?? CATEGORY_META.other;
}

// ---------------------------------------------------------------------------
// Building the DTO from the canonical dataset collections (structural input,
// so tests can pass synthetic fixtures and the server passes studioSeed).
// ---------------------------------------------------------------------------

type AnyRecord = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

function ar(value: AnyRecord | undefined): string {
  return value?.ar ?? value?.en ?? "";
}

/** Convert a historical date to a fractional CE ordering key + Arabic label. */
export function dateKeyAndLabel(date: AnyRecord | undefined): { sortKey: number; label: string; approximate: boolean } {
  if (!date) return { sortKey: 0, label: "تاريخ غير مؤكد", approximate: true };
  const point = date.kind === "range" ? date.start : date.date;
  const year: number = point?.year ?? 0;
  const month: number = point?.month ?? 1;
  const approximate = date.certainty !== "stated";
  if (date.calendar === "hijri") {
    // 1 AH began July 622 CE; a Hijri year ≈ 0.9702 solar years.
    const sortKey = 622.5 + (year - 1) * 0.9702 + ((month - 1) / 12) * 0.9702;
    const label = point?.precision === "month" || point?.month
      ? `${hijriMonthName(month)} ${year} هـ`
      : `${year} هـ`;
    return { sortKey, label: approximate ? `نحو ${label}` : label, approximate };
  }
  const sortKey = year + (month - 1) / 12;
  const label = `${year} م`;
  return { sortKey, label: approximate ? `نحو ${label}` : label, approximate };
}

const HIJRI_MONTHS = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
export function hijriMonthName(month: number): string {
  return HIJRI_MONTHS[Math.min(12, Math.max(1, month)) - 1];
}

const ROLE_RANK: Record<string, number> = { destination: 0, site: 1, stop: 2, origin: 3, context: 4 };

export function buildJourneyData(collections: Record<string, AnyRecord[]>): JourneyData {
  const characters: JourneyCharacter[] = (collections.characters ?? []).map((c) => {
    const name = ar(c.name);
    const derived = namePlate(c.id, name);
    return {
      id: c.id,
      name,
      // Admin-authored plate text wins over the derived split.
      plateName: ar(c.plateName) || derived.plateName,
      plateTitle: ar(c.plateTitle) || derived.plateTitle,
      bio: ar(c.biography),
      color: c.plateColor || characterColor(c.id),
      image: c.profile?.image?.url ? { url: c.profile.image.url, attribution: c.profile.image.attribution ?? "", generated: !!c.profile.image.generated } : c.image?.url ? { url: c.image.url, attribution: c.image.attribution ?? "", generated: !!c.image.generated } : null,
      status: c.editorialStatus ?? "draft",
      citationIds: c.citationIds ?? c.biographyCitationIds ?? [],
    };
  });

  const altNames = new Map<string, string[]>();
  for (const n of collections["location-names"] ?? []) {
    const list = altNames.get(n.locationId) ?? [];
    if (n.name) list.push(n.name);
    altNames.set(n.locationId, list);
  }
  const places: JourneyPlace[] = (collections.locations ?? []).map((l) => ({
    id: l.id,
    name: ar(l.name),
    kind: l.featureType ?? "landmark",
    coord: l.geometry?.type === "Point" ? (l.geometry.coordinates as Coord) : null,
    notes: ar(l.notes),
    eventCount: 0,
    status: l.editorialStatus ?? "draft",
    citationIds: l.citationIds ?? [],
    alternativeNames: [...(altNames.get(l.id) ?? []), ...((l.alternateNames ?? []).map((a: AnyRecord) => ar(a)).filter(Boolean))],
    icon: l.icon ?? (l.id.includes("mecca") || ar(l.name) === "مكة" || ar(l.name) === "مكة المكرمة" ? "kaaba"
      : ar(l.name) === "المدينة المنورة" ? "mosque" : "none"),
  }));
  const placeById = new Map(places.map((p) => [p.id, p]));

  const sourceById = new Map((collections.sources ?? []).map((s) => [s.id, ar(s.title)]));
  const citationSourceId = new Map((collections.citations ?? []).map((c) => [c.id, c.sourceId as string]));
  const mediaById = new Map((collections.media ?? []).map((m) => [m.id, m]));

  const participantsByEvent = new Map<string, string[]>();
  const travelersByEvent = new Map<string, string[]>();
  for (const p of collections["event-participants"] ?? []) {
    const list = participantsByEvent.get(p.eventId) ?? [];
    list.push(p.personId);
    participantsByEvent.set(p.eventId, list);
    if (p.role === "traveler") {
      const t = travelersByEvent.get(p.eventId) ?? [];
      t.push(p.personId);
      travelersByEvent.set(p.eventId, t);
    }
  }
  const locationsByEvent = new Map<string, AnyRecord[]>();
  for (const l of collections["event-locations"] ?? []) {
    const list = locationsByEvent.get(l.eventId) ?? [];
    list.push(l);
    locationsByEvent.set(l.eventId, list);
  }

  for (const link of collections["event-locations"] ?? []) {
    const place = placeById.get(link.locationId);
    if (place) place.eventCount += 1;
  }

  const events: JourneyEvent[] = (collections.events ?? []).map((e) => {
    const { sortKey, label, approximate } = dateKeyAndLabel(e.date);
    const links = [...(locationsByEvent.get(e.id) ?? [])].sort(
      (a, b) => (ROLE_RANK[a.role] ?? 9) - (ROLE_RANK[b.role] ?? 9),
    );
    const placeIds = links.map((l) => l.locationId).filter((id) => placeById.has(id));
    const primary = placeIds.find((id) => placeById.get(id)?.coord) ?? placeIds[0] ?? null;
    const ORDER = ["source-ibn-hisham", "source-raheeq", "source-ibn-kathir"];
    const cited = [...new Set((e.citationIds ?? []).map((id: string) => citationSourceId.get(id)).filter(Boolean))] as string[];
    cited.sort((a, b) => (ORDER.indexOf(a) + 1 || 99) - (ORDER.indexOf(b) + 1 || 99));
    const sourceLabels = cited.map((id) => sourceById.get(id) ?? id);
    const sourceLabel = sourceLabels[0] ?? "";
    const media = (e.mediaIds ?? []).map((id: string) => mediaById.get(id)).find((m: AnyRecord) => m?.url);
    return {
      id: e.id,
      title: ar(e.title),
      story: ar(e.summary),
      category: e.category ?? "other",
      dateLabel: label,
      sortKey,
      approximate,
      placeIds,
      placeId: primary,
      participantIds: participantsByEvent.get(e.id) ?? [],
      travelerIds: travelersByEvent.get(e.id) ?? [],
      sourceLabel,
      sourceLabels,
      image: media ? { url: media.url, attribution: media.attribution ?? ar(media.title) } : null,
      status: e.editorialStatus ?? "draft",
      citationIds: e.citationIds ?? [],
      mediaIds: e.mediaIds ?? [],
      waypoints: (e.journeyWaypoints ?? []) as Coord[],
      detail: ar(e.detail),
      verses: e.readings?.verses ?? [],
      hadith: e.readings?.hadith ?? [],
      poetry: e.readings?.poetry ?? [],
      sourceTexts: (e.readings?.sourceTexts ?? []).map((t: AnyRecord) => ({
        sourceId: t.sourceId, sourceTitle: sourceById.get(t.sourceId) ?? t.sourceId,
        locator: t.locator ?? "", text: t.text ?? "",
      })),
    };
  }).sort((a, b) => a.sortKey - b.sortKey || a.id.localeCompare(b.id));

  const relations: JourneyRelation[] = (collections["relationship-claims"] ?? []).map((r) => ({
    id: r.id ?? `${r.fromPersonId}-${r.toPersonId}-${r.kind}`,
    fromId: r.fromPersonId,
    toId: r.toPersonId,
    kind: r.kind,
    parentRole: r.parentRole ?? null,
    status: r.editorialStatus ?? "draft",
    citationIds: r.citationIds ?? [],
  }));

  // Historical borders: real region geometry when the dataset has it;
  // otherwise clearly-labelled illustrative snapshots so the visitor sees
  // borders change with time until the admin draws sourced polygons.
  const borders: JourneyBorder[] = [];
  for (const region of collections.regions ?? []) {
    const ring = region.geometry?.type === "Polygon" ? region.geometry.coordinates?.[0] : null;
    if (!ring?.length) continue;
    const from = dateKeyAndLabel(region.validDuring).sortKey;
    const end = region.validDuring?.kind === "range"
      ? dateKeyAndLabel({ ...region.validDuring, kind: "point", date: region.validDuring.end }).sortKey
      : from + 50;
    borders.push({
      id: region.id, name: ar(region.name), theme: "emerald",
      fromKey: from, toKey: end, polygon: ring as Coord[], illustrative: false,
      status: region.editorialStatus ?? "draft", citationIds: region.citationIds ?? [],
    });
  }
  if (!borders.length) borders.push(...ILLUSTRATIVE_BORDERS);

  const sources: JourneySource[] = (collections.sources ?? []).map((src) => ({
    id: src.id, title: ar(src.title), status: src.editorialStatus ?? "draft",
  }));
  const citations: JourneyCitation[] = (collections.citations ?? []).map((c) => ({
    id: c.id, sourceId: c.sourceId, sourceTitle: sourceById.get(c.sourceId) ?? "",
    locator: c.locator?.value ?? "", claim: ar(c.claim), status: c.editorialStatus ?? "draft",
  }));
  const media: JourneyMedia[] = (collections.media ?? []).filter((m) => m.url).map((m) => ({
    id: m.id, title: ar(m.title), url: m.url, attribution: m.attribution ?? "",
    rights: m.rights ?? "", status: m.editorialStatus ?? "draft",
  }));
  return { characters, places, events, relations, borders, sources, citations, media };
}

/** Coarse, explicitly approximate snapshots (labelled «حدود تقريبية» in UI).
 *  Replaced automatically once admin-authored region geometry exists. */
export const ILLUSTRATIVE_BORDERS: JourneyBorder[] = [
  {
    id: "snapshot-hijaz-early", name: "الحجاز (حدود تقريبية)", theme: "emerald",
    fromKey: 0, toKey: 622.5, illustrative: true, status: "draft", citationIds: [],
    polygon: [[35.5, 28.5], [39, 29.5], [42.5, 27], [43.5, 23], [42, 19], [39.5, 18.5], [37, 21], [35.8, 24.5], [35.5, 28.5]],
  },
  {
    id: "snapshot-medina-state", name: "دولة المدينة (حدود تقريبية)", theme: "emerald",
    fromKey: 622.5, toKey: 632.5, illustrative: true, status: "draft", citationIds: [],
    polygon: [[34.8, 29.8], [39.5, 30.5], [44, 28.5], [47.5, 26], [50, 24], [48, 20], [44, 16.5], [40, 15], [37.5, 18], [36, 22], [34.8, 26], [34.8, 29.8]],
  },
  {
    id: "snapshot-rashidun", name: "الخلافة الراشدة (حدود تقريبية)", theme: "emerald",
    fromKey: 632.5, toKey: 700, illustrative: true, status: "draft", citationIds: [],
    polygon: [[29, 33.5], [33, 36.5], [38, 37.5], [44, 38], [48.5, 34], [51, 29], [54, 26], [52, 21], [48, 17], [43, 13.5], [39, 15], [36.5, 19], [33, 24], [30, 29], [29, 33.5]],
  },
];

export function borderAt(borders: JourneyBorder[], sortKey: number): JourneyBorder | null {
  return borders.find((b) => sortKey >= b.fromKey && sortKey < b.toKey) ?? null;
}

// ---------------------------------------------------------------------------
// Stops & the shared event timeline
// ---------------------------------------------------------------------------

export interface Stop {
  placeId: string | null;
  placeName: string;
  coord: Coord | null;
  eventIds: string[];
  sortKey: number;
}

/** A character's stops, derived from events they take part in.
 *  Consecutive events at the same place merge into one stop (no journey). */
export function characterStops(data: JourneyData, characterId: string): Stop[] {
  const placeById = new Map(data.places.map((p) => [p.id, p]));
  const stops: Stop[] = [];
  for (const event of data.events) {
    if (!event.participantIds.includes(characterId)) continue;
    // Accuracy: an order-giver or stayer does not travel. When travelers
    // are specified, only they gain a stop at this event's place.
    if (event.travelerIds.length && !event.travelerIds.includes(characterId)) continue;
    const place = event.placeId ? placeById.get(event.placeId) : undefined;
    const last = stops[stops.length - 1];
    if (last && last.placeId && last.placeId === event.placeId) {
      last.eventIds.push(event.id);
      continue;
    }
    stops.push({
      placeId: event.placeId,
      placeName: place?.name ?? "مكان غير محدد",
      coord: place?.coord ?? null,
      eventIds: [event.id],
      sortKey: event.sortKey,
    });
  }
  return stops;
}

export interface TimelineStep {
  event: JourneyEvent;
  /** Stops each selected character occupies AT this step (after arriving). */
  stopIndexByCharacter: Record<string, number>;
}

/** Shared timeline for the selected characters: one step per event that
 *  involves at least one of them. Months/years with no event do not exist. */
export function buildTimeline(data: JourneyData, characterIds: string[]): TimelineStep[] {
  const stopsByCharacter = new Map(characterIds.map((id) => [id, characterStops(data, id)]));
  const steps: TimelineStep[] = [];
  for (const event of data.events) {
    if (!event.participantIds.some((id) => characterIds.includes(id))) continue;
    const stopIndexByCharacter: Record<string, number> = {};
    for (const id of characterIds) {
      const stops = stopsByCharacter.get(id) ?? [];
      let index = -1;
      stops.forEach((stop, i) => { if (stop.sortKey <= event.sortKey) index = i; });
      stopIndexByCharacter[id] = index;
    }
    steps.push({ event, stopIndexByCharacter });
  }
  return steps;
}

// ---------------------------------------------------------------------------
// One-path state machine.
// Each character shows AT MOST one path: the segment into their current
// stop. It appears when that journey starts, stays after arrival, and is
// erased the moment the next journey starts. Future segments never exist
// in the output, and same-place moves produce no path at all.
// ---------------------------------------------------------------------------

export interface PathSegment {
  characterId: string;
  from: Coord;
  to: Coord;
  fromName: string;
  toName: string;
  waypoints: Coord[];
}

export function visiblePath(
  data: JourneyData,
  characterId: string,
  step: TimelineStep | null,
): PathSegment | null {
  if (!step) return null;
  const stops = characterStops(data, characterId);
  const index = step.stopIndexByCharacter[characterId] ?? -1;
  if (index <= 0) return null; // first stop: nowhere travelled from yet
  const current = stops[index];
  const previous = stops[index - 1];
  if (!current.coord || !previous.coord) return null;
  if (current.placeId && current.placeId === previous.placeId) return null;
  if (current.coord[0] === previous.coord[0] && current.coord[1] === previous.coord[1]) return null;
  const arrival = data.events.find((e) => current.eventIds.includes(e.id));
  return {
    characterId,
    from: previous.coord,
    to: current.coord,
    fromName: previous.placeName,
    toName: current.placeName,
    waypoints: arrival?.waypoints ?? [],
  };
}

/** The EXISTING auto-generated journey into an arrival event, for the
 *  admin path editor: first participant who actually travelled into this
 *  event's place from a different previous stop. Null when nobody travelled
 *  (same-place event — there is no path to edit). */
export function journeyForEvent(data: JourneyData, eventId: string): PathSegment | null {
  const event = data.events.find((e) => e.id === eventId);
  if (!event) return null;
  for (const characterId of event.participantIds) {
    const stops = characterStops(data, characterId);
    const index = stops.findIndex((stop) => stop.eventIds[0] === eventId);
    if (index <= 0) continue; // only the arrival event owns the path
    const current = stops[index];
    const previous = stops[index - 1];
    if (!current.coord || !previous.coord) continue;
    if (current.placeId && current.placeId === previous.placeId) continue;
    if (current.coord[0] === previous.coord[0] && current.coord[1] === previous.coord[1]) continue;
    return {
      characterId, from: previous.coord, to: current.coord,
      fromName: previous.placeName, toName: current.placeName,
      waypoints: event.waypoints ?? [],
    };
  }
  return null;
}

/** Sampled polyline of the visitor path through [from, ...waypoints, to]
 *  (gentle arc per leg, exactly what footprints walk), for drawing the
 *  existing path in the admin editor. */
export function pathPolyline(points: Coord[], samplesPerLeg = 24): Coord[] {
  if (points.length < 2) return [...points];
  const line: Coord[] = [];
  for (let leg = 1; leg < points.length; leg++) {
    for (let i = leg === 1 ? 0 : 1; i <= samplesPerLeg; i++) {
      line.push(arcPoint(points[leg - 1], points[leg], i / samplesPerLeg));
    }
  }
  return line;
}

/** Draggable handle position on each leg of the existing path (arc midpoint). */
export function pathHandles(points: Coord[]): Coord[] {
  const handles: Coord[] = [];
  for (let leg = 1; leg < points.length; leg++) {
    handles.push(arcPoint(points[leg - 1], points[leg], 0.5));
  }
  return handles;
}

/** Straight midpoint of a path leg — the single bend handle. Dragging it
 *  moves ONE point only; it never splits the path or adds handles. */
export function pathMidpoint(a: Coord, b: Coord): Coord {
  return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

/** Dragging the bend handle: with no waypoints it becomes the single
 *  waypoint; with waypoints it moves the middle one only. The waypoint
 *  count never changes — splitting is a separate explicit action. */
export function dragBendPoint(waypoints: Coord[], coord: Coord): Coord[] {
  if (!waypoints.length) return [coord];
  const middle = Math.floor((waypoints.length - 1) / 2);
  return waypoints.map((pt, i) => (i === middle ? coord : pt));
}

/** Explicit split: insert a new waypoint at coord, in path order. */
export function splitPathAt(from: Coord, waypoints: Coord[], to: Coord, coord: Coord): Coord[] {
  const index = waypointInsertIndex([from, ...waypoints, to], coord);
  return [...waypoints.slice(0, index), coord, ...waypoints.slice(index)];
}

/** Index in waypoints where a clicked coord belongs (nearest leg), so a
 *  map click edits the existing path in order instead of appending. */
export function waypointInsertIndex(points: Coord[], coord: Coord): number {
  let bestLeg = 1;
  let bestDistance = Infinity;
  for (let leg = 1; leg < points.length; leg++) {
    const a = points[leg - 1];
    const b = points[leg];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const lengthSq = dx * dx + dy * dy || 1;
    const t = Math.min(1, Math.max(0, ((coord[0] - a[0]) * dx + (coord[1] - a[1]) * dy) / lengthSq));
    const distance = Math.hypot(coord[0] - (a[0] + t * dx), coord[1] - (a[1] + t * dy));
    if (distance < bestDistance) { bestDistance = distance; bestLeg = leg; }
  }
  return bestLeg - 1;
}

/** Where a character stands at a step (their current stop coordinate). */
export function characterPosition(
  data: JourneyData,
  characterId: string,
  step: TimelineStep | null,
): { coord: Coord; placeName: string } | null {
  if (!step) return null;
  const stops = characterStops(data, characterId);
  const index = step.stopIndexByCharacter[characterId] ?? -1;
  // Walk back to the nearest stop with a known coordinate.
  for (let i = index; i >= 0; i--) {
    if (stops[i].coord) return { coord: stops[i].coord!, placeName: stops[i].placeName };
  }
  return null;
}

/** Does moving from step A to step B start a new journey for this character? */
export function journeyBetween(
  data: JourneyData,
  characterId: string,
  from: TimelineStep | null,
  to: TimelineStep | null,
): PathSegment | null {
  if (!to) return null;
  const before = from?.stopIndexByCharacter[characterId] ?? -1;
  const after = to.stopIndexByCharacter[characterId] ?? -1;
  if (after <= before) return null; // no new stop → no journey
  return visiblePath(data, characterId, to);
}

// ---------------------------------------------------------------------------
// Footprint geometry: many small alternating footprints along a gentle arc.
// ---------------------------------------------------------------------------

export interface Footprint { coord: Coord; bearing: number; side: 1 | -1 }

export function arcPoint(from: Coord, to: Coord, t: number): Coord {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dist = Math.hypot(dx, dy) || 1;
  // Gentle bow perpendicular to travel, capped so long journeys stay sane.
  const bow = Math.min(dist * 0.16, 2.2);
  const cx = (from[0] + to[0]) / 2 + (-dy / dist) * bow;
  const cy = (from[1] + to[1]) / 2 + (dx / dist) * bow;
  const u = 1 - t;
  return [u * u * from[0] + 2 * u * t * cx + t * t * to[0], u * u * from[1] + 2 * u * t * cy + t * t * to[1]];
}

/** Footprints through admin waypoints (polyline of gentle arcs), so an
 *  edited route can avoid the sea instead of bowing across it. */
export function footprintsThrough(points: Coord[], progress: number): Footprint[] {
  if (points.length < 2) return [];
  const legs: { from: Coord; to: Coord; length: number }[] = [];
  let totalLength = 0;
  for (let i = 1; i < points.length; i++) {
    const length = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    legs.push({ from: points[i - 1], to: points[i], length });
    totalLength += length;
  }
  void totalLength;
  const prints: Footprint[] = [];
  for (const leg of legs) prints.push(...footprintsAlong(leg.from, leg.to, 1));
  const shown = Math.floor(prints.length * Math.min(1, Math.max(0, progress)));
  return prints.slice(0, shown);
}

/** Point at progress t along [from, ...waypoints, to] (arc per leg). */
export function pointThrough(points: Coord[], t: number): Coord {
  if (points.length < 2) return points[0] ?? [0, 0];
  const legs = points.slice(1).map((to, i) => ({
    from: points[i], to,
    length: Math.hypot(to[0] - points[i][0], to[1] - points[i][1]),
  }));
  const total = legs.reduce((sum, leg) => sum + leg.length, 0) || 1;
  let remaining = Math.min(1, Math.max(0, t)) * total;
  for (const leg of legs) {
    if (remaining <= leg.length) return arcPoint(leg.from, leg.to, leg.length ? remaining / leg.length : 1);
    remaining -= leg.length;
  }
  return points[points.length - 1];
}

export function footprintsAlong(from: Coord, to: Coord, progress: number): Footprint[] {
  const dist = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const total = Math.max(8, Math.min(64, Math.round(dist * 9)));
  const shown = Math.floor(total * Math.min(1, Math.max(0, progress)));
  const prints: Footprint[] = [];
  for (let i = 0; i < shown; i++) {
    const t = (i + 0.5) / total;
    const here = arcPoint(from, to, t);
    const ahead = arcPoint(from, to, Math.min(1, t + 0.02));
    const bearing = (Math.atan2(ahead[0] - here[0], ahead[1] - here[1]) * 180) / Math.PI;
    const side = i % 2 === 0 ? 1 : -1;
    const rad = (bearing * Math.PI) / 180;
    const offset = 0.045;
    prints.push({
      coord: [here[0] + Math.cos(rad) * offset * side, here[1] - Math.sin(rad) * offset * side],
      bearing,
      side: side as 1 | -1,
    });
  }
  return prints;
}

/** Every journey takes the same time, however far it is. */
export const JOURNEY_DURATION_MS = 2600;

// ---------------------------------------------------------------------------
// Place events + genealogy
// ---------------------------------------------------------------------------

export function eventsAtPlace(data: JourneyData, placeId: string): JourneyEvent[] {
  return data.events.filter((e) => e.placeIds.includes(placeId));
}

export interface FamilyTree {
  character: JourneyCharacter;
  grandparents: JourneyCharacter[];
  greatGrandparents: JourneyCharacter[];
  /** Which grandparent each great-grandparent belongs to. */
  greatGrandparentOf: Record<string, string>;
  /** Other parent (mother/father) per child id, when known. */
  childOtherParent: Record<string, string>;
  parents: JourneyCharacter[];
  spouses: JourneyCharacter[];
  siblings: JourneyCharacter[];
  children: JourneyCharacter[];
  /** Relation label per person id, as shown on the tree plate chip. */
  labels: Record<string, string>;
  /** Which parent each grandparent belongs to (person id -> parent id). */
  grandparentOf: Record<string, string>;
  /** Father chain, e.g. محمد بن عبد الله بن عبد المطلب. */
  nasab: string;
}

export function familyTree(data: JourneyData, characterId: string): FamilyTree | null {
  const byId = new Map(data.characters.map((c) => [c.id, c]));
  const character = byId.get(characterId);
  if (!character) return null;
  const female = (c: JourneyCharacter) => / بنت /.test(c.name) || c.name.startsWith("فاطمة") || c.name.startsWith("خديجة") || c.name.startsWith("عائشة") || c.name.startsWith("حفصة") || c.name.startsWith("آمنة") || c.name.startsWith("رقية") || c.name.startsWith("أسماء") || c.name.startsWith("سمية") || c.name.startsWith("هند");
  const labels: Record<string, string> = { [characterId]: "الشخصية" };
  const parents: JourneyCharacter[] = [];
  const spouses: JourneyCharacter[] = [];
  const children: JourneyCharacter[] = [];
  for (const rel of data.relations) {
    if (rel.kind === "parentage") {
      if (rel.toId === characterId && byId.has(rel.fromId)
        && !parents.some((p) => p.id === rel.fromId)) {
        parents.push(byId.get(rel.fromId)!);
        labels[rel.fromId] = rel.parentRole === "mother" ? "الأم" : "الأب";
      }
      if (rel.fromId === characterId && byId.has(rel.toId)
        && !children.some((c) => c.id === rel.toId)) {
        children.push(byId.get(rel.toId)!);
        labels[rel.toId] = female(byId.get(rel.toId)!) ? "الابنة" : "الابن";
      }
    } else if (rel.kind === "spouse") {
      const other = rel.fromId === characterId ? rel.toId : rel.toId === characterId ? rel.fromId : null;
      if (other && byId.has(other) && !spouses.some((sp) => sp.id === other)) {
        spouses.push(byId.get(other)!);
        labels[other] = female(byId.get(other)!) ? "الزوجة" : "الزوج";
      }
    }
  }
  parents.sort((a, b) => (labels[a.id] === "الأب" ? 0 : 1) - (labels[b.id] === "الأب" ? 0 : 1));
  const grandparents: JourneyCharacter[] = [];
  const grandparentOf: Record<string, string> = {};
  const siblings: JourneyCharacter[] = [];
  const parentIds = new Set(parents.map((p) => p.id));
  for (const rel of data.relations) {
    if (rel.kind !== "parentage") continue;
    if (parentIds.has(rel.toId) && byId.has(rel.fromId)
      && !grandparents.some((g) => g.id === rel.fromId)) {
      grandparents.push(byId.get(rel.fromId)!);
      grandparentOf[rel.fromId] = rel.toId;
      labels[rel.fromId] = rel.parentRole === "mother" ? "الجدة" : "الجد";
    }
    if (parentIds.has(rel.fromId) && rel.toId !== characterId && byId.has(rel.toId)
      && !siblings.some((s) => s.id === rel.toId)) {
      siblings.push(byId.get(rel.toId)!);
      labels[rel.toId] = female(byId.get(rel.toId)!) ? "الأخت" : "الأخ";
    }
  }
  const greatGrandparents: JourneyCharacter[] = [];
  const greatGrandparentOf: Record<string, string> = {};
  const grandparentIds = new Set(grandparents.map((g) => g.id));
  const childOtherParent: Record<string, string> = {};
  const childIds = new Set(children.map((c) => c.id));
  for (const rel of data.relations) {
    if (rel.kind !== "parentage") continue;
    if (grandparentIds.has(rel.toId) && byId.has(rel.fromId)
      && !greatGrandparents.some((g) => g.id === rel.fromId)) {
      greatGrandparents.push(byId.get(rel.fromId)!);
      greatGrandparentOf[rel.fromId] = rel.toId;
      if (!labels[rel.fromId]) labels[rel.fromId] = rel.parentRole === "mother" ? "جدة الجد" : "جد الجد";
    }
    if (childIds.has(rel.toId) && rel.fromId !== characterId && byId.has(rel.fromId)) {
      childOtherParent[rel.toId] = rel.fromId;
    }
  }
  // Nasab: walk the father chain.
  const chain = [character.plateName.replace(" ﷺ", "")];
  let current = characterId;
  for (let depth = 0; depth < 4; depth++) {
    const father = data.relations.find(
      (r) => r.kind === "parentage" && r.toId === current && r.parentRole === "father" && byId.has(r.fromId),
    );
    if (!father) break;
    chain.push(byId.get(father.fromId)!.plateName);
    current = father.fromId;
  }
  const nasab = chain.length > 1
    ? chain.join(female(character) ? " بنت " : " بن ").replace(/ بنت ([^ ]+ بنت )/, " بنت $1")
    : "";
  return { character, grandparents, greatGrandparents, greatGrandparentOf, childOtherParent, parents, spouses, siblings, children, labels, grandparentOf, nasab };
}

export interface TreeLayoutNode { person: JourneyCharacter; x: number; y: number; me?: boolean }
export interface TreeLayout {
  width: number; height: number; nodeW: number; nodeH: number;
  nodes: TreeLayoutNode[];
  lines: { d: string; dashed?: boolean }[];
  groupLabels: { text: string; x: number; y: number }[];
  junctions: { x: number; y: number }[];
}

/** Collision-free family-tree layout for every shape of family: many
 *  spouses/children, siblings, grandparents on both sides, great-
 *  grandparents, missing/single parents, children by different mothers,
 *  no family at all, long names (fixed plate, wrapped). Width/height grow
 *  with the family and the sheet scrolls — plates never overlap or clip. */
export function layoutFamilyTree(tree: FamilyTree): TreeLayout {
  const NODE_W = 134;
  const NODE_H = 58;
  const GAP_X = 18;
  const ROW_H = 92;
  const PAD = 16;
  const colW = NODE_W + GAP_X;
  const childrenPerRow = Math.max(4, tree.children.length); // one row per group: lines never cross plates, sheet scrolls
  const childRows = Math.ceil(tree.children.length / childrenPerRow);
  const middleRows = Math.max(1, tree.spouses.length, tree.siblings.length);
  const cols = Math.max(
    3,
    tree.greatGrandparents.length,
    tree.grandparents.length,
    tree.children.length,
    (tree.spouses.length ? 1 : 0) + 1 + (tree.siblings.length ? 1 : 0),
  );
  const width = PAD * 2 + cols * NODE_W + (cols - 1) * GAP_X;
  const colX = (col: number) => PAD + col * colW + NODE_W / 2;
  const centerX = width / 2;
  // Person column: spouses stack on one side, siblings on the other.
  const personCol = tree.spouses.length ? Math.max(1, Math.floor(cols / 2)) : Math.floor(cols / 2);
  const personX = cols === 1 ? centerX : colX(Math.min(personCol, cols - 1));
  const spouseX = colX(Math.max(0, Math.min(personCol, cols - 1) - 1));
  const siblingX = colX(Math.min(cols - 1, Math.min(personCol, cols - 1) + 1));

  const nodes: TreeLayoutNode[] = [];
  const seen = new Set<string>();
  const add = (person: JourneyCharacter, x: number, y: number, me = false) => {
    if (seen.has(person.id)) return;
    seen.add(person.id);
    nodes.push({ person, x, y, me });
  };
  const spread = (count: number) => {
    // Centered column positions for a row of `count` plates.
    const total = count * NODE_W + Math.max(0, count - 1) * GAP_X;
    const start = (width - total) / 2 + NODE_W / 2;
    return Array.from({ length: count }, (_, i) => start + i * colW);
  };

  let y = PAD + NODE_H / 2 + 8;
  const rowY: Record<string, number> = {};
  if (tree.greatGrandparents.length) {
    rowY.great = y;
    const xs = spread(tree.greatGrandparents.length);
    tree.greatGrandparents.forEach((gp, i) => add(gp, xs[i], y));
    y += ROW_H;
  }
  if (tree.grandparents.length) {
    rowY.grand = y;
    const xs = spread(tree.grandparents.length);
    tree.grandparents.forEach((gp, i) => add(gp, xs[i], y));
    y += ROW_H;
  }
  if (tree.parents.length) {
    rowY.parents = y;
    const xs = spread(tree.parents.length);
    tree.parents.forEach((par, i) => add(par, xs[i], y));
    y += ROW_H;
  }
  const middleTop = y;
  const personY = middleTop + ((middleRows - 1) * ROW_H) / 2;
  add(tree.character, personX, personY, true);
  tree.spouses.forEach((spouse, i) => add(spouse, spouseX, middleTop + i * ROW_H));
  tree.siblings.forEach((sib, i) => add(sib, siblingX, middleTop + i * ROW_H));
  y = middleTop + middleRows * ROW_H;

  // Children grouped by their other parent (different mothers stay clear).
  const groupLabels: TreeLayout["groupLabels"] = [];
  const childGroups: { otherId: string | null; children: JourneyCharacter[] }[] = [];
  for (const child of tree.children) {
    const otherId = tree.childOtherParent[child.id] ?? null;
    const group = childGroups.find((g) => g.otherId === otherId);
    if (group) group.children.push(child);
    else childGroups.push({ otherId, children: [child] });
  }
  const showGroupLabels = childGroups.length > 1;
  let childrenTop = y;
  if (tree.children.length) {
    if (showGroupLabels) childrenTop += 22;
    let groupY = childrenTop;
    for (const group of childGroups) {
      if (showGroupLabels) {
        const other = tree.spouses.find((sp) => sp.id === group.otherId);
        groupLabels.push({
          text: other ? `الأبناء من ${other.name}` : "أبناء آخرون",
          x: centerX, y: groupY - 12,
        });
      }
      group.children.forEach((child, i) => {
        const row = Math.floor(i / childrenPerRow);
        const inRow = Math.min(childrenPerRow, group.children.length - row * childrenPerRow);
        const xs = spread(inRow);
        add(child, xs[i % childrenPerRow], groupY + row * ROW_H);
      });
      groupY += Math.ceil(group.children.length / childrenPerRow) * ROW_H
        + (showGroupLabels ? 26 : 0);
    }
    y = groupY;
  }
  void childRows;
  const height = y - ROW_H + NODE_H / 2 + PAD + 8;

  const lines: TreeLayout["lines"] = [];
  const junctions: TreeLayout["junctions"] = [];
  const at = (id: string) => nodes.find((n) => n.person.id === id);
  const elbow = (from: TreeLayoutNode, to: TreeLayoutNode) => {
    const midY = (from.y + to.y) / 2;
    lines.push({ d: `M ${from.x} ${from.y + NODE_H / 2} V ${midY} H ${to.x} V ${to.y - NODE_H / 2}` });
  };
  for (const gp of tree.greatGrandparents) {
    const from = at(gp.id);
    const to = at(tree.greatGrandparentOf[gp.id]);
    if (from && to) elbow(from, to);
  }
  for (const gp of tree.grandparents) {
    const from = at(gp.id);
    const to = at(tree.grandparentOf[gp.id]);
    if (from && to) elbow(from, to);
  }
  const me = at(tree.character.id)!;
  if (tree.parents.length >= 2) {
    const [a, b] = tree.parents.map((par) => at(par.id)!).filter(Boolean);
    if (a && b) {
      const junctionX = (a.x + b.x) / 2;
      lines.push({ d: `M ${Math.min(a.x, b.x) + NODE_W / 2} ${a.y} H ${Math.max(a.x, b.x) - NODE_W / 2}` });
      lines.push({ d: `M ${junctionX} ${a.y} V ${(a.y + me.y) / 2} H ${me.x} V ${me.y - NODE_H / 2}` });
      junctions.push({ x: junctionX, y: a.y });
    }
  } else if (tree.parents.length === 1) {
    const par = at(tree.parents[0].id);
    if (par) elbow(par, me);
  }
  if (tree.spouses.length) {
    const bracketX = spouseX + NODE_W / 2 + GAP_X / 2;
    const ys = tree.spouses.map((sp) => at(sp.id)?.y).filter((v): v is number => v != null);
    for (const spouseY of ys) lines.push({ d: `M ${spouseX + NODE_W / 2} ${spouseY} H ${bracketX}` });
    lines.push({ d: `M ${bracketX} ${Math.min(...ys, personY)} V ${Math.max(...ys, personY)}` });
    lines.push({ d: `M ${bracketX} ${personY} H ${personX - NODE_W / 2}` });
  }
  for (const sib of tree.siblings) {
    const node = at(sib.id);
    if (node) {
      const midX = (personX + siblingX) / 2;
      lines.push({ d: `M ${personX + NODE_W / 2} ${personY} H ${midX} V ${node.y} H ${siblingX - NODE_W / 2}`, dashed: true });
    }
  }
  if (tree.children.length) {
    const barY = childrenTop - NODE_H / 2 - 18;
    lines.push({ d: `M ${personX} ${personY + NODE_H / 2} V ${barY}` });
    const childNodes = tree.children.map((c) => at(c.id)).filter(Boolean) as TreeLayoutNode[];
    const firstRowY = Math.min(...childNodes.map((n) => n.y));
    const firstRow = childNodes.filter((n) => n.y === firstRowY);
    if (firstRow.length > 1) {
      lines.push({ d: `M ${Math.min(...firstRow.map((n) => n.x))} ${barY} H ${Math.max(...firstRow.map((n) => n.x))}` });
      junctions.push({ x: personX, y: barY });
    }
    for (const node of childNodes) {
      // Later rows/groups drop from the bar in their own column lane.
      lines.push({ d: `M ${node.x} ${barY} V ${node.y - NODE_H / 2}` });
    }
  }
  return { width, height, nodeW: NODE_W, nodeH: NODE_H, nodes, lines, groupLabels, junctions };
}

/** Zoom tiers for place labels: opening zoom stays uncrowded. */
export function placeVisibleAtZoom(kind: string, zoom: number): boolean {
  if (kind === "city") return zoom >= 3.5;
  if (kind === "region") return zoom >= 4.5;
  if (kind === "settlement" || kind === "battlefield") return zoom >= 5.8;
  return zoom >= 7; // mountain, cave, landmark
}
export function placeLabelAtZoom(kind: string, zoom: number, eventCount = 0): boolean {
  if (eventCount >= 10) return zoom >= 4.2; // Mecca / Medina anchor the opening view
  if (kind === "city") return zoom >= 5.6;
  if (kind === "region") return zoom >= 5.4;
  if (kind === "settlement" || kind === "battlefield") return zoom >= 6.6;
  return zoom >= 7.8;
}
