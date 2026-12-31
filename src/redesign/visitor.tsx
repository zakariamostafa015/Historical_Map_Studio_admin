"use client";

// Redesign 2026 visitor: map + slim time bar + «اختر شخصية» only.
// No modern borders/names: basemap style strips boundary/label layers.
// Decisions: docs/redesign-2026/DECISIONS.md
import { useEffect, useMemo, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import { Pause, Play, Users, X } from "lucide-react";
import {
  TIME_END, TIME_START, characterColors, easternDigits, segmentState,
  territoriesAt, timeLabel, travellerPosition,
  type HistEvent, type Place, type VisitorData,
} from "./model";
import "./visitor.css";
import landTheatre from "./land-theatre.json";

// Never-blank base: local Natural Earth land (public domain, clipped to the
// theatre, bundled in the JS) + local terrain tiles always render. The
// OpenFreeMap vector detail (water/landcover only — no boundary, label, road
// or place layers, so no modern borders/names) is an enhancement on top; if
// its tiles fail on a device, the local atlas remains fully usable.
const visitorStyle = {
  version: 8 as const,
  sources: {
    land: { type: "geojson" as const, data: landTheatre as GeoJSON.FeatureCollection },
    terrain: { type: "raster" as const, tiles: ["/maps/tiles/natural-earth-ii/{z}/{x}/{y}.webp"], tileSize: 256, maxzoom: 6, attribution: "Made with Natural Earth" },
    ofm: { type: "vector" as const, url: "https://tiles.openfreemap.org/planet", attribution: "© OpenStreetMap contributors" },
  },
  layers: [
    { id: "sea", type: "background" as const, paint: { "background-color": "#1595a3" } },
    { id: "terrain", type: "raster" as const, source: "terrain", paint: { "raster-opacity": 0.35 } },
    { id: "land", type: "fill" as const, source: "land", paint: { "fill-color": "#ecd9ae", "fill-opacity": 0.65 } },
    { id: "ofm-water", type: "fill" as const, source: "ofm", "source-layer": "water", paint: { "fill-color": "#1595a3" } },
    { id: "ofm-wood", type: "fill" as const, source: "ofm", "source-layer": "landcover", filter: ["in", "class", "wood", "grass"], paint: { "fill-color": "#b7cf9e", "fill-opacity": 0.7 } },
    { id: "ofm-sand", type: "fill" as const, source: "ofm", "source-layer": "landcover", filter: ["==", "class", "sand"], paint: { "fill-color": "#f2e2b8", "fill-opacity": 0.8 } },
    { id: "coast", type: "line" as const, source: "land", paint: { "line-color": "#0e7c86", "line-width": 1.4, "line-opacity": 0.8 } },
  ],
};

const typeIcon: Record<string, string> = {
  city: "◉", settlement: "◎", battlefield: "⚔", mountain: "▲", cave: "◠", landmark: "◆", region: "◇",
};

export function Visitor({ data }: { data: VisitorData }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [now, setNow] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [place, setPlace] = useState<Place | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [showBorders, setShowBorders] = useState(true);
  const [stopCard, setStopCard] = useState<{ name: string; label: string; index: number; approximate: boolean } | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const reducedMotion = useMemo(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  const [preview] = useState<{ places: Place[]; borders: { name: string; color: string; polygon: [number, number][] }[] }>(() => {
    if (typeof window === "undefined") return { places: [], borders: [] };
    if (new URLSearchParams(window.location.search).get("preview") !== "1") return { places: [], borders: [] };
    try { return JSON.parse(localStorage.getItem("redesign-preview") ?? "{}"); } catch { return { places: [], borders: [] }; }
  });
  const allPlaces = useMemo(() => data.places.concat(preview.places ?? []), [data, preview]);
  const placesById = useMemo(() => new Map(allPlaces.map(p => [p.id, p])), [allPlaces]);
  const label = timeLabel(now);

  // Map init: luminous atlas, no modern borders/names.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    maplibregl.setWorkerUrl(`/maps/vendor/maplibre-gl-worker.mjs?v=${maplibregl.getVersion()}`);
    const map = new maplibregl.Map({
      container: containerRef.current, style: visitorStyle as maplibregl.StyleSpecification,
      center: [39.8, 23.6], zoom: 5.4, minZoom: 3.5, maxZoom: 10,
      maxBounds: [[28, 8], [58, 38]], attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
    // style.load fires from the inline local style without waiting on any
    // external tile service, so markers/borders/paths always appear.
    map.on("style.load", () => {
        map.addSource("territories", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({ id: "territories-fill", type: "fill", source: "territories",
          paint: { "fill-color": ["get", "color"], "fill-opacity": 0.16 } });
        map.addLayer({ id: "territories-line", type: "line", source: "territories",
          paint: { "line-color": ["get", "color"], "line-width": 1.6, "line-dasharray": [3, 2], "line-opacity": 0.85 } });
        map.addSource("paths", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({ id: "paths-glow", type: "line", source: "paths",
          filter: ["==", ["get", "state"], "current"],
          paint: { "line-color": ["get", "color"], "line-width": 9, "line-opacity": 0.3, "line-blur": 4 } });
        map.addLayer({ id: "paths-line", type: "line", source: "paths",
          paint: { "line-color": ["get", "color"],
            "line-width": ["match", ["get", "state"], "current", 3.4, 2.2],
            "line-opacity": ["match", ["get", "state"], "done", 0.35, "future", 0.45, 1],
            "line-dasharray": ["match", ["get", "state"], "future", ["literal", [1.5, 2]], ["literal", [1, 0]]] } });
      setMapReady(true);
    });
    // Tile errors are non-fatal: the local land/terrain base stays visible.
    map.on("error", () => {});
    mapRef.current = map;
    return () => { mapRef.current?.remove(); mapRef.current = null; };
  }, []);

  // Historical place markers (DOM labels: correct Arabic shaping).
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    markersRef.current.forEach(m => m.remove());
    markersRef.current = allPlaces.map(p => {
      const el = document.createElement("button");
      el.className = "rd-place";
      el.type = "button";
      el.setAttribute("aria-label", p.name);
      el.innerHTML = `<span class="rd-place-dot">${typeIcon[p.type] ?? "●"}</span><span class="rd-place-name">${p.name}</span>`;
      el.addEventListener("click", () => { setPlace(p); setStopCard(null); });
      return new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([p.lng, p.lat]).addTo(map);
    });
  }, [allPlaces, mapReady]);

  // Territories + paths follow time/selection.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const territorySource = map.getSource("territories") as maplibregl.GeoJSONSource | undefined;
    territorySource?.setData({
      type: "FeatureCollection",
      features: [...(showBorders ? territoriesAt(now) : []),
        ...(preview.borders ?? []).map(b => ({ id: "preview", name: b.name, color: b.color, from: 0, to: TIME_END, polygon: b.polygon }))].map(t => ({
        type: "Feature" as const, properties: { color: t.color, name: t.name },
        geometry: { type: "Polygon" as const, coordinates: [[...t.polygon, t.polygon[0]]] },
      })),
    });
    const features: GeoJSON.Feature[] = [];
    selected.forEach((personId, i) => {
      const stops = (data.stops[personId] ?? []).filter(s => placesById.has(s.placeId));
      for (let s = 0; s < stops.length - 1; s++) {
        const a = placesById.get(stops[s].placeId)!, b = placesById.get(stops[s + 1].placeId)!;
        features.push({ type: "Feature",
          properties: { color: characterColors[i % 4], state: segmentState(stops[s].index, stops[s + 1].index, now) },
          geometry: { type: "LineString", coordinates: [[a.lng, a.lat], [b.lng, b.lat]] } });
      }
    });
    (map.getSource("paths") as maplibregl.GeoJSONSource | undefined)
      ?.setData({ type: "FeatureCollection", features });
  }, [now, selected, showBorders, data, placesById, mapReady, preview]);

  // Travellers: name medallion + alternating footprints, slow readable pace.
  const travellerMarkers = useRef<Map<string, { marker: maplibregl.Marker; el: HTMLDivElement }>>(new Map());
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const seen = new Set<string>();
    selected.forEach((personId, i) => {
      const character = data.characters.find(c => c.id === personId);
      const pos = travellerPosition(data.stops[personId] ?? [], placesById, now);
      if (!character || !pos) return;
      seen.add(personId);
      let entry = travellerMarkers.current.get(personId);
      if (!entry) {
        const el = document.createElement("div");
        el.className = "rd-traveller";
        el.style.setProperty("--c", characterColors[i % 4]);
        el.innerHTML = `<span class="rd-foot rd-foot-a"></span><span class="rd-foot rd-foot-b"></span><button type="button" class="rd-medallion"></button>`;
        el.querySelector("button")!.addEventListener("click", () => {
          const raw = el.dataset.stop;
          if (raw) setStopCard(JSON.parse(raw));
          setPlace(null);
        });
        entry = { marker: new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat([pos.lng, pos.lat]).addTo(map), el };
        travellerMarkers.current.set(personId, entry);
      }
      entry.el.querySelector(".rd-medallion")!.textContent = character.name;
      entry.el.dataset.stop = JSON.stringify({ name: character.name, label: pos.stop.label, index: pos.stop.index, approximate: pos.stop.approximate });
      entry.el.classList.toggle("is-moving", pos.moving && !reducedMotion);
      entry.marker.setLngLat([pos.lng, pos.lat]);
    });
    for (const [id, entry] of travellerMarkers.current) {
      if (!seen.has(id)) { entry.marker.remove(); travellerMarkers.current.delete(id); }
    }
  }, [now, selected, data, placesById, mapReady, reducedMotion]);

  // Slow playback: ~1 month per 900ms at 1x so walking is readable.
  useEffect(() => {
    if (!playing) return;
    const stepMs = reducedMotion ? 60 : 900 / speed;
    const timer = setInterval(() => {
      setNow(prev => {
        if (prev >= TIME_END) { setPlaying(false); return prev; }
        return prev + 1;
      });
    }, stepMs);
    return () => clearInterval(timer);
  }, [playing, speed, reducedMotion]);

  const placeEvents: HistEvent[] = place
    ? data.events.filter(e => e.placeIds.includes(place.id)).sort((a, b) => a.index - b.index)
    : [];

  const toggleCharacter = (id: string) =>
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : prev.length >= 4 ? prev : [...prev, id]);

  return (
    <section className="rd-visitor" aria-label="خريطة العهدين المكي والمدني">
      <div ref={containerRef} className="rd-map" role="application" aria-label="الخريطة التاريخية" />
      <div className="rd-topbar">
        <button type="button" className="rd-pill rd-pill-primary" onClick={() => setPickerOpen(v => !v)} aria-expanded={pickerOpen}>
          <Users aria-hidden size={16} /> اختر شخصية{selected.length ? ` (${easternDigits(selected.length)})` : ""}
        </button>
        <a className="rd-pill" href="/admin">مكتب المؤرّخ</a>
        <label className="rd-pill rd-borders-toggle" aria-label="إظهار الحدود التاريخية">
          <input type="checkbox" checked={showBorders} onChange={e => setShowBorders(e.target.checked)} />
          الحدود
        </label>
      </div>

      {pickerOpen && (
        <div className="rd-picker" role="dialog" aria-label="اختيار الشخصيات">
          <p>حتى أربع شخصيات، لكل واحدة لونها ومسارها.</p>
          <ul>
            {data.characters.map((c, i) => (
              <li key={c.id}>
                <button type="button" aria-pressed={selected.includes(c.id)}
                  className={selected.includes(c.id) ? "is-on" : ""}
                  style={{ "--c": characterColors[selected.indexOf(c.id) >= 0 ? selected.indexOf(c.id) % 4 : i % 4] } as React.CSSProperties}
                  onClick={() => toggleCharacter(c.id)}>
                  <span className="rd-swatch" />{c.name}
                  {c.nasab.length > 0 && <small>النسب: {c.nasab.join("، ")}</small>}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="rd-pill" onClick={() => setPickerOpen(false)}>تم</button>
        </div>
      )}

      {place && (
        <article className="rd-card" aria-label={`أحداث ${place.name}`}>
          <header>
            <h2>{place.name}</h2>
            <button type="button" aria-label="إغلاق" onClick={() => setPlace(null)}><X aria-hidden /></button>
          </header>
          {place.note && <p className="rd-note">{place.note}</p>}
          {placeEvents.length === 0 && <p>لا أحداث مسجلة هنا في العهدين المكي والمدني بعد.</p>}
          <ol className="rd-events">
            {placeEvents.map(event => (
              <li key={event.id}>
                <button type="button" onClick={() => setNow(event.index)}>
                  <strong>{event.title}</strong>
                  <span>{event.approximate ? "نحو " : ""}{timeLabel(event.index).title}</span>
                </button>
                <p>{event.summary}</p>
                {event.sources.length > 0 && <small>المصدر: {event.sources.join("، ")}</small>}
              </li>
            ))}
          </ol>
        </article>
      )}

      {stopCard && (
        <article className="rd-card" aria-label={`محطة ${stopCard.name}`}>
          <header>
            <h2>{stopCard.name}</h2>
            <button type="button" aria-label="إغلاق" onClick={() => setStopCard(null)}><X aria-hidden /></button>
          </header>
          <p><strong>{stopCard.label}</strong></p>
          <p>{stopCard.approximate ? "نحو " : ""}{timeLabel(stopCard.index).title}</p>
        </article>
      )}

      <footer className="rd-timebar">
        <button type="button" className="rd-play" aria-label={playing ? "إيقاف" : "تشغيل"}
          onClick={() => { if (now >= TIME_END) setNow(TIME_START); setPlaying(v => !v); }}>
          {playing ? <Pause aria-hidden /> : <Play aria-hidden />}
        </button>
        <div className="rd-time-main">
          <div className="rd-time-label"><strong>{label.title}</strong><span>{label.era}</span></div>
          <input type="range" min={TIME_START} max={TIME_END} value={now} dir="rtl"
            aria-label="شريط الزمن من البعثة إلى ربيع الأول ١١ هجرية"
            onChange={e => { setPlaying(false); setNow(Number(e.target.value)); }} />
          <div className="rd-time-ends"><span>البعثة</span><span>١١ هـ</span></div>
        </div>
        <label className="rd-speed">السرعة
          <select value={speed} onChange={e => setSpeed(Number(e.target.value))} aria-label="سرعة التشغيل">
            <option value={0.5}>٠٫٥×</option><option value={1}>١×</option>
            <option value={2}>٢×</option><option value={4}>٤×</option>
          </select>
        </label>
      </footer>
    </section>
  );
}
