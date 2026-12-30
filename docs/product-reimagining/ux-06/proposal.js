const select = id => document.getElementById(id);
const all = query => [...document.querySelectorAll(query)];
const compact = matchMedia("(max-width: 540px)");
const stack = matchMedia("(max-width: 950px)");
const escape = text => String(text).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
const medallion = letter => `<span class="medallion mini" aria-hidden="true">${letter}</span>`;

const family = {
  ur: ["عمر بن الخطاب", "الشخصية المختارة", "ع", "أبو حفص"],
  father: ["الخطاب بن نفيل", "الأب", "خ"],
  mother: ["حنتمة", "الأم", "ح"],
  ancestor: ["نفيل", "والد الخطاب", "ن"],
  spouse: ["زينب بنت مظعون بن حبيب", "زواج", "ز"],
  hafsa: ["حفصة بنت عمر", "الابنة", "ح"],
  abd: ["عبد الله بن عمر", "الابن", "ع"],
  abdrahman: ["عبد الرحمن الأكبر", "الابن", "ع"],
};
const source195 = "https://almutun.ai/book/9783/4/195";
const source198 = "https://almutun.ai/book/9783/4/198";
const istiab = "https://ayatq.com/shamela/book/12288/1136";
const tabari = "تاريخ الرسل والملوك · الطبري";
const evidence = {
  father: ["الخطاب بن نفيل أبٌ لعمر", tabari, "ج ٤، ص ١٩٥", "يرد اسم الخطاب والدًا لعمر في سلسلة نسبه.", source195],
  mother: ["حنتمة أمٌّ لعمر", tabari, "ج ٤، ص ١٩٥", "يذكر الخبر حنتمة أمًّا لعمر. ترد أقوال منفصلة في اسم والدها.", source195],
  ancestor: ["نفيل أبٌ للخطاب", tabari, "ج ٤، ص ١٩٥", "تضع سلسلة النسب نفيلًا والدًا للخطاب.", source195],
  spouse: ["زواج عمر وزينب بنت مظعون", tabari, "ج ٤، ص ١٩٨", "يضع الخبر الزواج في الجاهلية من دون يوم أو سنة محددة.", source198],
  hafsa: ["عمر أبٌ لحفصة", tabari, "ج ٤، ص ١٩٨", "يذكر الخبر حفصة بين أبناء عمر وزينب بنت مظعون.", source198],
  abd: ["عمر أبٌ لعبد الله", tabari, "ج ٤، ص ١٩٨", "يذكر الخبر عبد الله بين أبناء عمر وزينب بنت مظعون.", source198],
  abdrahman: ["عمر أبٌ لعبد الرحمن الأكبر", tabari, "ج ٤، ص ١٩٨", "يذكر الخبر عبد الرحمن الأكبر بين أبناء عمر وزينب بنت مظعون.", source198],
};
const sourceCard = (title, source, locator, meaning, url) => `<article><h3>${title}</h3><p>${meaning}</p><p class="muted">${source} · <bdi>${locator}</bdi></p><a href="${url}" target="_blank" rel="noreferrer">افتح نص المصدر في نافذة جديدة</a></article>`;
let mode = compact.matches ? "list" : "tree";
let expanded = false;
let subject = "umar";
let highlighted = "";
let opener;
let scenario = "ready";

function node(key) {
  const [name, role, letter] = family[key];
  const central = key === "ur";
  const branch = key === "father" ? `<button class="branch-toggle" data-expand aria-expanded="${expanded}" aria-label="${expanded ? "طي" : "توسيع"} فرع الخطاب">${expanded ? "طي الفرع" : "توسيع الفرع"}</button>` : "";
  return `<div class="node${central ? " current" : ""}${highlighted === key ? " highlight" : ""}" id="node-${key}" tabindex="-1">${medallion(letter)}<div class="node-content"><small>${role}</small><strong><bdi>${name}</bdi></strong>${central ? "" : `<button data-open="${key}" aria-label="عرض دليل ${name}">عرض الدليل</button>`}</div>${branch}</div>`;
}

