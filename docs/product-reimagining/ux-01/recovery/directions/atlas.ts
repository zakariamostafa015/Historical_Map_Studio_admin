import { createStudioMap } from "../../../../../src/map/studio-map";
import { createJourneyPlayback, type JourneyPlayback } from "../../../../../src/map/journey-playback";
import { locationFeatures, collection } from "../../../../../src/map/location-features";
import { regionFeatures } from "../../../../../src/map/region-features";
import { basemaps, type BasemapMode, type Coordinates } from "../../../../../src/map/map-config";
import { routeFeatures, emptyRouteLines } from "../../../../../src/map/route-features";
import { categoryNames, historicalDateText, timelineYearText } from "../../../../../src/domain/history-presentation";
import { historicalDateYears } from "../../../../../src/domain/historical-year";
import { illustrativeRouteWarning, routeLegs } from "../../../../../src/domain/routes";
import { dataset, featuredJourney } from "./fixture";
import { field, links, periodYear, routeLookup, rows, session, timeIndex, timeline, title, type RouteView } from "./core";
import { periodControls } from "./public";
import { actions, evidence, icon, link, option, safe } from "./ui";

type MapHandle = Awaited<ReturnType<typeof createStudioMap>>;
type Camera = { center: Coordinates; zoom: number; bearing: number };
type Panel = "" | "time" | "layers" | "routes" | "story" | "record" | "features";
export type AtlasFrame = {
  target?: RouteView; selectedJourney: string; panel: Panel; camera?: Camera;
  cursor?: { year: number; elapsed: number; replay: boolean };
};
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const shell = document.createElement("section");
shell.className = "atlas";
shell.setAttribute("aria-label", "الأطلس التاريخي");
function atlasToolbar() {
  const tools = [
    ["الوقت", "time", "calendar"], ["الطبقات", "layers", "layers"], ["الرحلات", "routes", "trail"],
  ];
  if (field) tools.reverse();
  return tools.map(([label, panel, symbol]) => actions(label, "atlas-panel:" + panel, icon(symbol, 18) + `<span>${label}</span>`)).join("");
}
shell.innerHTML = `
  <div class="atlas-canvas" id="atlas-map"></div><div class="atlas-labels" id="atlas-labels"></div>
  <p id="map-help" class="sr-only">استخدم أزرار التكبير ومفاتيح الأسهم. على الهاتف استخدم إصبعين للتحريك.</p>
  <div class="atlas-bar"><div class="atlas-heading"><div><h1>الأطلس</h1><span id="atlas-year"></span></div><button data-action="back" id="atlas-back" aria-label="العودة إلى السياق السابق" title="العودة إلى السياق السابق" hidden>→</button></div><div class="atlas-tools">${atlasToolbar()}</div></div>
  <aside class="atlas-panel" id="atlas-panel" hidden tabindex="-1" aria-label="تفاصيل الأطلس"></aside>
  <div class="atlas-utilities">${actions("إعادة ضبط الخريطة", "map-reset", icon("compass", 18))}
    ${actions("ملاءمة الرحلة", "map-fit", icon("trail", 18))}</div>
  <div id="atlas-status" class="atlas-status" data-state="loading" role="status">جارٍ تحميل التضاريس…</div>
  <div id="atlas-transport" class="atlas-transport"></div>
  <div class="map-credit"><a id="map-credit" href="${basemaps.historical.creditUrl}" target="_blank" rel="noopener noreferrer">${basemaps.historical.credit}</a></div>
`;
const canvas = shell.querySelector<HTMLElement>("#atlas-map")!;
const labels = shell.querySelector<HTMLElement>("#atlas-labels")!;
const panelElement = shell.querySelector<HTMLElement>("#atlas-panel")!;
const transport = shell.querySelector<HTMLElement>("#atlas-transport")!;
const status = shell.querySelector<HTMLElement>("#atlas-status")!;
let map: MapHandle | undefined;
let boot: Promise<void> | undefined;
let controller: JourneyPlayback | undefined;
let subscriptions: Array<() => void> = [];
let ready = false;
let camera: Camera | undefined;
let target: RouteView | undefined;
let selectedJourney = featuredJourney;
let panel: Panel = "";
let mode: BasemapMode = "historical";
let optionsKey = "";
let hits: string[] = [];
let pendingFit: RouteView | undefined;
let overlays: { element: HTMLElement; point: Coordinates; priority: number; offset: number }[] = [];
let focusPanel = "";
const hiddenRoutes = new Set<string>();
let speed: 0.5 | 1 | 2 = 1;
let playerHasSelection = false;
let syncClock = false;
let navigateToRecord: (view: RouteView) => void;
let journeyYear = periodYear()?.year;
const panelNames: Record<Exclude<Panel, "">, string> = {
  time: "الفترة والتاريخ", layers: "طبقات الأطلس", routes: "الرحلات والمسافرون", story: "محطات الرحلة",
  record: "السجل على الخريطة", features: "السجلات في هذا الموضع",
};

