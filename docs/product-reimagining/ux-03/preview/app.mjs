import { icons } from "/icons.mjs";
import { byId, iconsForType, path as seedOrder, periods, records, stops, types } from "./content.mjs";

const root = document.querySelector("#root");
const params = new URLSearchParams(location.search);
export const icon = name => icons[name] ?? icons.book;
export const safe = text => String(text ?? "").replace(/[&<>"']/g, value =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[value]);
const arabicNumbers = new Intl.NumberFormat("ar", { numberingSystem: "arab" });
export const arNumber = n => arabicNumbers.format(n);
const periodName = id => periods.find(period => period.id === id)?.name ?? "";
const glyph = record => icon(record.icon ?? iconsForType[record.type]);
const previewLabel = {
  working: "نسخة العمل · معاينة خاصة",
  saved: "المسودة المحفوظة · مراجعة ١٢",
  review: "قيد المراجعة · مراجعة ١٢",
  published: "النسخة المنشورة · مثال محاكًى",
};
const miniAncestors = [
  ["هاشم", "الجدّ الأكبر", "TDV · عبد المطلب، الفقرة الأولى", "https://islamansiklopedisi.org.tr/abdulmuttalib"],
  ["عبد المطلب", "الجدّ", "TDV · أبو طالب، الفقرة الثانية", "https://islamansiklopedisi.org.tr/ebu-talib"],
  ["أبو طالب", "الأب", "Iranica · علي بن أبي طالب، افتتاح السيرة", "https://www.iranicaonline.org/articles/ali-b-abi-taleb/ali-b-abi-taleb-i-life/"],
  ["علي بن أبي طالب", "الشخصية المختارة"],
];

if (location.pathname === "/studio") {
  const { mountStudio } = await import("./studio.mjs");
  mountStudio(root, { icon, safe, arNumber });
} else {
  mountVisitor();
}

function mountVisitor() {
  const embedded = params.has("embedded");
  const scope = params.get("scope");
  const publishedPreview = embedded && scope === "published";
  const proposedOrder = embedded ? (params.get("order") ?? "").split(",") : [];
  const path = new Set(proposedOrder).size === seedOrder.length && proposedOrder.length === seedOrder.length
    && proposedOrder.every(id => seedOrder.includes(id)) ? proposedOrder : seedOrder;
  const workingTitle = embedded ? params.get("title")?.slice(0, 120) : undefined;
  const workingDescription = embedded ? params.get("description")?.slice(0, 280) : undefined;
  const extraId = params.get("featured");
  const extraFeature = embedded && Object.hasOwn(byId, extraId) ? byId[extraId] : undefined;
  const previewRevision = /^\d{1,5}$/.test(params.get("revision") ?? "") ? arNumber(Number(params.get("revision"))) : "١٢";
  const demoCase = params.get("case");
  const rememberKey = "hms-ux03-proposal-v1";
  let camera;
  let highlighted = "";
  let context;
  let candidate = readPreference();
  let frame = readLink();
  let cursor = -1;
  const remembered = candidate && demoCase !== "stale";

  root.innerHTML = `
    <a class="skip" href="#main-panel">تجاوز إلى المحتوى</a>
    <header class="site-header">
      <a class="brand" href="/" aria-label="الأطلس، الصفحة الرئيسية"><img src="/assets/mark.svg" alt=""><span>مستكشف التاريخ الإسلامي</span></a>
      <nav class="site-nav" aria-label="التنقل الرئيسي">
        <button data-action="home" aria-current="page">${icon("map")} الأطلس</button>
        <button data-action="path">${icon("book")} القصص</button>
        <button data-action="browse">${icon("calendar")} الحقب</button>
      </nav>
      <div class="header-meta"><span class="scope-label">${safe((previewLabel[scope] ?? "معاينة محلية · UX-03").replace("١٢", previewRevision))}</span>${embedded ? "" : '<a class="studio-link" href="/studio">الاستوديو</a>'}</div>
    </header>
    <main class="atlas" id="atlas" aria-label="أطلس التاريخ الإسلامي">
      <div class="atlas-map" id="atlas-map"></div>
      <div class="map-vignette" aria-hidden="true"></div>
      <div class="map-caption" id="map-status" role="status">جارٍ تحميل التضاريس</div>
      <div class="map-controls" aria-label="أدوات الخريطة">
        <button class="square" data-action="map-reset" aria-label="ضبط عرض الخريطة">${icon("compass")}</button>
        <button class="square" data-action="zoom-in" aria-label="تكبير">${icon("plus")}</button>
        <button class="square" data-action="zoom-out" aria-label="تصغير">${icon("minus")}</button>
      </div>
      <a class="map-credit" href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener">Made with Natural Earth</a>
      <div class="search-wrap">
        <label class="search-field">${icon("search")}
          <input id="query" type="search" placeholder="شخصية، مكان، حدث..." aria-label="البحث في السجلات التاريخية" autocomplete="off" aria-controls="search-results">
          <button class="square search-close" data-action="clear-search" aria-label="إغلاق البحث">${icon("close")}</button>
        </label>
        <button class="square era-button" data-action="browse" aria-label="تصفّح الحقب">${icon("layers")}<span>الحقب</span></button>
      </div>
      <section id="main-panel" class="panel" aria-label="الاكتشاف والبحث" tabindex="-1">
        <div class="sheet-handle" aria-hidden="true"></div><div id="panel-content"></div>
      </section>
      <div id="period-rail" class="period-rail" aria-label="استكشف الحقب"></div>
    </main>
    <div class="visually-hidden" id="notice" role="status" aria-atomic="true"></div>`;
  const panel = document.querySelector("#main-panel");
  const panelContent = document.querySelector("#panel-content");
  const search = document.querySelector("#query");
  const rail = document.querySelector("#period-rail");
  const notice = document.querySelector("#notice");
  const mapStatus = document.querySelector("#map-status");
  const cameraValues = next => next?.center?.length === 2
    && next.center.every(Number.isFinite) && Number.isFinite(next.zoom);

  function base(view = "home") {
    return { view, step: 0, stop: 0, period: "", type: "", query: "", depth: 0 };
  }

  function readLink() {
    if (publishedPreview) return base("map");
    const fragment = new URLSearchParams(location.hash.slice(1));
    if (fragment.has("path")) {
      const step = path.indexOf(fragment.get("step") ?? path[0]);
      return fragment.get("path") === "hira-to-hijra" && step >= 0 ? { ...base("path"), step } : base("unavailable");
    }
    for (const type of Object.keys(types)) {
      if (!fragment.has(type)) continue;
      const record = byId[fragment.get(type)];
      if (record?.type === type) return {
        ...base(fragment.has("citation") ? "evidence" : "record"), record: record.id,
        citation: Number(fragment.get("citation") ?? 0),
      };
      return base("unavailable");
    }
    if (["waiting", "offline", "error"].includes(demoCase)) return base("search");
    return base();
  }

  function readPreference() {
    if (embedded) return undefined;
    if (demoCase === "stale") return { stepId: "expired-path" };
    try {
      const saved = JSON.parse(localStorage.getItem(rememberKey) ?? "null");
      return saved?.version === 1 && typeof saved.stepId === "string" ? saved : undefined;
    } catch { return undefined; }
  }

  function hashFor(next) {
    if (next.view === "path" || next.view === "journey") return "#path=hira-to-hijra&step=" + path[next.step];
    if (["record", "evidence", "family"].includes(next.view) && byId[next.record]) {
      const record = byId[next.record];
      return "#" + record.type + "=" + record.id + (next.view === "evidence" ? "&citation=" + next.citation : "");
    }
    return "";
  }

  function stamp(next, push) {
    const method = push ? "pushState" : "replaceState";
    history[method]({ ...history.state, hmsPreview: next }, "", location.pathname + location.search + hashFor(next));
  }

  function remember(next) {
    if (!readPreference() || !["path", "journey"].includes(next.view) || demoCase === "stale") return;
    try {
      candidate = { version: 1, stepId: path[next.step], camera: camera?.camera(), period: next.period };
      localStorage.setItem(rememberKey, JSON.stringify(candidate));
    } catch { notice.textContent = "لا يمكن حفظ التقدم على هذا الجهاز."; }
  }

  function enter(changes, push = true, focus = "title", focusMap = true) {
    if (push) stamp({ ...frame, camera: camera?.camera(), focus: document.activeElement?.getAttribute("data-focus") }, false);
    frame = { ...frame, ...changes, depth: push ? frame.depth + 1 : frame.depth };
    render(focus, focusMap);
    stamp(frame, push);
    remember(frame);
  }

  function returnTo() {
    if (frame.depth > 0) history.back();
    else enter({ ...base(), depth: 0 }, false);
  }

  function button(label, action, name, css = "button", value = "", focusKey = action) {
    return `<button type="button" class="${css}" data-action="${action}" data-value="${safe(value)}" data-focus="${safe(focusKey)}">${name ? icon(name) : ""}<span>${label}</span></button>`;
  }

  function row(record, compact = false) {
    return `<button type="button" class="record-row${compact ? " compact" : ""}" data-action="record" data-value="${record.id}" data-focus="record-${record.id}">
      <span class="mini-icon">${glyph(record)}</span><span class="record-copy"><strong>${safe(record.title)}</strong>
      <small>${safe(types[record.type])} · ${safe(periodName(record.period))}</small></span>${icon("arrow")}</button>`;
  }

  function header(kicker, title, sub = "", controls = "back") {
    return `<div class="panel-head"><div><p class="kicker">${kicker}</p><h1 id="panel-title" tabindex="-1">${title}</h1>
      ${sub ? '<p class="muted">' + sub + '</p>' : ""}</div>${controls ? `<button class="square plain" type="button" data-action="${controls}" aria-label="${controls === "back" ? "العودة" : "طي اللوحة"}">${icon(controls === "back" ? "back" : "down")}</button>` : ""}</div>`;
  }

  function home() {
    if (publishedPreview) return `${header("الأطلس", "استكشف الخريطة", "لا تتضمن هذه النسخة المحاكاة مساراً مميّزاً.")}`;
    return `
      ${header("أطلس تفاعلي", "اكتشف التاريخ الإسلامي", "تتبّع صلات الأشخاص والأماكن والأحداث وافتح شواهدها.", "collapse")}
      <div class="feature">
        <div class="feature-marker">${icon("route")}</div>
        <p class="kicker">مسار اكتشاف · ${arNumber(path.length)} خطوات</p>
        <h2>${safe(workingTitle || "من حراء إلى المدينة")}</h2>
        <p>${safe(workingDescription || "من بدء الوحي إلى محطات الهجرة في المصادر.")}</p>
        ${button("ابدأ المسار", "path", "arrow", "button ivory")}
      </div>
      ${extraFeature ? row(extraFeature, true) : ""}
      ${candidate ? `<div class="resume">${button("تابع الاستكشاف", "resume", "route", "button quiet")}${button("انسَ التقدم", "forget", "", "button text-button")}</div>` : ""}
      <div class="quick-links" aria-label="طرق الاستكشاف">
        ${button("الشخصيات", "type", "user", "quiet", "person", "type-person")}
        ${button("الأحداث", "type", "calendar", "quiet", "event", "type-event")}
        ${button("الرحلات", "type", "route", "quiet", "journey", "type-journey")}
        ${button("الأنساب", "genealogy", "users", "quiet")}
      </div>`;
  }

  function recordView(record) {
    if (!record) return unavailable();
    return `
      ${header(types[record.type] + " · " + periodName(record.period), safe(record.title), safe(record.date))}
      <p class="reading">${safe(record.summary)}</p>
      ${params.has("mini") && record.type === "person" ? miniGenealogy(record.id) : ""}
      ${record.place ? `<div class="inline-note">${icon("pin")} <span>${safe(record.place)}${record.geography ? "<small>" + safe(record.geography) + "</small>" : " · دون نقطة تاريخية معروضة"}</span></div>` : ""}
      <div class="actions">${button("الشواهد والمصادر", "evidence", "book", "button", record.id)}
      ${record.type === "journey" ? button("محطات الرحلة في الأطلس", "journey", "route", "button quiet") : ""}
      ${record.family ? button("الأسرة والأنساب", "family", "users", "button quiet", record.id) : ""}</div>
      ${record.related?.length ? '<h2 class="subheading">سجلات مرتبطة</h2>' + record.related.map(id => row(byId[id], true)).join("") : ""}`;
  }

  function miniGenealogy(record) {
    if (record !== "ali-person") return '<details class="mini-lineage"><summary>لمحة عن النسب</summary><p>لا يوجد تسلسل أبوي موثّق في هذه المعاينة.</p></details>';
    return `<details class="mini-lineage"${params.has("expanded") ? " open" : ""}><summary>لمحة عن النسب</summary>
      ${lineageList()} ${button("افتح شجرة الأنساب الكاملة", "family", "users", "button quiet", record, "mini-family")}</details>`;
  }

  function lineageList() {
    return `<ol>${miniAncestors.map(([title, role, locator, url]) => `<li><strong>${title}</strong><small>${role}</small>
      ${url ? `<a href="${url}" class="text-link" target="_blank" rel="noopener noreferrer">${locator}</a>` : ""}</li>`).join("")}</ol>`;
  }

  function story() {
    const record = byId[path[frame.step]];
    return `
      ${header("من حراء إلى المدينة · ترتيب الاستكشاف", safe(record.title), safe(record.date))}
      <div class="progress-steps" aria-label="خطوات الاستكشاف">${path.map((id, index) =>
        `<button type="button" class="step-dot" aria-label="${safe(byId[id].title)}" ${index === frame.step ? 'aria-current="step"' : ""} data-action="step" data-value="${index}">${arNumber(index + 1)}</button>`).join("")}<span>${arNumber(frame.step + 1)} من ${arNumber(path.length)}</span></div>
      <div class="story-context"><span class="mini-icon">${glyph(record)}</span><p>${safe(record.summary)}</p></div>
      ${record.geography ? `<p class="map-note">${icon("pin")}${safe(record.geography)}</p>` : ""}
      <div class="actions">
        ${button("افتح السجل", "record", "book", "button quiet", record.id, "story-record")}
        ${button("الشواهد", "evidence", "book", "button quiet", record.id, "story-evidence")}
        ${record.type === "journey" ? button("محطات الرحلة", "journey", "route", "button quiet") : ""}
      </div>
      <div class="sheet-actions">
        ${frame.step > 0 ? button("السابق", "step", "back", "button quiet", frame.step - 1) : button("احفظ التقدّم", "remember", "", "button text-button")}
        ${frame.step + 1 < path.length ? button("الخطوة التالية", "step", "arrow", "button primary", frame.step + 1) : button("محطات الرحلة", "journey", "route", "button primary")}
      </div>`;
  }

  function showJourney() {
    const record = byId[stops[frame.stop]];
    return `
      ${header("الهجرة إلى المدينة · " + arNumber(frame.stop + 1) + " من " + arNumber(stops.length), safe(record.title), "محطات مذكورة في المصادر")}
      <p class="reading">${safe(record.summary)}</p>
      <div class="inline-note">${icon("route")} <span>المسار بين المحطات غير مرسوم.<small>التنقّل يغيّر محطة العرض دون إظهار حركة للمسافرين.</small></span></div>
      <div class="actions">${button("شاهد المحطة في المصدر", "evidence", "book", "button quiet", record.id)}</div>
      <div class="sheet-actions">${frame.stop ? button("المحطة السابقة", "stop", "back", "button quiet", frame.stop - 1) : ""}
      ${frame.stop + 1 < stops.length ? button("المحطة التالية", "stop", "arrow", "button primary", frame.stop + 1) : button("العودة إلى القصة", "back", "back", "button primary")}</div>`;
  }

  function evidence() {
    const record = byId[frame.record];
    if (!record) return unavailable();
    return `${header("الشواهد والمصادر", safe(record.title), "القول المعروض وموضعه في المصدر")}
      ${record.sources.map((source, index) => `<article class="source${index === frame.citation ? " active-source" : ""}">
        <div class="source-heading">${icon("book")} <strong><bdi>${safe(source.name)}</bdi></strong></div>
        <p class="muted"><bdi>${safe(source.locator)}</bdi></p><p>${safe(source.summary)}</p>
        <a class="text-link" href="${safe(source.url)}" target="_blank" rel="noopener noreferrer">افتح المصدر ${icon("arrow")}</a>
      </article>`).join("")}
      ${button("العودة إلى السياق السابق", "back", "back", "button quiet")}`;
  }

  function family() {
    if (params.has("mini") && frame.record === "ali-person") return `${header("معاينة وجهة الانتقال", "شجرة الأنساب · علي بن أبي طالب", "مسار الأصول المعروض للمراجعة")}
      <div class="mini-lineage">${lineageList()}</div>${button("العودة إلى السجل", "back", "back", "button quiet")}`;
    return `${header("الشخصيات · الأنساب", "صلة عائلية موثّقة", "خديجة بنت خويلد")}
      <div class="inline-note">${icon("users")} <span>زوجة النبي محمد ﷺ<small>تعرض المعاينة هذه الصلة الواردة في حديث بدء الوحي.</small></span></div>
      <div class="actions">${button("افتح الشاهد", "evidence", "book", "button quiet", "khadija")}</div>`;
  }

  function normalize(value) {
    return value.normalize("NFKC").replace(/[\u064B-\u065F\u0670ـ]/g, "").replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").toLowerCase().trim();
  }

  function searchResults() {
    if (publishedPreview) return [];
    const query = normalize(frame.query);
    return records.filter(record => (!frame.period || record.period === frame.period)
      && (!frame.type || record.type === frame.type)
      && (!query || [record.title, ...(record.aliases ?? []), record.place].some(value => value && normalize(value).includes(query))));
  }

  function searchView() {
    const results = searchResults();
    const options = [[ "", "كل السجلات" ], ...Object.entries(types)];
    const state = params.get("case");
    const messages = {
      waiting: "جارٍ تحميل فهرس السجلات. يمكنك متابعة استكشاف الخريطة.",
      offline: "فهرس البحث غير متاح دون اتصال في هذه الحالة.",
      error: "تعذّر تحميل الفهرس. أعد المحاولة.",
    };
    return `${header("البحث التاريخي", "ابحث في الأطلس", "", "back")}
      <div class="filters">
        <label>نوع السجل<select id="type-filter">${options.map(([value, text]) => `<option value="${value}" ${value === frame.type ? "selected" : ""}>${text}</option>`).join("")}</select></label>
        <label>الحقبة<select id="period-filter"><option value="">كل الحقب</option>${periods.map(period => `<option value="${period.id}" ${period.id === frame.period ? "selected" : ""}>${period.name}</option>`).join("")}</select></label>
      </div>
      <div id="search-results">
        ${messages[state] ? `<p class="inline-note">${safe(messages[state])}</p>${button("أعد المحاولة", "retry", "compass", "button quiet")}`
        : results.length ? '<p class="result-count">' + arNumber(results.length) + ' نتائج في المعاينة</p>' + results.map(item => row(item, true)).join("")
        : '<p class="inline-note">لا توجد نتائج مطابقة. جرّب اسماً آخر أو أزل عوامل التصفية.</p>' + button("امسح التصفية", "reset-filters", "close", "button quiet")}
      </div>`;
  }

  function browse() {
    if (publishedPreview) return unavailable();
    return `${header("من بدء الوحي إلى سنة ٤٠هـ", "استكشف الحقب الست", "اختر حقبة لقراءة مثال من سجلاتها.")}${periods.map(period => {
      const record = byId[period.anchor];
      return `<button class="record-row period-result" data-action="period" data-value="${period.id}" data-focus="browse-${period.id}">
        <span class="mini-icon">${glyph(record)}</span><span class="record-copy"><strong>${period.name}</strong><small>${record.title}</small></span>${icon("arrow")}</button>`;
    }).join("")}`;
  }

  function unavailable() {
    return `${header("العودة إلى الاستكشاف", "هذه الوجهة غير متاحة", "ربما تغيّر السجل أو لم يعد متاحاً في هذه النسخة.")}
      <div class="actions">${button("افتح الأطلس", "home", "map", "button primary")}${button("ابحث عن سجل آخر", "type", "search", "button quiet")}</div>`;
  }

  function render(focus, focusMap = false) {
    if (search.value !== frame.query) search.value = frame.query;
    document.body.dataset.view = frame.view;
    const views = { home, path: story, evidence, family, journey: showJourney, search: searchView, browse,
      unavailable, record: () => recordView(byId[frame.record]), map: () => button("افتح الاكتشاف", "home", "compass", "button reopen") };
    panelContent.innerHTML = views[frame.view]();
    rail.innerHTML = periods.map(period =>
      `<button type="button" data-action="period" data-value="${period.id}" aria-pressed="${frame.period === period.id}"><span aria-hidden="true"></span>${period.name}</button>`).join("");
    const record = frame.view === "path" ? byId[path[frame.step]] : frame.view === "journey" ? byId[stops[frame.stop]]
      : ["record", "evidence"].includes(frame.view) ? byId[frame.record] : undefined;
    const marker = record?.marker ?? "";
    if (focusMap && marker && marker !== highlighted) camera?.focus(marker);
    else if (focusMap) camera?.highlight(marker);
    highlighted = marker;
    if (marker) context = marker;
    if (focus) {
      panel.scrollTop = 0;
      if (focus === "title") document.querySelector("#panel-title")?.focus({ preventScroll: true });
      else if (focus === "search") search.focus();
      else if (focus === "map") document.querySelector('[data-action="map-reset"]').focus();
      else {
        const item = [...root.querySelectorAll("[data-focus]")].find(node => node.dataset.focus === focus);
        if (item && focus === "mini-family") item.closest("details").open = true;
        (item ?? document.querySelector("#panel-title"))?.focus({ preventScroll: true });
      }
    }
  }

  root.addEventListener("click", event => {
    const element = event.target.closest("[data-action]");
    if (!element) return;
    const { action, value } = element.dataset;
    if (publishedPreview && ["path", "journey", "record", "period", "genealogy", "family", "evidence"].includes(action)) {
      enter({ view: "unavailable" });
      return;
    }
    switch (action) {
      case "home": enter({ ...base(), query: "" }); break;
      case "path": enter({ view: "path", step: 0, period: "" }); break;
      case "step": enter({ view: "path", step: Number(value) }, false); break;
      case "journey": enter({ view: "journey", stop: 0 }); break;
      case "stop": enter({ view: "journey", stop: Number(value) }, false); break;
      case "browse": enter({ view: "browse" }); break;
      case "record": enter({ view: "record", record: value }); break;
      case "family": enter({ view: "family", record: value }); break;
      case "genealogy": enter({ view: "family", record: "khadija" }); break;
      case "evidence": enter({ view: "evidence", record: value, citation: 0 }); break;
      case "back": returnTo(); break;
      case "period": enter({ view: "search", period: value, query: "", type: "" }); break;
      case "type": enter({ view: "search", type: value ?? "", period: "", query: "" }, true, "search"); break;
      case "clear-search": enter({ view: "home", query: "", type: "", period: "" }, false, "title", false); break;
      case "reset-filters": enter({ view: "search", query: "", type: "", period: "" }, false, "search"); break;
      case "collapse": enter({ view: "map" }, true, "map", false); break;
      case "map-reset": camera?.reset(); break;
      case "zoom-in": camera?.zoom(0.55); break;
      case "zoom-out": camera?.zoom(-0.55); break;
      case "retry": { const url = new URL(location.href); url.searchParams.delete("case"); location.replace(url); break; }
      case "remember":
        try {
          candidate = { version: 1, stepId: path[frame.step], camera: camera?.camera(), period: frame.period };
          localStorage.setItem(rememberKey, JSON.stringify(candidate));
          notice.textContent = "حُفظ تقدّمك على هذا الجهاز.";
          element.querySelector("span").textContent = "حُفظ التقدّم";
        } catch { notice.textContent = "لا يمكن حفظ التقدّم على هذا الجهاز."; }
        break;
      case "resume": {
        const step = path.indexOf(candidate?.stepId);
        enter(step < 0 ? { view: "unavailable" } : { view: "path", step, period: candidate.period ?? "" });
        if (step >= 0 && cameraValues(candidate.camera)) camera?.restore(candidate.camera);
        break;
      }
      case "forget":
        try { localStorage.removeItem(rememberKey); } catch { /* The preference remains absent from this session. */ }
        candidate = undefined;
        render("title");
        notice.textContent = "مُسح التقدّم.";
        break;
      default: break;
    }
  });

  search.addEventListener("input", () => {
    cursor = -1;
    enter({ view: "search", query: search.value }, frame.view !== "search", "", false);
    notice.textContent = arNumber(searchResults().length) + " نتائج";
  });
  search.addEventListener("focus", () => {
    if (frame.view !== "search") enter({ view: "search" }, true, "", false);
  });
  search.addEventListener("keydown", event => {
    if (!["ArrowDown", "ArrowUp", "Enter"].includes(event.key) || frame.view !== "search") return;
    const options = [...panelContent.querySelectorAll("#search-results .record-row")];
    if (!options.length) return;
    event.preventDefault();
    if (event.key === "Enter") options[cursor >= 0 ? cursor : 0].click();
    else {
      cursor = event.key === "ArrowDown" ? (cursor + 1) % options.length : (cursor <= 0 ? options.length - 1 : cursor - 1);
      options.forEach((option, index) => option.classList.toggle("highlighted", index === cursor));
      options[cursor].scrollIntoView({ block: "nearest" });
      notice.textContent = options[cursor].querySelector("strong").textContent;
    }
  });
  panelContent.addEventListener("change", event => {
    const field = event.target;
    if (field.id !== "type-filter" && field.id !== "period-filter") return;
    frame[field.id === "type-filter" ? "type" : "period"] = field.value;
    const previous = panel.scrollTop;
    render();
    document.getElementById(field.id)?.focus({ preventScroll: true });
    panel.scrollTop = previous;
    stamp(frame, false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && frame.view !== "home") {
      event.preventDefault();
      if (frame.view === "search") {
        search.blur();
        enter({ view: "home", query: "", period: "", type: "" }, false, "title", false);
      } else returnTo();
    }
  });
  addEventListener("popstate", event => {
    frame = event.state?.hmsPreview ?? readLink();
    const storedCamera = frame.camera;
    render(frame.focus || "title");
    if (cameraValues(storedCamera)) camera?.restore(storedCamera);
    camera?.highlight(highlighted);
  });
  stamp(frame, false);
  render();
  import("./map.mjs").then(({ mountMap }) => {
    camera = mountMap(document.querySelector("#atlas-map"), id => enter(publishedPreview
      ? { view: "unavailable" } : { view: "record", record: id }), value => {
      mapStatus.textContent = value === "ready" ? "" : "بعض مربعات التضاريس غير متاحة";
      document.body.dataset.terrain = value;
    });
    if (highlighted) camera.focus(highlighted);
    else if (context) camera.highlight(context);
  }).catch(() => { mapStatus.textContent = "التضاريس غير متاحة. لا يزال البحث متاحاً."; });
  if (remembered && !path.includes(candidate?.stepId)) notice.textContent = "يمكنك مراجعة التقدّم المحفوظ.";
}