function renderFamily() {
  const tree = mode === "tree";
  const empty = subject === "saad" || scenario === "empty";
  const restricted = scenario === "restricted";
  all("[data-mode]").forEach(button => button.setAttribute("aria-pressed", button.dataset.mode === mode));
  select("subject").textContent = subject === "umar" ? family.ur[0] : "سعد بن عبادة";
  select("profile-title").textContent = select("subject").textContent;
  document.querySelector(".identity .medallion").textContent = subject === "umar" ? "ع" : "س";
  select("controls").hidden = empty;
  select("center").hidden = !tree;
  select("fit").hidden = !tree;
  select("legend").hidden = empty;
  document.querySelectorAll(".context [data-open]").forEach(button => button.hidden = empty);
  select("context-copy").textContent = empty ? "لا توجد أدلة قرابة في هذا المثال للنسخة الحالية." : "اختر دليلًا من الشجرة أو القائمة لقراءة الرواية وموضعها في المصدر.";
  const dispute = `<button class="graph-dispute" data-open="dispute">قولان حول والد حنتمة</button>`;
  const derived = `<button data-open="path">المسار إلى نفيل</button>`;
  const group = (title, keys, extra = "") => `<section class="group"><h3>${title}</h3>${keys.map(node).join("")}${extra}</section>`;
  const treeContent = `<div class="tree" id="branch-viewport" tabindex="0" aria-label="رسم العائلة من أعلى إلى أسفل">
    ${expanded ? `<div class="rank ancestor-rank">${node("ancestor")}</div><div class="connector ancestor-connector" aria-hidden="true"></div>` : ""}
    <div class="rank">${node("father")}${node("mother")}</div><div class="parent-rails" aria-hidden="true"></div>
    <div class="rank tree-center">${node("ur")}</div><div class="parent-rails children-rails" aria-hidden="true"></div>
    <div class="rank">${node("hafsa")}${node("abd")}${node("abdrahman")}</div>
    <div class="tree-extra"><button id="node-spouse" data-open="spouse">الزوجة المذكورة · زينب بنت مظعون</button>${dispute}${expanded ? derived : ""}</div></div>`;
  const listContent = `<div class="list">${group("الوالدان", ["father","mother"], dispute)}${expanded ? group("جيل سابق", ["ancestor"], derived) : ""}${group("الشخصية المختارة والزواج", ["ur","spouse"])}${group("الأبناء", ["hafsa","abd","abdrahman"])}</div>`;
  select("lineage").innerHTML = empty
    ? `<div class="empty"><h3>لا توجد صلة والدية موثّقة في بيانات المثال</h3><p class="muted">يمكنك العودة إلى الملف لاستكشاف السيرة والمصادر المتاحة.</p></div>`
    : `${restricted ? '<p class="notice">شارة اسمية · الوسيط مقيّد ولا تُضمّن صورته.</p>' : ""}${tree ? treeContent : listContent}`;
}

function setMode(next) {
  mode = next;
  renderFamily();
  select("announcement").textContent = next === "tree" ? "تم عرض الشجرة" : "تم عرض قائمة القرابة";
}

function findPerson() {
  const query = normalize(select("search").value);
  const result = select("results");
  result.hidden = !query;
  const matches = Object.entries(family).filter(([, row]) => normalize(`${row[0]} ${row[3] ?? ""}`).includes(query))
    .sort(([, a], [, b]) => Number(normalize(b[0]) === query) - Number(normalize(a[0]) === query));
  result.innerHTML = matches.length ? matches.map(([key, row]) => `<button data-result="${key}">${row[0]}</button>`).join("") : '<p role="status">لا توجد نتائج مطابقة.</p>';
}

function normalize(value) {
  return value.trim().replace(/[\u064b-\u065f\u0640]/g, "").replace(/[أإآ]/g, "ا");
}

function moveTo(key) {
  if (key === "ancestor") expanded = true;
  highlighted = key;
  renderFamily();
  const target = select(`node-${key}`);
  target?.classList.add("highlight");
  target?.focus({ preventScroll: true });
  if (target) target.scrollIntoView({block:"nearest", inline:"center", behavior:"instant"});
  select("announcement").textContent = `تم تحديد ${family[key][0]}`;
}

function openDetail(title, content, trigger) {
  opener = trigger;
  select("detail-title").textContent = title;
  select("detail-body").innerHTML = content;
  history.pushState({ genealogyDetail:true }, "", "#detail");
  select("detail").showModal();
  select("detail-title").focus();
}