function selectedRoute() {
  return rows.routes.find(route => route.id === selectedJourney)!;
}

function pointsFor(view?: RouteView): Coordinates[] {
  if (view?.target === "event" || view?.target === "place") {
    const places = view.target === "place" ? [view.id!] : (links.placesByEvent.get(view.id!) ?? []).map(row => row.locationId);
    return places.flatMap(id => {
      const geometry = links.places.get(id)?.geometry;
      return !geometry ? [] : geometry.type === "Point" ? [geometry.coordinates] : geometry.coordinates[0];
    });
  }
  if (view?.target === "region") {
    const anchor = links.regions.get(view.id!)?.labelAnchor?.coordinates;
    return anchor ? [anchor] : [];
  }
  const route = view?.id && view.target === "journey" ? rows.routes.find(row => row.id === view.id) ?? selectedRoute() : selectedRoute();
  const legs = routeLegs(route, routeLookup);
  return legs.flatMap(({ coordinates, segment }) => [
    ...coordinates ?? [], ...[segment.startLocationId, segment.endLocationId].flatMap(id => {
      const geometry = links.places.get(id)?.geometry;
      return geometry?.type === "Point" ? [geometry.coordinates] : [];
    }),
  ]);
}

function fit(view?: RouteView) {
  if (!ready) { pendingFit = view ?? { screen: "atlas" }; return; }
  const points = pointsFor(view);
  if (!points.length) return;
  if (points.length === 1) map?.showPreviewZoom(points[0], 7);
  else map?.fitJourney(points, panelElement.hidden ? undefined : panelElement.getBoundingClientRect());
}

function drawRoutes() {
  if (!ready || !map) return;
  if (!session.layers.routes) { map.setRoutes(emptyRouteLines); return; }
  const frame = controller?.getFrame();
  if (frame && playerHasSelection) {
    map.setRoutes(frame.data, frame.follow?.point);
  } else {
    const active = timeline().routes.map(row => row.record);
    if (target?.target === "journey" && !active.some(route => route.id === selectedJourney)) active.push(selectedRoute());
    map.setRoutes(routeFeatures(dataset, active.filter(route => !hiddenRoutes.has(route.id)), selectedJourney, rows.routes));
  }
}

function positionLabels() {
  if (!map || !shell.isConnected) return;
  const boxes: DOMRect[] = [];
  const maxX = canvas.clientWidth, maxY = canvas.clientHeight;
  for (const { element, point, offset } of overlays) {
    const { x, y } = map.project(point);
    element.style.left = x + "px";
    element.style.top = y + offset + "px";
    const inBounds = x > 10 && y > 32 && x < maxX - 10 && y < maxY - 45;
    element.hidden = !inBounds;
    if (!inBounds) continue;
    const box = element.getBoundingClientRect();
    if (boxes.some(prev => prev.left < box.right && prev.right > box.left && prev.bottom > box.top && prev.top < box.bottom)) {
      element.classList.add("marker-compact");
    } else {
      element.classList.remove("marker-compact");
      boxes.push(box);
    }
  }
}

