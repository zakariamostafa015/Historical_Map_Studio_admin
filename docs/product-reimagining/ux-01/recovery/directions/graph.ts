import { closestRosterAncestors, familyBranches, recordedSiblings, relatedPerson, visibleFamily,
  type RelationshipClaim } from "../../../../../src/domain/genealogy";
import { confidenceNames } from "../../../../../src/domain/history-presentation";
import { comparisonLimit, projectComparison } from "../../../../../src/domain/character-comparison";
import { dataset, subjects } from "./fixture";
import { families, field, periodYear, session } from "./core";
import { periodControls } from "./public";
import { actions, evidence, icon, link, option, safe, section } from "./ui";
import type { Position } from "../../../../../src/domain/data-values";

type GraphPoint = { id: string; position: Position; level: number };
type GraphEdge = { claim: RelationshipClaim; shared: boolean };
type GraphMove = { zoom: number; x: number; y: number; moved: boolean };
const boxWidth = 156;
const boxHeight = 52;
const view: GraphMove = { zoom: 1, x: 0, y: 0, moved: false };
let fitOnMount = true;
let rosterOpen = matchMedia("(min-width: 361px)").matches;
const graphState = session.graph;

function ancestry() {
  return closestRosterAncestors(families, session.roster);
}

function projection() {
  const nearest = ancestry();
  const chosen = nearest.find(row => row.id === graphState.ancestor) ?? nearest[0];
  const usage = new Map<string, number>();
  for (const path of chosen?.paths ?? []) {
    for (const edge of path) usage.set(edge.id, (usage.get(edge.id) ?? 0) + 1);
  }
  const ids = new Set<string>();
  const edges = new Map<string, RelationshipClaim>();
  const addEdge = (edge: RelationshipClaim) => {
    edges.set(edge.id, edge);
    ids.add(edge.fromPersonId);
    ids.add(edge.toPersonId);
  };
  if (graphState.mode === "shared") {
    session.roster.forEach(id => ids.add(id));
    if (chosen) {
      ids.add(chosen.id);
      chosen.paths.flat().forEach(addEdge);
    }
  } else {
    const open = new Set([...families.people.keys()].filter(id => !graphState.collapsed.has(id)));
    for (const direction of ["ancestors", "descendants"] as const) {
      for (const row of visibleFamily(families, graphState.root, direction, open)) {
        ids.add(row.id);
        row.claims.forEach(addEdge);
      }
    }
    for (const id of ids) for (const claim of families.claims.get(id) ?? []) {
      if (claim.kind === "spouse" && claim.confidence === "documented" && ids.has(relatedPerson(claim, id))) addEdge(claim);
    }
  }
  return { ids, edges: [...edges.values()].map(claim => ({ claim, shared: (usage.get(claim.id) ?? 0) > 1 })) };
}

function layout(ids: Set<string>, edges: GraphEdge[]) {
  const ranks = new Map<string, number>();
  const parents = new Map<string, string[]>();
  for (const { claim } of edges) {
    if (claim.kind !== "parentage") continue;
    parents.set(claim.toPersonId, [...parents.get(claim.toPersonId) ?? [], claim.fromPersonId]);
  }
  function rank(id: string): number {
    const assigned = ranks.get(id);
    if (assigned !== undefined) return assigned;
    const value = Math.max(0, ...(parents.get(id) ?? []).map(parent => rank(parent) + 1));
    ranks.set(id, value);
    return value;
  }
  const generations = [...Map.groupBy([...ids].sort(), rank)].sort(([a], [b]) => a - b);
  const points = new Map<string, GraphPoint>();
  const longest = Math.max(1, ...generations.map(([, generation]) => generation.length));
  const rowStep = field ? 100 : 118;
  const columnStep = field ? 188 : 182;
  const crossAxis = new Map<string, number>();
  for (const [level, generation] of generations) {
    const neighbor = (id: string) => {
      const positions = (parents.get(id) ?? []).map(parent => crossAxis.get(parent) ?? 0);
      return positions.reduce((sum, point) => sum + point, 0) / Math.max(1, positions.length);
    };
    generation.sort((a, b) => neighbor(a) - neighbor(b) || a.localeCompare(b));
    generation.forEach((id, index) => {
      const x = (longest - generation.length) / 2 * columnStep + index * columnStep;
      crossAxis.set(id, x);
      const y = level * rowStep;
      points.set(id, { id, level, position: [24 + x, 30 + y] });
    });
  }
  return {
    points, levels: generations.length,
    width: (longest - 1) * columnStep + boxWidth + 48,
    height: (generations.length - 1) * rowStep + boxHeight + 60,
  };
}

