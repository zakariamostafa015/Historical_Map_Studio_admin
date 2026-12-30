/* Offline design fixture. The prototype stores its three demonstration scopes in memory. */
const byId = id => document.getElementById(id);
const all = selector => [...document.querySelectorAll(selector)];
const sources = {
  migration: {
    title: "ابن هشام · السيرة النبوية", edition: "تحقيق السقّا والأبياري وشلبي، ط٢، ١٩٥٥",
    location: "ج ١، ص ٤٨٥–٤٨٦", url: "https://hadits.net/ar/sirah/books/ibn-hisham/503",
    note: "تذكر الرواية صحبة أبي بكر في الهجرة، ومشاركته في الاستعداد للرحلة، ودور أسماء في تجهيز الزاد.",
  },
  saqifa: {
    title: "الطبري · تاريخ الرسل والملوك",
    edition: "تحقيق محمد أبو الفضل إبراهيم، دار المعارف، ط٢، ١٩٦٧",
    location: "ج ٣، ص ٢١٩–٢٢٠", url: "https://hadits.net/ar/sirah/books/al-tabari/1492",
    note: "يروي الطبري وصول أبي بكر وعمر وأبي عبيدة إلى اجتماع السقيفة، ويورد حديث أبي بكر فيه. يخص هذا الموضع رواية الاجتماع.",
  },
  orders: {
    title: "الطبري · تاريخ الرسل والملوك",
    edition: "تحقيق محمد أبو الفضل إبراهيم، دار المعارف، ط٢، ١٩٦٧",
    location: "ج ٣، ص ٣١٤–٣١٥", url: "https://hadits.net/ar/sirah/books/al-tabari/1586",
    note: "ينقل الخبر إرسال عكرمة إلى اليمامة وتوجيه شرحبيل. ويورد الفصل روايات مختلفة في سنة بعض الوقائع.",
  },
  identity: {
    title: "الطبري · تاريخ الرسل والملوك",
    edition: "تحقيق محمد أبو الفضل إبراهيم، دار المعارف، ط٢، ١٩٦٧",
    location: "ج ٣، ص ٤٢٤–٤٢٥", url: "https://hadits.net/ar/sirah/books/al-tabari/1697-1",
    note: "يورد الطبري عبد الله وعتيق في أخبار الاسم، وينقل أكثر من رواية في تفسير التسمية.",
  },
  death: {
    title: "الطبري · تاريخ الرسل والملوك",
    edition: "تحقيق محمد أبو الفضل إبراهيم، دار المعارف، ط٢، ١٩٦٧",
    location: "ج ٣، ص ٤٢٠", url: "https://hadits.net/ar/sirah/books/al-tabari/1692",
    note: "يضع هذا الخبر وفاة أبي بكر في سنة ثلاث عشرة للهجرة. تعرض المعاينة السنة وحدها.",
  },
};
const people = {
  abu: { name: "أبو بكر الصدّيق", english: "Abu Bakr al-Siddiq", alias: "عتيق", emblem: "أ ب",
    summary: "يرد ذكره رفيقاً في الهجرة في رواية ابن هشام، ومتحدثاً في اجتماع السقيفة في رواية الطبري.",
    period: ["medinan", "abu-bakr"], death: "١٣ هـ · السنة في خبر الطبري" },
  asma: { name: "أسماء بنت أبي بكر", english: "Asma bint Abi Bakr", alias: "ذات النطاقين", emblem: "أ",
    summary: "تذكر رواية ابن هشام إحضارها زاد الرحلة عند المغادرة في خبر الهجرة.",
    period: ["medinan"], unmapped: true },
  muhammad: { name: "محمد ﷺ", english: "Muhammad", emblem: "م",
    summary: "الهجرة · رحلات وأحداث مرتبطة", period: ["medinan"] },
  uthman: { name: "عثمان بن عفّان", english: "Uthman ibn Affan", emblem: "ع",
    summary: "سجل شخصية في الدليل", period: ["undated"], unmapped: true },
};
const passages = {
  migration: {
    title: "رفيق الهجرة",
    text: "يروي ابن هشام، في الخبر المنقول عن عائشة، أن أبا بكر طلب صحبة النبي ﷺ عندما أُذن له بالخروج. ويذكر الخبر راحلتين أعدّهما أبو بكر، والاستعانة بدليل للرحلة. وفي خبر الغار ترد أسماء أشخاص أسهموا في تهيئة الزاد وإيصال الأخبار.",
  },
  saqifa: {
    title: "اجتماع سقيفة بني ساعدة",
    text: "يورد الطبري في أخبار سنة إحدى عشرة أن الأنصار اجتمعوا في سقيفة بني ساعدة. وفي رواية عبد الله بن عبد الرحمن الأنصاري، أبلغ عمر أبا بكر بالاجتماع، وتوجّها إليه ولقيا أبا عبيدة في الطريق. وينقل الطبري بعد ذلك كلام أبي بكر في الاجتماع ضمن الرواية نفسها.",
  },
  orders: {
    title: "توجيهات إلى اليمامة",
    text: "يروي الطبري إرسال أبي بكر عكرمة إلى اليمامة وإلحاق شرحبيل به. وترد في مطلع الفصل روايات مختلفة في سنوات بعض الوقائع. يظهر هنا دور التوجيه الوارد في الخبر، ويبقى زمن الوقائع المختلف عليها ظاهراً في الدليل.",
  },
  asma: { title: "الزاد عند المغادرة",
    text: "يذكر ابن هشام أن أسماء بنت أبي بكر أحضرت الزاد، واستعملت نطاقها لتعليقه عند الرحيل. ويرد في الرواية اسم ذات النطاق، وينقل ابن هشام أيضاً صيغة ذات النطاقين.",
  },
};
const related = {
  saqifa: ["اجتماع سقيفة بني ساعدة", "١١ هـ · يورد الطبري اجتماع السقيفة في أخبار هذه السنة. موضع الاجتماع غير ممثل بنقطة في هذه المعاينة."],
  migration: ["الهجرة إلى المدينة", "رفقة الهجرة في خبر ابن هشام. يمكن العودة إلى موضع القراءة في الملف."],
  journey: ["رحلة الهجرة", "الرحلة تعرض المحطات المسجّلة والفواصل غير المرسومة. يستعيد الرجوع سياق الملف."],
  family: ["شجرة القرابة", "هذا موضع الانتقال إلى مستكشف القرابة القائم. تُعرض العلاقات التي تحمل أدلة قابلة للفحص."],
  compare: ["مقارنة الشخصيات", "هذا موضع الانتقال إلى المقارنة القائمة مع إضافة الشخصية المختارة."],
};
const normalize = value => value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[أإآٱ]/g, "ا").trim();
const button = (label, handler, className) => {
  const element = document.createElement("button");
  element.type = "button";
  element.textContent = label;
  element.onclick = handler;
  if (className) element.className = className;
  return element;
};
let current = "directory";
let personId = "abu";
let directoryOpener;
let directoryScroll = 0;
let relatedOpener;
let profileScroll = 0;
let editorsVisited = false;