function updateMap() {
  if (!ready || !map) return;
  const time = timeline();
  const locations = locationFeatures(session.layers.places ? time.locations : []);
  const regions = regionFeatures(session.layers.regions ? time.regions : [], rows["label-styles"]);
  map.setLocations(locations);
  map.setRegions(session.layers.regions ? regions.boundaries : collection([]));
  const selectedPlace = target?.target === "place" ? target.id : target?.target === "event"
    ? (links.placesByEvent.get(target.id!) ?? [])[0]?.locationId : undefined;
  map.selectLocation(selectedPlace);
  labels.replaceChildren();
  overlays = [];
  function overlay(point: Coordinates, text: string, css: string, value: string, priority: number, offset = 0) {
    const element = document.createElement("button");
    element.type = "button";
    element.className = "map-marker " + css;
    element.dataset.action = value;
    element.dataset.focus = value;
    element.setAttribute("aria-label", text);
    element.title = text;
    const symbol = document.createElement("i");
    symbol.setAttribute("aria-hidden", "true");
    const caption = document.createElement("span");
    caption.textContent = text;
    element.append(symbol, caption);
    overlays.push({ element, point, priority, offset });
  }
  const atPlace = new Map<string, { id: string; current: boolean }[]>();
  if (session.layers.events) for (const { record, time: timing } of time.events) {
    for (const { locationId } of links.placesByEvent.get(record.id) ?? []) {
      atPlace.set(locationId, [...atPlace.get(locationId) ?? [], { id: record.id, current: timing === "current" }]);
    }
  }
  for (const [placeId, entries] of atPlace) {
    const geometry = links.places.get(placeId)?.geometry;
    if (geometry?.type !== "Point") continue;
    const active = session.layers.current && entries.some(row => row.current);
    overlay(geometry.coordinates, entries.length === 1 ? title({ screen: "event", id: entries[0].id }) : `${entries.length} أحداث · ${links.places.get(placeId)!.name.ar}`,
      "event-marker" + (active ? " marker-current" : ""), "map-events:" + entries.map(row => row.id).join(","), 3);
  }
  for (const { id, name, anchor } of locations.labels) {
    overlay(anchor, name.ar, "place-marker" + (id === selectedPlace ? " selected-marker" : ""), "map-place:" + id, 2, atPlace.has(id) ? 39 : 0);
  }
  for (const { id, name, anchor } of regions.labels) overlay(anchor, name.ar, "region-marker", "map-region:" + id, 1);
  overlays.sort((a, b) => b.priority - a.priority).forEach(({ element }) => labels.append(element));
  positionLabels();
  drawRoutes();
}

function stageTrack() {
  return controller?.getSnapshot().plan?.tracks.find(track => track.route.id === selectedJourney);
}
function routeStages() {
  const track = stageTrack();
  if (!track) return [];
  return track.stages.flatMap(stage => {
    if (stage.kind === "draw") return [];
    return [{ ...stage, elapsed: track.start + stage.start }];
  });
}
function stepTimes() {
  const track = stageTrack();
  if (!track) return controller?.getSnapshot().plan?.steps ?? [];
  return [...new Set([track.start, ...routeStages().map(stage => stage.elapsed), track.start + track.duration])].sort((a, b) => a - b);
}

