"use client";

// Simplified admin: every visitor element is authorable here with choices,
// not raw JSON/IDs. The map is a REAL modern reference (admin-only) for
// searching/tapping places; visitors never see it. In production the output
// is a proposal JSON download (mutations stay 403 there; dev:edit is the
// local write path). The old advanced admin remains reachable below.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  categoryMeta, CATEGORY_META, characterColor, dateKeyAndLabel, dragBendPoint,
  eventsAtPlace, journeyForEvent, pathMidpoint, PLACE_ICONS, splitPathAt, statusLabel,
  type Coord, type JourneyBorder, type JourneyData,
} from "./model";
import { adminStyle, type AdminMapMode } from "./map-style";
import { JourneyVisitor } from "./visitor";
import { parseProposalsFile, proposalsToDraftPatch, type DraftPatch } from "./proposals";
import "./admin-easy.css";

type MapLibreModule = typeof import("maplibre-gl", { with: { "resolution-mode": "import" } });
type MapInstance = InstanceType<MapLibreModule["Map"]>;

type Tab = "place" | "event" | "character" | "relation" | "border" | "journey" | "media" | "proposals";

interface Proposal {
  kind: Tab | "citation";
  summary: string;
  payload: Record<string, unknown>;
  status: "draft" | "in-review";
}

export function StatusBadge({ status }: { status: string }) {
  return <span className={`ja-status ja-status-${status}`}>{statusLabel(status)}</span>;
}

/** Choose citations from the EXISTING sources — never type a source name.
 *  A missing citation is created with 3 fields: source, locator, claim. */
export function CitationPicker({ data, value, onChange, onNewCitation }: {
  data: JourneyData; value: string[]; onChange: (ids: string[]) => void;
  onNewCitation: (citation: { id: string; sourceId: string; locator: string; claim: string }) => void;
}) {
  const [query, setQuery] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [locator, setLocator] = useState("");
  const [claim, setClaim] = useState("");
  const [showNew, setShowNew] = useState(false);
  const results = data.citations.filter((c) =>
    !query.trim() || `${c.sourceTitle} ${c.claim} ${c.locator}`.includes(query.trim())).slice(0, 30);
  const selected = data.citations.filter((c) => value.includes(c.id));
  return (
    <fieldset className="ja-citations">
      <legend>المصدر والاستشهاد (اختر من الموجود)</legend>
      {selected.length > 0 && (
        <ul className="ja-selected-citations">
          {selected.map((c) => (
            <li key={c.id}>
              <span>{c.sourceTitle}{c.locator ? ` — ${c.locator}` : ""}</span>
              <button type="button" className="ja-btn ja-btn-small"
                onClick={() => onChange(value.filter((id) => id !== c.id))}>إزالة</button>
            </li>
          ))}
        </ul>
      )}
      <label>ابحث في المصادر والاستشهادات
        <input value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder="مثال: الرحيق المختوم أو بدر" />
      </label>
      <div className="ja-citation-results">
        {results.map((c) => (
          <label key={c.id} className="ja-check ja-citation-row">
            <input type="checkbox" checked={value.includes(c.id)}
              onChange={(e) => onChange(e.target.checked ? [...value, c.id] : value.filter((id) => id !== c.id))} />
            <span><strong>{c.sourceTitle}</strong>{c.locator ? ` — ${c.locator}` : ""}
              <small>{c.claim}</small></span>
            <StatusBadge status={c.status} />
          </label>
        ))}
        {results.length === 0 && <p className="ja-hint">لا استشهاد مطابق — أنشئ واحدًا جديدًا بالأسفل.</p>}
      </div>
      <button type="button" className="ja-btn" onClick={() => setShowNew((v) => !v)}>
        {showNew ? "إخفاء الاستشهاد الجديد" : "استشهاد جديد غير موجود"}
      </button>
      {showNew && (
        <div className="ja-new-citation">
          <label>المصدر
            <select value={sourceId} onChange={(e) => setSourceId(e.target.value)}>
              <option value="">اختر مصدرًا موجودًا…</option>
              {data.sources.map((src) => <option key={src.id} value={src.id}>{src.title}</option>)}
            </select>
          </label>
          <label>الصفحة أو القسم
            <input value={locator} onChange={(e) => setLocator(e.target.value)} placeholder="مثال: ص ٢١٤ أو باب الهجرة" />
          </label>
          <label>نص الادعاء
            <input value={claim} onChange={(e) => setClaim(e.target.value)} placeholder="ماذا يقول المصدر هنا؟" />
          </label>
          <button type="button" className="ja-btn ja-btn-primary" disabled={!sourceId || !claim.trim()}
            onClick={() => {
              const id = newId("citation");
              onNewCitation({ id, sourceId, locator: locator.trim(), claim: claim.trim() });
              onChange([...value, id]);
              setLocator(""); setClaim(""); setShowNew(false);
            }}>إضافة الاستشهاد واختياره</button>
        </div>
      )}
    </fieldset>
  );
}

/** Wizard category steps: finish one category, move to the next. */
export function WizardSteps({ steps, step, onStep }: {
  steps: string[]; step: number; onStep: (step: number) => void;
}) {
  return (
    <div className="ja-wizard" aria-label="خطوات الإدخال">
      <ol>
        {steps.map((label, index) => (
          <li key={label}>
            <button type="button" aria-current={index === step ? "step" : undefined}
              className={index === step ? "is-active" : index < step ? "is-done" : ""}
              onClick={() => onStep(index)}>
              {index + 1}. {label}
            </button>
          </li>
        ))}
      </ol>
      <div className="ja-progress" role="progressbar" aria-valuenow={step + 1}
        aria-valuemin={1} aria-valuemax={steps.length}>
        <span style={{ inlineSize: `${((step + 1) / steps.length) * 100}%` }} />
      </div>
      <p className="ja-hint">الخطوة {step + 1} من {steps.length}: {steps[step]}</p>
    </div>
  );
}

export function WarningList({ warnings, acknowledged, onAcknowledge }: {
  warnings: string[]; acknowledged: boolean; onAcknowledge: (v: boolean) => void;
}) {
  if (!warnings.length) return null;
  return (
    <div className="ja-warnings" role="alert">
      <strong>تنبيه قبل الحفظ:</strong>
      <ul>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
      <label className="ja-check">
        <input type="checkbox" checked={acknowledged}
          onChange={(e) => onAcknowledge(e.target.checked)} />
        فهمت، احفظ رغم التنبيه
      </label>
    </div>
  );
}

/** Wizard navigation: back preserves everything (state lives in the
 *  parent), next only after the step's required fields, submit last. */
export function StepNav({ step, total, onBack, onNext, submitLabel, submitDisabled }: {
  step: number; total: number; onBack: () => void; onNext: () => void;
  submitLabel: string; submitDisabled?: boolean;
}) {
  return (
    <div className="ja-row ja-step-nav">
      {step > 0 && <button type="button" className="ja-btn" onClick={onBack}>السابق</button>}
      {step < total - 1
        ? <button type="button" className="ja-btn ja-btn-primary" onClick={onNext}>التالي</button>
        : <button type="submit" className="ja-btn ja-btn-primary" disabled={submitDisabled}>{submitLabel}</button>}
    </div>
  );
}

const PLACE_KINDS: Record<string, string> = {
  city: "مدينة", settlement: "بلدة", battlefield: "ميدان معركة", mountain: "جبل",
  cave: "غار", landmark: "معلم", region: "إقليم",
};
const PLACE_GLYPH: Record<string, string> = {
  city: "⬢", settlement: "●", battlefield: "✦", mountain: "▲", cave: "◐", landmark: "◆", region: "◯",
};
const PLACE_ICON_GLYPH: Record<string, string> = {
  kaaba: "۞", mosque: "☾", mountain: "▲", cave: "◐", battle: "✦", star: "★", well: "◎",
};
const COLOR_SWATCHES = ["#0e7a5f", "#e85d4a", "#147d9e", "#7a4fa3", "#c2457a", "#2e7d32", "#b3541e", "#38618c"];

let proposalCounter = 0;
const newId = (prefix: string) => `${prefix}-proposal-${Date.now()}-${proposalCounter++}`;

