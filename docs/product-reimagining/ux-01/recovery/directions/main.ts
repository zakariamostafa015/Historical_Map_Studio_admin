import { comparisonRoster } from "../../../../../src/domain/character-comparison";
import { changeCalendar, families, field, names, readRoute, routeHash, rows, session, years, type RouteView } from "./core";
import { actions, evidenceContent, icon, link } from "./ui";
import { discover, discoveryResults, home, record } from "./public";
import { editInput, editor, editorAction, saveLocal } from "./editor";
import type { AtlasFrame } from "./atlas";
import type { HistoricalCalendar } from "../../../../../src/domain/historical-year";
import type { TimelineMode } from "../../../../../src/domain/timeline";

const app = document.getElementById("app")!;
document.documentElement.dataset.direction = field ? "field" : "register";
const switching = field ? "/register/" : "/field/";
app.innerHTML = `<header class="site-head" id="site-head"></header>
  <main id="content" tabindex="-1"></main><nav class="phone-nav" aria-label="التنقل الرئيسي"></nav>
  <div class="notice" role="status" id="notice"></div>
  <dialog id="detail-dialog" aria-labelledby="dialog-heading"><div class="dialog-head"><h2 id="dialog-heading"></h2>
  <form method="dialog"><button aria-label="إغلاق" value="close">×</button></form></div><div id="dialog-body"></div></dialog>`;
const main = app.querySelector<HTMLElement>("#content")!;
const header = app.querySelector<HTMLElement>("#site-head")!;
const phone = app.querySelector<HTMLElement>(".phone-nav")!;
const dialog = app.querySelector<HTMLDialogElement>("#detail-dialog")!;
const notice = app.querySelector<HTMLElement>("#notice")!;
let current = readRoute();
let controller: typeof import("./atlas") | undefined;
let graph: typeof import("./graph") | undefined;
let graphCleanup: (() => void) | undefined;
let renderVersion = 0;
let toast = 0;
let hasBack = false;
let dialogFocus: HTMLElement | undefined;
type Frame = { query: string; kind: string; scope: string; currentOnly: boolean; period: typeof session.period; filtersOpen?: boolean; scroll: number; focus?: string; atlas?: AtlasFrame; graph?: Omit<typeof session.graph, "collapsed"> & { collapsed: string[] } };