function ensurePlayer(restart = false, startPlaying = false, saved?: AtlasFrame["cursor"]) {
  const { mode: timeMode, calendar, category, person, era } = session.period;
  const key = JSON.stringify({ timeMode, calendar, category, era, person });
  const changed = !controller || key !== optionsKey;
  if (changed) {
    controller?.reset();
    subscriptions.forEach(unsubscribe => unsubscribe());
    controller = createJourneyPlayback(dataset, timeIndex, calendar, timeMode, {
      category: category || undefined, era: era || undefined, personId: person || undefined,
    });
    optionsKey = key;
    controller.setReducedMotion(reduced.matches);
    controller.setSpeed(speed);
    hiddenRoutes.forEach(id => controller?.toggleRoute(id));
    subscriptions = [controller.subscribe(refreshPlayer), controller.subscribeFrame(drawRoutes)];
    playerHasSelection = false;
  }
  if (!controller) return;
  if (changed || restart || !controller.getSnapshot().cursor) {
    const span = historicalDateYears(selectedRoute().date, calendar);
    const year = saved?.year ?? (journeyYear && span && journeyYear >= span.first && journeyYear <= span.last ? journeyYear : span?.first);
    if (year === undefined) return;
    playerHasSelection = true;
    syncClock = startPlaying && !reduced.matches;
    controller.start(year, saved?.replay ?? restart, next => {
      journeyYear = next.year;
      if (syncClock) syncPeriod(next.year);
    });
    if (!startPlaying || reduced.matches) controller.pause();
    if (saved) controller.seek(saved.elapsed);
  }
  refreshPlayer();
}
function refreshPlayer() {
  const snapshot = controller?.getSnapshot();
  const cursor = snapshot?.cursor;
  const plan = snapshot?.plan;
  const sample = snapshot?.samples.get(selectedJourney);
  const live = transport.querySelector<HTMLElement>("[data-progress]");
  if (!live) return;
  const elapsed = Math.round(cursor?.elapsed ?? 0);
  live.dataset.elapsed = String(elapsed);
  live.dataset.stage = sample?.stage?.kind ?? (sample?.marker ? "draw" : "ready");
  live.dataset.markers = String(controller?.getFrame()?.data.features.filter(feature => feature.geometry.type === "Point").length ?? 0);
  live.dataset.lines = String(controller?.getFrame()?.data.features.filter(feature => feature.geometry.type === "LineString").length ?? 0);
  live.dataset.status = cursor?.status ?? "ready";
  const progress = transport.querySelector<HTMLInputElement>("#atlas-progress")!;
  progress.max = String(plan?.duration ?? 1);
  if (!progress.matches(":active")) progress.value = String(elapsed);
  const label = sample?.stage?.kind === "gap" ? "فجوة غير مرسومة"
    : sample?.stage?.kind === "stop" ? sample.stage.name : sample?.status === "completed" ? "اكتملت الرحلة"
      : cursor?.status === "playing" ? "يجري عرض المسار" : reduced.matches ? "وضع الحركة المخفّضة" : "تتبّع الرحلة";
  if (live.textContent !== label) live.textContent = label;
  const play = transport.querySelector<HTMLButtonElement>("[data-action='play']")!;
  const text = reduced.matches ? "المحطة التالية" : cursor?.status === "playing" ? "إيقاف مؤقت" :
    cursor?.status === "paused" && cursor.elapsed ? "استئناف" : "تشغيل";
  play.setAttribute("aria-label", text);
  play.title = text;
  play.querySelector("span")!.textContent = text;
  play.querySelector("b")!.textContent = cursor?.status === "playing" ? "Ⅱ" : "▶";
  if (panel === "story") {
    panelElement.querySelectorAll<HTMLElement>("[data-step-at]").forEach(button => {
      const at = Number(button.dataset.stepAt);
      const last = stepTimes().filter(value => value <= elapsed).at(-1);
      button.toggleAttribute("data-stage-active", at === last);
    });
  }
}

function renderTransport() {
  transport.innerHTML = `<div class="transport-caption">
      <button data-action="atlas-panel:story" class="route-title">${icon("trail", 19)}<span>${safe(selectedRoute().title.ar)}</span></button>
      <span data-progress role="status"></span></div>
    <input type="range" id="atlas-progress" data-select="seek" min="0" max="1" value="0" aria-label="تقدّم عرض الرحلة">
    <div class="transport-buttons">${actions("المحطة السابقة", "step-prev", "‹")}${actions("تشغيل", "play", "<b>▶</b><span>تشغيل</span>")}
      ${actions("المحطة التالية", "step-next", "›")}${actions("إعادة الرحلة", "replay", "↻")}
      <label class="sr-only" for="atlas-speed">سرعة العرض</label><select id="atlas-speed" data-select="speed">
      ${[0.5, 1, 2].map(value => option(value, value + "×", speed)).join("")}</select>
    </div>`;
  refreshPlayer();
}

