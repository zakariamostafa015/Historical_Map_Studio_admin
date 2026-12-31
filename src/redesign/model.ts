// Redesign 2026 pure model: time, scope, palette, territories, stops.
// Owner decisions: docs/redesign-2026/DECISIONS.md

export const palette = {
  emerald: "#065f46",
  emeraldBright: "#0a8a5f",
  turquoise: "#0e7c86",
  coral: "#e4572e",
  tealNavy: "#134e5e",
  cream: "#fff7e8",
  sand: "#ecd9ae",
  ink: "#1f2937",
} as const;

export const characterColors = [palette.emeraldBright, palette.turquoise, palette.coral, palette.tealNavy] as const;

// Time axis: month index 0 = Ramadan, year 1 of al-Bi'tha (610 CE, approximate
// start of revelation) .. index 277 = Rabi' I 11 AH (death of the Prophet ﷺ).
// Meccan years are labelled «السنة N من البعثة»; Hijri years from Rabi' I 1 AH.
export const TIME_START = 0;
export const TIME_END = 277;
export const HIJRAH_INDEX = 157; // Rabi' I 1 AH ≈ month 158 from Ramadan 610

const hijriMonths = ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة",
  "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"] as const;

export function easternDigits(value: number | string): string {
  return String(value).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
}

export function timeLabel(index: number): { title: string; era: string } {
  const i = Math.max(TIME_START, Math.min(TIME_END, Math.round(index)));
  if (i < HIJRAH_INDEX) {
    const year = Math.floor(i / 12) + 1;
    const month = hijriMonths[(8 + i) % 12];
    return { title: `${month}، السنة ${easternDigits(year)} من البعثة`, era: "العهد المكي" };
  }
  const h = i - HIJRAH_INDEX;
  const year = Math.floor(h / 12) + 1;
  const month = hijriMonths[(2 + h) % 12];
  return { title: `${month} ${easternDigits(year)} هـ`, era: "العهد المدني" };
}

/** Convert a dataset date to a time-axis index, or null when out of scope/unknown. */
export function dateToIndex(date: unknown): number | null {
  if (!date || typeof date !== "object") return null;
  const d = date as { calendar?: string; kind?: string; date?: { year?: number; month?: number }; start?: { year?: number; month?: number } };
  const point = d.kind === "range" ? d.start : d.date;
  if (!point || typeof point.year !== "number") return null;
  if (d.calendar === "hijri") {
    if (point.year < 1 || point.year > 11) return null;
    const month = point.month ?? 1;
    const idx = HIJRAH_INDEX + (point.year - 1) * 12 + ((month - 3 + 12) % 12);
    return idx <= TIME_END ? idx : null;
  }
  if (d.calendar === "gregorian") {
    if (point.year < 610 || point.year > 632) return null;
    return Math.min(TIME_END, (point.year - 610) * 12 + 8);
  }
  return null;
}

export function isApproximate(date: unknown): boolean {
  if (!date || typeof date !== "object") return true;
  const d = date as { certainty?: string; date?: { precision?: string }; start?: { precision?: string } };
  if (d.certainty && d.certainty !== "stated") return true;
  const precision = (d.date ?? d.start)?.precision;
  return precision !== "month" && precision !== "day";
}

export type Place = { id: string; name: string; type: string; lng: number; lat: number; note?: string };
export type HistEvent = {
  id: string; title: string; summary: string; index: number; approximate: boolean;
  placeIds: string[]; personIds: string[]; sources: string[];
};
export type Character = { id: string; name: string; bio: string; nasab: string[]; sources: string[] };
export type Stop = { placeId: string; index: number; label: string; approximate: boolean };
export type VisitorData = {
  places: Place[]; events: HistEvent[]; characters: Character[];
  stops: Record<string, Stop[]>;
};

export type Territory = {
  id: string; name: string; color: string; from: number; to: number;
  polygon: [number, number][];
};