function edgePath(from: GraphPoint, to: GraphPoint, spouse: boolean) {
  const [x, y] = from.position;
  const [u, v] = to.position;
  if (spouse) {

    const rail = Math.min(y, v) - 13;
    return `M${x + boxWidth / 2} ${y} V${rail} H${u + boxWidth / 2} V${v}`;
  }

  const mid = (y + boxHeight + v) / 2;
  return `M${x + boxWidth / 2} ${y + boxHeight} C${x + boxWidth / 2} ${mid} ${u + boxWidth / 2} ${mid} ${u + boxWidth / 2} ${v}`;
}

function personName(id: string) {
  return families.people.get(id)?.name.ar ?? id;
}
export function claimLabel(claim: RelationshipClaim) {
  return [personName(claim.fromPersonId), claim.kind === "spouse" ? "زوجية" : claim.parentRole === "father" ? "أبوة" :
    claim.parentRole === "mother" ? "أمومة" : "نسب", personName(claim.toPersonId)].join(" · ");
}
export function familyClaimDetail(id: string) {
  const claim = dataset.collections["relationship-claims"]?.find(row => row.id === id);
  if (!claim) return "";
  return `<h3>${safe(claimLabel(claim))}</h3><p>${confidenceNames[claim.confidence]}${claim.disputeId ? " · خارج حساب الأجداد" : ""}</p>
    <div class="button-row">${link({ screen: "person", id: claim.fromPersonId }, personName(claim.fromPersonId), "", "soft")}
    ${link({ screen: "person", id: claim.toPersonId }, personName(claim.toPersonId), "", "soft")}</div>${evidence(claim.citationIds)}`;
}

export function roster() {
  const people = [...families.people.values()];
  const suggested = [...subjects, "demo-stranger"];
  const pool = [...people].sort((a, b) => (suggested.includes(b.id) ? 1 : 0) - (suggested.includes(a.id) ? 1 : 0));
  return `<section class="roster"><div class="roster-top"><h2>مجموعة المقارنة</h2><span class="count" id="roster-count">${session.roster.length} / ${comparisonLimit}</span></div>
    <div class="roster-chips">${session.roster.map(id => `<button data-action="remove:${id}" class="person-chip" aria-label="إزالة ${safe(personName(id))}">
      <i style="--person:${safe(families.people.get(id)!.color)}"></i>${safe(personName(id))}<span aria-hidden="true">×</span></button>`).join("")}</div>
    <div class="roster-tools"><label class="sr-only" for="roster-add">أضف شخصية للمقارنة</label>
      <select id="roster-add" data-select="roster"><option value="">أضف شخصية للمقارنة</option>${pool.filter(person => !session.roster.includes(person.id))
        .map(person => option(person.id, person.name.ar, "")).join("")}</select>
      ${actions("مسح المجموعة", "roster-clear", "مسح")}</div></section>`;
}

function context() {
  const parents = families.ancestors.get(graphState.focus) ?? [];
  const children = families.descendants.get(graphState.focus) ?? [];
  const spouse = (families.claims.get(graphState.focus) ?? []).filter(row => row.kind === "spouse");
  const disputed = (families.claims.get(graphState.focus) ?? []).filter(row => row.confidence !== "documented");
  const siblings = recordedSiblings(families, graphState.focus);
  const related = (id: string) => actions(personName(id), "graph-focus:" + id);
  const claimButtons = (claims: RelationshipClaim[]) => claims.map(row => actions(claimLabel(row), "claim:" + row.id));
  return `<section class="graph-context"><div class="context-title"><span>الشخصية المحددة</span><h2>${safe(personName(graphState.focus))}</h2></div>
    <div class="button-row">${link({ screen: "person", id: graphState.focus }, "السيرة", icon("arrow", 15), "soft")}
      ${actions("إضافة إلى المقارنة", "add:" + graphState.focus, "إضافة للمقارنة")}
      ${actions("بدء الشجرة من هنا", "graph-root:" + graphState.focus, "اجعلها نقطة البداية")}</div>
    ${graphState.claim ? familyClaimDetail(graphState.claim) : ""}
    <details><summary>الوالدان والأبناء <span>${parents.length + children.length}</span></summary>
      <div class="stack">${claimButtons([...parents, ...children]).join("") || "<p>لا توجد صلات مسجلة هنا.</p>"}</div></details>
    <details><summary>الزوجية والأشقاء <span>${spouse.length + siblings.length}</span></summary><div class="stack">
      ${claimButtons(spouse).join("")}${siblings.map(row => related(row.id)).join("") || (!spouse.length ? "<p>لا توجد صلات مسجلة هنا.</p>" : "")}</div></details>
    <details ${disputed.length ? "open" : ""}><summary>أقوال غير محسومة <span>${disputed.length}</span></summary>
      <div class="stack">${claimButtons(disputed).join("") || "<p>لا توجد أقوال غير محسومة لهذه الشخصية.</p>"}</div></details></section>`;
}