function show(next, fromHistory = false, focusView = true) {
  const previous = current;
  if (previous === "directory") directoryScroll = scrollY;
  if (previous === "profile") profileScroll = scrollY;
  current = next;
  for (const element of all("main")) element.hidden = element.id !== current;
  const admin = current === "editor";
  byId("brand").textContent = admin ? "استوديو الخرائط التاريخية" : "مستكشف التاريخ الإسلامي";
  for (const control of all(".masthead button")) {
    if (control.dataset.view === current || (["profile", "related"].includes(current) && control.dataset.view === "directory")) {
      control.setAttribute("aria-current", "page");
    } else control.removeAttribute("aria-current");
  }
  const descriptor = "#" + (current === "profile" ? "profile=" + personId : current);
  if (!fromHistory && location.hash !== descriptor) history.pushState({}, "", descriptor);
  const root = byId(current);
  let focus = root.querySelector("h1");
  let scroll = 0;
  if (current === "directory" && previous === "profile" && directoryOpener?.isConnected) {
    focus = directoryOpener;
    scroll = directoryScroll;
  }
  if (current === "profile" && previous === "related" && relatedOpener?.isConnected) {
    focus = relatedOpener;
    scroll = profileScroll;
  }
  if (focusView) focus.focus({ preventScroll: true });
  scrollTo(0, scroll);
  if (current === "editor" && !editorsVisited) {
    editorsVisited = true;
    updateEditor();
  }
}

function routeHistory(focusView = true) {
  const [name, id] = location.hash.slice(1).split("=");
  if (name === "profile" && Object.hasOwn(people, id)) {
    if (id !== personId || !byId("person-name").textContent) {
      personId = id;
      renderProfile();
    }
    show("profile", true, focusView);
  } else {
    const knownView = ["atlas", "directory", "editor"].includes(name) || (name === "related" && byId("related-title").textContent);
    show(knownView ? name : "directory", true, focusView);
  }
}

