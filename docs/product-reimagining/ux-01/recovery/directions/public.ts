import { searchDiscovery, type DiscoveryResult, type DiscoveryTarget } from "../../../../../src/domain/discovery";
import { categoryNames, confidenceNames, historicalDateText, roleLabels, timelineYearText } from "../../../../../src/domain/history-presentation";
import { relatedEventClaims } from "../../../../../src/domain/history-links";
import { regionEras } from "../../../../../src/domain/regions";
import { capital, featuredEvent, featuredJourney, subjects } from "./fixture";
import { discovery, field, kindLabels, links, periodYear, rows, session, timeline, title, years, type RouteView } from "./core";
import { actions, evidence, icon, link, option, safe, section } from "./ui";

const departure: RouteView = { screen: "atlas", target: "journey", id: featuredJourney };
const role = (value: string) => roleLabels[value] ?? ({ participant: "مشارك", witness: "شاهد", visited: "زار الموضع" })[value] ?? value;
const catalogue = [
  ["character", "people", "تصفّح سير الشخصيات"],
  ["family", "tree", "تتبّع الصلات بين الأجيال"],
  ["event", "calendar", "استكشف الأحداث في زمنها"],
  ["journey", "trail", "شاهد الرحلات على الخريطة"],
  ["place", "pin", "اعثر على مواضع الأحداث"],
  ["compare", "compare", "قارن من شخصيتين إلى أربع"],
];
function directory(kind: string) {
  if (kind === "family") return link({ screen: "tree" }, "الأنساب");
  if (kind === "compare") return link({ screen: "compare" }, "المقارنة");
  return `<a data-nav data-kind="${kind}" href="#discover">${safe(kindLabels[kind])}</a>`;
}
function catalogueCards() {
  return catalogue.map(([kind, symbol, description]) =>
    `<article class="catalogue-card">${icon(symbol, 24)}<div>${directory(kind)}<span>${description}</span></div>${icon("arrow", 16)}</article>`).join("");
}
function searchBox(id: string, value: string, placeholder: string) {
  return `<div class="search-field">${icon("search")}<label class="sr-only" for="${id}">بحث في السجلات</label>
    <input id="${id}" type="search" maxlength="160" placeholder="${placeholder}" value="${safe(value)}" autocomplete="off" dir="auto"></div>`;
}
function connections() {
  return `<div class="connections">
    ${link({ screen: "person", id: subjects[0] }, "سالم بن عاصم", icon("people"), "connection")}
    ${link({ screen: "event", id: featuredEvent }, "مجلس السدر", icon("calendar"), "connection")}
    ${link({ screen: "place", id: capital }, "باب الوادي", icon("pin"), "connection")}
    ${link(departure, "من الوادي إلى الواحة", icon("trail"), "connection")}
    </div>`;
}
export function home() {
  const mainAction = link({ screen: "atlas" }, "افتح الأطلس", icon("arrow"), "primary");
  const intro = `<p>استكشف التاريخ من خلال الأشخاص وأنسابهم، والأحداث في زمنها، والرحلات على خريطة تفاعلية. اتبع الصلات بين السجلات واقرأ شواهدها.</p>`;
  const form = `<form data-home-search class="hero-search">${searchBox("home-query", session.query, "ابحث عن اسم أو حدث أو مكان…")}
    <button class="primary" type="submit">بحث</button></form>`;
  if (field) return `<div class="home-field"><section class="field-hero">
    <div class="field-hero-content"><p class="kicker">الميدان</p><h1>اكتشف التاريخ<br>من مكانه.</h1>${intro}${form}</div>
    <div class="field-map-card"><span>${icon("compass")} الجزيرة العربية وما حولها</span><div><strong>من الوادي إلى الواحة</strong>
      <small>رحلة توضيحية عبر ثلاث محطات</small>${link(departure, "شاهد الرحلة", icon("arrow", 17), "primary")}</div></div>
    </section><div class="field-home-body page"><div class="section-bar"><h2>ابدأ الاستكشاف</h2>${mainAction}</div>
    <div class="catalogue">${catalogueCards()}</div><section class="field-connections"><h2>تابع الصلات في دفتر الوادي</h2>${connections()}</section></div></div>`;
  return `<div class="home-register"><section class="register-hero">
    <div class="register-intro"><p class="kicker">سجلّ التاريخ التفاعلي</p><h1>لكلّ سيرةٍ<br>مكانٌ وزمان.</h1>${intro}
      <div class="button-row">${mainAction}${link({ screen: "discover" }, "تصفّح الفهرس", icon("book", 17), "hero-secondary")}</div>
    </div><figure class="register-image"><img src="/assets/architectural-study.jpg" alt="تصوّر فني لرواق حجري">
      <figcaption>تصوّر معماري · رسم توضيحي</figcaption></figure></section>
    <div class="register-home-body page"><section class="featured"><div><p class="kicker">من دفتر الوادي</p><h2>حكايةٌ في أربعة سجلات</h2></div>${connections()}</section>
    <section class="catalogue-wrap"><div class="section-bar"><h2>فهرس الاستكشاف</h2>${form}</div><div class="catalogue">${catalogueCards()}</div></section></div></div>`;
}