function pathsPanel() {
  const nearest = ancestry();
  const chosen = nearest.find(row => row.id === graphState.ancestor) ?? nearest[0];
  return `<section class="tree-paths"><h2>أقرب الأجداد المشترَكين</h2>
    ${chosen ? `<div class="button-row">${nearest.map(row => `<button data-action="ancestor:${row.id}" aria-pressed="${row === chosen}">${safe(personName(row.id))}</button>`).join("")}</div>
      ${nearest.length > 1 ? '<p class="muted">أكثر من سلف على المسافة نفسها في السجل.</p>' : ""}
      <details><summary>تفاصيل مسارات النسب وشواهدها</summary>
      ${chosen.paths.map((path, index) => `<div class="path-detail"><strong>${safe(personName(session.roster[index]))}</strong>
      <ol>${path.map(row => `<li>${actions(claimLabel(row), "claim:" + row.id)}</li>`).join("")}</ol>
      ${path.length ? evidence(path.flatMap(row => row.citationIds)) : ""}</div>`).join("")}</details>`
        : `<p class="muted">${session.roster.length < 2 ? "اختر شخصيتين على الأقل." : "لم يثبت سلف مشترك للمجموعة في هذه السجلات."}</p>`}</section>`;
}

function comparison() {
  const projection = projectComparison(dataset, session.roster, { ...session.period, year: periodYear() });
  const presence = (shared: boolean) => shared ? " · مشترك" : " · فردي";
  const period = `<div class="button-row">
    ${link({ screen: "atlas" }, "عرض على الخريطة", icon("compass", 16), "soft")}</div>`;
  const records = `<div class="comparison-records">
    ${section("الأحداث", projection.events.map(({ record, shared, participants }) =>
      link({ screen: "event", id: record.id }, record.title.ar) + `<small>${presence(shared)} · ${participants.map(row => safe(personName(row.personId))).join("، ")}</small>`))}
    ${section("الأماكن", projection.places.map(({ record, shared }) =>
      link({ screen: "place", id: record.id }, record.name.ar) + `<small>${presence(shared)}${record.geometry ? "" : " · غير محدد على الخريطة"}</small>`))}
    ${section("الرحلات", projection.journeys.map(({ record }) =>
      link({ screen: "atlas", target: "journey", id: record.id }, record.title.ar) + `<small>${safe(personName(record.personId))}</small>`))}
    ${section("المقاطع المشتركة", projection.sharedLegs.map(({ record, uses }) =>
      `<strong>${safe(record.title.ar)}</strong><small>${uses.map(use => safe(personName(use.personId))).join("، ")}</small>${evidence(record.citationIds)}`))}
    </div>`;
  return `<div class="compare-panel">${period}<details class="compare-time"><summary>خيارات الفترة والتاريخ</summary><div class="filter-card">${periodControls()}</div></details>${records}</div>`;
}