function openProfile(id, opener) {
  personId = id;
  directoryOpener = opener;
  renderProfile();
  show("profile");
}

function renderDirectory() {
  const list = byId("result-list");
  list.replaceChildren();
  const status = byId("result-status");
  const scenario = byId("scenario").value;
  byId("reset-search").hidden = true;
  const systemStates = {
    loading: "جارٍ تحميل دليل الشخصيات…",
    empty: "لا توجد شخصيات منشورة.",
    error: "تعذّر تحميل دليل الشخصيات.",
  };
  if (Object.hasOwn(systemStates, scenario)) {
    status.textContent = systemStates[scenario];
    if (scenario === "loading") {
      for (let index = 0; index < 3; index++) {
        const placeholder = document.createElement("div");
        placeholder.className = "result-placeholder";
        placeholder.setAttribute("aria-hidden", "true");
        list.append(placeholder);
      }
    }
    if (scenario === "error") list.append(button("إعادة المحاولة", () => {
      byId("scenario").value = "normal";
      renderDirectory();
      byId("person-search").focus();
    }));
    return;
  }
  const query = normalize(byId("person-search").value);
  const period = byId("period").value;
  const found = Object.entries(people).filter(([, person]) =>
    (!period || person.period.includes(period)) &&
    (!byId("unmapped").checked || person.unmapped) &&
    [person.name, person.english, person.alias].some(value => value && normalize(value).includes(query))
  );
  status.textContent = (scenario === "offline" ? "دون اتصال · السجلات المتاحة على الجهاز · " : "") +
    (found.length ? "النتائج: " + found.length.toLocaleString("ar-EG") : "لا توجد نتائج مطابقة.");
  byId("reset-search").hidden = found.length > 0;
  for (const [id, person] of found) {
    const row = button("", () => openProfile(id, row), "person-row");
    row.dataset.person = id;
    const emblem = document.createElement("span");
    emblem.className = "medallion";
    emblem.setAttribute("aria-hidden", "true");
    emblem.textContent = person.emblem;
    const description = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = person.name;
    const note = document.createElement("small");
    note.textContent = query && person.alias && normalize(person.alias).includes(query)
      ? "مطابق عبر الاسم البديل: " + person.alias
      : person.death ? "الوفاة " + person.death : "";
    const summary = document.createElement("small");
    summary.textContent = person.summary;
    description.append(title, note, summary);
    if (person.unmapped) {
      const location = document.createElement("small");
      location.textContent = "بدون موضع على الخريطة";
      description.append(location);
    }
    const chevron = document.createElement("span");
    chevron.className = "chevron";
    chevron.setAttribute("aria-hidden", "true");
    chevron.textContent = "‹";
    row.append(emblem, description, chevron);
    list.append(row);
  }
}

function openEvidence(key, location = sources[key].location) {
  const source = sources[key];
  byId("evidence-source").textContent = source.title;
  byId("evidence-edition").textContent = source.edition;
  byId("evidence-locator").textContent = location || "الموضع المحدد مفقود";
  byId("evidence-note").textContent = source.note;
  byId("evidence-link").href = source.url;
  byId("evidence").showModal();
}

function showRelated(key, opener) {
  relatedOpener = opener;
  byId("related-title").textContent = related[key][0];
  byId("related-context").textContent = related[key][1];
  show("related");
}

function renderPassages(english = false) {
  const content = byId("biography-content");
  content.replaceChildren();
  content.dir = english ? "ltr" : "rtl";
  content.lang = english ? "en" : "ar";
  if (english) {
    const text = document.createElement("p");
    text.textContent = "Ibn Hisham’s account names Abu Bakr as a companion on the migration. Al-Tabari relates his participation in the meeting at the Saqifa of Banu Sa’ida.";
    content.append(text, button("Migration source", () => openEvidence("migration"), "citation-trigger"),
      button("Saqifa source", () => openEvidence("saqifa"), "citation-trigger"));
    return;
  }
  const keys = personId === "abu" ? ["migration", "saqifa", "orders"] : personId === "asma" ? ["asma"] : [];
  for (const [index, key] of keys.entries()) {
    const part = document.createElement("section");
    part.className = "passage";
    const title = document.createElement("h3");
    title.textContent = passages[key].title;
    const paragraph = document.createElement("p");
    paragraph.textContent = passages[key].text + " ";
    const citation = button("مصدر " + (index + 1).toLocaleString("ar-EG"),
      () => openEvidence(key === "asma" ? "migration" : key), "citation-trigger");
    citation.setAttribute("aria-label", "مصدر مقطع " + passages[key].title);
    paragraph.append(citation);
    part.append(title, paragraph);
    content.append(part);
  }
  if (!keys.length) content.textContent = "لا توجد سيرة منشورة لهذه الشخصية في بيانات المعاينة.";
}

