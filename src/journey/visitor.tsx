"use client";

// Visitor surface: map first, one event card, up to four characters moving
// through a shared EVENT timeline. No calendar, no modern borders/names,
// no future paths. Local land base only — never blank.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  borderAt, buildTimeline, categoryMeta, characterPosition, DEFAULT_CHARACTER_IDS,
  eventsAtPlace, familyTree, layoutFamilyTree, footprintsThrough, pointThrough, JOURNEY_DURATION_MS, MAX_CHARACTERS,
  medallionSizeAtZoom, placeLabelAtZoom, placeVisibleAtZoom, visiblePath,
  type FamilyTree, type JourneyCharacter,
  type Coord, type JourneyData, type JourneyEvent,
} from "./model";
import { FOOTPRINT_LAYER, footprintImage, visitorStyle } from "./map-style";
import "./visitor.css";

type MapLibreModule = typeof import("maplibre-gl", { with: { "resolution-mode": "import" } });
type MapInstance = InstanceType<MapLibreModule["Map"]>;
type MarkerInstance = InstanceType<MapLibreModule["Marker"]>;

const PLACE_GLYPH: Record<string, string> = {
  city: "⬢", settlement: "●", battlefield: "✦", mountain: "▲", cave: "◐", landmark: "◆", region: "◯",
};
/** Admin-chosen distinct place icons (Makkah/Madinah stand out). */
const PLACE_ICON_GLYPH: Record<string, string> = {
  kaaba: "۞", mosque: "☾", mountain: "▲", cave: "◐", battle: "✦", star: "★", well: "◎",
};


/** Historical name plate exactly as the approved prototype: a coloured
 *  rectangular plate, diamond pattern, dashed inner border, calligraphy
 *  name between two small diamonds. A historical photo, when the dataset
 *  has one, sits inside the plate; otherwise the name IS the image. */
function NamePlate({ character }: { character: JourneyCharacter }) {
  return (
    <span className="jv-plate" style={{ "--char-color": character.color } as React.CSSProperties}>
      {character.image?.generated
        // eslint-disable-next-line @next/next/no-img-element
        ? <img className="jv-plate-generated" src={character.image.url} alt={character.name} loading="lazy" title={character.image.attribution} />
        : character.image
        // eslint-disable-next-line @next/next/no-img-element
        ? <img className="jv-plate-photo" src={character.image.url} alt="" loading="lazy" title={character.image.attribution} />
        : <span className="jv-plate-diamond" aria-hidden="true">◆</span>}
      <span className="jv-plate-name">{character.name}</span>
      {!character.image && <span className="jv-plate-diamond" aria-hidden="true">◆</span>}
    </span>
  );
}

/** Family tree exactly as the approved prototype: rectangular dashed name
 *  plates with a relation-label chip, straight connector lines —
 *  grandfather above father, parents joined above the person, spouses
 *  stacked beside, children branching below. Tap a plate for their tree. */