function routePanel() {
  return `<p class="muted">اختر رحلة أو أظهر أثر مسافر آخر على الخريطة.</p>
    <div class="atlas-route-list">${rows.routes.map(route => `<div class="atlas-route-option">
      <button data-action="choose-route:${route.id}" aria-pressed="${route.id === selectedJourney}"><strong>${safe(route.title.ar)}</strong>
      <small>${safe(title({ screen: "person", id: route.personId }))} · ${historicalDateText(route.date)}</small></button>
      <label class="check"><input data-select="route-visible:${route.id}" type="checkbox"${hiddenRoutes.has(route.id) ? "" : " checked"}> إظهار المسار</label></div>`).join("")}</div>
    <label>متابعة المسافر<select id="atlas-follow" data-select="follow">
      ${option("", "إيقاف المتابعة", controller?.getSnapshot().followPersonId ?? "")}${rows.routes.map(row =>
        option(row.personId, title({ screen: "person", id: row.personId }), controller?.getSnapshot().followPersonId ?? "")).join("")}</select></label>
    <button data-action="use-roster">إظهار رحلات مجموعة المقارنة</button>`;
}
function recordPanel() {
  if (!target?.target || !target.id) return "";
  const id = target.id;
  if (target.target === "journey") return storyPanel();
  const record = target.target === "event" ? links.events.get(id) : target.target === "place" ? links.places.get(id) : links.regions.get(id);
  if (!record) return "";
  return `<h3>${safe(title(target))}</h3>${"date" in record ? `<p>${safe(historicalDateText(record.date))} · ${safe(categoryNames[record.category] ?? record.category)}</p>` : ""}
    <p>${safe("summary" in record ? record.summary.ar : record.notes?.ar ?? "")}</p>
    ${!pointsFor(target).length ? '<p class="gap-note">لا إحداثيات متاحة لهذا السجل.</p>' : actions("تركيز الخريطة على السجل", "map-fit-record")}
    <div class="button-row">${link({ screen: target.target, id }, "افتح السجل", icon("arrow", 17), "soft")}${evidence(record.citationIds)}</div>`;
}
function storyPanel() {
  const route = selectedRoute();
  const steps = routeStages();
  const first = routeLegs(route, routeLookup)[0]?.segment.startLocationId;
  const owner = links.people.get(route.personId);
  return `<h3>${safe(route.title.ar)}</h3><p class="muted">${historicalDateText(route.date)} · ${owner ? link({ screen: "person", id: owner.id }, owner.name.ar) : ""}
    </p><p class="route-warning">${illustrativeRouteWarning}. الوقت والسرعة لعرض المسار.</p>
    <div class="button-row">${evidence(route.citationIds)}${actions("ملاءمة مسار الرحلة", "map-fit")}</div>
    <ol class="stops">${first ? `<li><button data-action="seek:0" data-step-at="0">${safe(links.places.get(first)?.name.ar ?? "")} · الانطلاق</button></li>` : ""}
    ${steps.length ? steps.map(stage => stage.kind === "gap" ? `<li class="gap-note"><button data-action="seek:${stage.elapsed}" data-step-at="${stage.elapsed}">
      فجوة غير مرسومة</button><p>${safe(stage.from ?? "")} ← ${safe(stage.to ?? "")}. لا يمرّ المؤشر بين الموضعين.</p></li>` :
      `<li><button data-action="seek:${stage.elapsed}" data-step-at="${stage.elapsed}">${safe(stage.name)}</button>
        <div class="button-row">${link({ screen: "place", id: stage.id }, "الموضع", icon("pin", 16), "soft")}
          ${evidence(stage.citationIds)}</div>
        ${(stage.events ?? []).map(row => {
          const event = links.events.get(row.eventId)!;
          const participants = (links.participantsByEvent.get(event.id) ?? []).map(item => title({ screen: "person", id: item.personId }));
          return `<p>${link({ screen: "event", id: event.id }, event.title.ar)} · ${safe(historicalDateText(event.date))}<br><small>${safe(participants.join("، "))}</small></p>`;
        }).join("")}</li>`).join("") : '<li>تظهر المحطات عند تحضير عرض الرحلة.</li>'}</ol>`;
}
function renderPanel() {
  panelElement.hidden = !panel;
  shell.dataset.panel = panel;
  if (!panel) { panelElement.replaceChildren(); return; }
  let content = "";
  if (panel === "time") content = periodControls(true) + `<div class="text-links">${link({ screen: "discover" }, "افتح الفهرس واطّلع على السجلات غير المؤرخة", icon("arrow", 18))}</div>`;
  if (panel === "routes") content = routePanel();
  if (panel === "story") content = storyPanel();
  if (panel === "record") content = recordPanel();
  if (panel === "features") content = `<div class="stack">${hits.map(id => actions(title({ screen: "event", id }), "map-event:" + id)).join("")}</div>`;
  if (panel === "layers") {
    const layerNames = { places: "الأماكن", regions: "الأقاليم", routes: "الرحلات", events: "الأحداث", current: "تمييز السنة الحالية" };
    content = `<label>الخريطة الأساسية<select data-select="basemap" id="atlas-basemap">${Object.entries(basemaps)
      .map(([value, base]) => option(value, base.label, mode)).join("")}</select></label>
      <div class="layer-list">${Object.entries(layerNames).map(([key, name]) => `<label class="check"><input
        data-select="layer:${key}" type="checkbox" ${session.layers[key as keyof typeof layerNames] ? "checked" : ""}>${name}</label>`).join("")}</div>`;
  }
  panelElement.innerHTML = `<div class="panel-head"><h2>${panelNames[panel]}</h2>${actions("إغلاق لوحة الأطلس", "atlas-close", "×")}</div>
    <div class="panel-content">${content}</div>`;
  refreshPlayer();
}

