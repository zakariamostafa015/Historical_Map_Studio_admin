const params = new URLSearchParams(location.search);
const studio = params.get("view") === "studio";
const mode = params.get("case");
const rosters = {
  hijrah: ["prophet-muhammad", "abu-bakr-al-siddiq"],
  four: ["prophet-muhammad", "abu-bakr-al-siddiq", "asma-bint-abi-bakr", "ali-ibn-abi-talib"],
  siege: ["uthman-ibn-affan", "ali-ibn-abi-talib", "hasan-ibn-ali"],
  abyssinia: ["uthman-ibn-affan", "ruqayya-bint-muhammad"],
  saqifa: ["abu-bakr-al-siddiq", "umar-ibn-al-khattab", "saad-ibn-ubada"],
  empty: [],
};
const focusEvents = { hijrah: "event-hijrah-to-medina", four: "event-hijrah-to-medina",
  siege: "event-uthman-siege", abyssinia: "event-abyssinia", saqifa: "event-saqifa" };
let example = Object.hasOwn(rosters, params.get("roster")) ? params.get("roster") : studio ? "siege" : "hijrah";
let ids = [...rosters[example]];
let data;
let scope = "working";
let sharedOnly = false;
let removeCitation = false;
let opener;
let pending;
let simulateError = mode === "error";
const $ = selector => document.querySelector(selector);
const html = (value = "") => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const localize = number => number.toLocaleString("ar-EG");
const person = id => data.people.find(row => row.id === id);
const name = id => html(person(id)?.name ?? id);
const identifier = id => html(id);
const numbers = /d/g;
const sourceDate = date => html(date.replace(numbers, digit => localize(Number(digit))));
const scopeText = { working: "نسخة العمل", saved: "المسودة المحفوظة", published: "النسخة المنشورة" };
const modal = $("#dialog");
const proofById = new Map();

if (studio) {
  $("#context").textContent = "الاستوديو / السجلات / معاينة المقارنة";
  $("#title").textContent = "أثر السجل على المقارنة";
  $("#visitor-link").removeAttribute("aria-current");
  $("#studio-link").setAttribute("aria-current", "page");
}

function token(id) {
  const row = person(id);
  const color = /^#[0-9a-f]{6}$/i.test(row?.color) ? row.color : "#1f7566";
  return `<span class="person"><span class="medallion" aria-hidden="true" style="--person:${color}">${html(row?.name.replace(/^ال/u, "").charAt(0) ?? "")}</span><bdi>${name(id)}</bdi></span>`;
}

function proofButton(proof, label = "الشاهد") {
  if (!proof.length) return '<small>لا يوجد استشهاد مسجّل</small>';
  const key = proof.map(row => row.id).join(",");
  proofById.set(key, proof);
  return `<button type="button" class="quiet" data-proof="${html(key)}">${label}</button>`;
}

function renderRoster() {
  $("#roster").innerHTML = `<div class="roster-line">
    <ul class="roster-list" style="--columns:${Math.max(2, ids.length)}">${ids.map(id => `<li>${token(id)}</li>`).join("")}</ul>
    <button type="button" class="primary" data-manage>إدارة القائمة · ${localize(ids.length)} من ٤</button>
  </div>`;
}

function roleCell(event, id) {
  const roles = event.participants.filter(row => row.personId === id);
  if (!roles.length) return `<div class="cell unavailable">${token(id)}<p class="muted">لا يوجد دور مسجّل في هذا الحدث.</p></div>`;
  return `<div class="cell">${token(id)}${roles.map(row => {
    const altered = studio && scope === "working" && removeCitation && row.id === "ux07-uthman-siege-ali";
    return `<small>${html(row.role)}</small><div class="actions">${proofButton(altered ? [] : row.proof)}
      ${studio ? `<button type="button" class="quiet" data-edit="${identifier(row.id)}">فتح المساهم</button>` : ""}</div>`;
  }).join("")}</div>`;
}

function eventCard(event) {
  return `<article class="record" data-record="${identifier(event.id)}">
    <div class="record-head"><h3>${html(event.title)}</h3><span class="pill">${event.shared ? "حدث مشترك" : "شخصية واحدة"}</span></div>
    <small>${sourceDate(event.date)}${event.place.filter(place => !place.located).map(place => ` · ${html(place.title)} بلا إحداثيات`).join("")}</small>
    <div class="cells" style="--columns:${ids.length}">${ids.map(id => roleCell(event, id)).join("")}</div>
  </article>`;
}

function relationCard(link) {
  return `<article class="record stack"><small>${link.type === "spouse" ? "صلة زوجية مروية" : "صلة أبوة موثّقة في بيانات العرض"}</small>
    <div class="person">${token(link.from)}<span aria-hidden="true">${link.type === "spouse" ? "↔" : "←"}</span>${token(link.to)}</div>
    <div class="actions">${proofButton(link.proof, "شاهد الصلة")}</div></article>`;
}