// Approximate influence snapshots (admin-editable in the studio; labelled
// approximate). Coordinates are coarse theatre outlines, not surveyed borders.
export const territories: Territory[] = [
  { id: "quraysh", name: "قريش ومكة", color: palette.coral, from: 0, to: 255,
    polygon: [[39.2, 22.2], [40.6, 22.0], [40.9, 20.9], [39.9, 20.2], [38.9, 20.9]] },
  { id: "yathrib", name: "يثرب", color: palette.turquoise, from: 0, to: 156,
    polygon: [[39.2, 24.95], [40.1, 24.9], [40.2, 24.05], [39.3, 24.0]] },
  { id: "hijaz", name: "الحجاز", color: palette.tealNavy, from: 0, to: TIME_END,
    polygon: [[38.6, 26.6], [40.8, 26.2], [41.6, 23.5], [41.2, 20.6], [40.0, 19.8], [38.8, 21.2], [38.2, 24.2]] },
  { id: "aksum", name: "مملكة أكسوم", color: palette.tealNavy, from: 0, to: TIME_END,
    polygon: [[36.5, 16.5], [39.5, 16.8], [40.5, 14.5], [39.0, 12.3], [36.8, 13.0]] },
  { id: "ghassan", name: "الغساسنة", color: palette.turquoise, from: 0, to: TIME_END,
    polygon: [[35.2, 33.6], [37.5, 33.8], [38.6, 32.2], [37.0, 30.6], [35.4, 31.2]] },
  { id: "manadhira", name: "المناذرة", color: palette.coral, from: 0, to: TIME_END,
    polygon: [[42.5, 33.2], [45.5, 33.4], [46.8, 31.8], [45.0, 29.8], [43.0, 30.8]] },
  { id: "sassanid", name: "الساسانيون", color: palette.tealNavy, from: 0, to: TIME_END,
    polygon: [[47.5, 34.5], [52.0, 34.0], [54.0, 31.5], [51.0, 28.5], [48.2, 30.0]] },
  { id: "islamic-1", name: "الدولة الإسلامية", color: palette.emerald, from: 157, to: 205,
    polygon: [[39.0, 25.1], [40.4, 25.0], [40.5, 23.9], [39.2, 23.8]] },
  { id: "islamic-2", name: "الدولة الإسلامية", color: palette.emerald, from: 206, to: 248,
    polygon: [[38.6, 26.2], [40.9, 25.8], [41.4, 23.2], [40.6, 21.2], [39.2, 20.9], [38.4, 23.4]] },
  { id: "islamic-3", name: "الدولة الإسلامية", color: palette.emerald, from: 249, to: TIME_END,
    polygon: [[36.8, 28.6], [40.5, 29.2], [44.5, 28.8], [47.8, 27.5], [49.5, 25.5], [47.0, 22.5], [43.5, 19.5], [40.5, 17.8], [38.6, 20.5], [36.9, 24.5]] },
];

export function territoriesAt(index: number): Territory[] {
  return territories.filter(t => index >= t.from && index <= t.to);
}

/** Segment state for a character path at a given time. */
export function segmentState(stopIndex: number, nextStopIndex: number, now: number): "done" | "current" | "future" {
  if (now >= nextStopIndex) return "done";
  if (now >= stopIndex) return "current";
  return "future";
}

/** Interpolated position between two stops with dwell at each stop. */
export function travellerPosition(
  stops: Stop[], places: Map<string, Place>, now: number,
): { lng: number; lat: number; stop: Stop; moving: boolean; heading: number } | null {
  const usable = stops.filter(s => places.has(s.placeId)).sort((a, b) => a.index - b.index);
  if (!usable.length) return null;
  if (now <= usable[0].index) {
    const p = places.get(usable[0].placeId)!;
    return { lng: p.lng, lat: p.lat, stop: usable[0], moving: false, heading: 0 };
  }
  for (let i = 0; i < usable.length - 1; i++) {
    const a = usable[i], b = usable[i + 1];
    if (now < b.index) {
      const pa = places.get(a.placeId)!, pb = places.get(b.placeId)!;
      const span = Math.max(1, b.index - a.index);
      const dwell = Math.min(0.35, 2 / span); // dwell at the stop, then walk
      const raw = (now - a.index) / span;
      const t = raw <= dwell ? 0 : (raw - dwell) / (1 - dwell);
      const eased = t * t * (3 - 2 * t);
      return {
        lng: pa.lng + (pb.lng - pa.lng) * eased,
        lat: pa.lat + (pb.lat - pa.lat) * eased,
        stop: t === 0 ? a : b,
        moving: t > 0 && t < 1,
        heading: Math.atan2(pb.lng - pa.lng, pb.lat - pa.lat) * 180 / Math.PI,
      };
    }
  }
  const last = usable[usable.length - 1];
  const p = places.get(last.placeId)!;
  return { lng: p.lng, lat: p.lat, stop: last, moving: false, heading: 0 };
}