function closeDetail() {
  if (history.state?.genealogyDetail) history.back();
  else if (select("detail").open) select("detail").close();
}

window.addEventListener("popstate", () => {
  if (select("detail").open && !history.state?.genealogyDetail) select("detail").close();
});
select("detail").addEventListener("close", () => opener?.focus());
select("detail").addEventListener("cancel", event => { event.preventDefault(); closeDetail(); });
select("detail-close").onclick = closeDetail;
if (location.hash === "#detail") history.replaceState(null, "", location.pathname + location.search);

function familyEvidence(key, trigger) {
  if (key === "dispute") {
    openDetail("قولان حول والد حنتمة", `<p>يخص الخلاف والد حنتمة. تظل صلتها بعمر ظاهرة في الشجرة.</p>
      ${sourceCard("هاشم بن المغيرة", tabari, "ج ٤، ص ١٩٥", "يسميه الطبري في خبر نسب عمر. يوافقه ابن عبد البر في هذا التحديد.", source195)}
      ${sourceCard("هشام بن المغيرة", "الاستيعاب · ابن عبد البر", "ج ٣، ص ١١٤٤، ترجمة ١٨٧٨", "ينقل ابن عبد البر هذا القول عن طائفة ويردّه. يبقى القولان خارج حساب مسار النسب في هذا العرض.", istiab)}`, trigger);
  } else if (key === "path") {
    openDetail("مسار نسب مستنتج إلى نفيل", `<p>تعتمد قراءة «جدّ» في هذا المثال على صلتين منفصلتين. لكل صلة دليلها.</p>${sourceCard(...evidence.ancestor)}${sourceCard(...evidence.father)}`, trigger);
  } else {
    const [title, ...rest] = evidence[key];
    openDetail(title, sourceCard(title, ...rest), trigger);
  }
}

function openScreen(screen) {
  const studio = screen === "studio";
  select("visitor").hidden = studio;
  select("studio").hidden = !studio;
  select("brand").textContent = studio ? "استوديو الخرائط التاريخية" : "مستكشف التاريخ الإسلامي";
  all("[data-screen]").forEach(button => button.setAttribute("aria-pressed", button.dataset.screen === screen));
  if (studio) { renderEditor(); select("studio-title").focus(); }
  else if (!select("genealogy").hidden) select("subject").focus();
}

select("profile-open").onclick = () => {
  select("genealogy").hidden = true;
  select("profile").hidden = false;
  select("profile-title").focus();
};
select("family-open").onclick = () => {
  select("profile").hidden = true;
  select("genealogy").hidden = false;
  select("subject").focus();
};
select("person-change").onclick = () => {
  const options = select("person-options");
  options.hidden = !options.hidden;
  if (!options.hidden) options.querySelector("button").focus();
};
select("search").addEventListener("input", findPerson);
select("search").addEventListener("keydown", event => {
  if (event.key === "Escape") select("results").hidden = true;
  if (event.key === "ArrowDown") {
    event.preventDefault();
    select("results").querySelector("button")?.focus();
  }
});
select("center").onclick = () => moveTo("ur");
select("fit").onclick = () => {
  const tree = select("branch-viewport");
  tree.classList.toggle("fitted");
  select("fit").setAttribute("aria-pressed", tree.classList.contains("fitted"));
  tree.scrollTop = 0;
  tree.scrollLeft = 0;
  select("announcement").textContent = "تم تغيير كثافة العرض لاستيعاب الفروع الظاهرة";
};

const people = { zayd:"زيد بن عاصم", salim:"سالم بن زيد", azim:"عاصم بن راشد" };
const roleNames = {father:"والد",mother:"والدة"};
const fields = ["from","to","role","certainty","locator","dispute-group","date-value","wording"];
const published = { from:"zayd",to:"salim",role:"father",certainty:"documented",locator:"ص ١٧، السطر ٢", "dispute-group":"", "date-value":"غير محددة",wording:"نص اصطناعي لاختبار واجهة الاستشهاد.", removed:false };
let saved = {...published, locator:"ص ١٧، السطر ٣"};
let revision = 4;
let scope = "working";
let removed = false;
const current = () => Object.assign(Object.fromEntries(fields.map(key => [key, select(key).value])), {removed});
const sentence = data => data.role === "spouse"
  ? `زواج بين ${people[data.from]} و${people[data.to]}`
  : `${people[data.from]} ${roleNames[data.role]} ${people[data.to]}`;