function renderReading() {
  proofById.clear();
  const status = $("#status");
  status.innerHTML = mode === "offline" ? '<div class="callout">عرض محلي دون اتصال · اقتصر على البيانات المحفوظة في هذا المثال.</div>' : "";
  const focused = focusEvents[example];
  const events = data.events.toSorted((a, b) => Number(b.id === focused) - Number(a.id === focused) || Number(b.shared) - Number(a.shared));
  const shown = sharedOnly ? events.filter(event => event.shared) : events;
  const other = shown.slice(2);
  const ancestors = data.ancestors.filter(row => row.distinct);
  const counts = data.events.filter(event => event.shared).length;
  status.innerHTML += studio ? `<section class="panel scope-panel" aria-label="نطاق المعاينة">
    <div class="tabs">${Object.entries(scopeText).map(([key, value]) => `<button type="button" class="scope" data-scope="${key}"
      aria-pressed="${key === scope}">${value}</button>`).join("")}</div>
    <p class="muted">${scope === "working" ? "معاينة العمل · المراجعة الأساسية ٠" : "المراجعة ٠ · محاكاة النطاق"}</p>
    ${removeCitation ? `<p class="callout">${scope === "working" ? "تعديل محلي غير محفوظ · استشهاد واحد ناقص في دور علي." : "هذا النطاق يستخدم الشاهد المسجّل. التعديل معزول في نسخة العمل."}</p>` : ""}
  </section>` : "";
  $("#content").innerHTML = ids.length < 2 ? `<section class="panel record"><h2>اختر شخصيتين لعرض المقارنة</h2>
    <div class="actions"><button class="primary" data-example="hijrah">افتح مثال الهجرة</button></div></section>`
    : `<div class="reading-grid">
      <div class="stack">
        <section id="events" class="panel section">
          <div class="section-head"><h2>الأحداث</h2>
          <button type="button" class="quiet" data-shared aria-pressed="${sharedOnly}">الأحداث المشتركة فقط</button></div>
          ${shown.length ? shown.slice(0, 2).map(eventCard).join("") : '<p class="muted">لا توجد أحداث مشتركة مسجّلة لهذه القائمة.</p>'}
          ${other.length ? `<details class="record"><summary>أحداث إضافية · ${localize(other.length)}</summary>${other.map(eventCard).join("")}</details>` : ""}
        </section>
        <section id="kinship" class="panel section">
          <h2>القرابة والنسب</h2>
          ${data.direct.map(relationCard).join("") || '<p class="muted">لا توجد صلة مباشرة موثّقة بين المختارين في هذه البيانات.</p>'}
          ${ancestors.length ? ancestors.map(row => `<article class="record"><h3>${name(row.id)}</h3>
            ${row.paths.flatMap(path => path.map(edge => `<p>${name(edge.from)} ← ${name(edge.to)} ${proofButton(edge.proof)}</p>`)).join("")}</article>`).join("")
            : '<p class="muted">لا يظهر سلف مشترك فوق الشخصيات المختارة في الروابط المتاحة.</p>'}
        </section>
        <section id="places" class="panel section">
          <h2>الأماكن</h2>
          ${data.places.map(place => `<article class="record"><h3>${html(place.title)}</h3><small>${place.people.map(name).join("، ")}${place.located ? "" : " · بلا إحداثيات"}</small></article>`).join("")
            || '<p class="muted">لا توجد ارتباطات أماكن مسجّلة للشخصيات المختارة.</p>'}
        </section>
        <section id="journeys" class="panel section">
          <h2>الرحلات</h2>
          ${data.journeys.map(row => `<article class="record"><h3>${html(row.title)}</h3>
          <p><small>${name(row.personId)} · ${sourceDate(row.date)}${row.gap ? " · محطات بلا خط مرسوم" : ""}</small></p>${proofButton(row.proof)}</article>`).join("")
            || '<p class="muted">لا توجد رحلات ظاهرة للشخصيات المختارة.</p>'}
        </section>
      </div>
      <aside class="rail stack"><section class="panel stack">
        <h2>ملخّص المقارنة</h2>
        <p>أحداث مشتركة <strong>${localize(counts)}</strong> · رحلات مسجّلة <strong>${localize(data.journeys.length)}</strong></p>
        <nav class="jump" aria-label="أقسام المقارنة">
          <a class="action" href="#events">الأحداث</a><a class="action" href="#kinship">النسب</a><a class="action" href="#places">الأماكن</a><a class="action" href="#journeys">الرحلات</a>
        </nav>
      </section>
      <details class="panel"><summary>أمثلة من السجل</summary><div class="stack">
        <button data-example="hijrah">الهجرة</button><button data-example="four">الهجرة · أربع شخصيات</button>
        <button data-example="siege">حصار عثمان</button><button data-example="saqifa">السقيفة</button><button data-example="abyssinia">الحبشة</button>
      </div></details></aside>
    </div>`;
}

