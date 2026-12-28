import { citations, sources, routeHash, type RouteView } from "./core";

export function safe(value: string | number) {
  return String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]!);
}
const paths: Record<string, string> = {
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5L16 8Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  tree: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4m-6 4v-4h12v4"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  trail: '<circle cx="5" cy="18" r="2"/><circle cx="19" cy="5" r="2"/><path d="M7 18h10a3 3 0 0 0 0-6H7a3.5 3.5 0 0 1 0-7h10"/>',
  pin: '<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  compare: '<path d="M5 6h14M12 6v14m-5 0h10M7 6l-4 7a4 4 0 0 0 8 0L7 6Zm10 0-4 7a4 4 0 0 0 8 0l-4-7Z"/>',
  book: '<path d="M12 5c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1v14"/>',
  arrow: '<path d="M19 12H5m6 6-6-6 6-6"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  home: '<path d="m3 11 9-8 9 8M6 10v10h12V10m-8 10v-6h4v6"/>',
};
export function icon(name: string, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${paths[name] ?? paths.book}</svg>`;
}
export function link(view: RouteView, label: string, extra = "", className = "") {
  const href = routeHash(view);
  return `<a class="${className}" data-nav data-focus="${href}" href="${href}">${safe(label)}${extra}</a>`;
}
export function option(value: string | number, label: string, selected: string | number | null) {
  return `<option value="${safe(value)}"${value === selected ? " selected" : ""}>${safe(label)}</option>`;
}
export function actions(label: string, value: string, content = safe(label)) {
  return `<button type="button" data-action="${safe(value)}" aria-label="${safe(label)}" title="${safe(label)}">${content}</button>`;
}
export function evidence(ids: readonly string[]) {
  const available = [...new Set(ids)].filter(id => citations.has(id));
  return available.length ? actions("قراءة الشواهد", "evidence:" + available.join(","), icon("book", 17) + " قراءة الشواهد")
    : '<p class="muted">لا شاهد متاح لهذا السجل.</p>';
}
export function evidenceContent(ids: string[]) {
  return ids.flatMap(id => {
    const citation = citations.get(id);
    if (!citation) return [];
    const source = sources.get(citation.sourceId);
    return [`<article class="citation"><strong>${safe(source?.title.ar ?? "")}</strong><p>${safe(citation.locator.value)}</p>
      <p class="muted">${safe(citation.claim.ar)}</p></article>`];
  }).join("");
}
export function section(title: string, items: string[], empty = "لا توجد سجلات مرتبطة في هذه العينة.") {
  return `<section class="record-section"><h2>${safe(title)}</h2>${items.length
    ? `<ul class="record-list">${items.map(item => "<li>" + item + "</li>").join("")}</ul>`
    : `<p class="muted">${safe(empty)}</p>`}</section>`;
}