export function graphScreen(compare: boolean) {
  const { ids, edges } = projection();
  const { points, width, height, levels } = layout(ids, edges);
  const edgeMarkup = edges.map(({ claim, shared }) => {
    const path = edgePath(points.get(claim.fromPersonId)!, points.get(claim.toPersonId)!, claim.kind === "spouse");
    return `<g class="edge${claim.kind === "spouse" ? " spouse" : ""}${shared ? " shared" : ""}" data-edge="${claim.id}">
      <path class="line" d="${path}"></path><path class="hit" data-action="claim:${claim.id}" d="${path}"><title>${safe(claimLabel(claim))}</title></path></g>`;
  }).join("");
  const nodes = [...points.values()].map(({ id, position: [x, y] }) => {
    const person = families.people.get(id)!;
    const branch = graphState.mode === "full" && (familyBranches(families, id, "descendants").length > 0 ||
      (id === graphState.root && familyBranches(families, id, "ancestors").length > 0));
    const label = graphState.collapsed.has(id) ? "توسيع فرع " : "طي فرع ";
    return `<div class="graph-node ${session.roster.includes(id) ? "in-roster" : ""}" style="--x:${x}px;--y:${y}px;--person:${person.color}" data-node="${id}" data-generation="${points.get(id)!.level}">
      <button class="graph-person" data-action="graph-focus:${id}" aria-pressed="${graphState.focus === id}"><span>${safe(person.name.ar)}</span></button>
      ${branch ? `<button class="branch" data-action="branch:${id}" aria-label="${safe(label + person.name.ar)}" aria-expanded="${!graphState.collapsed.has(id)}">
        ${graphState.collapsed.has(id) ? "+" : "−"}</button>` : ""}</div>`;
  }).join("");
  const root = `<label class="root-label"><span>نقطة البداية</span><select data-select="root" id="graph-root" aria-label="نقطة بداية الشجرة">
    ${[...families.people.values()].map(person => option(person.id, person.name.ar, graphState.root)).join("")}</select></label>`;
  const modes = `<div class="segmented" aria-label="عرض النسب">
    <button data-action="mode:full" aria-pressed="${graphState.mode === "full"}">الشجرة الكاملة</button>
    <button data-action="mode:shared" aria-pressed="${graphState.mode === "shared"}">المسارات المشتركة</button></div>`;
  const controls = `<div class="graph-controls" aria-label="أدوات الشجرة">${actions("تكبير الشجرة", "graph-in", "+")}
    ${actions("تصغير الشجرة", "graph-out", "−")}${actions("ملاءمة الشجرة", "graph-fit", "ملاءمة")}
    ${actions("إظهار الشخصية المحددة", "graph-center", "تركيز")}${actions("توسيع كل الفروع", "expand-all", "توسيع الكل")}</div>`;
  const panel = `<div class="graph-tools">${roster()}${pathsPanel()}${context()}</div>`;
  const canvas = `<div class="graph-frame"><div class="graph-key"><span><i></i> نسب</span><span><i></i> زوجية</span>
    <span><i></i> مسار متداخل</span><span id="graph-count">${points.size} شخصية · ${edges.length} صلة · ${levels} أجيال</span></div>
    <div id="graph-surface" tabindex="0" aria-label="شجرة تفاعلية. استخدم الأسهم للتحريك وزري التكبير والتصغير." dir="ltr">
      <div id="graph-scene" style="width:${width}px;height:${height}px">
        <svg class="graph-lines" width="${width}" height="${height}" aria-hidden="true">${edgeMarkup}</svg>${nodes}
      </div></div>${controls}
    <details class="graph-list"><summary>قائمة الشخصيات والشواهد في الرسم</summary><div class="stack">
      ${[...points.keys()].map(id => {
        const canCollapse = graphState.mode === "full" && (families.descendants.has(id) || (id === graphState.root && families.ancestors.has(id)));
        const toggle = graphState.collapsed.has(id) ? "توسيع فرع " : "طي فرع ";
        return `<div class="button-row">${actions(personName(id), "graph-focus:" + id)}
          ${canCollapse ? actions(toggle + personName(id), "branch:" + id) : ""}</div>`;
      }).join("")}
      ${edges.map(({ claim }) => actions(claimLabel(claim), "claim:" + claim.id)).join("")}</div></details></div>`;
  return `<div class="graph-page page"><header class="workspace-head"><div><p class="kicker">${compare ? "قراءة الروابط" : "مساحة الأنساب"}</p>
    <h1>${compare ? "قارن الشخصيات" : "تتبّع صلات النسب"}</h1></div>
    ${link({ screen: compare ? "tree" : "compare" }, compare ? "فتح الأنساب" : "فتح المقارنة", icon("arrow", 17), "soft")}</header>
    <div class="graph-heading">${root}${modes}</div>
    ${field ? `<details class="field-graph-top"${rosterOpen ? " open" : ""}><summary>مجموعة المقارنة
      <bdi>${session.roster.length} / ${comparisonLimit}</bdi></summary>${roster()}</details>` : ""}
    <div class="graph-layout">${canvas}${field ? `<div class="graph-tools">${pathsPanel()}${context()}</div>` : panel}</div>
    ${compare ? comparison() : ""}</div>`;
}

export function resetGraphView() {
  fitOnMount = true;
}

