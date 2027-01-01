"use client";

// Visitor surface: map first, one event card, up to four characters moving
// through a shared EVENT timeline. No calendar, no modern borders/names,
// no future paths. Local land base only — never blank.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  arcPoint, borderAt, buildTimeline, categoryMeta, characterPosition, DEFAULT_CHARACTER_IDS,
  eventsAtPlace, familyTree, footprintsAlong, JOURNEY_DURATION_MS, MAX_CHARACTERS,
  placeLabelAtZoom, placeVisibleAtZoom, visiblePath,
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

export function JourneyVisitor({ data }: { data: JourneyData }) {
  const characterById = useMemo(() => new Map(data.characters.map((c) => [c.id, c])), [data]);
  const placeById = useMemo(() => new Map(data.places.map((p) => [p.id, p])), [data]);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    const defaults = DEFAULT_CHARACTER_IDS.filter((id) => characterById.has(id));
    return defaults.length ? defaults : data.characters.slice(0, MAX_CHARACTERS).map((c) => c.id);
  });
  const timeline = useMemo(() => buildTimeline(data, selectedIds), [data, selectedIds]);
  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [placeSheetId, setPlaceSheetId] = useState<string | null>(null);
  const [cardEventId, setCardEventId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(4.35);
  const [mapReady, setMapReady] = useState(false);

  const step = timeline[Math.min(stepIndex, Math.max(0, timeline.length - 1))] ?? null;
  const cardEvent: JourneyEvent | null =
    data.events.find((e) => e.id === cardEventId) ?? step?.event ?? null;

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
        (g) => Math.hypot(g[0].point.x - item.point.x, g[0].point.y - item.point.y) < 70,
      );
      if (group) group.push(item);
      else groups.push([item]);
    }
    for (const group of groups) {
      group.forEach((item, index) => {
        item.entry.marker.setOffset([(index - (group.length - 1) / 2) * 22, -48 - index * 36]);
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
        for (const print of footprintsAlong(path.from, path.to, progress)) {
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
            ? arcPoint(path.from, path.to, progress)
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
        el.className = "jv-place";
        el.setAttribute("aria-label", `أحداث ${place.name}`);
        el.innerHTML = `<span class="jv-place-dot" aria-hidden="true">${PLACE_GLYPH[place.kind] ?? "●"}</span><span class="jv-place-label"></span>`;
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
        el.innerHTML = `<span class="jv-medallion-name"></span>`;
        el.querySelector(".jv-medallion-name")!.textContent = character.name;
        el.addEventListener("click", () => setProfileId(id));
        const marker = new maplibre.Marker({ element: el, offset: [0, -48] })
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

  useEffect(() => { paintPlaces(); }, [zoom, paintPlaces]);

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
    if (event.key === "Escape") { setProfileId(null); setPlaceSheetId(null); setPickerOpen(false); }
  };

  const meta = cardEvent ? categoryMeta(cardEvent.category) : null;
  const profile = profileId ? familyTree(data, profileId) : null;
  const placeSheet = placeSheetId ? placeById.get(placeSheetId) : null;

  return (
    <div className="jv-root" dir="rtl" onKeyDown={onKeyDown}>
      <div ref={containerRef} className="jv-map" role="application" aria-label="خريطة تاريخية تفاعلية" />

      <header className="jv-topbar">
        <h1 className="jv-title">رحلة عبر التاريخ</h1>
        <div className="jv-chips" role="group" aria-label="الشخصيات المختارة">
          {selectedIds.map((id) => {
            const character = characterById.get(id);
            if (!character) return null;
            return (
              <button
                key={id} type="button" className="jv-chip"
                style={{ "--char-color": character.color } as React.CSSProperties}
                onClick={() => setProfileId(id)}
              >
                <span className="jv-chip-dot" aria-hidden="true" />
                {character.name}
              </button>
            );
          })}
          <button type="button" className="jv-chip jv-chip-picker" onClick={() => setPickerOpen((o) => !o)} aria-expanded={pickerOpen}>
            اختيار الشخصيات
          </button>
        </div>
        {pickerOpen && (
          <div className="jv-picker" role="group" aria-label="اختر حتى أربع شخصيات">
            <p className="jv-picker-note">اختر حتى {MAX_CHARACTERS} شخصيات تتحرك معًا عبر الأحداث:</p>
            {data.characters.map((character) => {
              const active = selectedIds.includes(character.id);
              return (
                <button
                  key={character.id} type="button" aria-pressed={active}
                  className={`jv-picker-item${active ? " is-active" : ""}`}
                  style={{ "--char-color": character.color } as React.CSSProperties}
                  onClick={() => toggleCharacter(character.id)}
                >
                  <span className="jv-chip-dot" aria-hidden="true" />
                  {character.name}
                  {active ? " ✓" : ""}
                </button>
              );
            })}
          </div>
        )}
      </header>

      {cardEvent && meta && (
        <section className="jv-card" aria-live="polite" aria-label="الحدث الحالي">
          <div className={`jv-card-strip jv-pattern-${meta.pattern}`} style={{ backgroundColor: meta.color }}>
            <span>{meta.label}</span>
            <span>{cardEvent.dateLabel}</span>
          </div>
          <div className="jv-card-body">
            {cardEvent.image && (
              <figure className="jv-card-image">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cardEvent.image.url} alt="" loading="lazy" />
                <figcaption title={cardEvent.image.attribution}>{cardEvent.image.attribution}</figcaption>
              </figure>
            )}
            <h2 className="jv-card-title">{cardEvent.title}</h2>
            <p className="jv-card-place">
              {cardEvent.placeId ? placeById.get(cardEvent.placeId)?.name : "مكان غير محدد"}
              {cardEvent.approximate ? " · التاريخ تقريبي" : ""}
            </p>
            <p className="jv-card-story">{cardEvent.story}</p>
            <div className="jv-card-people">
              {cardEvent.participantIds.map((id) => {
                const character = characterById.get(id);
                if (!character) return null;
                return (
                  <button
                    key={id} type="button" className="jv-chip"
                    style={{ "--char-color": character.color } as React.CSSProperties}
                    onClick={() => setProfileId(id)}
                  >
                    <span className="jv-chip-dot" aria-hidden="true" />
                    {character.name}
                  </button>
                );
              })}
            </div>
            {cardEvent.sourceLabel && <p className="jv-card-source">المصدر: {cardEvent.sourceLabel}</p>}
          </div>
          <nav className="jv-controls" aria-label="التنقل بين الأحداث">
            <button type="button" onClick={() => goTo(stepIndex - 1)} disabled={stepIndex <= 0} aria-label="الحدث السابق">السابق</button>
            <button
              type="button" className="jv-play"
              onClick={() => {
                if (!playing && stepIndex >= timeline.length - 1) goTo(0);
                setPlaying((p) => !p);
              }}
              aria-label={playing ? "إيقاف التشغيل التلقائي" : "تشغيل الرحلة تلقائيًا"}
            >
              {playing ? "إيقاف" : "تشغيل الرحلة"}
            </button>
            <button type="button" onClick={() => goTo(stepIndex + 1)} disabled={stepIndex >= timeline.length - 1} aria-label="الحدث التالي">التالي</button>
            <span className="jv-step-count">{timeline.length ? stepIndex + 1 : 0} / {timeline.length}</span>
          </nav>
          <div className="jv-dots" role="group" aria-label="أحداث الرحلة">
            {timeline.map((entry, index) => (
              <button
                key={entry.event.id} type="button"
                className={`jv-dot${index === stepIndex ? " is-current" : ""}`}
                aria-label={`${entry.event.title} — ${entry.event.dateLabel}`}
                aria-current={index === stepIndex}
                onClick={() => goTo(index)}
              />
            ))}
          </div>
        </section>
      )}

      {placeSheet && (
        <section className="jv-sheet" aria-label={`أحداث ${placeSheet.name}`}>
          <button type="button" className="jv-sheet-close" onClick={() => setPlaceSheetId(null)} aria-label="إغلاق">✕</button>
          <h2>{placeSheet.name}</h2>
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

      {profile && (
        <section className="jv-sheet" aria-label={`ملف ${profile.character.name}`}>
          <button type="button" className="jv-sheet-close" onClick={() => setProfileId(null)} aria-label="إغلاق">✕</button>
          <h2>
            <span className="jv-chip-dot" style={{ backgroundColor: profile.character.color }} aria-hidden="true" />
            {profile.character.name}
          </h2>
          {profile.character.bio && <p className="jv-sheet-notes">{profile.character.bio}</p>}
          <h3>شجرة العائلة</h3>
          <div className="jv-family">
            {profile.parents.length > 0 && (
              <div className="jv-family-row">
                <span className="jv-family-label">الوالدان</span>
                {profile.parents.map((person) => (
                  <button key={person.id} type="button" className="jv-chip" style={{ "--char-color": person.color } as React.CSSProperties} onClick={() => setProfileId(person.id)}>
                    <span className="jv-chip-dot" aria-hidden="true" />{person.name}
                  </button>
                ))}
              </div>
            )}
            {profile.spouses.length > 0 && (
              <div className="jv-family-row">
                <span className="jv-family-label">الزوج / الزوجة</span>
                {profile.spouses.map((person) => (
                  <button key={person.id} type="button" className="jv-chip" style={{ "--char-color": person.color } as React.CSSProperties} onClick={() => setProfileId(person.id)}>
                    <span className="jv-chip-dot" aria-hidden="true" />{person.name}
                  </button>
                ))}
              </div>
            )}
            {profile.children.length > 0 && (
              <div className="jv-family-row">
                <span className="jv-family-label">الأبناء</span>
                {profile.children.map((person) => (
                  <button key={person.id} type="button" className="jv-chip" style={{ "--char-color": person.color } as React.CSSProperties} onClick={() => setProfileId(person.id)}>
                    <span className="jv-chip-dot" aria-hidden="true" />{person.name}
                  </button>
                ))}
              </div>
            )}
            {!profile.parents.length && !profile.spouses.length && !profile.children.length && (
              <p>لا علاقات عائلية مسجلة بعد لهذه الشخصية.</p>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