function flash(message: string) {
  clearTimeout(toast);
  notice.textContent = message;
  notice.classList.add("visible");
  toast = setTimeout(() => { notice.classList.remove("visible"); notice.textContent = ""; }, 2800);
}
function controls() {
  const tabs: RouteView["screen"][] = field ? ["atlas", "discover", "tree", "compare"] : ["atlas", "home", "discover", "tree", "compare"];
  const symbols: Record<string, string> = { home: field ? "home" : "book", discover: "search", tree: "tree", atlas: "compass", compare: "compare" };
  const nav = (screens: RouteView["screen"][], compact = false) => screens.map(screen => {
    const extra = current.screen === screen ? ' aria-current="page"' : "";
    return `<a data-nav${extra} href="${routeHash({ screen })}">${compact ? icon(symbols[screen], 19) : ""}<span>${names[screen]}</span></a>`;
  }).join("");
  header.innerHTML = `<div class="site-brand"><a href="${field ? "#home" : "#atlas"}" data-nav class="wordmark"><img src="/assets/mark-compact.svg" alt="">
    <div><strong>أطلس السِّيَر</strong><span>${field ? "الميدان" : "السجلّ"}</span></div></a></div>
    <nav class="desktop-nav" aria-label="التنقل الرئيسي">${nav(tabs)}</nav>
    <div class="site-meta"><span class="demo-label">بيانات توضيحية</span>
      ${link({ screen: "editor" }, "التحرير", icon("book", 16), "editor-link")}
      <a class="switcher" href="${switching}${routeHash(current)}" aria-label="انتقل إلى اتجاه ${field ? "السجلّ" : "الميدان"}">${field ? "السجلّ" : "الميدان"} ${icon("arrow", 15)}</a></div>`;
  phone.innerHTML = nav(field ? ["home", ...tabs] : tabs, true);
}
function snapshot(opener?: HTMLElement): Frame {
  const focus = opener?.dataset.focus ?? opener?.id ?? undefined;
  return { query: session.query, kind: session.kind, scope: session.scope, currentOnly: session.currentOnly,
    period: { ...session.period }, filtersOpen: main.querySelector<HTMLDetailsElement>(".directory-filters, .compare-time")?.open, scroll: scrollY, focus, atlas: current.screen === "atlas" ? controller?.captureAtlas() : undefined,
    graph: current.screen === "tree" || current.screen === "compare" ? { ...session.graph, collapsed: [...session.graph.collapsed] } : undefined };
}
function restore(frame?: Frame) {
  if (!frame) return;
  session.query = frame.query;
  session.kind = frame.kind;
  session.scope = frame.scope;
  session.currentOnly = frame.currentOnly;
  session.period = { ...frame.period };
  if (frame.graph) {
    Object.assign(session.graph, { ...frame.graph, collapsed: new Set(frame.graph.collapsed) });
  }
}
function restoreFocus(frame?: Frame) {
  requestAnimationFrame(() => {
    scrollTo(0, frame?.scroll ?? 0);
    const key = frame?.focus;
    const target = key && (document.getElementById(key) ?? [...document.querySelectorAll<HTMLElement>("[data-focus]")].find(node => node.dataset.focus === key));
    if (target) target.focus({ preventScroll: true });
    else main.focus({ preventScroll: true });
  });
}
function addBack() {
  if (!hasBack || current.screen === "atlas") return;
  const element = document.createElement("div");
  element.className = "return-path page";
  element.innerHTML = actions("العودة إلى السياق السابق", "back", "→ العودة");
  main.prepend(element);
}
async function render(frame?: Frame, focus = false) {
  const version = ++renderVersion;
  graphCleanup?.();
  graphCleanup = undefined;
  main.dataset.screen = current.screen;
  document.body.classList.toggle("immersive", current.screen === "atlas");
  controls();
  if (current.screen === "atlas") {
    if (!controller) {
      main.innerHTML = '<p class="page" role="status">جارٍ فتح الأطلس…</p>';
      controller = await import("./atlas");
    }
    if (version !== renderVersion) return;
    if (frame?.atlas) controller.updateTime();
    controller.displayAtlas(main, current, next => go(next, document.activeElement instanceof HTMLElement ? document.activeElement : undefined), frame?.atlas);
  } else if (current.screen === "tree" || current.screen === "compare") {
    if (!graph) {
      main.innerHTML = '<p class="page" role="status">جارٍ ترتيب الأنساب…</p>';
      graph = await import("./graph");
    }
    if (version !== renderVersion) return;
    main.innerHTML = graph.graphScreen(current.screen === "compare");
    graphCleanup = graph.mountGraph(main);
  } else {
    const views = { home, discover, editor, unavailable: () => `<section class="page empty"><h1>السجل غير متاح</h1>
      <p>تحقّق من الرابط أو اختر سجلًا آخر من الفهرس.</p>${link({ screen: "discover" }, "افتح الفهرس", icon("arrow", 17), "primary")}</section>` };
    main.innerHTML = current.screen in views ? views[current.screen as keyof typeof views]() : record(current);
  }
  const filters = main.querySelector<HTMLDetailsElement>(".directory-filters, .compare-time");
  if (filters && frame?.filtersOpen !== undefined) filters.open = frame.filtersOpen;
  addBack();
  if (focus) restoreFocus(frame);
}
function go(next: RouteView, opener?: HTMLElement, prepare?: () => void) {
  controller?.pauseAtlas();
  if (dialog.open) dialog.close();
  const previous = snapshot(opener);
  history.replaceState({ ...(history.state ?? {}), frame: previous }, "");
  prepare?.();
  const depth = (history.state?.depth ?? 0) + 1;
  history.pushState({ depth, frame: { ...snapshot(), atlas: undefined, graph: undefined, scroll: 0 } }, "", routeHash(next));
  current = next;
  hasBack = true;
  void render(undefined, true);
}
history.scrollRestoration = "manual";
history.replaceState({ depth: 0, frame: snapshot() }, "");
window.addEventListener("popstate", event => {
  const frame = event.state?.frame as Frame | undefined;
  controller?.pauseAtlas();
  if (dialog.open) dialog.close();
  current = readRoute();
  hasBack = !!event.state?.depth;
  restore(frame);
  void render(frame, true);
});