export function mountGraph(container: HTMLElement) {
  const surface = container.querySelector<HTMLElement>("#graph-surface")!;
  const scene = container.querySelector<HTMLElement>("#graph-scene")!;
  const pointers = new Map<number, Position>();
  const rosterDetails = container.querySelector<HTMLDetailsElement>(".field-graph-top");
  rosterDetails?.querySelector("summary")?.addEventListener("click", () => { rosterOpen = !rosterDetails.open; });
  function transform() {
    scene.style.transform = `translate(${view.x}px,${view.y}px) scale(${view.zoom})`;
    surface.dataset.zoom = view.zoom.toFixed(3);
  }
  function zoom(factor: number, x = surface.clientWidth / 2, y = surface.clientHeight / 2) {
    const scale = Math.max(0.18, Math.min(2.2, view.zoom * factor));
    view.x = x - (x - view.x) * scale / view.zoom;
    view.y = y - (y - view.y) * scale / view.zoom;
    view.zoom = scale;
    view.moved = true;
    transform();
  }
  function center() {
    const focus = scene.querySelector<HTMLElement>(`[data-node="${graphState.focus}"]`);
    if (!focus) return;
    view.zoom = Math.max(view.zoom, 0.82);
    view.x = surface.clientWidth / 2 - (focus.offsetLeft + boxWidth / 2) * view.zoom;
    view.y = surface.clientHeight / 2 - (focus.offsetTop + boxHeight / 2) * view.zoom;
    view.moved = true;
    transform();
  }
  function fit() {
    const width = scene.offsetWidth;
    const height = scene.offsetHeight;
    view.zoom = Math.min(1.15, (surface.clientWidth - 20) / width, (surface.clientHeight - 20) / height);
    view.x = (surface.clientWidth - width * view.zoom) / 2;
    view.y = (surface.clientHeight - height * view.zoom) / 2;
    view.moved = false;
    transform();
  }
  container.querySelector(".graph-controls")?.addEventListener("click", event => {
    const action = (event.target as Element).closest<HTMLElement>("[data-action]")?.dataset.action;
    if (action === "graph-in") zoom(1.25);
    if (action === "graph-out") zoom(0.8);
    if (action === "graph-fit") fit();
    if (action === "graph-center") center();
  });
  surface.addEventListener("pointerdown", event => {
    if (event.button !== 0 || (event.target as Element).closest("button,[data-action]")) return;
    surface.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
  });
  surface.addEventListener("pointermove", event => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const next: Position = [event.clientX, event.clientY];
    const second = [...pointers].find(([pointer]) => pointer !== event.pointerId)?.[1];
    if (second) {
      const bounds = surface.getBoundingClientRect();
      const distance = Math.hypot(second[0] - previous[0], second[1] - previous[1]);
      if (distance > 4) zoom(Math.hypot(second[0] - next[0], second[1] - next[1]) / distance,
        (second[0] + next[0]) / 2 - bounds.left, (second[1] + next[1]) / 2 - bounds.top);
    }
    const fraction = second ? 0.5 : 1;
    view.x += (next[0] - previous[0]) * fraction;
    view.y += (next[1] - previous[1]) * fraction;
    pointers.set(event.pointerId, next);
    view.moved = true;
    transform();
  });
  surface.addEventListener("lostpointercapture", event => pointers.delete(event.pointerId));
  surface.addEventListener("keydown", event => {
    const delta = { ArrowRight: [-52, 0], ArrowLeft: [52, 0], ArrowUp: [0, 52], ArrowDown: [0, -52] }[event.key];
    if (!delta) return;
    event.preventDefault();
    view.x += delta[0];
    view.y += delta[1];
    view.moved = true;
    transform();
  });
  surface.addEventListener("focusin", event => {
    const target = event.target as HTMLElement;
    if (!target.matches("button:focus-visible")) return;
    const rect = target.getBoundingClientRect();
    const bounds = surface.getBoundingClientRect();
    if (rect.left < bounds.left || rect.right > bounds.right || rect.top < bounds.top || rect.bottom > bounds.bottom) {
      view.x += bounds.left + bounds.width / 2 - (rect.left + rect.width / 2);
      view.y += bounds.top + bounds.height / 2 - (rect.top + rect.height / 2);
      transform();
    }
  });
  const resize = new ResizeObserver(() => { if (!view.moved) fit(); });
  resize.observe(surface);
  if (fitOnMount && matchMedia("(max-width: 720px)").matches && graphState.mode === "full") {
    const focal = scene.querySelector<HTMLElement>(`[data-node="${graphState.focus}"]`);
    if (focal) {
      view.zoom = 0.66;
      view.x = surface.clientWidth / 2 - (focal.offsetLeft + boxWidth / 2) * view.zoom;
      view.y = surface.clientHeight * 0.16 - (focal.offsetTop + boxHeight / 2) * view.zoom;
      view.moved = true;
      transform();
    } else fit();
  } else if (fitOnMount) fit();
  else transform();
  fitOnMount = false;
  return () => resize.disconnect();
}