function renderProfile() {
  const person = people[personId];
  const isAbu = personId === "abu";
  byId("profile-medallion").textContent = person.emblem;
  byId("person-name").textContent = person.name;
  byId("person-english").textContent = person.english;
  byId("person-alias").textContent = person.alias ? "اسم بديل: " + person.alias : "";
  byId("person-summary").textContent = person.summary;
  byId("profile-entry").textContent = person.unmapped ? "بدون موضع على الخريطة" : "";
  byId("language").hidden = !isAbu;
  byId("language").ariaPressed = "false";
  byId("language").textContent = "English";
  byId("death").replaceChildren(person.death || "لم يُسجّل تاريخ");
  if (isAbu) byId("death").append(button("دليل الوفاة", () => openEvidence("death"), "citation-trigger"));
  byId("family").replaceChildren();
  if (isAbu) {
    byId("family").append("أسماء بنت أبي بكر · ابنة في خبر ابن هشام. ",
      button("دليل القرابة", () => openEvidence("migration")), button("فتح شجرة القرابة", event => showRelated("family", event.currentTarget)));
  } else {
    byId("family").append("لا توجد شجرة معروضة لهذه الشخصية في المعاينة.");
  }
  const milestones = byId("milestone-list");
  milestones.replaceChildren();
  const entries = isAbu ? [["migration", "حدث · رفيق في الرحلة"], ["saqifa", "حدث · مشارك في الاجتماع · ١١ هـ"], ["journey", "رحلة · المحطات المسجّلة"]]
    : personId === "asma" ? [["migration", "حدث · تجهيز الزاد بحسب رواية ابن هشام"]] : [];
  for (const [key, label] of entries) {
    const row = document.createElement("li");
    const note = document.createElement("small");
    note.textContent = label;
    row.append(button(related[key][0], event => showRelated(key, event.currentTarget)), note);
    milestones.append(row);
  }
  if (!entries.length) {
    const row = document.createElement("li");
    row.textContent = "لا توجد محطات معروضة في المعاينة.";
    milestones.append(row);
  }
  const list = byId("profile-sources");
  list.replaceChildren();
  const keys = isAbu ? ["identity", "migration", "saqifa", "orders"] : personId === "asma" ? ["migration"] : [];
  for (const key of keys) {
    const item = document.createElement("li");
    item.append(button(sources[key].location, () => openEvidence(key), "citation-trigger"));
    list.append(item);
  }
  if (!keys.length) {
    const item = document.createElement("li");
    item.textContent = "لا توجد مصادر معروضة في المعاينة.";
    list.append(item);
  }
  renderPassages();
}

const published = { text: "يورد الطبري خبر مشاركة أبي بكر في اجتماع السقيفة.", location: sources.saqifa.location, media: "none", revision: 3 };
let saved = { ...published, revision: 4 };
let scope = "working";
const workingValues = () => ({ text: byId("passage").value, location: byId("locator").value.trim(), media: byId("media").value });
const previewValues = () => scope === "working" ? workingValues() : scope === "saved" ? saved : published;
const mediaLabel = value => value === "restricted" ? "وسيط مقيّد بالرابط · شارة اسمية في الملف" : "شارة اسمية · لا توجد صورة متاحة للعرض";
byId("passage").value = passages.saqifa.text;
byId("locator").value = sources.saqifa.location;

function setPane(pane, focusTarget) {
  document.querySelector(".editor-grid").dataset.pane = pane;
  for (const control of all(".compact-editor [aria-pressed]")) control.ariaPressed = String(pane === control.dataset.pane);
  focusTarget?.focus();
}