async function load() {
  pending?.abort();
  const request = new AbortController();
  pending = request;
  $("#status").innerHTML = '<p class="callout" role="status">جارٍ تحميل المقارنة…</p>';
  try {
    if (simulateError) throw new Error("Simulated error");
    const response = await fetch("/comparison?ids=" + encodeURIComponent(ids.join(",")), { signal: request.signal });
    if (!response.ok) throw new Error("Failed to fetch");
    data = await response.json();
    ids = data.selected;
    renderRoster();
    renderReading();
  } catch {
    if (request.signal.aborted) return;
    $("#status").innerHTML = '<p class="callout error" role="alert">تعذّر تحميل المقارنة. <button data-retry>أعد المحاولة</button></p>';
  }
}

function openDialog(title, body, button) {
  if (!modal.open) opener = button;
  modal.innerHTML = `<form method="dialog"><div class="section-head"><h2 id="dialog-title">${title}</h2>
    <button aria-label="إغلاق" value="cancel">إغلاق</button></div>${body}</form>`;
  if (!modal.open) modal.showModal();
}

function manage(button) {
  openDialog("إدارة قائمة المقارنة", `${ids.map((id, index) => `<div class="section-head">${token(id)}
    <div class="actions"><button type="button" data-replace="${index}">استبدال</button><button type="button" data-remove="${index}">إزالة</button></div></div>`).join("")}
    <button type="button" class="primary" data-add ${ids.length === 4 ? "disabled" : ""}>إضافة شخصية</button>
    ${ids.length === 4 ? '<p class="muted">بلغت القائمة أربع شخصيات. يمكنك استبدال واحدة.</p>' : ""}`, button);
}

function choose(position, button) {
  openDialog(position === ids.length ? "إضافة شخصية" : "استبدال " + name(ids[position]), `
    <label>الاسم أو اللقب<input id="person-search" type="search" autofocus></label>
    <div class="stack" id="choices" data-position="${position}"></div>`, button);
  renderChoices("");
  $("#person-search").focus();
}

function renderChoices(query) {
  const target = $("#choices");
  const matches = data.people.filter(row => !ids.includes(row.id) &&
    [row.name, ...row.aliases].some(value => value.includes(query.trim())));
  target.innerHTML = matches.map(row => `<button type="button" class="quiet" data-person="${identifier(row.id)}">${name(row.id)}</button>`).join("")
    || '<p class="muted">لا توجد أسماء مطابقة.</p>';
}

modal.addEventListener("close", () => (opener?.isConnected ? opener : $("[data-manage]"))?.focus());
modal.addEventListener("input", event => {
  if (event.target.id === "person-search") renderChoices(event.target.value);
});
document.addEventListener("click", async event => {
  const button = event.target.closest("button");
  if (!button) return;
  const action = button.dataset;
  if ("retry" in action) { simulateError = false; await load(); }
  if ("shared" in action) {
    sharedOnly = !sharedOnly;
    renderReading();
    $("[data-shared]")?.focus();
  }
  if (action.example) { example = action.example; ids = [...rosters[example]]; sharedOnly = false; await load(); }
  if (action.scope) { scope = action.scope; renderReading(); $(`[data-scope="${scope}"]`)?.focus(); }
  if ("manage" in action) manage(button);
  if ("add" in action) choose(ids.length, button);
  if (action.replace !== undefined) choose(Number(action.replace), button);
  if (action.remove !== undefined) { ids.splice(Number(action.remove), 1); modal.close(); await load(); $("[data-manage]").focus(); }
  if (action.person) {
    ids[Number($("#choices").dataset.position)] = action.person;
    modal.close();
    await load();
    $("[data-manage]").focus();
  }
  if (action.proof) openDialog("الشواهد والمصادر", proofById.get(action.proof).map(row =>
    `<article class="proof"><h3>${html(row.title)}</h3><small>${html(row.locator)}</small><p>${html(row.claim)}</p></article>`).join(""), button);
  if (action.edit) {
    const row = data.events.flatMap(item => item.participants).find(item => item.id === action.edit);
    const isExample = row.id === "ux07-uthman-siege-ali";
    openDialog("السجل المساهم", `<p>${name(row.personId)} · ${html(row.role)}</p>
      <p class="muted">${row.proof.map(item => html(item.locator)).join(" · ")}</p>
      ${isExample ? `<button type="button" data-draft>${removeCitation ? "أعد الشاهد في نسخة العمل" : "جرّب إزالة الشاهد من نسخة العمل"}</button>` : ""}
      <small>محاكاة محلية · لا حفظ أو نشر</small>`, button);
  }
  if ("draft" in action) { removeCitation = !removeCitation; scope = "working"; modal.close(); renderReading(); $("[data-scope=working]").focus(); }
});

await load();
