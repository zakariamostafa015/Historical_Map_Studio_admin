import { byId, path as seedOrder, records, types } from "./content.mjs";

const starter = { title: "من حراء إلى المدينة", order: [...seedOrder], visual: "symbol", featured: "" };
const scopeOptions = [
  ["working", "نسخة العمل"], ["saved", "المسودة المحفوظة"],
  ["review", "نسخة المراجعة"], ["published", "النسخة المنشورة"],
];
const blockers = {
  target: ["سجل غير منشور", "سجل الرحلة غير مؤهّل للظهور في النسخة المرشحة. راجع السجل أو أزل اختياره.", "راجع السجل"],
  citation: ["شاهد مفقود", "القول الجديد في مقدّمة حراء يحتاج شاهداً بموضع محدّد.", "راجع الشاهد"],
  media: ["حقوق عرض مقيّدة", "الإذن بالرابط لا يسمح بعرض الصورة. اختر رمزاً أو راجع إذن التضمين.", "اختر الرمز"],
  stale: ["تغيّرت المراجعة الأساسية", "احتُفظ بعملك. قارن النسخة الحالية مع تعديلاتك ثم أعد تطبيقها.", "قارن المراجعات"],
  dependency: ["صلة غير صالحة", "مرجع إحدى الخطوات غير موجود في نسخة المراجعة. أعد اختيار السجل.", "راجع الصلة"],
};