function cyclePath(data) {
  if (data.removed || data.certainty !== "documented" || data.role === "spouse") return [];
  const next = { azim: "zayd", salim: "" };
  const path = [data.from, data.to];
  while (path.at(-1) !== data.from && next[path.at(-1)]) path.push(next[path.at(-1)]);
  return path.at(-1) === data.from ? path : [];
}

function renderEditor() {
  const data = current();
  const cycle = cyclePath(data);
  const missing = !data.removed && !data.locator.trim();
  const incompleteDispute = !data.removed && data.certainty === "disputed";
  const dirty = JSON.stringify(data) !== JSON.stringify(saved);
  const fieldErrors = { from:cycle.length > 0, to:cycle.length > 0, locator:missing };
  for (const [field, invalid] of Object.entries(fieldErrors)) select(field).setAttribute("aria-invalid", invalid);
  select("direction").textContent = data.removed ? "أُزيل الادعاء من نسخة العمل." : sentence(data);
  select("cycle").hidden = !cycle.length;
  select("cycle-path").textContent = cycle.map(id => people[id]).join("، ثم ");
  select("locator-error").hidden = !missing;
  select("dispute-fields").hidden = !incompleteDispute;
  select("save").disabled = !dirty || !!cycle.length || missing || incompleteDispute;
  select("editor-revision").textContent = `المسودة المحفوظة · المراجعة ${number(revision)}`;
  all("[data-scope]").forEach(button => button.setAttribute("aria-pressed", button.dataset.scope === scope));
  const snapshot = scope === "working" ? data : scope === "saved" ? saved : published;
  select("scope-label").textContent = scope === "working" ? (dirty ? "نسخة العمل · تغييرات غير محفوظة" : "نسخة العمل · تطابق المسودة المحفوظة")
    : scope === "saved" ? `المسودة المحفوظة · المراجعة ${number(revision)}` : "النسخة المنشورة · المراجعة ٣";
  const invalid = scope === "working" && (cycle.length || missing || incompleteDispute);
  select("preview-content").innerHTML = `<p class="direction">${snapshot.removed ? "هذه الصلة غير موجودة في النسخة المختارة." : invalid ? "تعذّر عرض الصلة في الشجرة حتى تصحيح الحقول." : escape(sentence(snapshot))}</p>
    ${[snapshot.from,snapshot.to].map((id,index) => {
      const opposite = people[index ? snapshot.from : snapshot.to];
      const relation = snapshot.role === "spouse" ? "زواج" : index ? "الوالد المذكور" : "الابن المذكور";
      return `<div class="preview-person">${medallion(people[id][0])}<div><strong>${people[id]}</strong><small>${index ? "الطرف الثاني" : "الطرف الأول"} · ${id === "salim" ? "شارة اسمية · وسيط مقيّد" : "شارة اسمية"}</small>${snapshot.removed || invalid ? "" : `<p>${relation} · ${opposite}</p>`}</div></div>`;
    }).join("")}
    ${snapshot.removed || invalid ? "" : `<p class="revision">دفتر العائلة التجريبي · <bdi>${escape(snapshot.locator)}</bdi></p>`}`;
}

