import { z } from "zod";

export const schemaVersion = z.literal(1);
export const stableId = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(100);
export const text = z.string().min(1).regex(/\S/);
export const timestamp = z.iso.datetime();
export const revision = z.int().min(1);
export const positive = z.number().positive();
export const opacity = z.number().min(0).max(1);
export const zoom = z.number().min(0).max(24);
export const color = z.string().regex(/^#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?$/);
export const localized = z.strictObject({ ar: text, en: text.optional() });
export const language = z.enum(["ar", "en"]);
export const ids = z.array(stableId);
export const webUrl = z.url({ protocol: /^https?$/ });
export const confidence = z.enum(["documented", "approximate", "disputed", "illustrative", "unknown"]);
export const editorialStatus = z.enum(["draft", "in-review", "approved", "published", "rejected"]);

export const metadata = {
  id: stableId,
  schemaVersion,
  createdAt: timestamp,
  updatedAt: timestamp,
  revision,
  author: text.optional(),
};

const longitude = z.number().min(-180).max(180);
const latitude = z.number().min(-90).max(90);
export const position = z.tuple([longitude, latitude]);
export const bounds = z.tuple([longitude, latitude, longitude, latitude]);
export const point = z.strictObject({ type: z.literal("Point"), coordinates: position });
export const line = z.strictObject({ type: z.literal("LineString"), coordinates: z.array(position).min(2) });
const rings = z.array(z.array(position).min(4)).min(1);
export const polygon = z.strictObject({ type: z.literal("Polygon"), coordinates: rings });
export const multiPolygon = z.strictObject({ type: z.literal("MultiPolygon"), coordinates: z.array(rings).min(1) });

export type Position = z.infer<typeof position>;
export type Area = z.infer<typeof polygon> | z.infer<typeof multiPolygon>;

const calendar = z.enum(["hijri", "gregorian"]);
const year = z.union([z.int().max(-1), z.int().min(1)]);
const month = z.int().min(1).max(12);
const day = z.int().min(1).max(31);
export const datePoint = z.discriminatedUnion("precision", [
  z.strictObject({ precision: z.literal("year"), year }),
  z.strictObject({ precision: z.literal("month"), year, month }),
  z.strictObject({ precision: z.literal("day"), year, month, day }),
]);
const projectedOverlap = z.strictObject({ calendar, start: datePoint, end: datePoint, method: text });
const sourceDate = {
  calendar,
  originalText: text.nullable(),
  certainty: z.enum(["stated", "approximate", "disputed", "unknown"]),
};

export const historicalDate = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("unknown"), ...sourceDate, calendar: calendar.nullable(), certainty: z.literal("unknown") }),
  z.strictObject({ kind: z.literal("point"), ...sourceDate, date: datePoint, estimatedOverlap: projectedOverlap.optional() }),
  z.strictObject({ kind: z.literal("range"), ...sourceDate, start: datePoint, end: datePoint, estimatedOverlap: projectedOverlap.optional() }),
]);

export type DatePoint = z.infer<typeof datePoint>;
export type HistoricalDate = z.infer<typeof historicalDate>;
