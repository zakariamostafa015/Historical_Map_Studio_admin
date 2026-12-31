"use client";

// Redesign 2026 «مكتب المؤرّخ» easy inputs. Admin-only map WITH modern
// borders/names so coordinates can be picked; visitor never sees them.
// Output follows the existing production flow: a downloadable proposal JSON
// (no server writes in production), plus preview-as-visitor via localStorage.
import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import { Download, Eye, MapPin, Search, Undo2 } from "lucide-react";
import { palette, type VisitorData } from "./model";
import "./admin-easy.css";
import landTheatre from "./land-theatre.json";

type LngLat = { lng: number; lat: number };
const trio = ["الرحيق المختوم", "السيرة النبوية لابن هشام", "البداية والنهاية لابن كثير"];
const placeTypes = [["city", "مدينة"], ["settlement", "بلدة"], ["battlefield", "ميدان معركة"],
  ["mountain", "جبل"], ["cave", "غار"], ["landmark", "معلم"], ["region", "إقليم"]] as const;

export function AdminEasy({ data }: { data: VisitorData }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const [tab, setTab] = useState<"place" | "event" | "stop" | "border">("place");
  const [coords, setCoords] = useState<LngLat | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{ name: string; lng: number; lat: number }[]>([]);
  const [placeName, setPlaceName] = useState("");
  const [placeType, setPlaceType] = useState("city");
  const [eventTitle, setEventTitle] = useState("");
  const [eventPlace, setEventPlace] = useState(data.places[0]?.id ?? "");
  const [eventYear, setEventYear] = useState(2);
  const [eventMonth, setEventMonth] = useState(1);
  const [approx, setApprox] = useState(true);
  const [source, setSource] = useState(trio[0]);
  const [stopPerson, setStopPerson] = useState(data.characters[0]?.id ?? "");
  const [stopPlace, setStopPlace] = useState(data.places[0]?.id ?? "");
  const [stopLabel, setStopLabel] = useState("");
  const [borderName, setBorderName] = useState("الحجاز");
  const [borderColor, setBorderColor] = useState<string>(palette.emerald);
  const [borderPoints, setBorderPoints] = useState<LngLat[]>([]);
  const [message, setMessage] = useState("");
  const tabRef = useRef(tab);
  useEffect(() => { tabRef.current = tab; }, [tab]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    let cancelled = false;
    (async () => {
    let style: unknown = "https://tiles.openfreemap.org/styles/liberty";
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4000);
      const response = await fetch(style as string, { signal: controller.signal });
      clearTimeout(timer);
      if (!response.ok) throw new Error(`style ${response.status}`);
      const fetched = await response.json();
      // Local land base under the real-names style: never a blank admin map.
      fetched.sources = { ...fetched.sources, land: { type: "geojson", data: landTheatre } };
      fetched.layers = [
        { id: "land-base", type: "fill", source: "land", paint: { "fill-color": "#ecd9ae" } },
        { id: "coast-base", type: "line", source: "land", paint: { "line-color": "#0e7c86", "line-width": 1.2 } },
        ...fetched.layers,
      ];
      style = fetched;
    } catch {
      style = { version: 8, sources: {
          terrain: { type: "raster", tiles: ["/maps/tiles/natural-earth-ii/{z}/{x}/{y}.webp"], tileSize: 256, maxzoom: 6, attribution: "Made with Natural Earth" },
          land: { type: "geojson", data: landTheatre } },
        layers: [
          { id: "sea", type: "background", paint: { "background-color": "#1595a3" } },
          { id: "terrain", type: "raster", source: "terrain", paint: { "raster-opacity": 0.55 } },
          { id: "land-base", type: "fill", source: "land", paint: { "fill-color": "#ecd9ae", "fill-opacity": 0.45 } },
          { id: "coast-base", type: "line", source: "land", paint: { "line-color": "#0e7c86", "line-width": 1.2 } },
        ] };
    }
    if (cancelled || !containerRef.current) return;
    maplibregl.setWorkerUrl(`/maps/vendor/maplibre-gl-worker.mjs?v=${maplibregl.getVersion()}`);
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: style as maplibregl.StyleSpecification,
      center: [39.8, 23.6], zoom: 5.4, maxBounds: [[28, 8], [58, 38]],
      attributionControl: { compact: true },
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
    map.on("style.load", () => {
      map.addSource("border-draft", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({ id: "border-draft-fill", type: "fill", source: "border-draft",
        paint: { "fill-color": palette.emerald, "fill-opacity": 0.18 } });
      map.addLayer({ id: "border-draft-line", type: "line", source: "border-draft",
        paint: { "line-color": palette.emerald, "line-width": 2, "line-dasharray": [3, 2] } });
    });
    map.on("click", e => {
      const point = { lng: e.lngLat.lng, lat: e.lngLat.lat };
      if (tabRef.current === "border") {
        setBorderPoints(prev => [...prev, point]);
      } else {
        setCoords(point);
        markerRef.current?.remove();
        markerRef.current = new maplibregl.Marker({ color: palette.coral }).setLngLat(e.lngLat).addTo(map);
      }
    });
    mapRef.current = map;
    })();
    return () => { cancelled = true; mapRef.current?.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const sourceObj = map?.getSource("border-draft") as maplibregl.GeoJSONSource | undefined;
    if (!sourceObj) return;
    const ring = borderPoints.map(p => [p.lng, p.lat] as [number, number]);
    sourceObj.setData({ type: "FeatureCollection", features: ring.length >= 3 ? [{
      type: "Feature", properties: {},
      geometry: { type: "Polygon", coordinates: [[...ring, ring[0]]] },
    }] : [] });
  }, [borderPoints]);

  async function search() {
    if (!query.trim()) return;
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=ar&q=${encodeURIComponent(query)}`);
      const rows = await response.json() as { display_name: string; lon: string; lat: string }[];
      setResults(rows.map(r => ({ name: r.display_name, lng: Number(r.lon), lat: Number(r.lat) })));
      if (!rows.length) setMessage("لا نتائج؛ جرّب اسمًا آخر أو اضغط على الخريطة مباشرة.");
    } catch {
      setMessage("تعذّر البحث؛ اضغط على الخريطة مباشرة لتثبيت الإحداثيات.");
    }
  }

  function pick(point: LngLat, name?: string) {
    setCoords(point);
    if (name && !placeName) setPlaceName(name.split(",")[0]);
    mapRef.current?.flyTo({ center: [point.lng, point.lat], zoom: 8 });
    markerRef.current?.remove();
    if (mapRef.current) {
      markerRef.current = new maplibregl.Marker({ color: palette.coral })
        .setLngLat([point.lng, point.lat]).addTo(mapRef.current);
    }
  }

  function proposal() {
    const body = {
      kind: "redesign-2026-easy-admin-proposal",
      place: tab === "place" ? { name: placeName, type: placeType, coordinates: coords } : undefined,
      event: tab === "event" ? { title: eventTitle, placeId: eventPlace, hijriYear: eventYear, hijriMonth: eventMonth, approximate: approx, source } : undefined,
      stop: tab === "stop" ? { personId: stopPerson, placeId: stopPlace, label: stopLabel, hijriYear: eventYear, hijriMonth: eventMonth, approximate: approx } : undefined,
      border: tab === "border" ? { name: borderName, color: borderColor, polygon: borderPoints.map(p => [p.lng, p.lat]) } : undefined,
    };
    const blob = new Blob([JSON.stringify(body, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "studio-easy-proposal.json"; a.click();
    URL.revokeObjectURL(url);
    setMessage("نُزّل ملف المقترح؛ راجعه ثم ادمجه في مجموعة البيانات من الاستوديو الكامل أسفل الصفحة.");
  }

  function preview() {
    const additions = {
      places: tab === "place" && coords && placeName
        ? [{ id: "preview-place", name: placeName, type: placeType, lng: coords.lng, lat: coords.lat }] : [],
      borders: tab === "border" && borderPoints.length >= 3
        ? [{ id: "preview-border", name: borderName, color: borderColor, polygon: borderPoints.map(p => [p.lng, p.lat]) }] : [],
    };
    localStorage.setItem("redesign-preview", JSON.stringify(additions));
    window.open("/?preview=1", "_blank");
  }

  return (
    <section className="rd-admin" aria-label="مكتب المؤرّخ — إدخال سهل">
      <header>
        <h2>مكتب المؤرّخ</h2>
        <p>ابحث باسم مدينة حقيقية أو اضغط على الخريطة، والإحداثيات تتملى لوحدها. الحدود والأسماء الحديثة هنا للأدمن فقط، ولا تظهر للزائر أبدًا.</p>
      </header>
      <div className="rd-admin-grid">
        <div className="rd-admin-mapwrap">
          <div ref={containerRef} className="rd-admin-map" role="application" aria-label="خريطة الأدمن بالحدود والأسماء الحديثة" />
          <p className="rd-coords" aria-live="polite">
            <MapPin aria-hidden size={16} />
            {coords ? `الإحداثيات: ${coords.lat.toFixed(5)}، ${coords.lng.toFixed(5)}` : "اضغط على الخريطة لتثبيت الإحداثيات"}
          </p>
        </div>
        <div className="rd-admin-panel">
          <div className="rd-tabs" role="tablist" aria-label="نوع الإضافة">
            {([["place", "مكان"], ["event", "حدث"], ["stop", "محطة شخصية"], ["border", "حدود"]] as const).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id}
                className={tab === id ? "is-on" : ""} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>

          {tab === "place" && (
            <div className="rd-form">
              <label>ابحث عن مدينة حقيقية
                <span className="rd-searchrow">
                  <input value={query} onChange={e => setQuery(e.target.value)} placeholder="مثال: الطائف"
                    onKeyDown={e => { if (e.key === "Enter") void search(); }} />
                  <button type="button" onClick={() => void search()}><Search aria-hidden size={18} /> بحث</button>
                </span>
              </label>
              {results.length > 0 && (
                <ul className="rd-results">
                  {results.map((r, i) => (
                    <li key={i}><button type="button" onClick={() => pick(r, r.name)}>{r.name}</button></li>
                  ))}
                </ul>
              )}
              <label>اسم المكان التاريخي<input value={placeName} onChange={e => setPlaceName(e.target.value)} placeholder="مثال: الطائف" /></label>
              <label>النوع
                <select value={placeType} onChange={e => setPlaceType(e.target.value)}>
                  {placeTypes.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </label>
            </div>
          )}

          {tab === "event" && (
            <div className="rd-form">
              <label>عنوان الحدث<input value={eventTitle} onChange={e => setEventTitle(e.target.value)} placeholder="مثال: غزوة بدر" /></label>
              <label>المكان
                <select value={eventPlace} onChange={e => setEventPlace(e.target.value)}>
                  {data.places.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <DateFields year={eventYear} month={eventMonth} approx={approx}
                onYear={setEventYear} onMonth={setEventMonth} onApprox={setApprox} />
              <label>المرجع
                <select value={source} onChange={e => setSource(e.target.value)}>
                  {trio.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
            </div>
          )}

          {tab === "stop" && (
            <div className="rd-form">
              <label>الشخصية
                <select value={stopPerson} onChange={e => setStopPerson(e.target.value)}>
                  {data.characters.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label>المكان
                <select value={stopPlace} onChange={e => setStopPlace(e.target.value)}>
                  {data.places.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              <label>ما حدث هنا<input value={stopLabel} onChange={e => setStopLabel(e.target.value)} placeholder="مثال: الوصول إلى قباء" /></label>
              <DateFields year={eventYear} month={eventMonth} approx={approx}
                onYear={setEventYear} onMonth={setEventMonth} onApprox={setApprox} />
              <p className="rd-hint">المسار يُرسم تلقائيًا بين محطات الشخصية مرتبة بالتاريخ.</p>
            </div>
          )}

          {tab === "border" && (
            <div className="rd-form">
              <p className="rd-hint">اضغط نقاطًا حول المدينة أو الإقليم على الخريطة حتى تُغلق الحدود. الحدود تقريبية وتظهر للزائر باسمها وتتغير مع الزمن حسب فترتها.</p>
              <label>اسم الحد<input value={borderName} onChange={e => setBorderName(e.target.value)} placeholder="مثال: الحجاز" /></label>
              <label>اللون
                <select value={borderColor} onChange={e => setBorderColor(e.target.value)}>
                  <option value={palette.emerald}>زمردي</option>
                  <option value={palette.turquoise}>فيروزي</option>
                  <option value={palette.coral}>مرجاني</option>
                  <option value={palette.tealNavy}>كحلي مخضر</option>
                </select>
              </label>
              <p aria-live="polite">النقاط: {borderPoints.length}</p>
              <button type="button" className="rd-secondary" disabled={!borderPoints.length}
                onClick={() => setBorderPoints(prev => prev.slice(0, -1))}>
                <Undo2 aria-hidden size={18} /> تراجع عن نقطة
              </button>
            </div>
          )}

          <div className="rd-actions">
            <button type="button" className="rd-primary" onClick={proposal}>
              <Download aria-hidden size={18} /> تنزيل مقترح الإضافة
            </button>
            <button type="button" className="rd-secondary" onClick={preview}>
              <Eye aria-hidden size={18} /> معاينة كزائر
            </button>
          </div>
          {message && <p className="rd-message" aria-live="polite">{message}</p>}
        </div>
      </div>
    </section>
  );
}

function DateFields({ year, month, approx, onYear, onMonth, onApprox }: {
  year: number; month: number; approx: boolean;
  onYear: (v: number) => void; onMonth: (v: number) => void; onApprox: (v: boolean) => void;
}) {
  const months = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة",
    "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"];
  return (
    <fieldset className="rd-datefields">
      <legend>التاريخ الهجري</legend>
      <label>السنة<input type="number" min={1} max={11} value={year} onChange={e => onYear(Number(e.target.value))} /></label>
      <label>الشهر
        <select value={month} onChange={e => onMonth(Number(e.target.value))}>
          {months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
      </label>
      <label className="rd-approx">
        <input type="checkbox" checked={approx} onChange={e => onApprox(e.target.checked)} />
        تقريبي («نحو»)
      </label>
    </fieldset>
  );
}