function showYear() {
  const year = periodYear();
  shell.querySelector("#atlas-year")!.textContent = year ? timelineYearText(year) : "كل السنوات";
}
function terrainStatus(state: string) {
  status.dataset.state = state;
  status.innerHTML = state === "ready" ? "" : state === "loading" ? "جارٍ تحميل التضاريس…" :
    state === "outside" ? "خارج نطاق التضاريس" : `تعذّر تحميل بعض التضاريس ${actions("إعادة تحميل التضاريس", "retry-map", "أعد المحاولة")}`;
}
async function mountMap() {
  if (map) return;
  if (boot) return boot;
  if (!document.querySelector("#maplibre-css")) {
    const css = document.createElement("link");
    css.id = "maplibre-css";
    css.rel = "stylesheet";
    css.href = "/vendor/map/maplibre-gl.css";
    document.head.append(css);
  }
  boot = createStudioMap(canvas, {
    helpId: "map-help",
    onReady() {
      ready = true;
      map?.setBasemap(mode);
      updateMap();
      if (pendingFit) { fit(pendingFit); pendingFit = undefined; }
    },
    onManualNavigate() { controller?.suspendFollow(); },
    onView(value) { camera = value; positionLabels(); },
    onCursor() {}, onSelect() {},
    onMapClick(_point, locations, regions, routes) {
      const route = routes()[0];
      void locations().then(hit => {
        if (hit.expand) { hit.expand(); return; }
        if (hit.ids[0]) navigateToRecord({ screen: "atlas", target: "place", id: hit.ids[0] });
        else if (route) navigateToRecord({ screen: "atlas", target: "journey", id: route });
        else if (regions()[0]) navigateToRecord({ screen: "atlas", target: "region", id: regions()[0] });
      });
    },
    onRasterStatus: terrainStatus,
  }, new AbortController().signal, { center: [40.6, 24.4], zoom: 5.6 }, camera).then(handle => {
    map = handle;
    handle.watchOverlayLayout(positionLabels);
    handle.watchLocationLayout(() => {
      shell.dataset.paintedStage = transport.querySelector<HTMLElement>("[data-progress]")?.dataset.stage ?? "ready";
    });
  }).catch(() => {
    status.dataset.state = "failed";
    status.innerHTML = `تعذّر تشغيل الخريطة ${actions("إعادة تشغيل الخريطة", "retry-map", "أعد المحاولة")}`;
  }).finally(() => { boot = undefined; });
  return boot;
}

export function displayAtlas(parent: HTMLElement, view: RouteView, navigate: (next: RouteView) => void, restore?: AtlasFrame) {
  navigateToRecord = navigate;
  if (shell.parentElement !== parent) parent.replaceChildren(shell);
  if (restore) {
    target = restore.target;
    selectedJourney = restore.selectedJourney;
    panel = restore.panel;
    if (restore.camera && map && camera !== restore.camera) map.showPreviewZoom(restore.camera.center, restore.camera.zoom);
    if (restore.cursor) ensurePlayer(true, false, restore.cursor);
    else { controller?.reset(); playerHasSelection = false; }
  } else if (view.target && view.id) {
    controller?.pause();
    target = view;
    panel = view.target === "journey" ? "story" : "record";
    if (view.target === "journey") {
      const changed = selectedJourney !== view.id;
      selectedJourney = view.id;
      ensurePlayer(changed);
      if (!ready) pendingFit = view;
    }
    if (view.fit) fit(view);
  } else {
    target = undefined;
    panel = "";
  }
  showYear();
  shell.querySelector<HTMLElement>("#atlas-back")!.hidden = !history.state?.depth;
  renderTransport();
  renderPanel();
  updateMap();
  void mountMap();
  requestAnimationFrame(positionLabels);
}
export function captureAtlas(): AtlasFrame {
  const cursor = controller?.getSnapshot().cursor;
  return { target, selectedJourney, panel, camera, cursor: cursor ? { year: cursor.year, elapsed: cursor.elapsed, replay: cursor.replay } : undefined };
}
export function pauseAtlas() { controller?.pause(); }