export function AdminEasy({ data, advanced }: { data: JourneyData; advanced: ReactNode }) {
  const [tab, setTab] = useState<Tab>("place");
  const [mapMode, setMapMode] = useState<AdminMapMode>(() =>
    typeof window !== "undefined" && window.sessionStorage.getItem("ja-map-mode") === "drawn"
      ? "drawn" : "real");
  const mapModeRef = useRef(mapMode);
  useEffect(() => { mapModeRef.current = mapMode; });
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [importedPatch, setImportedPatch] = useState<DraftPatch | null>(null);
  const [importError, setImportError] = useState("");
  const [notice, setNotice] = useState("");
  const [step, setStep] = useState(0);
  const [ackWarnings, setAckWarnings] = useState(false);
  const [unifiedQuery, setUnifiedQuery] = useState("");
  const [placeCitations, setPlaceCitations] = useState<string[]>([]);
  const [placeAltNames, setPlaceAltNames] = useState("");
  const [placeIcon, setPlaceIcon] = useState("none");
  const [editingPlaceId, setEditingPlaceId] = useState("");
  const [eventCitations, setEventCitations] = useState<string[]>([]);
  const [eventMediaId, setEventMediaId] = useState("");
  const [editingEventId, setEditingEventId] = useState("");
  const [charCitations, setCharCitations] = useState<string[]>([]);
  const [relCitations, setRelCitations] = useState<string[]>([]);
  const [editingRelationId, setEditingRelationId] = useState("");
  const [borderCitations, setBorderCitations] = useState<string[]>([]);
  const [editingBorderId, setEditingBorderId] = useState("");
  const [journeyEventId, setJourneyEventId] = useState("");
  const [journeyQuery, setJourneyQuery] = useState("");
  const [waypoints, setWaypoints] = useState<Coord[]>([]);
  const [waypointHistory, setWaypointHistory] = useState<Coord[][]>([]);
  const waypointsRef = useRef<Coord[]>([]);
  useEffect(() => { waypointsRef.current = waypoints; });
  const journeyRef = useRef<ReturnType<typeof journeyForEvent>>(null);
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaAttribution, setMediaAttribution] = useState("");
  const [mediaRights, setMediaRights] = useState("");
  const [editingMediaId, setEditingMediaId] = useState("");

  // Place form
  const [placeName, setPlaceName] = useState("");
  const [placeKind, setPlaceKind] = useState("city");
  const [placeCoord, setPlaceCoord] = useState<Coord | null>(null);
  const [placeNotes, setPlaceNotes] = useState("");
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState<{ name: string; coord: Coord }[]>([]);
  const [searchState, setSearchState] = useState("");
  const [placeCardOpen, setPlaceCardOpen] = useState(false);

  // Event form
  const [eventTitle, setEventTitle] = useState("");
  const [eventStory, setEventStory] = useState("");
  const [eventDetail, setEventDetail] = useState("");
  const [eventVerses, setEventVerses] = useState("");
  const [eventHadith, setEventHadith] = useState("");
  const [eventPoetry, setEventPoetry] = useState("");
  const [eventSourceTexts, setEventSourceTexts] = useState("");
  const [eventCategory, setEventCategory] = useState("other");
  const [eventCalendar, setEventCalendar] = useState<"hijri" | "gregorian">("hijri");
  const [eventYear, setEventYear] = useState("1");
  const [eventMonth, setEventMonth] = useState("");
  const [eventApprox, setEventApprox] = useState(false);
  const [eventPlaceId, setEventPlaceId] = useState("");
  const [eventParticipants, setEventParticipants] = useState<string[]>([]);
  const [eventVisual, setEventVisual] = useState<"pattern" | "image">("pattern");
  const [eventImageUrl, setEventImageUrl] = useState("");

  // Character / relation forms
  const [charName, setCharName] = useState("");
  const [charPlateName, setCharPlateName] = useState("");
  const [charPlateTitle, setCharPlateTitle] = useState("");
  const [charColor, setCharColor] = useState(COLOR_SWATCHES[0]);
  const [charBio, setCharBio] = useState("");
  const [charImageUrl, setCharImageUrl] = useState("");
  const [charImageAttribution, setCharImageAttribution] = useState("");
  const [editingCharId, setEditingCharId] = useState("");
  const [relFrom, setRelFrom] = useState("");
  const [relTo, setRelTo] = useState("");
  const [relKind, setRelKind] = useState("parentage");
  const [relParentRole, setRelParentRole] = useState("father");

  // Border form
  const [borderName, setBorderName] = useState("");
  const [borderTheme, setBorderTheme] = useState("emerald");
  const [borderFromYear, setBorderFromYear] = useState("1");
  const [borderToYear, setBorderToYear] = useState("11");
  const [borderPoints, setBorderPoints] = useState<Coord[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapInstance | null>(null);
  const tabRef = useRef(tab);
  useEffect(() => { tabRef.current = tab; });

  const proposedPlaces = proposals.filter((p) => p.kind === "place").map((p) => p.payload);
  const proposedCharacters = proposals.filter((p) => p.kind === "character").map((p) => p.payload);
  const allPlaces = useMemo(
    () => [...data.places, ...proposedPlaces.map((p) => ({
      id: String(p.id), name: String(p.name), kind: String(p.kind),
      coord: (p.coord as Coord | null) ?? null, notes: String(p.notes ?? ""), eventCount: 0, status: "draft", citationIds: (p.citationIds as string[]) ?? [], alternativeNames: (p.alternativeNames as string[]) ?? [], icon: String(p.icon ?? "none"),
    }))],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, proposals],
  );
  const allCharacters = useMemo(() => {
    const merged = new Map(data.characters.map((c) => [c.id, c]));
    for (const p of proposedCharacters) {
      merged.set(String(p.id), {
        id: String(p.id), name: String(p.name),
        plateName: String(p.plateName ?? p.name), plateTitle: String(p.plateTitle ?? ""),
        bio: String(p.bio ?? ""), color: String(p.color),
        image: p.imageUrl ? { url: String(p.imageUrl), attribution: String(p.imageAttribution ?? "") } : null,
        status: "draft", citationIds: (p.citationIds as string[]) ?? [],
      });
    }
    return [...merged.values()];
  },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, proposals],
  );

  // The EXISTING auto-generated journey being edited (never a new path).
  const journey = useMemo(() => journeyForEvent(data, journeyEventId), [data, journeyEventId]);
  useEffect(() => { journeyRef.current = journey; });
  const journeyEvents = useMemo(
    () => data.events.flatMap((event) => {
      const segment = journeyForEvent(data, event.id);
      return segment ? [{ event, segment }] : [];
    }),
    [data],
  );
  const pushWaypointHistory = useCallback(() => {
    setWaypointHistory((history) => [...history.slice(-29), waypointsRef.current]);
  }, []);
  const undoWaypoints = () => {
    setWaypointHistory((history) => {
      const previous = history[history.length - 1];
      if (previous) setWaypoints(previous);
      return history.slice(0, -1);
    });
  };
  const fitJourneyToMap = useCallback((
    segment: NonNullable<ReturnType<typeof journeyForEvent>>,
    currentWaypoints: Coord[],
  ) => {
    if (!mapRef.current) return;
    const points = [segment.from, ...currentWaypoints, segment.to];
    const lngs = points.map((c) => c[0]);
    const lats = points.map((c) => c[1]);
    mapRef.current.fitBounds(
      [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
      { padding: 70, maxZoom: 8, duration: 700 },
    );
  }, []);
  const selectJourneyEvent = (eventId: string) => {
    setJourneyEventId(eventId);
    const segment = journeyForEvent(data, eventId);
    setWaypoints(segment?.waypoints ?? []);
    setWaypointHistory([]);
    if (segment) fitJourneyToMap(segment, segment.waypoints ?? []);
  };
  // Returning to the journey tab restores the overlay as left; refit too,
  // because another tab may have moved the map and left the path off-screen.
  const prevTabRef = useRef(tab);
  useEffect(() => {
    const previous = prevTabRef.current;
    prevTabRef.current = tab;
    if (tab === "journey" && previous !== "journey" && journey) {
      fitJourneyToMap(journey, waypointsRef.current);
    }
  }, [tab, journey, fitJourneyToMap]);

  const paintDraft = useCallback(() => {
    const map = mapRef.current;
    const source = map?.getSource("draft") as { setData: (d: unknown) => void } | undefined;
    if (!source) return;
    // Tab isolation: each tab paints ONLY its own overlay. State is kept,
    // so returning to a tab restores its overlay exactly as left.
    const features: unknown[] = tab === "border" ? borderPoints.map((coord) => ({
      type: "Feature", properties: {}, geometry: { type: "Point", coordinates: coord },
    })) : [];
    if (tab === "border" && borderPoints.length >= 3) {
      features.push({
        type: "Feature", properties: {},
        geometry: { type: "Polygon", coordinates: [[...borderPoints, borderPoints[0]]] },
      });
    } else if (tab === "border" && borderPoints.length === 2) {
      features.push({
        type: "Feature", properties: {},
        geometry: { type: "LineString", coordinates: borderPoints },
      });
    }
    if (tab === "place" && placeCoord) {
      features.push({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: placeCoord } });
    }
    const segment = tab === "journey" ? journeyForEvent(data, journeyEventId) : null;
    if (segment) {
      // Draw the existing generated path itself (arc per leg, as footprints walk).
      features.push({ type: "Feature", properties: { kind: "path" },
        geometry: { type: "LineString",
          coordinates: [segment.from, ...waypoints, segment.to] } });
      features.push({ type: "Feature", properties: { kind: "start" },
        geometry: { type: "Point", coordinates: segment.from } });
      features.push({ type: "Feature", properties: { kind: "end" },
        geometry: { type: "Point", coordinates: segment.to } });
    }
    source.setData({ type: "FeatureCollection", features });
  }, [borderPoints, placeCoord, waypoints, journeyEventId, data, tab]);

  useEffect(() => { paintDraft(); }, [paintDraft]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !containerRef.current) return;
      maplibre.setWorkerUrl(`/maps/vendor/maplibre-gl-worker.mjs?v=${maplibre.getVersion()}`);
      const map = new maplibre.Map({
        container: containerRef.current,
        style: adminStyle(mapModeRef.current) as never,
        center: [42.5, 24.5],
        zoom: 4.6,
        attributionControl: { compact: true },
      });
      mapRef.current = map;
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-left");
      map.on("load", () => paintDraft());
      map.doubleClickZoom.disable();
      map.on("dblclick", (event) => {
        if (tabRef.current !== "journey") return;
        const segment = journeyRef.current;
        if (!segment) return;
        const coord: Coord = [Number(event.lngLat.lng.toFixed(5)), Number(event.lngLat.lat.toFixed(5))];
        pushWaypointHistory();
        setWaypoints((points) => splitPathAt(segment.from, points, segment.to, coord));
      });
      map.on("click", (event) => {
        const coord: Coord = [Number(event.lngLat.lng.toFixed(5)), Number(event.lngLat.lat.toFixed(5))];
        if (tabRef.current === "border") setBorderPoints((points) => [...points, coord]);
        else if (tabRef.current === "journey") {
          // Single click never splits the path; double-click does.
        }
        else if (tabRef.current === "place") setPlaceCoord(coord);
      });
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const switchMapMode = (mode: AdminMapMode) => {
    setMapMode(mode);
    window.sessionStorage.setItem("ja-map-mode", mode);
    const map = mapRef.current;
    if (map) {
      map.setStyle(adminStyle(mode) as never);
      map.once("style.load", () => { paintDraft(); map.resize(); });
    }
  };

  const waypointMarkersRef = useRef<{ remove: () => void }[]>([]);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !mapRef.current) return;
      waypointMarkersRef.current.forEach((m) => m.remove());
      waypointMarkersRef.current = [];
      if (tab !== "journey" || !journey) return;
      const map = mapRef.current;
      // Manual pointer drag (window listeners) so live updates while dragging
      // never lose the drag when markers re-render; map pan pauses meanwhile.
      const attachDrag = (
        el: HTMLButtonElement,
        onStart: () => void,
        onMove: (coord: Coord) => void,
        onTap?: () => void,
      ) => {
        el.addEventListener("pointerdown", (down) => {
          down.preventDefault();
          down.stopPropagation();
          const startX = down.clientX;
          const startY = down.clientY;
          let moved = false;
          onStart();
          map.dragPan.disable();
          const move = (event: PointerEvent) => {
            if (Math.hypot(event.clientX - startX, event.clientY - startY) > 4) moved = true;
            if (!moved) return;
            const rect = map.getCanvas().getBoundingClientRect();
            const ll = map.unproject([event.clientX - rect.left, event.clientY - rect.top]);
            onMove([Number(ll.lng.toFixed(5)), Number(ll.lat.toFixed(5))]);
          };
          const up = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
            map.dragPan.enable();
            if (!moved && onTap) onTap();
          };
          window.addEventListener("pointermove", move);
          window.addEventListener("pointerup", up);
        });
      };
      const markers: { remove: () => void }[] = [];
      // Numbered waypoints: drag to move (live), tap to delete.
      waypoints.forEach((coord, index) => {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "ja-waypoint";
        el.textContent = String(index + 1);
        el.setAttribute("aria-label",
          `نقطة وسيطة ${index + 1} — اسحبها لتعديل المسار، أو دوسة لحذفها`);
        attachDrag(el, pushWaypointHistory,
          (next) => setWaypoints((points) =>
            points.map((pt, i) => (i === index ? next : pt))),
          () => setWaypoints((points) => points.filter((_, i) => i !== index)));
        markers.push(new maplibre.Marker({ element: el }).setLngLat(coord).addTo(map));
      });
      // ONE bend handle at the path midpoint when there are no waypoints
      // yet: dragging it moves that single point (it becomes waypoint 1).
      // No per-leg "+" handles — they split the path into curves. Adding
      // another point is explicit: double-click the path, or the button.
      if (!waypoints.length) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "ja-bend-handle";
        el.textContent = "↔";
        el.setAttribute("aria-label", "نقطة نص المسار — اسحبها يمين أو شمال لتعديل المسار");
        attachDrag(el, pushWaypointHistory,
          (next) => setWaypoints((points) => dragBendPoint(points, next)));
        markers.push(new maplibre.Marker({ element: el })
          .setLngLat(pathMidpoint(journey.from, journey.to)).addTo(map));
      }
      waypointMarkersRef.current = markers;
    })();
    return () => { cancelled = true; };
  }, [waypoints, journey, pushWaypointHistory, tab]);

  // Selected place on the map: icon + name label; tap opens its card.
  const placeMarkerRef = useRef<{ remove: () => void } | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !mapRef.current) return;
      placeMarkerRef.current?.remove();
      placeMarkerRef.current = null;
      if (tab !== "place" || !placeCoord) return;
      const el = document.createElement("button");
      el.type = "button";
      el.className = "ja-place-marker";
      const glyph = document.createElement("span");
      glyph.className = "ja-place-glyph";
      glyph.textContent = PLACE_ICON_GLYPH[placeIcon] ?? PLACE_GLYPH[placeKind] ?? "●";
      const label = document.createElement("span");
      label.className = "ja-place-label";
      label.textContent = placeName.trim() || "مكان جديد";
      el.append(glyph, label);
      el.setAttribute("aria-label", `${label.textContent} — دوس لعرض أهم أحداثه`);
      el.addEventListener("click", (event) => {
        event.stopPropagation();
        setPlaceCardOpen((open) => !open);
      });
      placeMarkerRef.current = new maplibre.Marker({ element: el, anchor: "bottom" })
        .setLngLat(placeCoord).addTo(mapRef.current);
    })();
    return () => { cancelled = true; };
  }, [tab, placeCoord, placeName, placeKind, placeIcon]);

  const searchPlace = async () => {
    if (!searchText.trim()) return;
    setSearchState("جارٍ البحث…");
    setSearchResults([]);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=6&accept-language=ar&q=${encodeURIComponent(searchText)}`,
      );
      const rows = (await response.json()) as { display_name: string; lon: string; lat: string }[];
      setSearchResults(rows.map((row) => ({
        name: row.display_name,
        coord: [Number(row.lon), Number(row.lat)] as Coord,
      })));
      setSearchState(rows.length ? "" : "لا نتائج — جرّب اسمًا آخر أو انقر على الخريطة.");
    } catch {
      setSearchState("تعذّر البحث الآن — انقر على الخريطة لتحديد الموضع يدويًا.");
    }
  };

  const addProposal = (proposal: Omit<Proposal, "status">, message: string) => {
    setProposals((current) => [...current, { ...proposal, status: "draft" }]);
    setNotice(message);
    setAckWarnings(false);
    setStep(0);
  };

  const addNewCitation = (citation: { id: string; sourceId: string; locator: string; claim: string }) => {
    const source = data.sources.find((src) => src.id === citation.sourceId);
    setProposals((current) => [...current, {
      kind: "citation" as const, status: "draft" as const,
      summary: `استشهاد جديد: ${source?.title ?? ""} — ${citation.claim}`,
      payload: { ...citation },
    }]);
    setNotice("أُضيف الاستشهاد الجديد إلى المقترحات واختير للسجل الحالي.");
  };

  const warningsFor = (checks: [boolean, string][]): string[] =>
    checks.filter(([bad]) => bad).map(([, message]) => message);
  const blockedByWarnings = (warnings: string[]) => warnings.length > 0 && !ackWarnings;

  const placeWarnings = warningsFor([
    [placeCitations.length === 0, "المكان من غير مصدر أو استشهاد."],
    [!placeCoord, "موضع المكان غير محدد على الخريطة."],
  ]);
  const loadPlaceForEdit = (id: string) => {
    setEditingPlaceId(id);
    const existing = allPlaces.find((pl) => pl.id === id);
    if (!existing) { setPlaceName(""); setPlaceCoord(null); setPlaceNotes(""); setPlaceCitations([]); setPlaceAltNames(""); setPlaceIcon("none"); return; }
    setPlaceName(existing.name); setPlaceKind(existing.kind); setPlaceCoord(existing.coord);
    setPlaceNotes(existing.notes); setPlaceCitations(existing.citationIds);
    setPlaceAltNames(existing.alternativeNames.join("، ")); setPlaceIcon(existing.icon);
    setPlaceCardOpen(false);
    if (existing.coord) mapRef.current?.flyTo({ center: existing.coord, zoom: 8 });
  };
  const submitPlace = () => {
    if (!placeName.trim() || !placeCoord) { setNotice("اكتب اسم المكان وحدّد موضعه بالبحث أو النقر على الخريطة."); return; }
    if (blockedByWarnings(placeWarnings)) { setNotice("راجع التنبيهات قبل الحفظ."); return; }
    addProposal({
      kind: "place",
      summary: `${editingPlaceId ? "تعديل مكان" : "مكان"}: ${placeName} (${PLACE_KINDS[placeKind]})`,
      payload: {
        id: editingPlaceId || newId("place"), name: placeName.trim(), kind: placeKind,
        coord: placeCoord, notes: placeNotes.trim(), citationIds: placeCitations,
        alternativeNames: placeAltNames.split(/[،,]/).map((n) => n.trim()).filter(Boolean),
        icon: placeIcon,
      },
    }, "أُضيف المكان إلى المقترحات. سيظهر في المعاينة فورًا.");
    setPlaceName(""); setPlaceNotes(""); setPlaceCoord(null); setPlaceCitations([]);
    setPlaceAltNames(""); setPlaceIcon("none"); setEditingPlaceId("");
  };

  const eventWarnings = warningsFor([
    [eventCitations.length === 0, "الحدث من غير مصدر أو استشهاد."],
    [!eventPlaceId, "الحدث من غير مكان."],
    [eventApprox && !eventMonth, "تاريخ تقريبي من غير شهر — سيظهر للزائر بـ«نحو»."],
    [eventParticipants.length === 0, "الحدث من غير مشاركين، فلن يظهر في رحلة أي شخصية."],
  ]);
  const loadEventForEdit = (id: string) => {
    setEditingEventId(id);
    const existing = data.events.find((e) => e.id === id);
    if (!existing) { setEventTitle(""); setEventStory(""); setEventCitations([]); setEventParticipants([]); return; }
    setEventTitle(existing.title); setEventStory(existing.story);
    setEventDetail(existing.detail);
    setEventVerses(existing.verses.map((v) => `${v.reference} | ${v.text}`).join("\n"));
    setEventHadith(existing.hadith.map((h) => `${h.reference} | ${h.text}`).join("\n"));
    setEventPoetry(existing.poetry.map((poem) => `${poem.reference} | ${poem.text.replace(/\n/g, " / ")}`).join("\n"));
    setEventSourceTexts(existing.sourceTexts.map((t) => `${t.sourceId} | ${t.locator} | ${t.text}`).join("\n"));
    setEventCategory(existing.category); setEventPlaceId(existing.placeId ?? "");
    setEventParticipants(existing.participantIds); setEventCitations(existing.citationIds);
    setEventMediaId(existing.mediaIds[0] ?? "");
    setEventVisual(existing.image ? "image" : "pattern");
    setEventImageUrl(existing.image?.url ?? "");
    setEventApprox(existing.approximate);
  };
  const submitEvent = () => {
    const year = Number(eventYear);
    if (!eventTitle.trim() || !eventPlaceId || !Number.isFinite(year)) {
      setNotice("اكتب عنوان الحدث واختر مكانه وسنته."); return;
    }
    if (blockedByWarnings(eventWarnings)) { setNotice("راجع التنبيهات قبل الحفظ."); return; }
    const month = eventMonth ? Number(eventMonth) : undefined;
    const date = {
      kind: "point", calendar: eventCalendar,
      certainty: eventApprox ? "approximate" : "stated",
      date: month ? { precision: "month", year, month } : { precision: "year", year },
    };
    const { sortKey, label } = dateKeyAndLabel(date);
    const media = data.media.find((m) => m.id === eventMediaId);
    const firstCitation = data.citations.find((c) => eventCitations.includes(c.id));
    addProposal({
      kind: "event",
      summary: `${editingEventId ? "تعديل حدث" : "حدث"}: ${eventTitle} — ${label}`,
      payload: {
        id: editingEventId || newId("event"), title: eventTitle.trim(), story: eventStory.trim(),
        category: eventCategory, date, sortKey, dateLabel: label,
        placeId: eventPlaceId, participantIds: eventParticipants,
        citationIds: eventCitations,
        sourceLabel: firstCitation?.sourceTitle ?? "",
        mediaIds: eventMediaId ? [eventMediaId] : [],
        visual: media || eventVisual === "image" ? "image" : "pattern",
        imageUrl: media?.url ?? (eventVisual === "image" ? eventImageUrl.trim() : ""),
        imageAttribution: media?.attribution ?? "",
        pattern: categoryMeta(eventCategory).pattern,
        detail: eventDetail.trim(),
        readings: {
          verses: eventVerses.split("\n").map((l) => l.split("|").map((x) => x.trim()))
            .filter((a) => a.length >= 2 && a[0] && a[1]).map(([reference, ...rest]) => ({ reference, text: rest.join(" | ") })),
          hadith: eventHadith.split("\n").map((l) => l.split("|").map((x) => x.trim()))
            .filter((a) => a.length >= 2 && a[0] && a[1]).map(([reference, ...rest]) => ({ reference, text: rest.join(" | ") })),
          poetry: eventPoetry.split("\n").map((l) => l.split("|").map((x) => x.trim()))
            .filter((a) => a.length >= 2 && a[0] && a[1])
            .map(([reference, ...rest]) => ({ reference, text: rest.join(" | ").split("/").map((x) => x.trim()).join("\n") })),
          sourceTexts: eventSourceTexts.split("\n").map((l) => l.split("|").map((x) => x.trim()))
            .filter((a) => a.length >= 3 && a[0] && a[2])
            .map(([sourceId, locator, ...rest]) => ({ sourceId, locator, text: rest.join(" | ") })),
        },
      },
    }, "أُضيف الحدث إلى المقترحات. محطات الشخصيات تُشتق منه تلقائيًا.");
    setEventTitle(""); setEventStory(""); setEventParticipants([]); setEventCitations([]); setEditingEventId("");
  };

  const loadCharacterForEdit = (id: string) => {
    setEditingCharId(id);
    const existing = allCharacters.find((c) => c.id === id);
    if (!existing) { setCharName(""); setCharPlateName(""); setCharPlateTitle(""); setCharBio(""); setCharImageUrl(""); setCharImageAttribution(""); return; }
    setCharName(existing.name); setCharPlateName(existing.plateName);
    setCharPlateTitle(existing.plateTitle); setCharColor(existing.color); setCharBio(existing.bio);
    setCharImageUrl(existing.image?.url ?? ""); setCharImageAttribution(existing.image?.attribution ?? ""); setCharCitations(existing.citationIds);
  };

  const charWarnings = warningsFor([[charCitations.length === 0, "الشخصية من غير مصدر أو استشهاد."]]);
  const submitCharacter = () => {
    if (blockedByWarnings(charWarnings)) { setNotice("راجع التنبيهات قبل الحفظ."); return; }
    if (!charName.trim()) { setNotice("اكتب اسم الشخصية."); return; }
    addProposal({
      kind: "character",
      summary: `${editingCharId ? "تعديل" : "شخصية"}: ${charName} (لوحة: ${charPlateName || charName}${charPlateTitle ? ` / ${charPlateTitle}` : ""})`,
      payload: {
        id: editingCharId || newId("character"), name: charName.trim(),
        plateName: charPlateName.trim() || charName.trim(), plateTitle: charPlateTitle.trim(),
        color: charColor, bio: charBio.trim(),
        imageUrl: charImageUrl.trim(), imageAttribution: charImageAttribution.trim(),
        citationIds: charCitations,
      },
    }, editingCharId ? "أُضيف تعديل الشخصية إلى المقترحات — شاهده في المعاينة كزائر." : "أُضيفت الشخصية إلى المقترحات.");
    setCharName(""); setCharPlateName(""); setCharPlateTitle(""); setCharBio(""); setCharImageUrl(""); setCharImageAttribution(""); setEditingCharId("");
  };

  const relWarnings = warningsFor([[relCitations.length === 0, "علاقة النسب من غير مصدر أو استشهاد."]]);
  const loadRelationForEdit = (id: string) => {
    setEditingRelationId(id);
    const existing = data.relations.find((r) => r.id === id);
    if (!existing) { setRelFrom(""); setRelTo(""); setRelCitations([]); return; }
    setRelFrom(existing.fromId); setRelTo(existing.toId); setRelKind(existing.kind);
    setRelParentRole(existing.parentRole ?? "father"); setRelCitations(existing.citationIds);
  };
  const submitRelation = () => {
    if (!relFrom || !relTo || relFrom === relTo) { setNotice("اختر شخصيتين مختلفتين."); return; }
    if (blockedByWarnings(relWarnings)) { setNotice("راجع التنبيهات قبل الحفظ."); return; }
    const nameOf = (id: string) => allCharacters.find((c) => c.id === id)?.name ?? id;
    addProposal({
      kind: "relation",
      summary: `${editingRelationId ? "تعديل علاقة" : "علاقة"}: ${nameOf(relFrom)} ← ${nameOf(relTo)} (${relKind === "parentage" ? (relParentRole === "mother" ? "أم" : "أب") : "زوج/زوجة"})`,
      payload: {
        id: editingRelationId || newId("relation"),
        fromId: relFrom, toId: relTo, kind: relKind,
        parentRole: relKind === "parentage" ? relParentRole : null,
        citationIds: relCitations,
      },
    }, "أُضيفت العلاقة إلى المقترحات وستظهر في شجرة العائلة المتفرعة — شاهدها في المعاينة كزائر.");
    setEditingRelationId(""); setRelCitations([]);
  };

  const borderWarnings = warningsFor([[borderCitations.length === 0, "الحدود من غير مصدر أو استشهاد."]]);
  const loadBorderForEdit = (id: string) => {
    setEditingBorderId(id);
    const existing = data.borders.find((b) => b.id === id);
    if (!existing) { setBorderName(""); setBorderPoints([]); setBorderCitations([]); setEditingBorderId(""); setBorderCitations([]); return; }
    setBorderName(existing.name); setBorderTheme(existing.theme);
    setBorderPoints(existing.polygon.slice(0, -1)); setBorderCitations(existing.citationIds);
  };
  const submitBorder = () => {
    if (blockedByWarnings(borderWarnings)) { setNotice("راجع التنبيهات قبل الحفظ."); return; }
    if (!borderName.trim() || borderPoints.length < 3) {
      setNotice("اكتب اسم المنطقة وانقر ثلاث نقاط على الأقل على الخريطة لرسم حدودها."); return;
    }
    const fromKey = dateKeyAndLabel({ kind: "point", calendar: "hijri", certainty: "approximate", date: { precision: "year", year: Number(borderFromYear) || 1 } }).sortKey;
    const toKey = dateKeyAndLabel({ kind: "point", calendar: "hijri", certainty: "approximate", date: { precision: "year", year: Number(borderToYear) || 11 } }).sortKey;
    addProposal({
      kind: "border",
      summary: `حدود: ${borderName} (${borderFromYear}–${borderToYear} هـ)`,
      payload: {
        id: editingBorderId || newId("border"), name: borderName.trim(), theme: borderTheme,
        fromKey, toKey, polygon: [...borderPoints, borderPoints[0]], citationIds: borderCitations,
      },
    }, "أُضيفت الحدود إلى المقترحات وستتغير مع زمن الأحداث في المعاينة.");
    setBorderName(""); setBorderPoints([]); setBorderCitations([]); setEditingBorderId("");
  };

  const submitJourney = () => {
    const event = data.events.find((e) => e.id === journeyEventId);
    if (!event) { setNotice("اختر حدث الوصول أولًا."); return; }
    addProposal({
      kind: "journey",
      summary: `مسار: ${event.title} (${waypoints.length} نقطة وسيطة)`,
      payload: { eventId: event.id, waypoints },
    }, "أُضيف تعديل المسار إلى المقترحات — آثار الرجلين للزائر هتمشي على النقط دي.");
  };

  const mediaWarnings = warningsFor([
    [!mediaAttribution.trim(), "الصورة من غير مصدر أو إسناد."],
    [!mediaRights.trim(), "الصورة من غير ترخيص."],
  ]);
  const loadMediaForEdit = (id: string) => {
    setEditingMediaId(id);
    const existing = data.media.find((m) => m.id === id);
    if (!existing) { setMediaTitle(""); setMediaUrl(""); setMediaAttribution(""); setMediaRights(""); return; }
    setMediaTitle(existing.title); setMediaUrl(existing.url);
    setMediaAttribution(existing.attribution); setMediaRights(existing.rights);
  };
  const submitMedia = () => {
    if (!mediaTitle.trim() || !mediaUrl.trim()) { setNotice("اكتب عنوان الصورة ورابطها."); return; }
    if (blockedByWarnings(mediaWarnings)) { setNotice("راجع التنبيهات قبل الحفظ."); return; }
    addProposal({
      kind: "media",
      summary: `${editingMediaId ? "تعديل صورة" : "صورة"}: ${mediaTitle}`,
      payload: {
        id: editingMediaId || newId("media"), title: mediaTitle.trim(), url: mediaUrl.trim(),
        attribution: mediaAttribution.trim(), rights: mediaRights.trim(),
      },
    }, "أُضيفت الصورة إلى مكتبة الوسائط كمقترح، وتقدر تختارها في الحدث.");
    setMediaTitle(""); setMediaUrl(""); setMediaAttribution(""); setMediaRights(""); setEditingMediaId("");
  };

  const sendForReview = () => {
    setProposals((current) => current.map((proposal) => ({ ...proposal, status: "in-review" })));
    setNotice("أُرسلت المقترحات للمراجعة. النشر النهائي صلاحية منفصلة في الأدوات المتقدمة.");
  };

  const downloadProposals = () => {
    const blob = new Blob(
      [JSON.stringify({ generatedAt: new Date().toISOString(), proposals }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "journey-proposals.json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const previewData: JourneyData = useMemo(() => {
    const events = [...data.events];
    const relations = [...data.relations];
    const borders: JourneyBorder[] = [];
    const citations = [...data.citations];
    const media = [...data.media];
    for (const proposal of proposals) {
      const p = proposal.payload;
      if (proposal.kind === "citation") {
        citations.push({
          id: String(p.id), sourceId: String(p.sourceId),
          sourceTitle: data.sources.find((src) => src.id === p.sourceId)?.title ?? "",
          locator: String(p.locator ?? ""), claim: String(p.claim ?? ""), status: "draft",
        });
      }
      if (proposal.kind === "media") {
        media.push({
          id: String(p.id), title: String(p.title), url: String(p.url),
          attribution: String(p.attribution ?? ""), rights: String(p.rights ?? ""), status: "draft",
        });
      }
      if (proposal.kind === "journey") {
        const index = events.findIndex((e) => e.id === p.eventId);
        if (index >= 0) events[index] = { ...events[index], waypoints: p.waypoints as Coord[] };
      }
      if (proposal.kind === "event") {
        const existingIndex = events.findIndex((e) => e.id === p.id);
        const record = {
          id: String(p.id), title: String(p.title), story: String(p.story),
          category: String(p.category), dateLabel: String(p.dateLabel),
          sortKey: Number(p.sortKey), approximate: true,
          placeIds: [String(p.placeId)], placeId: String(p.placeId),
          participantIds: p.participantIds as string[], travelerIds: (p.travelerIds as string[]) ?? [],
          sourceLabel: String(p.sourceLabel ?? ""),
          sourceLabels: Array.isArray(p.sourceLabels) ? p.sourceLabels.map(String) : (p.sourceLabel ? [String(p.sourceLabel)] : []),
          image: p.imageUrl ? { url: String(p.imageUrl), attribution: "" } : null,
          status: "draft", citationIds: (p.citationIds as string[]) ?? [],
          mediaIds: (p.mediaIds as string[]) ?? [], waypoints: [],
          detail: String(p.detail ?? ""),
          verses: ((p.readings as { verses?: { reference: string; text: string }[] } | undefined)?.verses) ?? [],
          hadith: ((p.readings as { hadith?: { reference: string; text: string }[] } | undefined)?.hadith) ?? [],
          poetry: ((p.readings as { poetry?: { reference: string; text: string }[] } | undefined)?.poetry) ?? [],
          sourceTexts: (((p.readings as { sourceTexts?: { sourceId: string; locator: string; text: string }[] } | undefined)?.sourceTexts) ?? [])
            .map((t) => ({ ...t, sourceTitle: data.sources.find((src) => src.id === t.sourceId)?.title ?? t.sourceId })),
        };
        if (existingIndex >= 0) events[existingIndex] = { ...events[existingIndex], ...record };
        else events.push(record);
      }
      if (proposal.kind === "relation") {
        relations.push({
          id: `proposal-${p.fromId}-${p.toId}`,
          fromId: String(p.fromId), toId: String(p.toId),
          kind: String(p.kind), parentRole: (p.parentRole as string | null) ?? null,
          status: "draft", citationIds: [],
        });
      }
      if (proposal.kind === "border") {
        borders.push({
          id: String(p.id), name: String(p.name), theme: String(p.theme),
          fromKey: Number(p.fromKey), toKey: Number(p.toKey),
          polygon: p.polygon as Coord[], illustrative: false, status: "draft", citationIds: [],
        });
      }
    }
    // Live visitor preview while dragging: unsaved waypoints already apply.
    if (journeyEventId) {
      const index = events.findIndex((e) => e.id === journeyEventId);
      if (index >= 0) events[index] = { ...events[index], waypoints };
    }
    events.sort((a, b) => a.sortKey - b.sortKey);
    return {
      ...data,
      characters: allCharacters,
      places: allPlaces,
      events,
      relations,
      borders: borders.length ? borders : data.borders,
      citations, media,
    };
  }, [data, proposals, allCharacters, allPlaces, journeyEventId, waypoints]);

  // Each wizard step shows ONLY its fields; next is gated on its required
  // fields, back always works and preserves entered values.
  const stepError = (forTab: Tab, forStep: number): string => {
    if (forTab === "place" && forStep === 0) {
      if (!placeName.trim()) return "اكتب اسم المكان الأول.";
      if (!placeCoord) return "حدّد موضع المكان بالبحث أو النقر على الخريطة.";
    }
    if (forTab === "event" && forStep === 0) {
      if (!eventTitle.trim()) return "اكتب عنوان الحدث الأول.";
      if (!Number.isFinite(Number(eventYear)) || !eventYear.trim()) return "اكتب سنة الحدث.";
    }
    if (forTab === "event" && forStep === 1 && !eventPlaceId) return "اختر مكان الحدث.";
    if (forTab === "character" && forStep === 0 && !charName.trim()) return "اكتب اسم الشخصية الأول.";
    if (forTab === "relation" && forStep === 0 && (!relFrom || !relTo || relFrom === relTo))
      return "اختر شخصيتين مختلفتين.";
    if (forTab === "border" && forStep === 0 && borderPoints.length < 3)
      return "انقر ثلاث نقاط على الأقل على الخريطة لرسم الحدود.";
    if (forTab === "border" && forStep === 1 && !borderName.trim()) return "اكتب اسم المنطقة.";
    if (forTab === "journey" && forStep === 0 && !journeyEventId) return "اختر السفرية الأول.";
    if (forTab === "media" && forStep === 0 && (!mediaTitle.trim() || !mediaUrl.trim()))
      return "اكتب عنوان الصورة ورابطها.";
    return "";
  };
  const goNext = () => {
    const error = stepError(tab, step);
    if (error) { setNotice(error); return; }
    setNotice("");
    setStep(step + 1);
  };
  const goStep = (target: number) => {
    if (target <= step) { setStep(target); return; }
    for (let i = step; i < target; i++) {
      const error = stepError(tab, i);
      if (error) { setNotice(error); setStep(i); return; }
    }
    setNotice("");
    setStep(target);
  };

  const tabs: { id: Tab; label: string }[] = [
    { id: "place", label: "مكان" },
    { id: "event", label: "حدث" },
    { id: "character", label: "شخصية" },
    { id: "relation", label: "نسب" },
    { id: "border", label: "حدود" },
    { id: "journey", label: "مسار رحلة" },
    { id: "media", label: "صور ووسائط" },
    { id: "proposals", label: `المقترحات (${proposals.length})` },
  ];

  return (
    <div className="ja-root" dir="rtl">
      <header className="ja-header">
        <h1>إدارة الخريطة التاريخية</h1>
        <p>خريطة مرجعية حديثة للإدارة فقط — الزائر لا يرى حدودًا ولا أسماء دول حديثة.</p>
        <div className="ja-header-actions">
          <button type="button" className="ja-btn ja-btn-primary" onClick={() => setPreviewOpen(true)}>
            معاينة كزائر
          </button>
          <button type="button" className="ja-btn" onClick={downloadProposals} disabled={!proposals.length}>
            تنزيل المقترحات JSON
          </button>
          <Link className="ja-btn" href="/">صفحة الزائر</Link>
        </div>
      <div className="ja-unified">
        <label>بحث موحد في كل حاجة
          <input value={unifiedQuery} onChange={(e) => setUnifiedQuery(e.target.value)}
            placeholder="ابحث عن مكان أو حدث أو شخصية أو صورة…" />
        </label>
        {unifiedQuery.trim() && (
          <ul className="ja-results">
            {allPlaces.filter((pl) => `${pl.name} ${pl.alternativeNames.join(" ")}`.includes(unifiedQuery.trim())).slice(0, 5).map((pl) => (
              <li key={pl.id}><button type="button" onClick={() => { setTab("place"); setStep(0); loadPlaceForEdit(pl.id); }}>
                مكان: {pl.name} <StatusBadge status={pl.status} /></button></li>
            ))}
            {data.events.filter((e) => e.title.includes(unifiedQuery.trim())).slice(0, 5).map((e) => (
              <li key={e.id}><button type="button" onClick={() => { setTab("event"); setStep(0); loadEventForEdit(e.id); }}>
                حدث: {e.title} <StatusBadge status={e.status} /></button></li>
            ))}
            {allCharacters.filter((c) => c.name.includes(unifiedQuery.trim())).slice(0, 5).map((c) => (
              <li key={c.id}><button type="button" onClick={() => { setTab("character"); setStep(0); loadCharacterForEdit(c.id); }}>
                شخصية: {c.name} <StatusBadge status={c.status} /></button></li>
            ))}
            {data.media.filter((m) => m.title.includes(unifiedQuery.trim())).slice(0, 5).map((m) => (
              <li key={m.id}><button type="button" onClick={() => { setTab("media"); setStep(0); loadMediaForEdit(m.id); }}>
                صورة: {m.title} <StatusBadge status={m.status} /></button></li>
            ))}
          </ul>
        )}
      </div>

      </header>

      <nav className="ja-tabs" aria-label="أقسام الإدارة">
        {tabs.map((entry) => (
          <button
            key={entry.id} type="button" aria-pressed={tab === entry.id}
            className={tab === entry.id ? "is-active" : ""}
            onClick={() => { setTab(entry.id); setStep(0); setAckWarnings(false); }}
          >
            {entry.label}
          </button>
        ))}
      </nav>

      <div className="ja-layout">
      <div className="ja-map-column">
      <div className="ja-map-mode" role="group" aria-label="نوع الخريطة">
        <button type="button" aria-pressed={mapMode === "real"}
          className={mapMode === "real" ? "is-active" : ""}
          onClick={() => switchMapMode("real")}>خريطة حقيقية بالمعالم</button>
        <button type="button" aria-pressed={mapMode === "drawn"}
          className={mapMode === "drawn" ? "is-active" : ""}
          onClick={() => switchMapMode("drawn")}>خريطة مرسومة</button>
      </div>
      <div className="ja-map-wrap">
      <div ref={containerRef} className="ja-map" role="application"
        aria-label={mapMode === "real" ? "خريطة مرجعية حديثة للإدارة" : "خريطة مرسومة بدون أسماء حديثة"} />
      {tab === "place" && placeCardOpen && placeCoord && (
        <div className="ja-place-card" role="dialog" aria-label={`أهم أحداث ${placeName || "المكان"}`}>
          <button type="button" className="ja-place-card-close" aria-label="إغلاق الكارت"
            onClick={() => setPlaceCardOpen(false)}>✕</button>
          <strong>
            <span aria-hidden="true">{PLACE_ICON_GLYPH[placeIcon] ?? PLACE_GLYPH[placeKind] ?? "●"}</span>{" "}
            {placeName.trim() || "مكان جديد"}
          </strong>
          <small>{PLACE_KINDS[placeKind]}{placeIcon !== "none" ? ` · أيقونة: ${PLACE_ICONS[placeIcon]}` : ""}</small>
          {editingPlaceId && eventsAtPlace(data, editingPlaceId).length ? (
            <>
              <p>أهم الأحداث هنا:</p>
              <ol>
                {[...eventsAtPlace(data, editingPlaceId)]
                  .sort((a, b) => a.sortKey - b.sortKey).slice(0, 5)
                  .map((event) => (
                    <li key={event.id}>{event.title} <small>— {event.dateLabel}</small></li>
                  ))}
              </ol>
            </>
          ) : (
            <p>{editingPlaceId ? "لا أحداث مسجلة في المكان ده بعد." : "مكان جديد — الأحداث هتظهر هنا بعد ما تتربط بيه."}</p>
          )}
        </div>
      )}
      </div>
      <p className="ja-map-hint">
        {tab === "border"
          ? "انقر على الخريطة لإضافة نقاط حدود المنطقة، ثم أكمل البيانات."
          : tab === "journey"
            ? "اسحب نقطة نص المسار يمين أو شمال فتتحرك هي بس من غير ما يتقسم. عايز نقطة زيادة؟ دوس مرتين على المسار."
            : "ابحث عن مكان باسمه الحديث أو انقر على الخريطة — تُملأ الإحداثيات تلقائيًا."}
      </p>


      {notice && <p className="ja-notice" role="status">{notice}</p>}
      </div>

      <section className="ja-panel">
        {tab === "place" && (
          <form onSubmit={(e) => { e.preventDefault(); submitPlace(); }}>
            <h2>{editingPlaceId ? "تعديل مكان" : "إضافة مكان"}</h2>
            <WizardSteps steps={["المكان والموضع", "الأسماء والأيقونة", "المصدر والحفظ"]} step={step} onStep={goStep} />
            {step === 0 && (<>
            <label>تعديل مكان موجود (أو اتركه لإضافة جديد)
              <select value={editingPlaceId} onChange={(e) => loadPlaceForEdit(e.target.value)}>
                <option value="">مكان جديد…</option>
                {allPlaces.map((pl) => <option key={pl.id} value={pl.id}>{pl.name} — {statusLabel(pl.status)}</option>)}
              </select>
            </label>
            <label>ابحث بالاسم الحديث
              <span className="ja-inline">
                <input value={searchText} onChange={(e) => setSearchText(e.target.value)} placeholder="مثال: المدينة المنورة" />
                <button type="button" className="ja-btn" onClick={searchPlace}>بحث</button>
              </span>
            </label>
            {searchState && <p className="ja-hint">{searchState}</p>}
            {searchResults.length > 0 && (
              <ul className="ja-results">
                {searchResults.map((result, index) => (
                  <li key={index}>
                    <button
                      type="button"
                      onClick={() => {
                        setPlaceCoord(result.coord);
                        if (!placeName) setPlaceName(searchText);
                        mapRef.current?.flyTo({ center: result.coord, zoom: 8 });
                      }}
                    >
                      {result.name}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <label>اسم المكان كما يراه الزائر
              <input value={placeName} onChange={(e) => setPlaceName(e.target.value)} required />
            </label>
            <label>نوع المكان
              <select value={placeKind} onChange={(e) => setPlaceKind(e.target.value)}>
                {Object.entries(PLACE_KINDS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <p className="ja-hint">
              {placeCoord
                ? `الموضع المحدد: ${placeCoord[1].toFixed(4)} شمالًا، ${placeCoord[0].toFixed(4)} شرقًا`
                : "لم يُحدد الموضع بعد — ابحث أو انقر على الخريطة."}
            </p>
            </>)}
            {step === 1 && (<>
            <label>ملاحظة للزائر (اختياري)
              <textarea value={placeNotes} onChange={(e) => setPlaceNotes(e.target.value)} rows={2} />
            </label>
            <label>أسماء بديلة (تاريخية أو حديثة، افصل بفاصلة)
              <input value={placeAltNames} onChange={(e) => setPlaceAltNames(e.target.value)}
                placeholder="مثال: يثرب، طيبة" />
            </label>
            <label>أيقونة مميزة على خريطة الزائر
              <select value={placeIcon} onChange={(e) => setPlaceIcon(e.target.value)}>
                {Object.entries(PLACE_ICONS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            </>)}
            {step === 2 && (<>
            <CitationPicker data={previewData} value={placeCitations}
              onChange={setPlaceCitations} onNewCitation={addNewCitation} />
            <WarningList warnings={placeWarnings} acknowledged={ackWarnings} onAcknowledge={setAckWarnings} />
            </>)}
            <StepNav step={step} total={3} onBack={() => setStep(step - 1)} onNext={goNext}
              submitLabel={editingPlaceId ? "حفظ التعديل كمقترح" : "إضافة المكان"} />
          </form>
        )}

        {tab === "event" && (
          <form onSubmit={(e) => { e.preventDefault(); submitEvent(); }}>
            <h2>{editingEventId ? "تعديل حدث" : "إضافة حدث"}</h2>
            <WizardSteps steps={["الحدث وتاريخه", "المكان والمشاركون", "الصورة والمصدر والحفظ"]} step={step} onStep={goStep} />
            {step === 0 && (<>
            <label>تعديل حدث موجود (أو اتركه لإضافة جديد)
              <select value={editingEventId} onChange={(e) => loadEventForEdit(e.target.value)}>
                <option value="">حدث جديد…</option>
                {data.events.map((e) => <option key={e.id} value={e.id}>{e.title} — {statusLabel(e.status)}</option>)}
              </select>
            </label>
            <p className="ja-hint">محطات الشخصيات ومساراتها تُشتق تلقائيًا من الأحداث والمشاركين — لا ترسم مسارًا بيدك.</p>
            <label>عنوان الحدث
              <input value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} required />
            </label>
            <label>قصة الحدث
              <textarea value={eventStory} onChange={(e) => setEventStory(e.target.value)} rows={3} />
            </label>
            <label>نوع الحدث
              <select value={eventCategory} onChange={(e) => setEventCategory(e.target.value)}>
                {Object.entries(CATEGORY_META).map(([value, meta]) => (
                  <option key={value} value={value}>{meta.label}</option>
                ))}
              </select>
            </label>
            <div className="ja-row">
              <label>التقويم
                <select value={eventCalendar} onChange={(e) => setEventCalendar(e.target.value as "hijri" | "gregorian")}>
                  <option value="hijri">هجري</option>
                  <option value="gregorian">ميلادي</option>
                </select>
              </label>
              <label>السنة
                <input inputMode="numeric" value={eventYear} onChange={(e) => setEventYear(e.target.value)} required />
              </label>
              <label>الشهر (اختياري)
                <input inputMode="numeric" min={1} max={12} value={eventMonth} onChange={(e) => setEventMonth(e.target.value)} />
              </label>
              <label className="ja-check">
                <input type="checkbox" checked={eventApprox} onChange={(e) => setEventApprox(e.target.checked)} />
                تاريخ تقريبي
              </label>
            </div>
            </>)}
            {step === 1 && (<>
            <label>مكان الحدث
              <select value={eventPlaceId} onChange={(e) => setEventPlaceId(e.target.value)} required>
                <option value="">اختر مكانًا…</option>
                {allPlaces.map((place) => (
                  <option key={place.id} value={place.id}>{place.name}</option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend>المشاركون</legend>
              <div className="ja-checks">
                {allCharacters.map((character) => (
                  <label key={character.id} className="ja-check">
                    <input
                      type="checkbox"
                      checked={eventParticipants.includes(character.id)}
                      onChange={(e) => setEventParticipants((current) =>
                        e.target.checked ? [...current, character.id] : current.filter((id) => id !== character.id))}
                    />
                    {character.name}
                  </label>
                ))}
              </div>
            </fieldset>
            </>)}
            {step === 2 && (<>
            <label>صورة من مكتبة الوسائط (اختياري)
              <select value={eventMediaId} onChange={(e) => setEventMediaId(e.target.value)}>
                <option value="">بدون صورة من المكتبة…</option>
                {previewData.media.map((m) => (
                  <option key={m.id} value={m.id}>{m.title} — {m.rights || "بدون ترخيص مذكور"}</option>
                ))}
              </select>
            </label>
            <CitationPicker data={previewData} value={eventCitations}
              onChange={setEventCitations} onNewCitation={addNewCitation} />
            <label>شكل بطاقة الحدث
              <select value={eventVisual} onChange={(e) => setEventVisual(e.target.value as "pattern" | "image")}>
                <option value="pattern">زخرفة حسب نوع الحدث</option>
                <option value="image">صورة</option>
              </select>
            </label>
            {eventVisual === "image" && (
              <label>رابط الصورة
                <input dir="ltr" value={eventImageUrl} onChange={(e) => setEventImageUrl(e.target.value)} placeholder="https://…" />
              </label>
            )}
            <label>تفاصيل الحدث الكاملة (تظهر عند دوس الزائر على الكارت)
              <textarea value={eventDetail} onChange={(e) => setEventDetail(e.target.value)} rows={4} />
            </label>
            <label>آيات قرآنية (كل آية سطر: المرجع | نص الآية)
              <textarea value={eventVerses} onChange={(e) => setEventVerses(e.target.value)} rows={3}
                placeholder="سورة الفيل: 1 | أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَابِ الْفِيلِ" />
            </label>
            <label>أحاديث (كل حديث سطر: المرجع | النص)
              <textarea value={eventHadith} onChange={(e) => setEventHadith(e.target.value)} rows={3} />
            </label>
            <label>شعر (كل قصيدة سطر: القائل/المناسبة | الأبيات مفصولة بـ /)
              <textarea value={eventPoetry} onChange={(e) => setEventPoetry(e.target.value)} rows={3} />
            </label>
            <label>نصوص المصادر للقراءة (ابن هشام موسّع مفصّل، الرحيق مختصر) (كل مصدر سطر: معرف المصدر | الموضع | النص)
              <textarea value={eventSourceTexts} onChange={(e) => setEventSourceTexts(e.target.value)} rows={4}
                placeholder="source-raheeq | باب المولد | نص القراءة…" />
            </label>
            <p className="ja-hint">معرفات المصادر: {previewData.sources.map((src) => src.id).join("، ")}</p>
            <WarningList warnings={eventWarnings} acknowledged={ackWarnings} onAcknowledge={setAckWarnings} />
            </>)}
            <StepNav step={step} total={3} onBack={() => setStep(step - 1)} onNext={goNext}
              submitLabel={editingEventId ? "حفظ التعديل كمقترح" : "إضافة الحدث"} />
          </form>
        )}

        {tab === "character" && (
          <form onSubmit={(e) => { e.preventDefault(); submitCharacter(); }}>
            <h2>{editingCharId ? "تعديل شخصية" : "إضافة شخصية"}</h2>
            <WizardSteps steps={["الاسم واللوحة", "الصورة والنبذة", "المصدر والحفظ"]} step={step} onStep={goStep} />
            {step === 0 && (<>
            <label>تعديل شخصية موجودة (أو اتركها لإضافة جديدة)
              <select value={editingCharId} onChange={(e) => loadCharacterForEdit(e.target.value)}>
                <option value="">شخصية جديدة…</option>
                {data.characters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>الاسم الكامل
              <input value={charName} onChange={(e) => setCharName(e.target.value)} required />
            </label>
            <div className="ja-row">
              <label>اسم لوحة الاسم التاريخية
                <input value={charPlateName} onChange={(e) => setCharPlateName(e.target.value)} placeholder="مثال: عمر" />
              </label>
              <label>لقب اللوحة
                <input value={charPlateTitle} onChange={(e) => setCharPlateTitle(e.target.value)} placeholder="مثال: بن الخطاب" />
              </label>
            </div>
            <p className="ja-hint">اللوحة صورة اسم بخط تاريخي من غير وجه — تظهر على الخريطة وتكبر مع التكبير ويظهر اللقب عند الاقتراب.</p>
            <fieldset>
              <legend>لون الشخصية ومسارها</legend>
              <div className="ja-swatches">
                {COLOR_SWATCHES.map((color) => (
                  <button
                    key={color} type="button" aria-label={`لون ${color}`} aria-pressed={charColor === color}
                    className={charColor === color ? "is-active" : ""}
                    style={{ backgroundColor: color }}
                    onClick={() => setCharColor(color)}
                  />
                ))}
              </div>
            </fieldset>
            </>)}
            {step === 1 && (<>
            <label>صورة تاريخية (اختياري — اتركها فاضية لو مفيش صورة، وهتظهر لوحة الاسم بالخط التاريخي بدلها)
              <input dir="ltr" value={charImageUrl} onChange={(e) => setCharImageUrl(e.target.value)} placeholder="https://…" />
            </label>
            {charImageUrl.trim() && (
              <label>مصدر الصورة وترخيصها
                <input value={charImageAttribution} onChange={(e) => setCharImageAttribution(e.target.value)} placeholder="مثال: Wikimedia Commons · Public domain" />
              </label>
            )}
            <p className="ja-hint">{charImageUrl.trim()
              ? "المعاينة كزائر هتوري الصورة جوه لوحة الاسم والميدالية."
              : "من غير صورة: لوحة الاسم بالخط التاريخي هي صورة الشخصية، زي ويكيبيديا."}</p>
            <label>نبذة
              <textarea value={charBio} onChange={(e) => setCharBio(e.target.value)} rows={3} />
            </label>
            </>)}
            {step === 2 && (<>
            <CitationPicker data={previewData} value={charCitations}
              onChange={setCharCitations} onNewCitation={addNewCitation} />
            <WarningList warnings={charWarnings} acknowledged={ackWarnings} onAcknowledge={setAckWarnings} />
            <p className="ja-hint">الشخصيات الحالية: {allCharacters.map((c) => c.name).join("، ")}</p>
            </>)}
            <StepNav step={step} total={3} onBack={() => setStep(step - 1)} onNext={goNext}
              submitLabel={editingCharId ? "حفظ التعديل كمقترح" : "إضافة الشخصية"} />
          </form>
        )}

        {tab === "relation" && (
          <form onSubmit={(e) => { e.preventDefault(); submitRelation(); }}>
            <h2>{editingRelationId ? "تعديل علاقة نسب" : "إضافة علاقة نسب"}</h2>
            <WizardSteps steps={["الشخصيتان والعلاقة", "المصدر والحفظ"]} step={step} onStep={goStep} />
            {step === 0 && (<>
            <label>تعديل علاقة موجودة (أو اتركها لإضافة جديدة)
              <select value={editingRelationId} onChange={(e) => loadRelationForEdit(e.target.value)}>
                <option value="">علاقة جديدة…</option>
                {data.relations.map((r) => (
                  <option key={r.id} value={r.id}>
                    {allCharacters.find((c) => c.id === r.fromId)?.name} ← {allCharacters.find((c) => c.id === r.toId)?.name} — {statusLabel(r.status)}
                  </option>
                ))}
              </select>
            </label>
            <label>الشخصية الأولى
              <select value={relFrom} onChange={(e) => setRelFrom(e.target.value)} required>
                <option value="">اختر…</option>
                {allCharacters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>نوع العلاقة
              <select value={relKind} onChange={(e) => setRelKind(e.target.value)}>
                <option value="parentage">أب / أم للأخرى</option>
                <option value="spouse">زوج / زوجة</option>
              </select>
            </label>
            {relKind === "parentage" && (
              <label>دور الشخصية الأولى
                <select value={relParentRole} onChange={(e) => setRelParentRole(e.target.value)}>
                  <option value="father">أب</option>
                  <option value="mother">أم</option>
                </select>
              </label>
            )}
            <label>الشخصية الثانية
              <select value={relTo} onChange={(e) => setRelTo(e.target.value)} required>
                <option value="">اختر…</option>
                {allCharacters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            </>)}
            {step === 1 && (<>
            <CitationPicker data={previewData} value={relCitations}
              onChange={setRelCitations} onNewCitation={addNewCitation} />
            <WarningList warnings={relWarnings} acknowledged={ackWarnings} onAcknowledge={setAckWarnings} />
            </>)}
            <StepNav step={step} total={2} onBack={() => setStep(step - 1)} onNext={goNext}
              submitLabel={editingRelationId ? "حفظ التعديل كمقترح" : "إضافة العلاقة"} />
          </form>
        )}

        {tab === "border" && (
          <form onSubmit={(e) => { e.preventDefault(); submitBorder(); }}>
            <h2>{editingBorderId ? "تعديل حدود تاريخية" : "رسم حدود تاريخية تقريبية"}</h2>
            <WizardSteps steps={["رسم النقاط", "الاسم والفترة", "المصدر والحفظ"]} step={step} onStep={goStep} />
            {step === 0 && (<>
            <label>تعديل حدود موجودة (أو اتركها لرسم جديدة)
              <select value={editingBorderId} onChange={(e) => loadBorderForEdit(e.target.value)}>
                <option value="">حدود جديدة…</option>
                {data.borders.map((b) => <option key={b.id} value={b.id}>{b.name} — {statusLabel(b.status)}</option>)}
              </select>
            </label>
            <p className="ja-hint">انقر على الخريطة لإضافة نقاط الحدود. النقاط حتى الآن: {borderPoints.length}</p>
            <div className="ja-row">
              <button type="button" className="ja-btn" onClick={() => setBorderPoints((points) => points.slice(0, -1))} disabled={!borderPoints.length}>
                تراجع عن آخر نقطة
              </button>
              <button type="button" className="ja-btn" onClick={() => setBorderPoints([])} disabled={!borderPoints.length}>
                مسح الكل
              </button>
            </div>
            </>)}
            {step === 1 && (<>
            <label>اسم المنطقة
              <input value={borderName} onChange={(e) => setBorderName(e.target.value)} required />
            </label>
            <label>المظهر
              <select value={borderTheme} onChange={(e) => setBorderTheme(e.target.value)}>
                <option value="emerald">زمردي</option>
                <option value="coral">مرجاني</option>
                <option value="turquoise">فيروزي</option>
              </select>
            </label>
            <div className="ja-row">
              <label>من سنة (هجرية)
                <input inputMode="numeric" value={borderFromYear} onChange={(e) => setBorderFromYear(e.target.value)} />
              </label>
              <label>إلى سنة (هجرية)
                <input inputMode="numeric" value={borderToYear} onChange={(e) => setBorderToYear(e.target.value)} />
              </label>
            </div>
            </>)}
            {step === 2 && (<>
            <CitationPicker data={previewData} value={borderCitations}
              onChange={setBorderCitations} onNewCitation={addNewCitation} />
            <WarningList warnings={borderWarnings} acknowledged={ackWarnings} onAcknowledge={setAckWarnings} />
            </>)}
            <StepNav step={step} total={3} onBack={() => setStep(step - 1)} onNext={goNext}
              submitLabel={editingBorderId ? "حفظ التعديل كمقترح" : "إضافة الحدود"} />
          </form>
        )}

        {tab === "journey" && (
          <form onSubmit={(e) => { e.preventDefault(); submitJourney(); }}>
            <h2>تعديل مسار رحلة موجود</h2>
            <WizardSteps steps={["اختر السفرية", "عدّل المسار على الخريطة", "الحفظ والمعاينة"]} step={step} onStep={goStep} />
            {step === 0 && (<>
            <p className="ja-hint">
              المسار ده معمول أصلًا تلقائيًا بين مكانين، وانت بتعدل عليه مش بتعمل واحد جديد.
              اختر السفرية فالخريطة تقرب عليها ويظهر المسار. اسحب نقطة النص
              فتتحرك هي بس يمين أو شمال من غير ما المسار يتقسم منحنيين،
              والنقط المرقمة تتحرك بحرية ودوسة عليها تحذفها. لو عايز نقطة
              زيادة تقسم المسار، دوس مرتين على المسار أو استخدم الزر تحت.
            </p>
            <label>ابحث عن السفرية باسم الحدث
              <input value={journeyQuery} onChange={(e) => setJourneyQuery(e.target.value)}
                placeholder="مثال: غزوة تبوك أو عام الحزن" />
            </label>
            <div className="ja-journey-cards" role="listbox" aria-label="اختر السفرية اللي هتعدل مسارها">
              {journeyEvents
                .map(({ event, segment }) => {
                  const traveler = allCharacters.find((c) => c.id === segment.characterId)?.name ?? "";
                  const others = event.participantIds
                    .filter((id) => id !== segment.characterId)
                    .map((id) => allCharacters.find((c) => c.id === id)?.name ?? id);
                  return { event, segment, traveler, others };
                })
                .filter(({ event, segment, traveler, others }) => {
                  const q = journeyQuery.trim();
                  return !q || `${event.title} ${traveler} ${others.join(" ")} ${segment.fromName} ${segment.toName} ${event.dateLabel}`.includes(q);
                })
                .map(({ event, segment, traveler, others }) => (
                  <button key={event.id} type="button" role="option"
                    aria-selected={journeyEventId === event.id}
                    className={`ja-journey-card${journeyEventId === event.id ? " is-selected" : ""}`}
                    onClick={() => selectJourneyEvent(event.id)}>
                    <strong>{event.title}</strong>
                    <span>
                      المسافر {traveler}
                      {others.length ? ` · المشاركون: ${others.slice(0, 3).join("، ")}${others.length > 3 ? ` و${others.length - 3} غيرهم` : ""}` : ""}
                    </span>
                    <span>من {segment.fromName} إلى {segment.toName} · {event.dateLabel}</span>
                    <small>{journeyEventId === event.id
                      ? "دي السفرية المختارة — مسارها ظاهر على الخريطة"
                      : `دوس عشان تعدل مسار ${traveler} في السفرية دي`}</small>
                  </button>
                ))}
              {journeyEvents.length > 0 && journeyQuery.trim() &&
                !journeyEvents.some(({ event }) => event.title.includes(journeyQuery.trim())) && (
                <p className="ja-hint">لا سفرية مطابقة — جرّب اسم حدث تاني.</p>
              )}
            </div>
            {journey ? (
              <p className="ja-journey-summary">
                هتعدل مسار <strong>{allCharacters.find((c) => c.id === journey.characterId)?.name}</strong>:
                من <strong>{journey.fromName}</strong> إلى{" "}
                <strong>{journey.toName}</strong>
                {waypoints.length
                  ? ` عبر ${waypoints.length} نقطة وسيطة`
                  : " من غير نقط وسيطة (الشكل التلقائي)"}
                . النقطة الخضراء البداية والحمراء الوصول.
              </p>
            ) : (
              <p className="ja-hint">اختر سفرية عشان يظهر مسارها على الخريطة وتعدل عليه.</p>
            )}
            </>)}
            {step >= 1 && journey && (
              <p className="ja-journey-summary">
                بتعدل مسار <strong>{journey.fromName} ← {journey.toName}</strong>
                {waypoints.length ? ` عبر ${waypoints.length} نقطة وسيطة` : " من غير نقط وسيطة"}.
                اسحب نقطة النص أو النقط المرقمة على الخريطة.
              </p>
            )}
            {step === 1 && waypoints.length > 0 && (
              <ol className="ja-waypoint-list">
                {waypoints.map((coord, index) => (
                  <li key={index}>
                    <span>نقطة {index + 1}: {coord[1].toFixed(3)} شمالًا، {coord[0].toFixed(3)} شرقًا</span>
                    <button type="button" className="ja-btn ja-btn-small"
                      onClick={() => { pushWaypointHistory();
                        setWaypoints((points) => points.filter((_, i) => i !== index)); }}>
                      حذف
                    </button>
                  </li>
                ))}
              </ol>
            )}
            {step === 1 && (
            <div className="ja-row">
              <button type="button" className="ja-btn" onClick={undoWaypoints}
                disabled={!waypointHistory.length}>تراجع</button>
              <button type="button" className="ja-btn"
                onClick={() => { pushWaypointHistory(); setWaypoints(journey?.waypoints ?? []); }}
                disabled={!journey}>رجوع للمسار المحفوظ</button>
              <button type="button" className="ja-btn" disabled={!journey}
                onClick={() => {
                  if (!journey) return;
                  pushWaypointHistory();
                  const points = [journey.from, ...waypoints, journey.to];
                  let leg = 1; let best = -1;
                  for (let i = 1; i < points.length; i++) {
                    const d = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
                    if (d > best) { best = d; leg = i; }
                  }
                  setWaypoints((current) => splitPathAt(journey.from, current, journey.to,
                    pathMidpoint(points[leg - 1], points[leg])));
                }}>إضافة نقطة تقسيم</button>
            </div>
            )}
            {step === 2 && (
              <div className="ja-row">
                <button type="button" className="ja-btn" onClick={() => setPreviewOpen(true)}
                  disabled={!journey}>معاينة كزائر قبل الحفظ</button>
              </div>
            )}
            <StepNav step={step} total={3} onBack={() => setStep(step - 1)} onNext={goNext}
              submitLabel="حفظ تعديل المسار كمقترح" submitDisabled={!journey} />
          </form>
        )}

        {tab === "media" && (
          <form onSubmit={(e) => { e.preventDefault(); submitMedia(); }}>
            <h2>{editingMediaId ? "تعديل صورة" : "إضافة صورة لمكتبة الوسائط"}</h2>
            <WizardSteps steps={["الصورة", "المصدر والترخيص", "الحفظ"]} step={step} onStep={goStep} />
            {step === 0 && (<>
            <label>تعديل صورة موجودة (أو اتركها لإضافة جديدة)
              <select value={editingMediaId} onChange={(e) => loadMediaForEdit(e.target.value)}>
                <option value="">صورة جديدة…</option>
                {previewData.media.map((m) => <option key={m.id} value={m.id}>{m.title} — {statusLabel(m.status)}</option>)}
              </select>
            </label>
            <div className="ja-media-grid">
              {previewData.media.slice(0, 12).map((m) => (
                <button key={m.id} type="button" className="ja-media-card" onClick={() => loadMediaForEdit(m.id)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt={m.title} loading="lazy" />
                  <span>{m.title}</span>
                  <small>{m.rights}</small>
                </button>
              ))}
            </div>
            <label>عنوان الصورة
              <input value={mediaTitle} onChange={(e) => setMediaTitle(e.target.value)} required />
            </label>
            <label>رابط الصورة
              <input dir="ltr" value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} placeholder="https://…" required />
            </label>
            </>)}
            {step === 1 && (<>
            <label>المصدر والإسناد
              <input value={mediaAttribution} onChange={(e) => setMediaAttribution(e.target.value)}
                placeholder="مثال: Wikimedia Commons · اسم المصور" />
            </label>
            <label>الترخيص
              <input value={mediaRights} onChange={(e) => setMediaRights(e.target.value)}
                placeholder="مثال: Public domain أو CC BY 4.0" />
            </label>
            </>)}
            {step === 2 && (<>
            <p className="ja-journey-summary">
              {mediaTitle || "صورة"} — {mediaAttribution || "من غير إسناد"} · {mediaRights || "من غير ترخيص مذكور"}
            </p>
            <WarningList warnings={mediaWarnings} acknowledged={ackWarnings} onAcknowledge={setAckWarnings} />
            </>)}
            <StepNav step={step} total={3} onBack={() => setStep(step - 1)} onNext={goNext}
              submitLabel={editingMediaId ? "حفظ التعديل كمقترح" : "إضافة الصورة"} />
          </form>
        )}

        {tab === "proposals" && (
          <div>
            <h2>المقترحات الجاهزة</h2>
            <p className="ja-hint">
              في الإنتاج لا تُحفظ التعديلات مباشرة: نزّل ملف المقترحات وسلّمه للمراجعة والنشر.
              محليًا يمكن التحرير المباشر عبر وضع dev:edit والأدوات المتقدمة بالأسفل.
            </p>
            {proposals.length === 0 && <p>لا مقترحات بعد — أضف مكانًا أو حدثًا من التبويبات بالأعلى.</p>}
            <ul className="ja-proposals">
              {proposals.map((proposal, index) => (
                <li key={index}>
                  <span>{proposal.summary} <StatusBadge status={proposal.status} /></span>
                  <button
                    type="button" className="ja-btn"
                    onClick={() => setProposals((current) => current.filter((_, i) => i !== index))}
                  >
                    حذف
                  </button>
                </li>
              ))}
            </ul>
            <div className="ja-row">
              <button type="button" className="ja-btn ja-btn-primary" onClick={sendForReview} disabled={!proposals.length}>
                إرسال للمراجعة
              </button>
              <button type="button" className="ja-btn" onClick={downloadProposals} disabled={!proposals.length}>
                تنزيل المقترحات JSON
              </button>
            </div>
            <p className="ja-hint">
              الإرسال للمراجعة بيعلّم المقترحات «قيد المراجعة». الاستيراد والاعتماد
              بيتموا في الأدوات المتقدمة بالأسفل، والنشر النهائي صلاحية منفصلة.
            </p>
          </div>
        )}
      </section>
      </div>

      <section className="ja-advanced">
        <button
          type="button" className="ja-btn" aria-expanded={advancedOpen}
          onClick={() => setAdvancedOpen((open) => !open)}
        >
          الأدوات المتقدمة {advancedOpen ? "▾" : "◂"}
        </button>
        {advancedOpen && (
          <div className="ja-advanced-body">
            <section className="ja-panel" aria-label="استيراد مقترحات الأدمن المبسط">
              <h2>استيراد مقترحات الأدمن المبسط للمراجعة</h2>
              <p className="ja-hint">
                ارفع ملف المقترحات JSON، هيتحول لسجلات مسودة «قيد المراجعة»
                جاهزة للاعتماد هنا. النشر النهائي صلاحية منفصلة، ومفيش حفظ
                مباشر على السايت في الإنتاج.
              </p>
              <label>ملف المقترحات
                <input type="file" accept="application/json" onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const proposals = parseProposalsFile(await file.text());
                    setImportedPatch(proposalsToDraftPatch(proposals));
                    setImportError("");
                  } catch (error) {
                    setImportedPatch(null);
                    setImportError(error instanceof Error ? error.message : "ملف غير صالح.");
                  }
                }} />
              </label>
              {importError && <p className="ja-warnings" role="alert">{importError}</p>}
              {importedPatch && (
                <div>
                  <p><strong>{importedPatch.summaries.length} مقترح</strong> جاهز كمسودة قيد المراجعة:</p>
                  <ul>
                    {importedPatch.summaries.map((summary, index) => <li key={index}>{summary}</li>)}
                  </ul>
                  <p className="ja-hint">
                    سجلات: {Object.entries(importedPatch.collections)
                      .filter(([, rows]) => rows.length)
                      .map(([name, rows]) => `${name} (${rows.length})`).join("، ")}
                    {importedPatch.journeyWaypoints.length
                      ? `، تعديلات مسار (${importedPatch.journeyWaypoints.length})` : ""}
                  </p>
                  <button type="button" className="ja-btn ja-btn-primary" onClick={() => {
                    const blob = new Blob([JSON.stringify(importedPatch, null, 2)], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = "easy-admin-draft-patch.json";
                    link.click();
                    URL.revokeObjectURL(url);
                  }}>تنزيل المسودة للاعتماد</button>
                </div>
              )}
            </section>
            {advanced}
          </div>
        )}
      </section>

      {previewOpen && (
        <div className="ja-preview">
          <button type="button" className="ja-preview-close" onClick={() => setPreviewOpen(false)}>
            إغلاق المعاينة ✕
          </button>
          <JourneyVisitor data={previewData} initialEventId={tab === "journey" ? journeyEventId : undefined} />
        </div>
      )}
    </div>
  );
}

// Re-exported for tests / future wiring of character colors in admin lists.
export { characterColor };