export function periodControls(compact = false) {
  const { year, calendar, mode, category, person, era } = session.period;
  return `<div class="period-controls${compact ? " compact" : ""}">
    <div class="period-years"><label for="period-year">السنة</label><div class="year-step">
      ${actions("السنة السابقة", "year-prev", "‹")}<select id="period-year" data-select="year">
      ${option("", "كل السنوات", year === null ? "" : year)}${years().map(value => option(value, timelineYearText({ calendar, year: value }), year)).join("")}
      </select>${actions("السنة التالية", "year-next", "›")}</div></div>
    <label>التقويم<select data-select="calendar" id="period-calendar">${option("hijri", "هجري", calendar)}${option("gregorian", "ميلادي", calendar)}</select></label>
    <label>طريقة العرض<select data-select="mode" id="period-mode">${option("historical-progress", "تراكمي", mode)}${option("year-snapshot", "السنة فقط", mode)}</select></label>
    <label>الفئة<select data-select="category" id="period-category">${option("", "كل الفئات", category)}${["political", "other", "migration"].map(key => option(key, categoryNames[key], category)).join("")}</select></label>
    <label>الشخصية<select data-select="period-person" id="period-person">${option("", "كل الشخصيات", person)}${subjects.map(id => option(id, title({ screen: "person", id }), person)).join("")}</select></label>
    <label>الفترة<select data-select="era" id="period-era">${option("", "كل الفترات", era)}${regionEras(rows.regions).map(([key, name]) => option(key, name.ar, era)).join("")}</select></label></div>`;
}
function targetView(target: DiscoveryTarget): RouteView {
  switch (target.kind) {
    case "character": return { screen: "person", id: target.id };
    case "journey": return { screen: "atlas", target: "journey", id: target.id };
    case "period": return { screen: "region", id: target.id };
    case "family": return { screen: "tree" };
    default: return { screen: target.kind, id: target.id };
  }
}
function entryCards(entries: { target: DiscoveryTarget; label: { ar: string }; detail?: string; unlocated?: boolean; matched?: string;
  date?: string; timing?: DiscoveryResult["timing"] }[]) {
  return entries.map(row => {
    const href = targetView(row.target);
    const source = row.target.kind === "family" ? `data-claim="${safe(row.target.claim ?? "")}"` : "";
    const details = [row.date, row.detail, row.unlocated ? "موضع غير محدد" : "", row.matched ? `تطابق: ${row.matched}` : "", row.timing === "estimated" ? "عرض زمني تقريبي" : ""].filter(Boolean);
    return `<article class="directory-card">${link(href, row.label.ar, icon("arrow", 17), "directory-link").replace("data-nav", "data-nav " + source)}
      <small>${kindLabels[row.target.kind]}${details.length ? " · " + safe(details.join(" · ")) : ""}</small></article>`;
  }).join("");
}
export function discoveryResults() {
  const active = new Set(timeline().events.map(({ record }) => record.id));
  const eligible = (target: DiscoveryTarget) => target.kind !== "event" ||
    (session.scope === "undated" ? timeline().undatedEvents.some(({ record }) => record.id === target.id) :
      session.scope === "all" ? rows.events.some(event => event.id === target.id && (!session.period.category || event.category === session.period.category)) :
        active.has(target.id));
  const entries = session.query.trim() ? searchDiscovery(discovery, session.query, { year: periodYear(), currentOnly: session.currentOnly })
    : [...discovery.entries.values()].filter(row => row.target.kind !== "family" || session.kind === "family");
  const filtered = entries.filter(row => (session.kind === "all" || row.target.kind === session.kind) && eligible(row.target));
  const labeled = filtered.map(row => ({ ...row, date: row.dates[0] && historicalDateText(row.dates[0]) }));
  return `<div class="results-head"><h2>${session.kind === "all" ? "نتائج الفهرس" : kindLabels[session.kind]}</h2>
    <span role="status">${filtered.length} سجل</span></div>
    ${filtered.length ? `<div class="directory-grid">${entryCards(labeled)}</div>`
      : `<div class="empty"><strong>لا توجد نتائج بهذه الخيارات</strong><p>جرّب اسمًا آخر أو وسّع نطاق البحث.</p>${actions("مسح البحث والمرشحات", "clear-search")}</div>`}`;
}
export function discover() {
  const filters = `<div class="filter-card"><h2>زمن الأحداث</h2>${periodControls()}
    <label>نطاق السجلات<select id="event-scope" data-select="scope">${option("dated", "ضمن العرض الزمني", session.scope)}
      ${option("undated", "غير مؤرّخة", session.scope)}${option("all", "كل الأحداث", session.scope)}</select></label>
    <label class="check"><input type="checkbox" id="current-only" data-select="current" ${session.currentOnly ? "checked" : ""}> البحث في السنة المحددة فقط</label></div>`;
  return `<div class="page directory"><header class="workspace-head"><div><p class="kicker">الأشخاص والأحداث والأماكن</p><h1>الفهرس التاريخي</h1></div>
    ${link({ screen: "atlas" }, "الأطلس", icon("compass"), "soft")}</header>
    <div class="directory-tools">${searchBox("directory-query", session.query, "مثال: ابن الوادي أو مجلس السدر")}
    <label class="sr-only" for="discovery-kind">نوع السجل</label><select data-select="kind" id="discovery-kind">
      ${Object.entries(kindLabels).map(([value, name]) => option(value, name, session.kind)).join("")}</select></div>
    ${field ? `<details class="directory-filters"><summary>خيارات الفترة والتصفية</summary>${filters}</details>
      <section id="directory-results">${discoveryResults()}</section>`
      : `<div class="directory-layout"><details class="directory-filters" open><summary>خيارات الفترة والتصفية</summary>${filters}</details>
      <section id="directory-results">${discoveryResults()}</section></div>`}</div>`;
}

