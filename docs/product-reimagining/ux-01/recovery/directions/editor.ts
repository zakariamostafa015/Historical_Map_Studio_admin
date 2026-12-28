import { citations, links, rows } from "./core";
import { featuredEvent } from "./fixture";
import { actions, evidence, option, safe } from "./ui";

const ownership = [
  ["الرئيسية والفهرس", "السجل المعني", "صحّح الاسم والأسماء البديلة والملخص، ثم تحقّق من ظهور النتيجة والانتقال إلى السجل."],
  ["السيرة والوسائط", "الشخصيات · الوسائط", "حرّر النبذة والتواريخ بالألفاظ المصدرية. اعرض الصورة المصرّح بها أو رمز الاسم عند تقييد الاستخدام."],
  ["الأنساب والمقارنة", "ادّعاءات العلاقات · الشخصيات", "عيّن الطرفين ونوع الصلة والشاهد. افحص أثر الادعاء في شجرة الطرفين والمجموعة، واعرض الخلاف خارج حساب النسب."],
  ["الأحداث والزمن", "الأحداث · المشاركون · الفترات", "أدخل التقويم الأصلي والدقة والدور والموضع. اختبر العرض الزمني والتجمّع على الخريطة."],
  ["المواضع والأقاليم", "المواقع · الأقاليم · المظهر", "ميّز الموضع التاريخي والمرجع المعاصر. راجع نطاق التقريب والرمز، واترك الهندسة غائبة عند غياب الشاهد."],
  ["الرحلات داخل الأطلس", "المسارات · المقاطع · ربط المحطات", "رتّب المحطات وراجع الرسم في الأطلس، مع إبقاء المقاطع غير المرسومة. اربط الحدث بالدور والشاهد الصحيح."],
  ["المصادر والمراجعة", "المصادر · الاستشهادات · التغييرات", "راجع موضع الاستشهاد والحقوق وآثار التغيير وقارن النسخ. قرار النشر يكون على مراجعة النسخة المعنيّة."],
];
type Working = { label: string; locator: string; media: string };
function baseline(): Working {
  return { label: links.events.get(featuredEvent)!.title.ar, locator: citations.get("demo-event")!.locator.value, media: "none" };
}
const publicVersion = baseline();
let working = { ...publicVersion };
let saved = { ...publicVersion };
let revision = 1;
let approved: number | undefined;
let scope = "working";
let message = "";

export function editor() {
  const preview = scope === "public" ? publicVersion : scope === "saved" ? saved : working;
  const exact = JSON.stringify(working) === JSON.stringify(saved);
  return `<div class="page editor-page"><header class="workspace-head"><div><p class="kicker">معاينة تحريرية محلية</p>
    <h1>من السجل إلى العرض</h1><p>تجربة خاصة في ذاكرة هذه الصفحة. ربط كل واجهة بمحرّرها المقترح أدناه.</p></div></header>
    <div class="editor-grid"><section class="record-section"><h2>تصحيح بطاقة مجلس السدر</h2>
    <form id="edit-demo" novalidate><label>عنوان الحدث<input id="edit-title" data-edit="label" value="${safe(working.label)}" maxlength="120" required></label>
    <label>موضع الاستشهاد<input id="edit-locator" data-edit="locator" value="${safe(working.locator)}" maxlength="180" required></label>
    <label>حالة الوسائط<select id="edit-media" data-edit="media">${option("none", "لا وسائط", working.media)}
      ${option("approved", "دراسة معمارية · مسموحة في العينة", working.media)}${option("restricted", "صورة · استخدام مقيّد", working.media)}</select></label>
    <div class="button-row"><button type="submit" class="primary">حفظ مسودة محلية</button>${actions("استعادة قيم المثال", "edit-reset")}</div>
    <p id="edit-status" role="status">${safe(message)}</p></form></section>
    <section class="record-section"><h2>نطاق المعاينة</h2>
      <label>النسخة<select id="preview-scope" data-select="preview-scope">${option("working", "قيد التحرير", scope)}
      ${option("saved", "المسودة المحفوظة · " + revision, scope)}${option("public", "العرض العام · 1", scope)}</select></label>
      <div class="editor-preview">
        ${preview.media === "approved" ? '<figure><img src="/assets/architectural-study.jpg" alt="رسم توضيحي لرواق حجري"><figcaption>رسم توضيحي للعينة</figcaption></figure>'
          : '<div class="media-fallback" aria-label="رمز بطاقة الحدث">س</div>'}
        <h3 id="editor-preview-title">${safe(preview.label || "عنوان مفقود")}</h3><p id="editor-preview-locator">${safe(preview.locator || "موضع الاستشهاد مفقود")}</p>
        ${preview.media === "restricted" ? "<p>الصورة مقيّدة؛ يظهر رمز السجل.</p>" : ""}${evidence(rows.events[0].citationIds)}</div>
      <p>المسودة ${revision} · العرض العام 1</p>
      <p>${approved === revision && exact ? "تمت الموافقة التوضيحية على المسودة المحفوظة." : "تتطلّب الموافقة مسودة محفوظة بمعلومات مكتملة."}</p>
      <div class="button-row"><button data-action="edit-approve"${!exact || !saved.label || !saved.locator ? " disabled" : ""}>اعتماد المسودة في المحاكاة</button>
      <button disabled>النشر محجوب في العرض</button></div></section></div>
    <section class="editor-ownership"><h2>جهات التحرير وسير العمل</h2><div class="editor-grid">${ownership.map(([feature, owner, flow]) =>
      `<article class="record-section"><h3>${feature}</h3><strong>${owner}</strong><p>${flow}</p></article>`).join("")}</div></section></div>`;
}
export function editInput(field: string, value: string) {
  if (field === "label" || field === "locator" || field === "media") working[field] = value;
  if (scope === "working") {
    document.querySelector("#editor-preview-title")!.textContent = working.label || "عنوان مفقود";
    document.querySelector("#editor-preview-locator")!.textContent = working.locator || "موضع الاستشهاد مفقود";
  }
  const button = document.querySelector<HTMLButtonElement>("[data-action='edit-approve']");
  if (button) button.disabled = JSON.stringify(working) !== JSON.stringify(saved);
}
export function saveLocal() {
  const missing = !working.label.trim() ? "edit-title" : !working.locator.trim() ? "edit-locator" : "";
  if (missing) {
    const input = document.getElementById(missing);
    input?.setAttribute("aria-invalid", "true");
    input?.focus();
    document.querySelector("#edit-status")!.textContent = "أكمل الحقل المطلوب واحفظ المسودة.";
    return false;
  }
  saved = { ...working };
  revision++;
  approved = undefined;
  message = "حُفظت المسودة المحلية رقم " + revision;
  return true;
}
export function editorAction(action: string, value?: string) {
  if (action === "edit-reset") { working = baseline(); message = "استعيدت قيم المثال في المساحة قيد التحرير."; }
  if (action === "edit-approve" && JSON.stringify(working) === JSON.stringify(saved)) approved = revision;
  if (action === "preview-scope" && value) scope = value;
}