function updateRoster(ids: string[]) {
  const result = comparisonRoster(rows.characters, ids);
  if (result.overLimit) { flash("يمكن مقارنة أربع شخصيات كحد أقصى."); return false; }
  if (ids.length && result.unavailable) { flash("الشخصية غير متاحة."); return false; }
  session.roster = result.people.map(person => person.id);
  return true;
}
function showDialog(title: string, html: string, opener?: HTMLElement) {
  if (!dialog.open) dialogFocus = opener ?? (document.activeElement as HTMLElement);
  dialog.querySelector("#dialog-heading")!.textContent = title;
  dialog.querySelector("#dialog-body")!.innerHTML = html;
  if (!dialog.open) dialog.showModal();
}
dialog.addEventListener("close", () => dialogFocus?.focus());
function readHref(href: string): RouteView {
  const [screen, first, second, fit] = href.slice(1).split("/");
  return screen === "atlas" && first ? { screen, target: first as RouteView["target"], id: second, fit: fit === "fit" }
    : { screen: screen as RouteView["screen"], id: first };
}
function refreshGraph(button?: HTMLElement) {
  return render().then(() => {
    const key = button?.dataset.action;
    if (!key || dialog.open) return;
    const next = [...main.querySelectorAll<HTMLElement>("button[data-action]")].find(element => element.dataset.action === key);
    next?.focus({ preventScroll: true });
  });
}
async function graphAction(action: string, value: string, element: HTMLElement) {
  const state = session.graph;
  if (action === "claim") {
    state.claim = value;
    const loaded = graph ?? await import("./graph");
    showDialog("شاهد العلاقة", loaded.familyClaimDetail(value), element);
    return;
  }
  if (action === "branch") {
    if (state.collapsed.has(value)) state.collapsed.delete(value); else state.collapsed.add(value);
  } else if (action === "expand-all") state.collapsed.clear();
  else if (action === "mode") {
    state.mode = value;
    graph?.resetGraphView();
  } else if (action === "ancestor") {
    state.ancestor = value;
    graph?.resetGraphView();
  } else if (action === "graph-root") {
    state.root = value;
    state.focus = value;
    state.mode = "full";
    state.claim = "";
    state.collapsed.delete(value);
    graph?.resetGraphView();
    if (dialog.open) dialog.close();
  } else if (action === "graph-focus") {
    state.focus = value;
    state.claim = "";
    if (matchMedia("(max-width: 720px)").matches) {
      await render();
      showDialog("صلات الشخصية", main.querySelector(".graph-context")!.innerHTML,
        main.querySelector<HTMLElement>(`[data-action="graph-focus:${value}"]`) ?? element);
      return;
    }
  }
  await refreshGraph(element);
}