function updateEditor() {
  const working = workingValues();
  const preview = previewValues();
  const error = !working.location;
  const conflict = byId("scenario").value === "conflict";
  byId("locator").setAttribute("aria-invalid", String(error));
  byId("locator-message").textContent = error ? "أدخل الموضع المحدد للمقطع قبل حفظ المسودة." : "يقترن هذا الموضع بمقطع اجتماع السقيفة.";
  byId("save").disabled = error || conflict || !working.text.trim();
  byId("preview-error").hidden = Boolean(preview.location);
  byId("preview-text").textContent = preview.text;
  byId("preview-media").textContent = mediaLabel(preview.media);
  byId("media-hint").textContent = mediaLabel(working.media);
  byId("scope-label").textContent = scope === "working" ? "نسخة العمل الحالية · تغييرات غير منشورة" :
    (scope === "saved" ? "المسودة المحفوظة" : "النسخة المنشورة") + " · المراجعة " + preview.revision.toLocaleString("ar-EG");
  document.querySelector("#editor .route > span:last-child").textContent = "مسودة خاصة · المراجعة " + saved.revision.toLocaleString("ar-EG");
  for (const control of all("[data-scope]")) control.ariaPressed = String(scope === control.dataset.scope);
  if (conflict) byId("save-status").textContent = "تعارض مع مراجعة أحدث. النص محفوظ في نموذج التحرير.";
}

for (const control of all("[data-view]")) control.onclick = () => show(control.dataset.view);
for (const control of all("[data-jump]")) control.onclick = () => {
  byId(control.dataset.jump).querySelector("h2").focus();
};
for (const control of all("[data-related]")) control.onclick = () => showRelated(control.dataset.related, control);
for (const control of all("[data-pane]:is(button)")) {
  control.onclick = () => setPane(control.dataset.pane,
    control.classList.contains("back-to-form") ? byId("passage") : control.dataset.pane === "preview" ? document.querySelector(".editor-preview h2") : undefined);
}
for (const control of all("[data-close]")) control.onclick = () => byId(control.dataset.close).close();
for (const control of all("[data-scope]")) control.onclick = () => {
  scope = control.dataset.scope;
  updateEditor();
};
for (const id of ["person-search", "period", "unmapped"]) byId(id).oninput = renderDirectory;
for (const id of ["passage", "locator", "media"]) byId(id).oninput = updateEditor;
byId("reset-search").onclick = () => {
  byId("person-search").value = byId("period").value = "";
  byId("unmapped").checked = false;
  renderDirectory();
  byId("person-search").focus();
};
byId("scenario").onchange = () => {
  byId("save-status").textContent = "";
  renderDirectory();
  updateEditor();
};
byId("language").onclick = () => {
  const english = byId("language").ariaPressed !== "true";
  byId("language").ariaPressed = String(english);
  byId("language").textContent = english ? "العربية" : "English";
  byId("language").lang = english ? "ar" : "en";
  renderPassages(english);
};
byId("preview-passage").onclick = () => {
  scope = "working";
  updateEditor();
  setPane("preview", byId("preview-text"));
};
byId("preview-evidence").onclick = () => openEvidence("saqifa", previewValues().location);
byId("save").onclick = () => {
  saved = { ...workingValues(), revision: saved.revision + 1 };
  byId("save-status").textContent = "حُفظت المسودة في هذه المعاينة.";
  updateEditor();
};
byId("cancel").onclick = () => {
  byId("passage").value = saved.text;
  byId("locator").value = saved.location;
  byId("media").value = saved.media;
  byId("save-status").textContent = "أعيدت قيم المسودة المحفوظة.";
  updateEditor();
};
document.querySelector("[data-show-review]").onclick = () => {
  const working = workingValues();
  const conflict = byId("scenario").value === "conflict";
  const dirty = working.text !== saved.text || working.location !== saved.location || working.media !== saved.media;
  byId("review-status").textContent = conflict ? "توجد مراجعة أحدث. احتُفظ بتغييراتك للمقارنة." :
    !working.location ? "الموضع المحدد مفقود في مقطع اجتماع السقيفة." :
    dirty ? "احفظ تغييرات العمل قبل إرسال المراجعة." : "الهدف · مقطع اجتماع السقيفة · مراجعة المسودة " + saved.revision.toLocaleString("ar-EG");
  byId("submit-review").disabled = conflict || dirty || !working.location;
  byId("review").showModal();
};
byId("return-locator").onclick = () => {
  byId("review").close();
  byId("paragraph-editor").open = true;
  setPane("form", byId("locator"));
};
byId("submit-review").onclick = () => {
  byId("review-status").textContent = "أُرسلت المراجعة في هذه المعاينة. يتناول الطلب نسخة المسودة المحددة.";
  byId("submit-review").disabled = true;
  byId("return-locator").focus();
};
window.addEventListener("popstate", () => routeHistory());
renderDirectory();
routeHistory(false);