function syncPeriod(year: number) {
  if (session.period.year === year) return;
  session.period.year = year;
  session.period.anchor = undefined;
  showYear();
  updateMap();
  if (panel === "time") renderPanel();
}
export function updateTime() {
  controller?.reset();
  optionsKey = "";
  playerHasSelection = false;
  journeyYear = periodYear()?.year;
  showYear();
  updateMap();
  renderPanel();
  refreshPlayer();
}
function step(direction: -1 | 1) {
  ensurePlayer();
  controller?.pause();
  const elapsed = controller?.getSnapshot().cursor?.elapsed ?? 0;
  const times = stepTimes();
  const target = direction === 1 ? times.find(time => time > elapsed + 20) : times.findLast(time => time < elapsed - 20);
  if (target !== undefined) controller?.seek(target);
}
reduced.addEventListener("change", () => {
  if (reduced.matches) pauseAtlas();
  controller?.setReducedMotion(reduced.matches);
  refreshPlayer();
});
document.addEventListener("visibilitychange", () => { if (document.hidden) pauseAtlas(); });

export function atlasAction(action: string, value: string) {
  if (action === "retry-map") { if (map) map.setBasemap(mode); else void mountMap(); }
  if (action === "map-reset") map?.reset();
  if (action === "map-fit") fit();
  if (action === "map-fit-record") fit(target);
  if (action === "atlas-panel") {
    if (panel === value) { atlasAction("atlas-close", ""); return; }
    focusPanel = value;
    if (value === "story") { ensurePlayer(); controller?.pause(); }
    panel = value as Panel;
    renderPanel();
    panelElement.focus({ preventScroll: true });
  }
  if (action === "atlas-close") {
    panel = "";
    renderPanel();
    shell.querySelector<HTMLElement>(`[data-action="atlas-panel:${focusPanel || "story"}"]`)?.focus();
  }
  if (action === "choose-route") {
    navigateToRecord({ screen: "atlas", target: "journey", id: value, fit: true });
  }
  if (action === "map-events") {
    hits = value.split(",");
    if (hits.length === 1) atlasAction("map-event", hits[0]);
    else { pauseAtlas(); panel = "features"; renderPanel(); panelElement.focus({ preventScroll: true }); }
  }
  if (action === "map-event" || action === "map-place" || action === "map-region") {
    navigateToRecord({ screen: "atlas", target: action.slice(4) as "event" | "place" | "region", id: value });
  }
  if (action === "use-roster") {
    for (const route of rows.routes) {
      const hidden = !session.roster.includes(route.personId);
      if (hidden !== hiddenRoutes.has(route.id)) atlasSelect("route-visible:" + route.id, "", !hidden);
    }
    renderPanel();
  }
  if (action === "step-prev") step(-1);
  if (action === "step-next") step(1);
  if (action === "seek") { ensurePlayer(); controller?.pause(); controller?.seek(Number(value)); }
  if (action === "replay") { ensurePlayer(true, !reduced.matches); if (panel === "story") renderPanel(); }
  if (action === "play") {
    if (reduced.matches) { step(1); return; }
    const cursor = controller?.getSnapshot().cursor;
    if (cursor?.status === "playing") controller?.pause();
    else if (cursor?.status === "paused") {
      syncClock = true;
      syncPeriod(cursor.year);
      controller?.resume();
    }
    else ensurePlayer(cursor?.status === "ended", true);
  }
}
export function atlasSelect(action: string, value: string, checked: boolean) {
  if (action === "speed") { speed = Number(value) as typeof speed; controller?.setSpeed(speed); }
  if (action === "seek") { ensurePlayer(); controller?.pause(); controller?.seek(Number(value)); }
  if (action === "follow") controller?.setFollow(value || undefined);
  if (action === "basemap") {
    mode = value as BasemapMode;
    map?.setBasemap(mode);
    const credit = shell.querySelector<HTMLAnchorElement>("#map-credit")!;
    credit.href = basemaps[mode].creditUrl;
    credit.textContent = basemaps[mode].credit;
  }
  if (action.startsWith("route-visible:")) {
    const id = action.slice(14);
    if (checked) hiddenRoutes.delete(id); else hiddenRoutes.add(id);
    controller?.toggleRoute(id);
    drawRoutes();
  }
  if (action.startsWith("layer:")) {
    session.layers[action.slice(6) as keyof typeof session.layers] = checked;
    updateMap();
  }
}

