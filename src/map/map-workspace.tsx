"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { LabelAppearance, RasterAppearance } from "../domain/appearance";
import { basemaps, formatCoordinates, terrainDetailZoom, type BasemapLabels, type BasemapMode, type Coordinates } from "./map-config";
import { LabelPreview } from "./label-preview";
import { referencePoints, searchReferencePoints } from "./reference-points";
import type { RasterStatus } from "./raster-requests";
import { createStudioMap } from "./studio-map";

const statusText: Record<RasterStatus, string> = {
  loading: "جارٍ تحميل الخريطة…",
  ready: "",
  partial: "تعذّر تحميل جزء من الخلفية.",
  unavailable: "تعذّر تحميل خلفية الخريطة.",
  outside: "هذا العرض خارج نطاق تغطية الخلفية.",
};

export type MapSelection = { coordinates: Coordinates; name?: string };

export function MapWorkspace({ labels, appearances, labelPreview, styleMode, onModeChange, selectionControl }: {
  labels?: BasemapLabels;
  appearances?: Partial<Record<BasemapMode, RasterAppearance | undefined>>;
  labelPreview?: LabelAppearance;
  styleMode?: BasemapMode;
  onModeChange?: (mode: BasemapMode) => void;
  selectionControl?: { value: MapSelection | null; onChange: (value: MapSelection) => void };
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<Awaited<ReturnType<typeof createStudioMap>> | null>(null);
  const [loadedMap, setLoadedMap] = useState<Awaited<ReturnType<typeof createStudioMap>>>();
  const copyRequest = useRef(0);
  const [localMode, setLocalMode] = useState<BasemapMode>("historical");
  const mode = styleMode ?? localMode;
  const setMode = onModeChange ?? setLocalMode;
  const appearance = appearances?.[mode];
  const [mapState, setMapState] = useState<"loading" | "ready" | "failed">("loading");
  const [rasterStatus, setRasterStatus] = useState<RasterStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [view, setView] = useState<{ center: Coordinates; zoom: number; bearing: number }>();
  const [cursor, setCursor] = useState<Coordinates | null>(null);
  const [localSelection, setLocalSelection] = useState<MapSelection | null>(null);
  const selection = selectionControl ? selectionControl.value : localSelection;
  const setSelection = selectionControl?.onChange ?? setLocalSelection;
  const [copyStatus, setCopyStatus] = useState("");
  const [query, setQuery] = useState("");
  const results = query.trim() ? searchReferencePoints(query) : [];
  const helpId = useId();
  const searchId = useId();

  const copy = useCallback(async (coordinates: Coordinates) => {
    const request = ++copyRequest.current;
    try {
      await navigator.clipboard.writeText(formatCoordinates(coordinates));
      if (request === copyRequest.current) setCopyStatus("نُسخت الإحداثيات.");
    } catch {
      if (request === copyRequest.current) setCopyStatus("تعذّر النسخ. يمكنك تحديد الإحداثيات ونسخها يدويًا.");
    }
  }, []);

  const selectAndCopy = useCallback((coordinates: Coordinates) => {
    setSelection({ coordinates });
    setCopyStatus("");
    void copy(coordinates);
  }, [copy, setSelection]);

  useEffect(() => {
    if (!container.current) return;
    const initialization = new AbortController();
    let cursorFrame = 0;
    let nextCursor: Coordinates | null = null;

    container.current.replaceChildren();
    void createStudioMap(container.current, {
      helpId,
      onReady: () => setMapState("ready"),
      onView: setView,
      onRasterStatus: setRasterStatus,
      onSelect: selectAndCopy,
      onCursor: coordinates => {
        nextCursor = coordinates;
        if (!cursorFrame) cursorFrame = requestAnimationFrame(() => {
          cursorFrame = 0;
          setCursor(nextCursor);
        });
      },
    }, initialization.signal).then(instance => {
      if (initialization.signal.aborted) instance.remove();
      else {
        map.current = instance;
        setLoadedMap(instance);
      }
    }, () => {
      if (!initialization.signal.aborted) setMapState("failed");
    });

    return () => {
      initialization.abort();
      cancelAnimationFrame(cursorFrame);
      map.current?.remove();
      map.current = null;
    };
  }, [attempt, helpId, selectAndCopy]);

  useEffect(() => {
    if (mapState === "ready") map.current?.setBasemap(mode);
  }, [mapState, mode]);

  useEffect(() => {
    if (mapState === "ready") map.current?.setAppearance(appearance);
  }, [mapState, appearance]);

  useEffect(() => {
    if (mapState !== "ready") return;
    if (selection) map.current?.select(selection.coordinates);
    else map.current?.clearSelection();
  }, [mapState, selection]);

  const ready = mapState === "ready";
  const failed = mapState === "failed";
  const rasterFailed = rasterStatus === "partial" || rasterStatus === "unavailable";
  const source = basemaps[mode];
  const coordinates = cursor ?? view?.center;
  const enlarged = mode === "historical" && view && view.zoom > terrainDetailZoom;

  return (
    <>
      <div className="map-toolbar">
        <div className="map-modes" role="group" aria-label="طبقة الأساس">
          {(["historical", "reference"] as const).map(item => (
            <button key={item} type="button" aria-pressed={mode === item} title={labels?.[item]?.en}
              onClick={() => setMode(item)}>
              {labels?.[item]?.ar.trim() || basemaps[item].label}
            </button>
          ))}
        </div>
        <button className="map-action map-reset" type="button" disabled={!ready} onClick={() => map.current?.reset()}
          aria-label="إعادة العرض الإقليمي" title="إعادة العرض الإقليمي">
          <RotateCcw className="map-reset-icon" aria-hidden="true" />
          <span className="map-reset-label">إعادة العرض الإقليمي</span>
        </button>
      </div>

      {labelPreview && (
        <div className="map-preview-controls" role="group" aria-label="مستويات تكبير معاينة التسميات">
          <span>عينات تسميات تقريبية</span>
          {[4, 6, 9].map(zoom => (
            <button key={zoom} className="map-action" type="button" disabled={!ready}
              aria-label={`معاينة التسميات عند التكبير ${zoom}`}
              onClick={() => map.current?.showPreviewZoom(referencePoints[0].coordinates, zoom)}>{zoom}</button>
          ))}
        </div>
      )}
      <div className="map-viewport" data-raster-status={ready ? rasterStatus : mapState}
        data-zoom={view?.zoom} data-bearing={view?.bearing} data-center={view && formatCoordinates(view.center)}>
        <div className="map-canvas" ref={container} />
        {ready && loadedMap && labelPreview &&
          <LabelPreview style={labelPreview} map={loadedMap} layoutKey={selection} />}
        {mode === "reference" && ready && (
          <div className="reference-search" role="search" aria-label="البحث المحلي عن نقاط مرجعية">
            <label htmlFor={searchId}>بحث محلي عن نقاط مرجعية</label>
            <input id={searchId} type="search" dir="auto" autoComplete="off"
              value={query} onChange={event => setQuery(event.target.value)} />
            {query.trim() && (
              results.length ? (
                <ul className="reference-results" aria-label="نتائج البحث">
                  {results.map(({ name, coordinates }) => (
                    <li key={name}>
                      <button type="button" className="map-action" onClick={() => {
                        ++copyRequest.current;
                        setCopyStatus("");
                        setSelection({ name, coordinates });
                        map.current?.select(coordinates, true);
                      }}>{name}</button>
                    </li>
                  ))}
                </ul>
              ) : <p role="status">لا توجد نقطة مرجعية مطابقة.</p>
            )}
          </div>
        )}
        {failed && (
          <div className="map-startup">
            <p role="alert">تعذّر تشغيل الخريطة التفاعلية. يلزم متصفح يدعم WebGL.</p>
            <button type="button" className="map-action" onClick={() => {
              setMapState("loading");
              setAttempt(value => value + 1);
            }}>إعادة تشغيل الخريطة</button>
          </div>
        )}
        {ready && (
          <a className="map-credit" dir="ltr" lang="en" href={source.creditUrl}>{source.credit}</a>
        )}
      </div>

      <div className="map-feedback">
        <p id={helpId}>انقر على الخريطة لنسخ الإحداثيات، أو استخدم مفاتيح الأسهم وحدّد مركز العرض.</p>
        {!failed && <p role="status">{ready ? statusText[rasterStatus] : statusText.loading}</p>}
        {ready && rasterFailed && (
          <button type="button" className="map-action" onClick={() => map.current?.setBasemap(mode)}>
            إعادة تحميل الخلفية
          </button>
        )}
        {enlarged && <p>تضاريس مكبّرة فوق دقتها الأصلية. اعرض المنطقة كاملة لرؤية التضاريس بوضوح.</p>}
      </div>

      <div className="coordinates-bar">
        <div>
          <p>{cursor ? "المؤشر" : "مركز العرض"} <bdi dir="ltr">WGS 84</bdi></p>
          <code dir="ltr">{coordinates ? formatCoordinates(coordinates) : "—"}</code>
        </div>
        <button type="button" className="map-action" disabled={!ready || !view} onClick={() => {
          if (view) selectAndCopy(view.center);
        }}>تحديد المركز ونسخه</button>
        {selection && (
          <div className="map-selection">
            <p>{selection.name ? `${selection.name} · نقطة مرجعية تقريبية` : "النقطة المحدّدة"}</p>
            <code dir="ltr">{formatCoordinates(selection.coordinates)}</code>
            <button type="button" className="map-action" onClick={() => void copy(selection.coordinates)}>
              نسخ الإحداثيات
            </button>
          </div>
        )}
        <p role="status">{copyStatus}</p>
      </div>
    </>
  );
}
