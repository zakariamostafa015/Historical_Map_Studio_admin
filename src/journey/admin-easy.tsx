"use client";

// Simplified admin: every visitor element is authorable here with choices,
// not raw JSON/IDs. The map is a REAL modern reference (admin-only) for
// searching/tapping places; visitors never see it. In production the output
// is a proposal JSON download (mutations stay 403 there; dev:edit is the
// local write path). The old advanced admin remains reachable below.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  categoryMeta, CATEGORY_META, characterColor, dateKeyAndLabel,
  type Coord, type JourneyBorder, type JourneyData,
} from "./model";
import { adminStyle } from "./map-style";
import { JourneyVisitor } from "./visitor";
import "./admin-easy.css";

type MapLibreModule = typeof import("maplibre-gl", { with: { "resolution-mode": "import" } });
type MapInstance = InstanceType<MapLibreModule["Map"]>;

type Tab = "place" | "event" | "character" | "relation" | "border" | "proposals";

interface Proposal {
  kind: Tab;
  summary: string;
  payload: Record<string, unknown>;
}

const PLACE_KINDS: Record<string, string> = {
  city: "مدينة", settlement: "بلدة", battlefield: "ميدان معركة", mountain: "جبل",
  cave: "غار", landmark: "معلم", region: "إقليم",
};
const COLOR_SWATCHES = ["#0e7a5f", "#e85d4a", "#147d9e", "#7a4fa3", "#c2457a", "#2e7d32", "#b3541e", "#38618c"];

let proposalCounter = 0;
const newId = (prefix: string) => `${prefix}-proposal-${Date.now()}-${proposalCounter++}`;