const number = value => value.toLocaleString("ar-EG");
const grid = document.querySelector(".editor-grid");
select("claim-form").addEventListener("input", renderEditor);
select("claim-form").addEventListener("submit", event => {
  event.preventDefault();
  if (select("save").disabled) return;
  if (scenario === "conflict") return conflict(select("save"));
  saved = current();
  revision += 1;
  scope = "saved";
  select("save-status").textContent = "حُفظت المسودة في هذه المعاينة.";
  renderEditor();
});
select("cancel-edit").onclick = () => {
  for (const key of fields) select(key).value = saved[key];
  removed = saved.removed;
  scope = "working";
  select("save-status").textContent = "أُعيدت الحقول إلى المسودة المحفوظة.";
  renderEditor();
};
select("preview-open").onclick = () => {
  grid.dataset.preview = "true";
  scope = "working";
  renderEditor();
  select("preview-head").focus();
};
select("preview-close").onclick = () => {
  grid.dataset.preview = "false";
  select("preview-open").focus();
};
select("editor-record").onclick = event => openDetail("سجل الشخصية", '<p>سالم بن زيد · مثال تحريري خيالي</p><p>تعود شاشة التطبيق إلى قائمة السجلات واختيار الشخصية.</p>', event.currentTarget);
select("remove").onclick = event => {
  const data = current();
  openDetail("أثر إزالة ادعاء القرابة", `<p>${escape(sentence(data))}</p><p>تُزال الصلة من معاينتي ${people[data.from]} و${people[data.to]} في نسخة العمل.</p>
    ${data.from === "zayd" && data.to === "salim" && data.role !== "spouse" ? "<p>يختفي مسار سالم إلى عاصم عبر زيد.</p>" : ""}
    <button id="confirm-remove" class="primary">إزالة من نسخة العمل</button>`, event.currentTarget);
  select("confirm-remove").onclick = () => { removed = true; renderEditor(); closeDetail(); };
};

function conflict(button) {
  openDetail("تعارض المراجعات", `<p>توجد مراجعة أحدث. احتُفظ بتغييراتك للمقارنة.</p><article><h3>آخر تعديل محفوظ · المراجعة ${number(revision + 1)}</h3><p>الموضع المحدد في المصدر · ص ١٨، السطر ٢</p></article><article><h3>نسخة العمل</h3><p>${escape(select("locator").value)}</p></article>`, button);
}

select("review").onclick = event => {
  if (scenario === "conflict") return conflict(event.currentTarget);
  const savedCurrent = JSON.stringify(current()) === JSON.stringify(saved);
  openDetail("مراجعة التغييرات", `<p><bdi dir="ltr">demo-zayd-salim</bdi> · مراجعة المسودة ${number(revision)}</p><p>${savedCurrent ? "الدليل في المسودة المحفوظة" : "توجد تعديلات في العمل. راجع المسودة المحفوظة بعد التصحيح والحفظ."}</p><article><h3>الموضع في المنشورة</h3><p>${escape(published.locator)}</p><h3>الموضع في المسودة المحفوظة</h3><p>${saved.removed ? "إزالة الادعاء" : escape(saved.locator)}</p></article><p>النشر متاح من سير العمل المصرّح به في الاستوديو.</p>`, event.currentTarget);
};

function showScenario(value) {
  scenario = value;
  const container = select("load-state");
  const states = {
    loading:"جارٍ تحميل صلات القرابة…",
    offline:"تُعرض نسخة محفوظة على الجهاز. قد لا تفتح المصادر الخارجية بلا اتصال.",
    error:'تعذّر تحميل صلات القرابة. <button id="retry">إعادة المحاولة</button>',
  };
  container.hidden = !states[value];
  container.innerHTML = states[value] ?? "";
  select("workspace").hidden = ["loading","error"].includes(value);
  if (value === "error") select("retry").onclick = () => {
    select("scenario").value = "ready";
    showScenario("ready");
    select("subject").focus();
  };
  renderFamily();
  if (value === "conflict") openScreen("studio");
}
select("scenario").onchange = event => showScenario(event.target.value);

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.open) familyEvidence(button.dataset.open, button);
  if (button.dataset.mode) setMode(button.dataset.mode);
  if (button.dataset.screen) openScreen(button.dataset.screen);
  if (button.dataset.scope) { scope = button.dataset.scope; renderEditor(); }
  if (button.hasAttribute("data-expand")) {
    expanded = !expanded;
    renderFamily();
    document.querySelector("[data-expand]")?.focus({ preventScroll: true });
    select("announcement").textContent = expanded ? "تم توسيع فرع الخطاب" : "تم طي فرع الخطاب";
  }
  if (button.dataset.person) {
    subject = button.dataset.person;
    expanded = false;
    highlighted = "";
    select("search").value = "";
    select("results").hidden = true;
    select("person-options").hidden = true;
    renderFamily();
    select("subject").focus();
  }
  if (button.dataset.result) {
    select("results").hidden = true;
    moveTo(button.dataset.result);
  }
});
stack.addEventListener("change", () => { grid.dataset.preview = "false"; });
renderFamily();
renderEditor();