function personPage(id: string) {
  const person = links.people.get(id)!;
  const participants = links.participantsByPerson.get(id) ?? [];
  const places = links.placesByPerson.get(id) ?? [];
  const journeys = rows.routes.filter(route => route.personId === id);
  const family = (rows["relationship-claims"] ?? []).filter(claim => claim.fromPersonId === id || claim.toPersonId === id);
  const biog = `<section class="record-section"><h2>السيرة</h2><p>${safe(person.biography?.ar ?? "لا سيرة محفوظة في هذه العينة.")}</p>
    ${person.profile?.birth ? `<p>${safe(historicalDateText(person.profile.birth.date))}</p>` : "<p class='muted'>لم تُسجّل تواريخ الميلاد والوفاة في العينة.</p>"}
    ${evidence(person.biographyCitationIds ?? person.citationIds)}</section>`;
  const tracks = section("الرحلات", journeys.map(route => link({ screen: "atlas", target: "journey", id: route.id }, route.title.ar)));
  const relations = section("الأنساب", [
    `<a href="#tree" data-nav data-root="${safe(id)}">افتح شجرة هذه الشخصية <small>${family.length} شاهد علاقة</small></a>`,
  ]);
  const activity = section("الأحداث", participants.map(row => link({ screen: "event", id: row.eventId }, links.events.get(row.eventId)!.title.ar)
    + `<small>${safe(role(row.role))}</small>`));
  const geography = section("الأماكن", places.map(row => link({ screen: "place", id: row.locationId }, links.places.get(row.locationId)!.name.ar)
    + `<small>${safe(role(row.role))}</small>`));
  const media = `<section class="record-section"><h2>الوسائط</h2><div class="media-fallback" role="img" aria-label="رمز باسم الشخصية">${safe(person.name.ar.slice(0, 1))}</div>
    <p class="muted">لا صورة معتمدة لهذه الشخصية في العرض.</p></section>`;
  return `<div class="record-grid">${field ? activity + tracks + geography + biog + relations + media : biog + relations + activity + geography + tracks + media}</div>`;
}
function eventPage(id: string) {
  const event = links.events.get(id)!;
  const participants = links.participantsByEvent.get(id) ?? [];
  const locations = links.placesByEvent.get(id) ?? [];
  const journeys = [...new Set((links.routesByEvent.get(id) ?? []).map(row => row.routeId))];
  const summary = `<section class="record-section"><h2>سياق الحدث</h2><p>${safe(event.summary.ar)}</p>
    <p>${safe(event.detail?.ar ?? "")}</p><p class="muted">تاريخ المصدر · ${safe(event.date.originalText ?? historicalDateText(event.date))}</p>${evidence(event.citationIds)}</section>`;
  const people = section("المشاركون", participants.map(row => link({ screen: "person", id: row.personId }, links.people.get(row.personId)!.name.ar)
    + `<small>${safe(role(row.role))}</small>`));
  const places = section("المواضع", locations.map(row => link({ screen: "place", id: row.locationId }, links.places.get(row.locationId)!.name.ar)));
  const related = section("الأحداث المتصلة", relatedEventClaims(links, id).map(row => {
    const other = row.fromEventId === id ? row.toEventId : row.fromEventId;
    return link({ screen: "event", id: other }, links.events.get(other)!.title.ar) + evidence(row.citationIds);
  }));
  const routes = section("الرحلات", journeys.map(route => link({ screen: "atlas", id: route, target: "journey" },
    rows.routes.find(row => row.id === route)!.title.ar)));
  return `<div class="record-grid">${field ? places + people + summary + routes + related : summary + people + related + places + routes}</div>`;
}
function locationPage(view: RouteView) {
  const id = view.id!;
  const item = view.screen === "place" ? links.places.get(id)! : links.regions.get(id)!;
  const events = view.screen === "place" ? (links.eventsByPlace.get(id) ?? []).map(row => links.events.get(row.eventId)!) : (links.eventsByRegion.get(id) ?? []).map(row => links.events.get(row.eventId)!);
  return `<div class="record-grid"><section class="record-section"><h2>الموضع والشواهد</h2><p>${safe(item.notes?.ar ?? "")}</p>
    <p class="muted">${confidenceNames[item.confidence]}${!item.geometry ? " · دون هندسة مرسومة" : ""}</p>${evidence(item.citationIds)}</section>
    ${section("الأحداث المرتبطة", events.map(event => link({ screen: "event", id: event.id }, event.title.ar)))}
    ${view.screen === "place" ? section("الشخصيات المرتبطة", (links.peopleByPlace.get(id) ?? []).map(row =>
      link({ screen: "person", id: row.personId }, links.people.get(row.personId)!.name.ar))) : ""}</div>`;
}
export function record(view: RouteView) {
  const id = view.id!;
  const target = view.screen === "person" ? undefined : view.screen as "event" | "place" | "region";
  const event = links.events.get(id);
  const subtitle = event ? historicalDateText(event.date) + " · " + (categoryNames[event.category] ?? event.category) :
    view.screen === "person" ? links.people.get(id)?.aliases[0]?.ar ?? "شخصية في دفتر الوادي" : "سجل جغرافي توضيحي";
  return `<div class="page record-page"><header class="record-head"><div><p class="kicker">${safe(subtitle)}</p><h1>${safe(title(view))}</h1></div>
    <div class="button-row">${target ? link({ screen: "atlas", target, id, fit: true }, "اعرض على الخريطة", icon("pin", 17), "primary")
      : actions("إضافة إلى المقارنة", "add:" + id, icon("compare", 17) + " أضف للمقارنة")}</div></header>
      ${view.screen === "person" ? personPage(id) : view.screen === "event" ? eventPage(id) : locationPage(view)}</div>`;
}