function FamilyTreeDiagram({ tree, onSelect }: { tree: FamilyTree; onSelect: (id: string) => void }) {
  const layout = layoutFamilyTree(tree);
  const [scale, setScale] = useState(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Fit the whole tree to the sheet on open (zoom in from there) so no
  // plate starts clipped on a narrow phone.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const fit = Math.min(1, (el.clientWidth - 4) / layout.width);
    setScale(Number(fit.toFixed(3)));
    el.scrollLeft = 0;
    el.scrollTop = 0;
  }, [tree.character.id, layout.width]);
  const alone = layout.nodes.length === 1;
  return (
    <div>
      <div className="jv-tree-tools">
        <button type="button" className="jv-tree-zoom" aria-label="تصغير الشجرة"
          onClick={() => setScale((v) => Math.max(0.55, Number((v - 0.15).toFixed(2))))}>−</button>
        <button type="button" className="jv-tree-zoom" aria-label="تكبير الشجرة"
          onClick={() => setScale((v) => Math.min(1.6, Number((v + 0.15).toFixed(2))))}>+</button>
        {layout.width > 360 && <span className="jv-tree-scroll-hint">اسحب الشجرة يمينًا وشمالًا لرؤية كل العائلة</span>}
      </div>
      <div className="jv-tree-scroll" ref={scrollRef}>
        <div className="jv-tree-scale" style={{ width: layout.width * scale, height: layout.height * scale }}>
          <div className="jv-tree" role="tree" aria-label={`شجرة عائلة ${tree.character.name}`}
            style={{ width: layout.width, height: layout.height, transform: `scale(${scale})` }}>
            <svg className="jv-tree-lines" width={layout.width} height={layout.height} aria-hidden="true">
              {layout.lines.map((l, i) => (
                <path key={i} d={l.d} fill="none" stroke="#0e7a5f" strokeWidth="2"
                  strokeDasharray={l.dashed ? "5 4" : undefined} />
              ))}
              {layout.junctions.map((j, i) => (
                <circle key={i} cx={j.x} cy={j.y} r="4" fill="#0e7a5f" />
              ))}
              {layout.groupLabels.map((label, i) => (
                <text key={i} x={label.x} y={label.y} textAnchor="middle"
                  className="jv-tree-group-label">{label.text}</text>
              ))}
            </svg>
            {layout.nodes.map((node) => (
              <button key={node.person.id} type="button" role="treeitem"
                className={`jv-tree-node${node.me ? " is-me" : ""}`} aria-selected={!!node.me}
                title={node.person.name}
                style={{ left: node.x - layout.nodeW / 2, top: node.y - layout.nodeH / 2,
                  width: layout.nodeW, height: layout.nodeH,
                  "--char-color": node.person.color } as React.CSSProperties}
                onClick={() => onSelect(node.person.id)} aria-label={`شجرة ${node.person.name}`}>
                <span className="jv-tree-label">{tree.labels[node.person.id] ?? ""}</span>
                {node.person.image && !node.person.image.generated
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img className="jv-plate-photo" src={node.person.image.url} alt="" loading="lazy" title={node.person.image.attribution} />
                  : null}
                <span className="jv-tree-name">{node.person.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
      {alone && <p className="jv-tree-hint">لا علاقات عائلية مسجلة لهذه الشخصية بعد.</p>}
    </div>
  );
}

export function JourneyVisitor({ data, initialEventId }: { data: JourneyData; initialEventId?: string }) {
  const characterById = useMemo(() => new Map(data.characters.map((c) => [c.id, c])), [data]);
  const placeById = useMemo(() => new Map(data.places.map((p) => [p.id, p])), [data]);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const defaults = DEFAULT_CHARACTER_IDS.filter((id) => characterById.has(id));
    return defaults.length ? defaults : data.characters.slice(0, MAX_CHARACTERS).map((c) => c.id);
  });
  const timeline = useMemo(() => buildTimeline(data, selectedIds), [data, selectedIds]);
  const [stepIndex, setStepIndex] = useState(() => {
    if (!initialEventId) return 0;
    const index = timeline.findIndex((step) => step.event.id === initialEventId);
    return index >= 0 ? index : 0;
  });
  const [playing, setPlaying] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [placeSheetId, setPlaceSheetId] = useState<string | null>(null);
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [sourceTab, setSourceTab] = useState(0);
  const [detailExpanded, setDetailExpanded] = useState(false);
  const [sourcesOpenFor, setSourcesOpenFor] = useState<string | null>(null);
  const [cardEventId, setCardEventId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(4.35);
  const [mapReady, setMapReady] = useState(false);

  const cardBodyRef = useRef<HTMLDivElement>(null);
  const step = timeline[Math.min(stepIndex, Math.max(0, timeline.length - 1))] ?? null;
  const cardEvent: JourneyEvent | null =
    data.events.find((e) => e.id === cardEventId) ?? step?.event ?? null;

  // Each event starts at the top of its card — never inherit the previous
  // event's scroll position (headline must be visible on arrival).
  useEffect(() => {
    if (cardBodyRef.current) cardBodyRef.current.scrollTop = 0;
  }, [cardEvent?.id]);

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapInstance | null>(null);
  const placeMarkersRef = useRef(new Map<string, { marker: MarkerInstance; el: HTMLButtonElement }>());
  const medallionsRef = useRef(new Map<string, { marker: MarkerInstance; el: HTMLButtonElement }>());
  const medallionCoordsRef = useRef(new Map<string, Coord | null>());
  const borderLabelRef = useRef<{ marker: MarkerInstance; el: HTMLDivElement } | null>(null);
  const progressRef = useRef(1); // 1 = arrived; <1 while travelling
  const rafRef = useRef(0);
  const stateRef = useRef({ data, selectedIds, step, zoom });
  useEffect(() => { stateRef.current = { data, selectedIds, step, zoom }; });

  const reducedMotion = useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia("(prefers-reduced-motion: reduce)");
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );

  // De-collision (pixel space, so it holds at phone width and any zoom):
  // medallions sharing a spot stack upward instead of covering each other,
  // and a place label shifts down when a medallion sits on it.
  const decollide = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const points = [...medallionsRef.current.entries()].flatMap(([id, entry]) => {
      const coord = medallionCoordsRef.current.get(id);
      return coord && entry.el.style.display !== "none"
        ? [{ entry, point: map.project(coord) }]
        : [];
    });
    const groups: (typeof points)[] = [];
    for (const item of points) {
      const group = groups.find(
        (g) => Math.hypot(g[0].point.x - item.point.x, g[0].point.y - item.point.y) < medallionSizeAtZoom(stateRef.current.zoom) + 30,
      );
      if (group) group.push(item);
      else groups.push([item]);
    }
    const size = medallionSizeAtZoom(stateRef.current.zoom);
    for (const group of groups) {
      const cols = group.length > 1 ? 2 : 1;
      group.forEach((item, index) => {
        const col = index % cols;
        const row = Math.floor(index / cols);
        const rows = Math.ceil(group.length / cols);
        item.entry.marker.setOffset([
          (col - (cols - 1) / 2) * (size + 6),
          -(size / 2 + 14) - (rows - 1 - row) * (size + 6),
        ]);
      });
    }
    for (const place of stateRef.current.data.places) {
      const entry = placeMarkersRef.current.get(place.id);
      if (!entry || !place.coord) continue;
      const placePoint = map.project(place.coord);
      const near = points.some(
        (item) =>
          Math.abs(item.point.x - placePoint.x) < 88 &&
          item.point.y - placePoint.y > -36 &&
          item.point.y - placePoint.y < 28,
      );
      entry.el.classList.toggle("is-label-shifted", near);
    }
  }, []);

  // Draw footprints + medallion positions for the current progress value.
  const paintJourney = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const { data: d, selectedIds: ids, step: currentStep } = stateRef.current;
    const progress = progressRef.current;
    const features: unknown[] = [];
    for (const id of ids) {
      const path = visiblePath(d, id, currentStep);
      const character = d.characters.find((c) => c.id === id);
      if (path && character) {
        for (const print of footprintsThrough([path.from, ...path.waypoints, path.to], progress)) {
          features.push({
            type: "Feature",
            properties: { bearing: print.bearing, color: character.color },
            geometry: { type: "Point", coordinates: print.coord },
          });
        }
      }
      const medallion = medallionsRef.current.get(id);
      if (medallion) {
        const position = characterPosition(d, id, currentStep);
        if (!position) {
          medallion.el.style.display = "none";
          medallionCoordsRef.current.set(id, null);
        } else {
          medallion.el.style.display = "";
          const coord: Coord = path && progress < 1
            ? pointThrough([path.from, ...path.waypoints, path.to], progress)
            : position.coord;
          medallionCoordsRef.current.set(id, coord);
          medallion.marker.setLngLat(coord);
        }
      }
    }
    const source = map.getSource("footprints") as { setData: (data: unknown) => void } | undefined;
    source?.setData({ type: "FeatureCollection", features });
    decollide();
  }, [decollide]);

  // Border snapshot follows the current event's time.
  const paintBorder = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    const { data: d, step: currentStep } = stateRef.current;
    const border = currentStep ? borderAt(d.borders, currentStep.event.sortKey) : null;
    const source = map.getSource("border") as { setData: (data: unknown) => void } | undefined;
    source?.setData({
      type: "FeatureCollection",
      features: border
        ? [{ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [border.polygon] } }]
        : [],
    });
    if (borderLabelRef.current) {
      const { marker, el } = borderLabelRef.current;
      if (border) {
        const xs = border.polygon.map((p) => p[0]);
        const ys = border.polygon.map((p) => p[1]);
        marker.setLngLat([(Math.min(...xs) + Math.max(...xs)) / 2, Math.max(...ys) - 0.6]);
        el.textContent = border.name;
        el.style.display = "";
      } else {
        el.style.display = "none";
      }
    }
  }, []);

  const paintPlaces = useCallback(() => {
    const { data: d, zoom: z } = stateRef.current;
    for (const place of d.places) {
      const entry = placeMarkersRef.current.get(place.id);
      if (!entry) continue;
      entry.el.style.display = placeVisibleAtZoom(place.kind, z) ? "" : "none";
      const label = entry.el.querySelector<HTMLElement>(".jv-place-label");
      if (label) label.style.display = placeLabelAtZoom(place.kind, z, place.eventCount) ? "" : "none";
      const dot = entry.el.querySelector<HTMLElement>(".jv-place-dot");
      if (dot && place.icon && place.icon !== "none") {
        const size = Math.round(Math.min(34, Math.max(22, 16 + z * 2.2)));
        dot.style.inlineSize = `${size}px`;
        dot.style.blockSize = `${size}px`;
        dot.style.fontSize = `${Math.round(size * 0.55)}px`;
      }
    }
  }, []);

  // Map setup: local style only; markers are added immediately, not gated
  // on any tile/style load (there are no external tiles to wait for).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !containerRef.current) return;
      maplibre.setWorkerUrl(`/maps/vendor/maplibre-gl-worker.mjs?v=${maplibre.getVersion()}`);
      const map = new maplibre.Map({
        container: containerRef.current,
        style: visitorStyle() as never,
        center: [40.8, 20.8],
        zoom: 4.35,
        minZoom: 3.2,
        maxZoom: 10,
        attributionControl: false,
      });
      mapRef.current = map;
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-left");
      map.on("zoom", () => setZoom(map.getZoom()));
      map.on("move", decollide);
      map.on("styleimagemissing", (event) => {
        if (event.id === "footprint" && !map.hasImage("footprint")) {
          map.addImage("footprint", footprintImage(), { sdf: true });
        }
      });
      map.on("load", () => {
        map.resize();
        if (!map.hasImage("footprint")) map.addImage("footprint", footprintImage(), { sdf: true });
        if (!map.getLayer("footprints")) map.addLayer(FOOTPRINT_LAYER as never);
        paintJourney();
        paintBorder();
      });

      for (const place of data.places) {
        if (!place.coord) continue;
        const el = document.createElement("button");
        el.type = "button";
        el.className = place.icon && place.icon !== "none" ? "jv-place has-icon" : "jv-place";
        el.setAttribute("aria-label", `أحداث ${place.name}`);
        el.innerHTML = `<span class="jv-place-dot" aria-hidden="true">${PLACE_ICON_GLYPH[place.icon] ?? PLACE_GLYPH[place.kind] ?? "●"}</span><span class="jv-place-label"></span>`;
        el.querySelector(".jv-place-label")!.textContent = place.name;
        el.addEventListener("click", () => setPlaceSheetId(place.id));
        const marker = new maplibre.Marker({ element: el }).setLngLat(place.coord).addTo(map);
        placeMarkersRef.current.set(place.id, { marker, el });
      }
      paintPlaces();
      const borderEl = document.createElement("div");
      borderEl.className = "jv-border-label";
      borderEl.style.display = "none";
      borderLabelRef.current = {
        marker: new maplibre.Marker({ element: borderEl }).setLngLat([42.5, 29]).addTo(map),
        el: borderEl,
      };
      setMapReady(true);
      paintBorder();
      paintJourney();
    })();
    const placeMarkers = placeMarkersRef.current;
    const medallions = medallionsRef.current;
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafRef.current);
      mapRef.current?.remove();
      mapRef.current = null;
      placeMarkers.clear();
      medallions.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // Medallions follow the selected characters.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled) return;
      for (const [id, entry] of medallionsRef.current) {
        if (!selectedIds.includes(id)) {
          entry.marker.remove();
          medallionsRef.current.delete(id);
          medallionCoordsRef.current.delete(id);
        }
      }
      selectedIds.forEach((id, index) => {
        if (medallionsRef.current.has(id)) return;
        const character = characterById.get(id);
        if (!character) return;
        const el = document.createElement("button");
        el.type = "button";
        el.className = "jv-medallion";
        el.style.setProperty("--char-color", character.color);
        el.style.setProperty("--slot", String(index));
        el.setAttribute("aria-label", `ملف ${character.name}`);
        el.innerHTML = character.image?.generated
          ? `<img class="jv-medallion-generated" alt="" />`
          : character.image
          ? `<span class="jv-medallion-star has-photo"><img class="jv-medallion-photo" alt="" /><span class="jv-medallion-name"></span></span>`
          : `<span class="jv-medallion-star"><span class="jv-medallion-name"></span><span class="jv-medallion-title"></span></span>`;
        const photo = el.querySelector<HTMLImageElement>(".jv-medallion-photo, .jv-medallion-generated");
        if (photo && character.image) { photo.src = character.image.url; photo.title = character.image.attribution; }
        const nameEl = el.querySelector(".jv-medallion-name");
        if (nameEl) nameEl.textContent = character.plateName;
        const titleEl = el.querySelector(".jv-medallion-title");
        if (titleEl) titleEl.textContent = character.plateTitle;
        el.addEventListener("click", () => setProfileId(id));
        const marker = new maplibre.Marker({ element: el, offset: [0, -40] })
          .setLngLat([42.5, 24.5])
          .addTo(map);
        medallionsRef.current.set(id, { marker, el });
      });
      paintJourney();
    })();
    return () => { cancelled = true; };
  }, [selectedIds, characterById, paintJourney, mapReady]);

  // Step change: travel (same duration for every journey) or arrive at once.
  const firstStepRef = useRef(true);
  useEffect(() => {
    paintBorder();
    cancelAnimationFrame(rafRef.current);
    const hasJourney = selectedIds.some((id) => visiblePath(data, id, step));
    if (firstStepRef.current || reducedMotion || !hasJourney) {
      firstStepRef.current = false;
      progressRef.current = 1;
      paintJourney();
      return;
    }
    const start = performance.now();
    progressRef.current = 0;
    const tick = (now: number) => {
      progressRef.current = Math.min(1, (now - start) / JOURNEY_DURATION_MS);
      paintJourney();
      if (progressRef.current < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIndex, selectedIds, reducedMotion]);

  useEffect(() => { paintPlaces(); decollide(); }, [zoom, paintPlaces, decollide]);

  // Autoplay: pause at each stop long enough to read, then move on.
  useEffect(() => {
    if (!playing) return;
    const atEnd = stepIndex >= timeline.length - 1;
    const timer = window.setTimeout(
      () => {
        if (atEnd) setPlaying(false);
        else { setCardEventId(null); setStepIndex((i) => i + 1); }
      },
      JOURNEY_DURATION_MS + 2200,
    );
    return () => window.clearTimeout(timer);
  }, [playing, stepIndex, timeline.length]);

  const goTo = useCallback((index: number) => {
    setCardEventId(null);
    setStepIndex(Math.max(0, Math.min(timeline.length - 1, index)));
  }, [timeline.length]);

  const toggleCharacter = (id: string) => {
    setSelectedIds((current) => {
      if (current.includes(id)) return current.length > 1 ? current.filter((c) => c !== id) : current;
      return current.length >= MAX_CHARACTERS ? current : [...current, id];
    });
    setStepIndex(0);
    setCardEventId(null);
    firstStepRef.current = true;
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const target = event.target as HTMLElement;
    if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT") return;
    if (event.key === "ArrowLeft") { event.preventDefault(); goTo(stepIndex + 1); }
    if (event.key === "ArrowRight") { event.preventDefault(); goTo(stepIndex - 1); }
    if (event.key === " " && target.tagName !== "BUTTON") {
      event.preventDefault();
      setPlaying((p) => !p);
    }
    if (event.key === "Escape") { setProfileId(null); setPlaceSheetId(null); setPickerOpen(false); setParticipantsOpen(false); setDetailOpen(false); }
  };

  const meta = cardEvent ? categoryMeta(cardEvent.category) : null;
  const profile = profileId ? familyTree(data, profileId) : null;
  const placeSheet = placeSheetId ? placeById.get(placeSheetId) : null;

  return (
    <div className="jv-root" dir="rtl" onKeyDown={onKeyDown}
      data-medallion-title={medallionSizeAtZoom(zoom) >= 59 ? "show" : "hide"}
      style={{ "--medallion-size": `${medallionSizeAtZoom(zoom)}px` } as React.CSSProperties}>
      <div ref={containerRef} className="jv-map" role="application" aria-label="خريطة تاريخية تفاعلية" />

      <header className="jv-topbar">
        <button type="button" className="jv-characters-btn" onClick={() => setPickerOpen((o) => !o)} aria-expanded={pickerOpen}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5" /></svg>
          الشخصيات
          <span className="jv-characters-count">{selectedIds.length.toLocaleString("ar-EG")}</span>
        </button>
        {pickerOpen && (
          <div className="jv-picker" role="group" aria-label="اختر حتى أربع شخصيات">
            <p className="jv-picker-note">اختر حتى {MAX_CHARACTERS} شخصيات تتحرك معًا عبر الأحداث:</p>
            {data.characters.map((character) => {
              const active = selectedIds.includes(character.id);
              return (
                <button
                  key={character.id} type="button" aria-pressed={active}
                  className={`jv-picker-item${active ? " is-active" : ""}`}
                  onClick={() => toggleCharacter(character.id)}
                >
                  <NamePlate character={character} />
                  {active ? <span className="jv-picker-check" aria-hidden="true">✓</span> : null}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {cardEvent && meta && (
        <section className="jv-card" aria-live="polite" aria-label="الحدث الحالي"
          style={{ "--event-color": meta.color } as React.CSSProperties}>
          <div className="jv-card-body" ref={cardBodyRef}>
            <div className="jv-card-head">
              <span className="jv-card-date">{cardEvent.dateLabel}</span>
              <span className="jv-card-place">
                {cardEvent.placeId ? placeById.get(cardEvent.placeId)?.name : "مكان غير محدد"}
                {cardEvent.approximate ? " · التاريخ تقريبي" : ""}
              </span>
              <span className="jv-card-type">{meta.label}</span>
            </div>
            <h2 className="jv-card-title">{cardEvent.title}</h2>
            <div className={`jv-card-pattern jv-pattern-${meta.pattern}`} style={{ backgroundColor: meta.color }} aria-hidden="true" />
            {cardEvent.image && (
              <figure className="jv-card-image">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cardEvent.image.url} alt="" loading="lazy" />
                <figcaption title={cardEvent.image.attribution}>{cardEvent.image.attribution}</figcaption>
              </figure>
            )}
            <p className="jv-card-story">{cardEvent.story}</p>
            {cardEvent.participantIds.length > 0 && <p className="jv-card-people-label">شارك في الحدث</p>}
            <div className="jv-card-people">
              {cardEvent.participantIds.slice(0, 4).map((id) => {
                const character = characterById.get(id);
                if (!character) return null;
                return (
                  <button
                    key={id} type="button" className="jv-plate-btn"
                    onClick={() => setProfileId(id)} aria-label={`ملف ${character.name}`}
                  >
                    <NamePlate character={character} />
                  </button>
                );
              })}
              {cardEvent.participantIds.length > 4 && (
                <button type="button" className="jv-plate-btn" onClick={() => setParticipantsOpen(true)}
                  aria-label={`عرض كل المشاركين، ${cardEvent.participantIds.length}`}>
                  <span className="jv-plate jv-plate-more">
                    <span className="jv-plate-name">+{(cardEvent.participantIds.length - 4).toLocaleString("ar-EG")}</span>
                  </span>
                </button>
              )}
            </div>
            {cardEvent.sourceLabels.length > 0 && (
              <p className="jv-card-source">المصادر: {(sourcesOpenFor === cardEvent.id ? cardEvent.sourceLabels : cardEvent.sourceLabels.slice(0, 3)).map((label) => (
                <strong key={label} className="jv-source-chip">{label}</strong>
              ))}{cardEvent.sourceLabels.length > 3 && (
                <button type="button" className="jv-source-more" aria-expanded={sourcesOpenFor === cardEvent.id}
                  onClick={() => setSourcesOpenFor((v) => v === cardEvent.id ? null : cardEvent.id)}>
                  {sourcesOpenFor === cardEvent.id ? "إخفاء" : `+${(cardEvent.sourceLabels.length - 3).toLocaleString("ar-EG")} أكتر`}
                </button>
              )}</p>
            )}
            <button type="button" className="jv-detail-btn" onClick={() => { setSourceTab(0); setDetailOpen(true); }}
              aria-haspopup="dialog">
              <span aria-hidden="true">📖</span> اقرأ تفاصيل الحدث والمصادر
              <span className="jv-detail-hint">دوس هنا للقراءة الكاملة</span>
            </button>
          </div>
          <div className="jv-dots" role="group" aria-label="أحداث الرحلة">
            {timeline.map((entry, index) => (
              <button
                key={entry.event.id} type="button"
                className={`jv-dot${index === stepIndex ? " is-current" : index < stepIndex ? " is-done" : ""}`}
                aria-label={`${entry.event.title} — ${entry.event.dateLabel}`}
                aria-current={index === stepIndex}
                onClick={() => goTo(index)}
              />
            ))}
          </div>
          <p className="jv-step-count">المحطة {(timeline.length ? stepIndex + 1 : 0).toLocaleString("ar-EG")} من {timeline.length.toLocaleString("ar-EG")} — محطات أحداث فقط</p>
          <nav className="jv-controls" aria-label="التنقل بين الأحداث">
            <button type="button" className="jv-next" onClick={() => goTo(stepIndex + 1)} disabled={stepIndex >= timeline.length - 1} aria-label="الحدث التالي">التالي</button>
            <button
              type="button" className="jv-play"
              onClick={() => {
                if (!playing && stepIndex >= timeline.length - 1) goTo(0);
                setPlaying((p) => !p);
              }}
              aria-label={playing ? "إيقاف التشغيل التلقائي" : "تشغيل الرحلة تلقائيًا"}
            >
              {playing ? "❚❚" : "▶"}
            </button>
            <button type="button" className="jv-prev" onClick={() => goTo(stepIndex - 1)} disabled={stepIndex <= 0} aria-label="الحدث السابق">السابق</button>
          </nav>
        </section>
      )}

      {detailOpen && cardEvent && (
        <section className={`jv-sheet jv-detail${detailExpanded ? " is-expanded" : ""}`} role="dialog" aria-label={`تفاصيل ${cardEvent.title}`}>
          <button type="button" className="jv-sheet-close" onClick={() => setDetailOpen(false)} aria-label="إغلاق">✕</button>
          <button type="button" className="jv-detail-expand" aria-expanded={detailExpanded}
            aria-label={detailExpanded ? "تصغير كارت التفاصيل وإظهار الخريطة" : "تكبير كارت التفاصيل للقراءة"}
            title={detailExpanded ? "تصغير" : "تكبير للقراءة"}
            onClick={() => setDetailExpanded((v) => !v)}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              {detailExpanded
                ? <><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></>
                : <><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></>}
            </svg>
          </button>
          <span className="jv-detail-grab" aria-hidden="true" />
          <p className="jv-detail-meta">{cardEvent.dateLabel} · {cardEvent.placeId ? placeById.get(cardEvent.placeId)?.name : ""}</p>
          <h2>{cardEvent.title}</h2>
          <p className="jv-sheet-notes">{cardEvent.detail || cardEvent.story}</p>
          {cardEvent.verses.length > 0 && (
            <div className="jv-quran">
              <h3>۞ من القرآن الكريم</h3>
              {cardEvent.verses.map((v, i) => (
                <blockquote key={i}><p>﴿{v.text}﴾</p><cite>{v.reference}</cite></blockquote>
              ))}
            </div>
          )}
          {cardEvent.hadith.length > 0 && (
            <div className="jv-hadith">
              <h3>☾ من الحديث والسنة</h3>
              {cardEvent.hadith.map((h, i) => (
                <blockquote key={i}><p>«{h.text}»</p><cite>{h.reference}</cite></blockquote>
              ))}
            </div>
          )}
          {cardEvent.poetry.length > 0 && (
            <div className="jv-poetry">
              <h3>✒ من الشعر</h3>
              {cardEvent.poetry.map((poem, i) => (
                <blockquote key={i}>
                  {poem.text.split("\n").map((line, j) => <p key={j} className="jv-verse-line">{line}</p>)}
                  <cite>{poem.reference}</cite>
                </blockquote>
              ))}
            </div>
          )}
          {cardEvent.sourceTexts.length > 0 && (
            <div className="jv-source-read">
              <h3>اقرأ من المصدر</h3><p className="jv-source-hint">ابن هشام هو المصدر الأساسي الموسّع المفصّل، والرحيق المختوم مختصر، وابن كثير تكميلي.</p>
              {cardEvent.sourceTexts.length > 1 && (
                <div className="jv-source-tabs" role="tablist" aria-label="اختر المصدر">
                  {cardEvent.sourceTexts.map((t, i) => (
                    <button key={t.sourceId + i} type="button" role="tab" aria-selected={sourceTab === i}
                      className={sourceTab === i ? "is-active" : ""} onClick={() => setSourceTab(i)}>
                      {t.sourceTitle} {t.sourceId === "source-ibn-hisham" ? "· موسّع مفصّل" : t.sourceId === "source-raheeq" ? "· مختصر" : "· تكميلي"}
                    </button>
                  ))}
                </div>
              )}
              {cardEvent.sourceTexts[Math.min(sourceTab, cardEvent.sourceTexts.length - 1)] && (
                <article>
                  <p className="jv-source-locator">
                    {cardEvent.sourceTexts[Math.min(sourceTab, cardEvent.sourceTexts.length - 1)].sourceTitle}
                    {" — "}{cardEvent.sourceTexts[Math.min(sourceTab, cardEvent.sourceTexts.length - 1)].locator}
                  </p>
                  <p className="jv-sheet-notes">{cardEvent.sourceTexts[Math.min(sourceTab, cardEvent.sourceTexts.length - 1)].text}</p>
                </article>
              )}
            </div>
          )}
          {!cardEvent.verses.length && !cardEvent.hadith.length && !cardEvent.poetry.length && !cardEvent.sourceTexts.length && (
            <p className="jv-sheet-notes">المصدر: <strong>{cardEvent.sourceLabel || "قيد التوثيق"}</strong></p>
          )}
        </section>
      )}

      {placeSheet && (
        <section className="jv-sheet" aria-label={`أحداث ${placeSheet.name}`}>
          <button type="button" className="jv-sheet-close" onClick={() => setPlaceSheetId(null)} aria-label="إغلاق">✕</button>
          <h2>{placeSheet.name}</h2>
          {placeSheet.alternativeNames.length > 0 && (
            <p className="jv-sheet-notes">يُعرف أيضًا بـ: {placeSheet.alternativeNames.join("، ")}</p>
          )}
          {placeSheet.notes && <p className="jv-sheet-notes">{placeSheet.notes}</p>}
          <ol className="jv-place-events">
            {eventsAtPlace(data, placeSheet.id).map((event) => (
              <li key={event.id}>
                <button
                  type="button"
                  onClick={() => {
                    const index = timeline.findIndex((entry) => entry.event.id === event.id);
                    if (index >= 0) goTo(index);
                    else setCardEventId(event.id);
                    setPlaceSheetId(null);
                  }}
                >
                  <span className="jv-place-event-date">{event.dateLabel}</span>
                  <span>{event.title}</span>
                </button>
              </li>
            ))}
          </ol>
          {eventsAtPlace(data, placeSheet.id).length === 0 && <p>لا أحداث مسجلة هنا بعد.</p>}
        </section>
      )}

      {participantsOpen && cardEvent && (
        <section className="jv-sheet jv-participants" aria-label="كل المشاركين في الحدث">
          <button type="button" className="jv-sheet-close" onClick={() => setParticipantsOpen(false)} aria-label="إغلاق">✕</button>
          <h3 className="jv-tree-title">شارك في الحدث</h3>
          <p className="jv-tree-hint">{cardEvent.title} — دوس على أي اسم لعرض بطاقته وشجرته.</p>
          <div className="jv-participants-list">
            {cardEvent.participantIds.map((id) => {
              const character = characterById.get(id);
              if (!character) return null;
              return (
                <button key={id} type="button" className="jv-plate-btn"
                  onClick={() => { setParticipantsOpen(false); setProfileId(id); }}
                  aria-label={`ملف ${character.name}`}>
                  <NamePlate character={character} />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {profile && (
        <section className="jv-sheet jv-profile" aria-label={`ملف ${profile.character.name}`}>
          <button type="button" className="jv-sheet-close" onClick={() => setProfileId(null)} aria-label="إغلاق">✕</button>
          <h2 className="jv-profile-head"><NamePlate character={profile.character} /></h2>
          {profile.character.bio && <p className="jv-sheet-notes">{profile.character.bio}</p>}
          {profile.nasab && <p className="jv-nasab">النسب: {profile.nasab}</p>}
          <h3 className="jv-tree-title">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 22v-7M12 15c-3 0-6-2-6-6M12 15c3 0 6-2 6-6M12 9V3" /><circle cx="6" cy="7" r="2" /><circle cx="18" cy="7" r="2" /><circle cx="12" cy="3" r="1.6" /></svg>
            شجرة العائلة
          </h3>
          <p className="jv-tree-hint">دوس على أي اسم في الشجرة لعرض بطاقته وشجرته.</p>
          {(profile.grandparents.length || profile.parents.length || profile.spouses.length || profile.children.length || profile.siblings.length) ? (
            <FamilyTreeDiagram tree={profile} onSelect={setProfileId} />
          ) : (
            <p>لا علاقات عائلية مسجلة بعد لهذه الشخصية.</p>
          )}
        </section>
      )}
    </div>
  );
}