app.addEventListener("click", event => {
  if (!(event.target instanceof Element)) return;
  const anchor = event.target.closest<HTMLAnchorElement>("a[data-nav]");
  if (anchor && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    const href = anchor.getAttribute("href") ?? "#home";
    const next = readHref(href);
    go(next, anchor, () => {
      if (anchor.dataset.kind) session.kind = anchor.dataset.kind;
      if (anchor.dataset.root && families.people.has(anchor.dataset.root)) {
        session.graph.root = anchor.dataset.root;
        session.graph.focus = anchor.dataset.root;
        session.graph.mode = "full";
        graph?.resetGraphView();
      }
      if (anchor.dataset.claim) session.graph.claim = anchor.dataset.claim;
    });
    return;
  }
  const element = event.target.closest<HTMLElement>("[data-action]");
  if (!element) return;
  const [action, value = ""] = (element.dataset.action ?? "").split(":");
  if (action === "back") history.back();
  else if (action === "evidence") {
    controller?.pauseAtlas();
    showDialog("المصادر ومواضع الاستشهاد", evidenceContent(value.split(",")), element);
  } else if (action === "remove" || action === "roster-clear" || action === "add") {
    if (action === "add" && session.roster.includes(value)) { flash("الشخصية موجودة في مجموعة المقارنة."); return; }
    const changed = updateRoster(action === "remove" ? session.roster.filter(id => id !== value) :
      action === "roster-clear" ? [] : [...session.roster, value]);
    if (changed && current.screen === "person") flash("أضيفت الشخصية إلى مجموعة المقارنة.");
    else if (changed && dialog.open) flash("حُدّثت مجموعة المقارنة.");
    else if (changed) void refreshGraph(element);
  } else if (["graph-focus", "graph-root", "claim", "mode", "ancestor", "branch", "expand-all"].includes(action)) {
    void graphAction(action, value, element);
  } else if (action === "clear-search") {
    session.query = ""; session.kind = "all"; session.scope = "all"; session.currentOnly = false;
    session.period.category = ""; session.period.era = ""; session.period.person = "";
    void render().then(() => document.getElementById("directory-query")?.focus());
  } else if (action === "year-prev" || action === "year-next") {
    const all = years();
    const index = all.indexOf(session.period.year ?? 0);
    session.period.anchor = undefined;
    session.period.year = all[Math.max(0, Math.min(all.length - 1, index + (action === "year-next" ? 1 : -1)))] ?? null;
    timeChanged();
  } else if (action.startsWith("edit-")) { editorAction(action); void render(); }
  else if (current.screen === "atlas") controller?.atlasAction(action, value);
});
dialog.addEventListener("close", () => {
  if (current.screen === "tree" || current.screen === "compare") void refreshGraph(dialogFocus);
});
app.addEventListener("keydown", event => {
  if (event.key === "Escape" && !dialog.open && current.screen === "atlas") controller?.atlasAction("atlas-close", "");
});
function timeChanged() {
  if (current.screen === "atlas") controller?.updateTime();
  else void render();
}
app.addEventListener("change", event => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;
  const { select, edit } = target.dataset;
  const { value } = target;
  if (edit) { editInput(edit, value); if (edit === "media") void render(); return; }
  if (!select) return;
  if (select === "roster") {
    updateRoster([...session.roster, value]);
    void render().then(() => document.getElementById("roster-add")?.focus());
  } else if (select === "root") void graphAction("graph-root", value, target);
  else if (select === "kind") { session.kind = value; refreshResults(); }
  else if (select === "scope") { session.scope = value; refreshResults(); }
  else if (select === "current" && target instanceof HTMLInputElement) { session.currentOnly = target.checked; refreshResults(); }
  else if (select === "preview-scope") { editorAction(select, value); void render(); }
  else if (["year", "calendar", "mode", "category", "period-person", "era"].includes(select)) {
    if (select === "year") { session.period.year = value ? Number(value) : null; session.period.anchor = undefined; }
    if (select === "calendar") changeCalendar(value as HistoricalCalendar);
    if (select === "mode") session.period.mode = value as TimelineMode;
    if (select === "category") session.period.category = value;
    if (select === "period-person") session.period.person = value;
    if (select === "era") session.period.era = value;
    const keep = target.id;
    const open = main.querySelector<HTMLDetailsElement>(".directory-filters, .compare-time")?.open;
    timeChanged();
    const filters = main.querySelector<HTMLDetailsElement>(".directory-filters, .compare-time");
    if (filters && open !== undefined) filters.open = open;
    document.getElementById(keep)?.focus({ preventScroll: true });
  } else controller?.atlasSelect(select, value, target instanceof HTMLInputElement && target.checked);
});
function refreshResults() {
  const results = document.getElementById("directory-results");
  if (results) results.innerHTML = discoveryResults();
}
app.addEventListener("input", event => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;
  if (target.id === "directory-query") {
    session.query = target.value;
    refreshResults();
  } else if (target.dataset.edit) {
    target.removeAttribute("aria-invalid");
    editInput(target.dataset.edit, target.value);
  } else if (target.dataset.select === "seek") {
    controller?.atlasSelect("seek", target.value, false);
  }
});
app.addEventListener("submit", event => {
  const form = event.target as HTMLFormElement;
  if (form.matches("[data-home-search]")) {
    event.preventDefault();
    const value = form.querySelector("input")!.value;
    session.query = value;
    go({ screen: "discover" }, form.querySelector("input")!, () => { session.kind = "all"; });
  }
  if (form.id === "edit-demo") { event.preventDefault(); if (saveLocal()) void render(); }
});

void render();