export function mountStudio(root, { icon, safe, arNumber }) {
  document.body.className = "studio-body";
  document.title = "تهيئة الرئيسية — استوديو الخرائط التاريخية";
  let working = { ...structuredClone(starter), visual: "restricted" };
  let saved = structuredClone(starter);
  let base = 12;
  let review = null;
  let selectedScope = "working";
  let selectedSize = "phone";
  let tab = "edit";
  let activeBlockers = ["media"];
  let status = "";

  function button(text, action, glyph, modifier = "quiet", value = "") {
    return `<button type="button" class="button ${modifier}" data-studio="${action}" data-value="${safe(value)}">${glyph ? icon(glyph) : ""}<span>${text}</span></button>`;
  }

  root.innerHTML = `
    <header class="site-header studio-header">
      <a class="brand" href="/studio"><img src="/assets/mark.svg" alt=""><span>استوديو الخرائط التاريخية</span></a>
      <a class="studio-link" href="/">الأطلس ${icon("arrow")}</a>
      <span class="scope-label">معاينة خاصة · UX-03</span>
    </header>
    <main class="studio-main">
      <div class="studio-title"><div class="studio-breadcrumb">الاستوديو <span> / </span> تهيئة الرئيسية</div>
        <div class="studio-title-row"><div><p class="kicker">الظهور في الأطلس</p><h1>تهيئة الرئيسية</h1>
        <p class="muted">رتّب المسار المختار وراجع الأهلية كما يراها الزائر.</p></div>
        <div class="studio-revision" id="studio-revision"></div></div>
      </div>
      <div class="studio-tabs" aria-label="مساحات العمل">
        <button data-studio="tab" data-value="edit" aria-pressed="true">التحرير</button>
        <button data-studio="tab" data-value="preview" aria-pressed="false">معاينة الزائر</button>
      </div>
      <div class="studio-columns">
        <section class="studio-editor" aria-label="تحرير المسار">
          <div class="studio-section"><div class="editor-heading"><span class="mini-icon">${icon("route")}</span>
            <div><p class="kicker">العنصر المميّز</p><h2>مسار الاكتشاف</h2></div></div>
            <label class="studio-field">العنوان القصير<input id="curation-title" autocomplete="off" maxlength="120" value="${safe(working.title)}"></label>
            <label class="studio-field">الوصف القصير<textarea id="curation-description" rows="2" maxlength="280">من خبر بدء الوحي في مكة إلى المحطات المذكورة في الهجرة.</textarea></label>
            <label class="studio-field">الصورة أو الرمز<select id="curation-visual"><option value="symbol">رمز الرحلة · متاح</option><option value="restricted" selected>صورة بإذن رابط فقط · مقيّدة</option></select></label>
            <label class="studio-field">سجل مميّز إضافي<select id="curation-featured"><option value="">دون سجل إضافي</option>
              ${records.map(record => `<option value="${record.id}">${safe(record.title)} · ${types[record.type]}</option>`).join("")}
            </select></label>
          </div>
          <div class="studio-section">
            <div class="editor-heading compact-heading"><div><h2>ترتيب خطوات الاكتشاف</h2><p class="muted">الترتيب تحريري. يُحفظ تاريخ كل سجل في مصدره.</p></div></div>
            <ol id="studio-order" class="studio-order"></ol>
          </div>
          <div class="studio-section eligibility">
            <div class="editor-heading compact-heading"><div><p class="kicker">قبل النشر</p><h2 id="eligibility-title" tabindex="-1">أهلية النسخة</h2></div></div>
            <div id="blocker-list"></div>
            <label class="studio-field">حالة للاختبار في هذه المعاينة<select id="blocker-select">
              <option value="">اختر حالة</option><option value="target">سجل غير منشور</option><option value="citation">شاهد مفقود</option>
              <option value="media">حقوق عرض مقيّدة</option><option value="stale">مراجعة قديمة</option><option value="dependency">مرجع غير صالح</option>
            </select></label>
            <div id="studio-status" class="studio-status" role="status" aria-atomic="true"></div>
            <div class="actions">
              ${button("احفظ المسودة في المعاينة", "save", "check", "primary")}
              ${button("اطلب مراجعة النسخة", "review", "book")}
            </div>
            <p class="muted publish-note">أوامر النشر والتخزين الحقيقي غير متاحة من المعاينة.</p>
          </div>
        </section>
        <section class="studio-preview" aria-label="معاينة الزائر">
          <div class="preview-tools">
            <div class="editor-heading compact-heading"><div><p class="kicker">تجربة الزائر</p><h2>معاينة الرئيسية</h2></div></div>
            <div class="filters">
              <label>نسخة المعاينة<select id="preview-scope">${scopeOptions.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}</select></label>
              <label>مقاس العرض<select id="preview-size"><option value="phone">هاتف · ٣٩٠ × ٨٤٤</option><option value="desktop">سطح مكتب · ١٤٤٠ × ٩٠٠</option></select></label>
            </div>
            <a id="open-preview" class="text-link" target="_blank" rel="noopener">افتح هذه المعاينة ${icon("arrow")}</a>
          </div>
          <div class="preview-device" id="device"><iframe id="frame" title="معاينة الرئيسية في المقاس المختار"></iframe></div>
        </section>
      </div>
    </main>`;

  const title = document.querySelector("#curation-title");
  const description = document.querySelector("#curation-description");
  const visual = document.querySelector("#curation-visual");
  const featured = document.querySelector("#curation-featured");
  const frame = document.querySelector("#frame");
  const device = document.querySelector("#device");
  working.description = description.value;
  saved.description = description.value;
  const mobile = matchMedia("(max-width: 760px)");
  let previewTimer;

  function sizeFrame() {
    const [width, height] = selectedSize === "phone" ? [390, 844] : [1440, 900];
    const available = device.parentElement.clientWidth - 24;
    if (available < 24) return;
    const scale = Math.min(1, available / width, selectedSize === "phone" ? 0.69 : 1);
    Object.assign(frame.style, { width: width + "px", height: height + "px", transform: "scale(" + scale + ")" });
    Object.assign(device.style, { width: Math.round(width * scale) + "px", height: Math.round(height * scale) + "px" });
  }

  function updatePreview() {
    const selection = selectedScope === "working" ? working : selectedScope === "review" ? review : saved;
    const query = new URLSearchParams({ embedded: "1", scope: selectedScope, revision: String(base) });
    if (selection) {
      query.set("title", selection.title);
      query.set("description", selection.description);
      query.set("order", selection.order.join(","));
      query.set("featured", selection.featured);
    }
    const previewUrl = "/?" + query;
    const link = document.querySelector("#open-preview");
    link.hidden = selectedScope === "review" && !review;
    link.href = previewUrl;
    if (link.hidden) {
      frame.hidden = true;
      device.dataset.empty = "لا توجد نسخة قيد المراجعة في هذه المعاينة.";
    } else {
      frame.hidden = false;
      delete device.dataset.empty;
      if (frame.getAttribute("src") !== previewUrl && (!mobile.matches || tab === "preview")) frame.src = previewUrl;
    }
    sizeFrame();
  }

  function render() {
    const blockersList = document.querySelector("#blocker-list");
    document.querySelector("#studio-revision").innerHTML = `<strong>المسودة ${arNumber(base)}</strong><span>نسخة منشورة محاكاة · ٩</span>
      ${activeBlockers.length ? button("موانع النشر · " + arNumber(activeBlockers.length), "show-blockers", "alert", "eligibility-jump") : ""}`;
    document.querySelector("#studio-order").innerHTML = working.order.map((id, index) =>
      `<li><span class="ordinal">${arNumber(index + 1)}</span><div class="order-copy"><strong>${byId[id].title}</strong>
      <small>${id === "hira" ? "بدء الوحي · البخاري ٣" : id === "khadija" ? "شخصية · البخاري ٣" : "الهجرة · البخاري ٣٩٠٥"}</small></div>
      <div class="order-controls"><button class="square plain" aria-label="قدّم ${byId[id].title}" data-studio="move-up" data-value="${id}" ${index === 0 ? "disabled" : ""}>${icon("up")}</button>
      <button class="square plain" aria-label="أخّر ${byId[id].title}" data-studio="move-down" data-value="${id}" ${index === working.order.length - 1 ? "disabled" : ""}>${icon("down")}</button></div></li>`).join("");
    blockersList.innerHTML = activeBlockers.length ? activeBlockers.map(id => {
      const [label, message, recovery] = blockers[id];
      return `<div class="blocker">${icon("alert")}<div><strong>${label}</strong><p>${message}</p>
        ${button(recovery, "resolve", "", "text-button", id)}</div></div>`;
    }).join("") : '<div class="eligible"><strong>لا توجد موانع في المثال</strong><p>الطلب التالي هو مراجعة هذه النسخة.</p></div>';
    document.querySelector("#studio-status").textContent = status;
    document.querySelector(".studio-columns").dataset.tab = tab;
    for (const view of root.querySelectorAll('[data-studio="tab"]')) view.setAttribute("aria-pressed", String(view.dataset.value === tab));
    updatePreview();
  }

  function updateField() {
    working.title = title.value;
    working.description = description.value;
    working.visual = visual.value;
    working.featured = featured.value;
    clearTimeout(previewTimer);
    previewTimer = setTimeout(updatePreview, 180);
  }

  root.addEventListener("input", event => {
    if ([title, description].includes(event.target)) updateField();
  });
  root.addEventListener("change", event => {
    const field = event.target;
    if (field === title || field === description) return;
    if (field.id === "preview-scope") selectedScope = field.value;
    if (field.id === "preview-size") selectedSize = field.value;
    if (field === featured) updateField();
    if (field === visual) {
      updateField();
      activeBlockers = activeBlockers.filter(id => id !== "media");
      if (visual.value === "restricted") activeBlockers.push("media");
    }
    if (field.id === "blocker-select" && field.value && !activeBlockers.includes(field.value)) {
      activeBlockers.push(field.value);
      field.value = "";
    }
    render();
  });

  root.addEventListener("click", event => {
    const target = event.target.closest("[data-studio]");
    if (!target) return;
    const { studio, value } = target.dataset;
    if (studio === "tab") tab = value;
    if (studio === "show-blockers") tab = "edit";
    if (studio === "move-up" || studio === "move-down") {
      const from = working.order.indexOf(value);
      const to = from + (studio === "move-up" ? -1 : 1);
      if (from < 0 || to < 0 || to >= working.order.length) return;
      [working.order[from], working.order[to]] = [working.order[to], working.order[from]];
      status = "تغيّر ترتيب الخطوة: " + byId[value].title + ".";
    }
    if (studio === "resolve") {
      activeBlockers = activeBlockers.filter(id => id !== value);
      if (value === "media") {
        working.visual = "symbol";
        visual.value = "symbol";
        status = "أزيلت الصورة المقيّدة وحُلّ الرمز محلّها.";
        visual.focus();
      } else if (value === "stale") {
        base += 1;
        status = "قورنت المراجعة " + arNumber(base) + " في المثال. احتُفظ بنص العمل وترتيبه.";
      } else status = "رُوجع موضع التصحيح في المثال. يلزم اعتماد السجل الحقيقي في الاستوديو.";
    }
    if (studio === "save") {
      if (activeBlockers.includes("stale") || activeBlockers.includes("dependency") || !working.title.trim()) {
        status = "لم تُحفظ المسودة. راجع المراجعة أو المرجع أو العنوان؛ بقي عملك في المحرّر.";
      } else {
        base += 1;
        saved = structuredClone(working);
        status = "حُفظت نسخة المقارنة رقم " + arNumber(base) + " في هذه المعاينة.";
      }
    }
    if (studio === "review") {
      if (activeBlockers.length || JSON.stringify(working) !== JSON.stringify(saved)) status = "عالج الموانع واحفظ النسخة قبل طلب المراجعة.";
      else {
        review = structuredClone(saved);
        status = "أُعدّت نسخة المراجعة رقم " + arNumber(base) + " للمعاينة.";
      }
    }
    render();
    if (studio === "show-blockers") document.querySelector("#eligibility-title").focus();
    if (studio.startsWith("move-")) {
      const same = root.querySelector(`[data-studio="${studio}"][data-value="${value}"]:not(:disabled)`);
      const other = root.querySelector(`[data-value="${value}"]:not(:disabled)`);
      (same ?? other)?.focus({ preventScroll: true });
    }
  });
  addEventListener("resize", sizeFrame);
  render();
}
