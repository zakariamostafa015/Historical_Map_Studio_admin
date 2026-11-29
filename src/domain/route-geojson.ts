import { z } from "zod";
import { line, position, type Position } from "./data-values";
import { lineProblem, routeLegs, type Route, type RouteIndex } from "./routes";

export const routeGeoJsonLimit = 4 * 1024 * 1024;
const multiLine = z.object({ type: z.literal("MultiLineString"), coordinates: z.array(z.array(position).min(2)).min(1) });
const geometry = z.discriminatedUnion("type", [line.loose(), multiLine]);
const input = z.union([geometry, z.object({ type: z.literal("Feature"), geometry })]);

export function readRouteGeoJson(text: string): { parts: Position[][] } | { error: string } {
  let decoded: unknown;
  try { decoded = JSON.parse(text); }
  catch { return { error: "تعذّر قراءة ملف JSON." }; }
  if (decoded && typeof decoded === "object" && ("crs" in decoded ||
    ("geometry" in decoded && decoded.geometry && typeof decoded.geometry === "object" && "crs" in decoded.geometry))) {
    return { error: "استخدم إحداثيات WGS 84 دون تعريف نظام إحداثيات آخر." };
  }
  const parsed = input.safeParse(decoded);
  if (!parsed.success) return { error: "اختر خطًا أو مجموعة خطوط GeoJSON بإحداثيات ثنائية مرتّبة: خط الطول، ثم خط العرض." };
  const value = parsed.data.type === "Feature" ? parsed.data.geometry : parsed.data;
  const parts = value.type === "LineString" ? [value.coordinates] : value.coordinates;
  const bad = parts.findIndex(coordinates => lineProblem(coordinates));
  if (bad !== -1) return { error: `الجزء ${bad + 1}: تحقّق من النقاط المتكررة واقسم الخط عند خط التاريخ الدولي.` };
  return { parts };
}

export function writeRouteGeoJson(route: Route, index: RouteIndex) {
  const parts = routeLegs(route, index).flatMap(leg => leg.coordinates ? [leg.coordinates] : []);
  if (parts.length === 0) return;
  const result = parts.length === 1 ? { type: "LineString", coordinates: parts[0] } : { type: "MultiLineString", coordinates: parts };
  return JSON.stringify(result, null, 2) + "\n";
}