export function AdminEasy({ data, advanced }: { data: JourneyData; advanced: ReactNode }) {
  const [tab, setTab] = useState<Tab>("place");
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [notice, setNotice] = useState("");

  // Place form
  const [placeName, setPlaceName] = useState("");
  const [placeKind, setPlaceKind] = useState("city");
  const [placeCoord, setPlaceCoord] = useState<Coord | null>(null);
  const [placeNotes, setPlaceNotes] = useState("");
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState<{ name: string; coord: Coord }[]>([]);
  const [searchState, setSearchState] = useState("");

  // Event form
  const [eventTitle, setEventTitle] = useState("");
  const [eventStory, setEventStory] = useState("");
  const [eventCategory, setEventCategory] = useState("other");
  const [eventCalendar, setEventCalendar] = useState<"hijri" | "gregorian">("hijri");
  const [eventYear, setEventYear] = useState("1");
  const [eventMonth, setEventMonth] = useState("");
  const [eventApprox, setEventApprox] = useState(false);
  const [eventPlaceId, setEventPlaceId] = useState("");
  const [eventParticipants, setEventParticipants] = useState<string[]>([]);
  const [eventSource, setEventSource] = useState("");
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
      coord: (p.coord as Coord | null) ?? null, notes: String(p.notes ?? ""), eventCount: 0, status: "draft", citationIds: [], alternativeNames: [], icon: "none",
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
        status: "draft", citationIds: [],
      });
    }
    return [...merged.values()];
  },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, proposals],
  );

  const paintDraft = useCallback(() => {
    const map = mapRef.current;
    const source = map?.getSource("draft") as { setData: (d: unknown) => void } | undefined;
    if (!source) return;
    const features: unknown[] = borderPoints.map((coord) => ({
      type: "Feature", properties: {}, geometry: { type: "Point", coordinates: coord },
    }));
    if (borderPoints.length >= 3) {
      features.push({
        type: "Feature", properties: {},
        geometry: { type: "Polygon", coordinates: [[...borderPoints, borderPoints[0]]] },
      });
    } else if (borderPoints.length === 2) {
      features.push({
        type: "Feature", properties: {},
        geometry: { type: "LineString", coordinates: borderPoints },
      });
    }
    if (placeCoord) {
      features.push({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: placeCoord } });
    }
    source.setData({ type: "FeatureCollection", features });
  }, [borderPoints, placeCoord]);

  useEffect(() => { paintDraft(); }, [paintDraft]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibre = await import("maplibre-gl");
      if (cancelled || !containerRef.current) return;
      maplibre.setWorkerUrl(`/maps/vendor/maplibre-gl-worker.mjs?v=${maplibre.getVersion()}`);
      const map = new maplibre.Map({
        container: containerRef.current,
        style: adminStyle() as never,
        center: [42.5, 24.5],
        zoom: 4.6,
        attributionControl: { compact: true },
      });
      mapRef.current = map;
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-left");
      map.on("load", () => paintDraft());
      map.on("click", (event) => {
        const coord: Coord = [Number(event.lngLat.lng.toFixed(5)), Number(event.lngLat.lat.toFixed(5))];
        if (tabRef.current === "border") setBorderPoints((points) => [...points, coord]);
        else setPlaceCoord(coord);
      });
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const addProposal = (proposal: Proposal, message: string) => {
    setProposals((current) => [...current, proposal]);
    setNotice(message);
  };

  const submitPlace = () => {
    if (!placeName.trim() || !placeCoord) { setNotice("اكتب اسم المكان وحدّد موضعه بالبحث أو النقر على الخريطة."); return; }
    addProposal({
      kind: "place",
      summary: `مكان: ${placeName} (${PLACE_KINDS[placeKind]})`,
      payload: { id: newId("place"), name: placeName.trim(), kind: placeKind, coord: placeCoord, notes: placeNotes.trim() },
    }, "أُضيف المكان إلى المقترحات. سيظهر في المعاينة فورًا.");
    setPlaceName(""); setPlaceNotes(""); setPlaceCoord(null);
  };

  const submitEvent = () => {
    const year = Number(eventYear);
    if (!eventTitle.trim() || !eventPlaceId || !Number.isFinite(year)) {
      setNotice("اكتب عنوان الحدث واختر مكانه وسنته."); return;
    }
    const month = eventMonth ? Number(eventMonth) : undefined;
    const date = {
      kind: "point", calendar: eventCalendar,
      certainty: eventApprox ? "approximate" : "stated",
      date: month ? { precision: "month", year, month } : { precision: "year", year },
    };
    const { sortKey, label } = dateKeyAndLabel(date);
    addProposal({
      kind: "event",
      summary: `حدث: ${eventTitle} — ${label}`,
      payload: {
        id: newId("event"), title: eventTitle.trim(), story: eventStory.trim(),
        category: eventCategory, date, sortKey, dateLabel: label,
        placeId: eventPlaceId, participantIds: eventParticipants,
        sourceLabel: eventSource.trim(),
        visual: eventVisual,
        imageUrl: eventVisual === "image" ? eventImageUrl.trim() : "",
        pattern: categoryMeta(eventCategory).pattern,
      },
    }, "أُضيف الحدث إلى المقترحات. محطات الشخصيات تُشتق منه تلقائيًا.");
    setEventTitle(""); setEventStory(""); setEventParticipants([]);
  };

  const loadCharacterForEdit = (id: string) => {
    setEditingCharId(id);
    const existing = allCharacters.find((c) => c.id === id);
    if (!existing) { setCharName(""); setCharPlateName(""); setCharPlateTitle(""); setCharBio(""); setCharImageUrl(""); setCharImageAttribution(""); return; }
    setCharName(existing.name); setCharPlateName(existing.plateName);
    setCharPlateTitle(existing.plateTitle); setCharColor(existing.color); setCharBio(existing.bio);
    setCharImageUrl(existing.image?.url ?? ""); setCharImageAttribution(existing.image?.attribution ?? "");
  };

  const submitCharacter = () => {
    if (!charName.trim()) { setNotice("اكتب اسم الشخصية."); return; }
    addProposal({
      kind: "character",
      summary: `${editingCharId ? "تعديل" : "شخصية"}: ${charName} (لوحة: ${charPlateName || charName}${charPlateTitle ? ` / ${charPlateTitle}` : ""})`,
      payload: {
        id: editingCharId || newId("character"), name: charName.trim(),
        plateName: charPlateName.trim() || charName.trim(), plateTitle: charPlateTitle.trim(),
        color: charColor, bio: charBio.trim(),
        imageUrl: charImageUrl.trim(), imageAttribution: charImageAttribution.trim(),
      },
    }, editingCharId ? "أُضيف تعديل الشخصية إلى المقترحات — شاهده في المعاينة كزائر." : "أُضيفت الشخصية إلى المقترحات.");
    setCharName(""); setCharPlateName(""); setCharPlateTitle(""); setCharBio(""); setCharImageUrl(""); setCharImageAttribution(""); setEditingCharId("");
  };

  const submitRelation = () => {
    if (!relFrom || !relTo || relFrom === relTo) { setNotice("اختر شخصيتين مختلفتين."); return; }
    const nameOf = (id: string) => allCharacters.find((c) => c.id === id)?.name ?? id;
    addProposal({
      kind: "relation",
      summary: `علاقة: ${nameOf(relFrom)} ← ${nameOf(relTo)} (${relKind === "parentage" ? (relParentRole === "mother" ? "أم" : "أب") : "زوج/زوجة"})`,
      payload: { fromId: relFrom, toId: relTo, kind: relKind, parentRole: relKind === "parentage" ? relParentRole : null },
    }, "أُضيفت العلاقة إلى المقترحات وستظهر في شجرة العائلة المتفرعة — شاهدها في المعاينة كزائر.");
  };

  const submitBorder = () => {
    if (!borderName.trim() || borderPoints.length < 3) {
      setNotice("اكتب اسم المنطقة وانقر ثلاث نقاط على الأقل على الخريطة لرسم حدودها."); return;
    }
    const fromKey = dateKeyAndLabel({ kind: "point", calendar: "hijri", certainty: "approximate", date: { precision: "year", year: Number(borderFromYear) || 1 } }).sortKey;
    const toKey = dateKeyAndLabel({ kind: "point", calendar: "hijri", certainty: "approximate", date: { precision: "year", year: Number(borderToYear) || 11 } }).sortKey;
    addProposal({
      kind: "border",
      summary: `حدود: ${borderName} (${borderFromYear}–${borderToYear} هـ)`,
      payload: {
        id: newId("border"), name: borderName.trim(), theme: borderTheme,
        fromKey, toKey, polygon: [...borderPoints, borderPoints[0]],
      },
    }, "أُضيفت الحدود إلى المقترحات وستتغير مع زمن الأحداث في المعاينة.");
    setBorderName(""); setBorderPoints([]);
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
    for (const proposal of proposals) {
      const p = proposal.payload;
      if (proposal.kind === "event") {
        events.push({
          id: String(p.id), title: String(p.title), story: String(p.story),
          category: String(p.category), dateLabel: String(p.dateLabel),
          sortKey: Number(p.sortKey), approximate: true,
          placeIds: [String(p.placeId)], placeId: String(p.placeId),
          participantIds: p.participantIds as string[],
          sourceLabel: String(p.sourceLabel ?? ""),
          image: p.imageUrl ? { url: String(p.imageUrl), attribution: "" } : null,
          status: "draft", citationIds: [], mediaIds: [], waypoints: [],
        });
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
    events.sort((a, b) => a.sortKey - b.sortKey);
    return {
      ...data,
      characters: allCharacters,
      places: allPlaces,
      events,
      relations,
      borders: borders.length ? borders : data.borders,
    };
  }, [data, proposals, allCharacters, allPlaces]);

  const tabs: { id: Tab; label: string }[] = [
    { id: "place", label: "مكان" },
    { id: "event", label: "حدث" },
    { id: "character", label: "شخصية" },
    { id: "relation", label: "نسب" },
    { id: "border", label: "حدود" },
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
      </header>

      <div ref={containerRef} className="ja-map" role="application" aria-label="خريطة مرجعية حديثة للإدارة" />
      <p className="ja-map-hint">
        {tab === "border"
          ? "انقر على الخريطة لإضافة نقاط حدود المنطقة، ثم أكمل البيانات بالأسفل."
          : "ابحث عن مكان باسمه الحديث أو انقر على الخريطة — تُملأ الإحداثيات تلقائيًا."}
      </p>

      <nav className="ja-tabs" aria-label="أقسام الإدارة">
        {tabs.map((entry) => (
          <button
            key={entry.id} type="button" aria-pressed={tab === entry.id}
            className={tab === entry.id ? "is-active" : ""}
            onClick={() => setTab(entry.id)}
          >
            {entry.label}
          </button>
        ))}
      </nav>

      {notice && <p className="ja-notice" role="status">{notice}</p>}

      <section className="ja-panel">
        {tab === "place" && (
          <form onSubmit={(e) => { e.preventDefault(); submitPlace(); }}>
            <h2>إضافة مكان</h2>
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
            <label>ملاحظة للزائر (اختياري)
              <textarea value={placeNotes} onChange={(e) => setPlaceNotes(e.target.value)} rows={2} />
            </label>
            <button type="submit" className="ja-btn ja-btn-primary">إضافة المكان</button>
          </form>
        )}

        {tab === "event" && (
          <form onSubmit={(e) => { e.preventDefault(); submitEvent(); }}>
            <h2>إضافة حدث</h2>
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
            <label>المصدر
              <input value={eventSource} onChange={(e) => setEventSource(e.target.value)} placeholder="مثال: السيرة النبوية لابن هشام" />
            </label>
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
            <button type="submit" className="ja-btn ja-btn-primary">إضافة الحدث</button>
          </form>
        )}

        {tab === "character" && (
          <form onSubmit={(e) => { e.preventDefault(); submitCharacter(); }}>
            <h2>{editingCharId ? "تعديل شخصية" : "إضافة شخصية"}</h2>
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
            <button type="submit" className="ja-btn ja-btn-primary">{editingCharId ? "حفظ التعديل كمقترح" : "إضافة الشخصية"}</button>
            <p className="ja-hint">الشخصيات الحالية: {allCharacters.map((c) => c.name).join("، ")}</p>
          </form>
        )}

        {tab === "relation" && (
          <form onSubmit={(e) => { e.preventDefault(); submitRelation(); }}>
            <h2>إضافة علاقة نسب</h2>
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
            <button type="submit" className="ja-btn ja-btn-primary">إضافة العلاقة</button>
          </form>
        )}

        {tab === "border" && (
          <form onSubmit={(e) => { e.preventDefault(); submitBorder(); }}>
            <h2>رسم حدود تاريخية تقريبية</h2>
            <p className="ja-hint">انقر على الخريطة لإضافة نقاط الحدود. النقاط حتى الآن: {borderPoints.length}</p>
            <div className="ja-row">
              <button type="button" className="ja-btn" onClick={() => setBorderPoints((points) => points.slice(0, -1))} disabled={!borderPoints.length}>
                تراجع عن آخر نقطة
              </button>
              <button type="button" className="ja-btn" onClick={() => setBorderPoints([])} disabled={!borderPoints.length}>
                مسح الكل
              </button>
            </div>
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
            <button type="submit" className="ja-btn ja-btn-primary">إضافة الحدود</button>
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
                  <span>{proposal.summary}</span>
                  <button
                    type="button" className="ja-btn"
                    onClick={() => setProposals((current) => current.filter((_, i) => i !== index))}
                  >
                    حذف
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" className="ja-btn ja-btn-primary" onClick={downloadProposals} disabled={!proposals.length}>
              تنزيل المقترحات JSON
            </button>
          </div>
        )}
      </section>

      <section className="ja-advanced">
        <button
          type="button" className="ja-btn" aria-expanded={advancedOpen}
          onClick={() => setAdvancedOpen((open) => !open)}
        >
          الأدوات المتقدمة {advancedOpen ? "▾" : "◂"}
        </button>
        {advancedOpen && <div className="ja-advanced-body">{advanced}</div>}
      </section>

      {previewOpen && (
        <div className="ja-preview">
          <button type="button" className="ja-preview-close" onClick={() => setPreviewOpen(false)}>
            إغلاق المعاينة ✕
          </button>
          <JourneyVisitor data={previewData} />
        </div>
      )}
    </div>
  );
}

// Re-exported for tests / future wiring of character colors in admin lists.
export { characterColor };
