// Inline MapLibre styles. The visitor map is built ONLY from the bundled
// local land base (simplified Natural Earth coastline) — no external tiles,
// no modern borders, no modern country names, and it can never be blank.
// The admin map adds a modern OSM reference layer (admin-only) so places
// can be searched/tapped by their modern names; the local base stays under
// it as a fallback if tiles are blocked.
import land from "./land.json";
import { PALETTE } from "./model";

type StyleSpec = Record<string, unknown>;

function baseSources(admin: boolean): Record<string, unknown> {
  const sources: Record<string, unknown> = {
    land: { type: "geojson", data: land },
    border: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    footprints: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
    draft: { type: "geojson", data: { type: "FeatureCollection", features: [] } },
  };
  if (admin) {
    sources.osm = {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "© OpenStreetMap contributors (مرجع حديث للإدارة فقط)",
    };
  }
  return sources;
}

export function visitorStyle(): StyleSpec {
  return {
    version: 8,
    sources: baseSources(false),
    layers: [
      { id: "sea", type: "background", paint: { "background-color": PALETTE.sea } },
      { id: "land", type: "fill", source: "land", paint: { "fill-color": PALETTE.land } },
      {
        id: "coast", type: "line", source: "land",
        paint: { "line-color": PALETTE.landEdge, "line-width": 1.6 },
      },
      {
        id: "border-fill", type: "fill", source: "border",
        paint: { "fill-color": PALETTE.emerald, "fill-opacity": 0.13 },
      },
      {
        id: "border-line", type: "line", source: "border",
        paint: { "line-color": PALETTE.emerald, "line-width": 2, "line-dasharray": [3, 2], "line-opacity": 0.85 },
      },
    ],
  };
}

export type AdminMapMode = "real" | "drawn";

/** real = OSM modern names/landmarks (admin-only reference);
 *  drawn = visitor-style sand/turquoise, no modern names. Draft/border
 *  layers exist in both so place/path/border editing works either way. */
export function adminStyle(mode: AdminMapMode = "real"): StyleSpec {
  const real = mode === "real";
  return {
    version: 8,
    sources: baseSources(real),
    layers: [
      { id: "sea", type: "background", paint: { "background-color": PALETTE.sea } },
      { id: "land", type: "fill", source: "land", paint: { "fill-color": PALETTE.land } },
      ...(real
        ? [{ id: "osm", type: "raster", source: "osm", paint: { "raster-opacity": 0.92 } }]
        : [{ id: "coast", type: "line", source: "land",
             paint: { "line-color": PALETTE.landEdge, "line-width": 1.6 } }]),
      {
        id: "border-fill", type: "fill", source: "border",
        paint: { "fill-color": PALETTE.emerald, "fill-opacity": 0.15 },
      },
      {
        id: "border-line", type: "line", source: "border",
        paint: { "line-color": PALETTE.emerald, "line-width": 2.5, "line-dasharray": [3, 2] },
      },
      {
        id: "draft-fill", type: "fill", source: "draft",
        paint: { "fill-color": PALETTE.coral, "fill-opacity": 0.18 },
      },
      {
        id: "draft-line", type: "line", source: "draft",
        paint: {
          "line-color": ["match", ["get", "kind"], "path", PALETTE.emerald, PALETTE.coral],
          "line-width": ["match", ["get", "kind"], "path", 4, 2.5],
          "line-opacity": 0.95,
        },
      },
      {
        id: "draft-points", type: "circle", source: "draft",
        filter: ["==", ["geometry-type"], "Point"],
        paint: {
          "circle-radius": ["match", ["get", "kind"], ["start", "end"], 9, 6],
          "circle-color": ["match", ["get", "kind"],
            "start", PALETTE.emerald, "end", PALETTE.coral, PALETTE.coral],
          "circle-stroke-color": "#ffffff", "circle-stroke-width": 2.5,
        },
      },
    ],
  };
}

/** Small footprint glyph (sole + heel) as an SDF image so icon-color works. */
export function footprintImage(): { width: number; height: number; data: Uint8Array } {
  const size = 28;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.ellipse(size / 2, size * 0.36, size * 0.20, size * 0.30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(size / 2, size * 0.82, size * 0.15, size * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  const pixels = ctx.getImageData(0, 0, size, size);
  return { width: size, height: size, data: new Uint8Array(pixels.data.buffer) };
}

/** Footprint symbol layer, added after the SDF image is registered. */
export const FOOTPRINT_LAYER = {
  id: "footprints", type: "symbol", source: "footprints",
  layout: {
    "icon-image": "footprint",
    "icon-size": 0.55,
    "icon-rotate": ["get", "bearing"],
    "icon-rotation-alignment": "map",
    "icon-allow-overlap": true,
    "icon-ignore-placement": true,
  },
  paint: { "icon-color": ["get", "color"], "icon-opacity": 0.9 },
} as const;
