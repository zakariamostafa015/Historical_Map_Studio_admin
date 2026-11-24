import type { BasemapMode } from "../domain/appearance";
export type { BasemapMode } from "../domain/appearance";
export type Coordinates = [longitude: number, latitude: number];
export type BasemapLabels = Partial<Record<BasemapMode, { ar: string; en?: string }>>;

export const terrainBounds: [number, number, number, number] = [24, 11, 62, 39];
export const cameraBounds: [number, number, number, number] = [20, 8, 66, 43];
export const terrainDetailZoom = 5;

type Basemap = {
  label: string;
  tiles: string;
  minzoom: number;
  maxzoom: number;
  bounds: [number, number, number, number];
  credit: string;
  creditUrl: string;
};

export const basemaps: Record<BasemapMode, Basemap> = {
  historical: {
    label: "الخريطة التاريخية",
    tiles: "/maps/tiles/natural-earth-ii/{z}/{x}/{y}.webp",
    minzoom: 3,
    maxzoom: 6,
    bounds: terrainBounds,
    credit: "Made with Natural Earth",
    creditUrl: "https://www.naturalearthdata.com/about/terms-of-use/",
  },
  reference: {
    label: "الخريطة المرجعية",
    tiles: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    minzoom: 2,
    maxzoom: 18,
    bounds: cameraBounds,
    credit: "© OpenStreetMap contributors",
    creditUrl: "https://www.openstreetmap.org/copyright",
  },
};

export function formatCoordinates([longitude, latitude]: Coordinates): string {
  return `[${longitude.toFixed(6)}, ${latitude.toFixed(6)}]`;
}
