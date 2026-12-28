import { buildDiscoveryIndex } from "../../../../../src/domain/discovery";
import { genealogyIndex } from "../../../../../src/domain/genealogy";
import { historyLinks } from "../../../../../src/domain/history-links";
import { routeIndex } from "../../../../../src/domain/routes";
import { deriveTimeline, timelineBounds, timelineIndex, type TimelineMode } from "../../../../../src/domain/timeline";
import { historicalYearAnchor, historicalYearAtAnchor, type HistoricalCalendar } from "../../../../../src/domain/historical-year";
import { dataset, firstRoot, subjects } from "./fixture";

export const rows = dataset.collections;
export const families = genealogyIndex(dataset);
export const links = historyLinks(rows);
export const timeIndex = timelineIndex(rows);
export const routeLookup = routeIndex(rows);
export const citations = new Map(rows.citations.map(row => [row.id, row]));
export const sources = new Map(rows.sources.map(row => [row.id, row]));
export const discovery = buildDiscoveryIndex({ dataset, scope: "published", revision: 1 });
export const field = location.pathname.startsWith("/field/");
export type Screen = "home" | "discover" | "atlas" | "tree" | "compare" | "person" | "event" | "place" | "region" | "editor" | "unavailable";
export type RouteView = { screen: Screen; id?: string; target?: "event" | "place" | "journey" | "region"; fit?: boolean };
export type Period = { calendar: HistoricalCalendar; mode: TimelineMode; year: number | null; anchor?: number; category: string; person: string; era: string };
export const session = {
  query: "", kind: "all", scope: "dated", currentOnly: false, roster: subjects.slice(0, 2),
  period: { year: 193, calendar: "hijri", mode: "historical-progress", category: "", person: "", era: "" } as Period,
  graph: { root: firstRoot, focus: firstRoot, collapsed: new Set<string>(), mode: "full", ancestor: "", claim: "" },
  layers: { places: true, events: true, routes: true, regions: true, current: true },
};
export const names = {
  home: field ? "الرئيسية" : "القصص", atlas: "الأطلس", tree: "الأنساب", compare: "المقارنة", discover: "الفهرس", person: "الشخصيات",
  event: "الأحداث", place: "الأماكن", region: "الأقاليم", editor: "التحرير", unavailable: "السجل غير متاح",
};
export const kindLabels: Record<string, string> = {
  all: "الكل", character: "الشخصيات", event: "الأحداث", place: "الأماكن", region: "الأقاليم",
  period: "الفترات", journey: "الرحلات", family: "صلات النسب",
};
export function periodYear() {
  const { year, calendar } = session.period;
  return year === null ? undefined : { year, calendar };
}
export function timeline() {
  const { calendar, mode, category, person, era } = session.period;
  return deriveTimeline(timeIndex, { year: periodYear(), category: category || undefined,
    personId: person || undefined, era: era || undefined }, mode, calendar);
}
export function years() {
  const bounds = timelineBounds(timeIndex.dates, session.period.calendar);
  if (!bounds) return [];
  return Array.from({ length: bounds.last - bounds.first + 1 }, (_, index) => bounds.first + index).filter(Boolean);
}
export function changeCalendar(calendar: HistoricalCalendar) {
  const year = periodYear();
  session.period.calendar = calendar;
  if (year) {
    session.period.anchor ??= historicalYearAnchor(year);
    session.period.year = historicalYearAtAnchor(session.period.anchor, calendar).year;
  }
}
export function routeHash(view: RouteView) {
  if (view.screen === "home") return "#home";
  return "#" + [view.screen, view.target, view.id, view.fit ? "fit" : ""].filter(Boolean).join("/");
}
export function readRoute(): RouteView {
  const [screen, first, second, fit] = location.hash.slice(1).split("/");
  if (screen === "atlas" && ["event", "place", "journey", "region"].includes(first) && second) {
    const target = first as NonNullable<RouteView["target"]>;
    const records = target === "journey" ? rows.routes : target === "place" ? rows.locations :
      target === "event" ? rows.events : rows.regions;
    return records.some(record => record.id === second)
      ? { screen, target, id: second, fit: fit === "fit" } : { screen: "unavailable" };
  }
  if (screen === "person" || screen === "place" || screen === "event" || screen === "region") {
    const records = screen === "person" ? links.people : screen === "place" ? links.places : screen === "event" ? links.events : links.regions;
    return records.has(first) ? { screen, id: first } : { screen: "unavailable" };
  }
  if (["home", "atlas", "tree", "compare", "discover", "editor"].includes(screen) && !first) return { screen: screen as Screen };
  return { screen: screen ? "unavailable" : field ? "home" : "atlas" };
}
export function title(view: RouteView) {
  const id = view.id ?? "";
  return links.people.get(id)?.name.ar ?? links.events.get(id)?.title.ar ?? links.places.get(id)?.name.ar ??
    links.regions.get(id)?.name.ar ?? rows.routes.find(route => route.id === id)?.title.ar ?? names[view.screen];
}

