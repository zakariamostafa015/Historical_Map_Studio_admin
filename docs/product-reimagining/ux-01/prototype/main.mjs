import { icon, bind, q, focus, link, modal, closeModal, pageHead, chip, button, evidence, announce } from './ui.mjs';
import { publicViews, navigatePublic, restoredHomeFocus } from './public.mjs';
import { studioViews } from './studio.mjs';

const explorer = [
  ['home', 'الرئيسية', 'home'], ['atlas', 'الخريطة', 'map'], ['people', 'الشخصيات', 'person'],
  ['family', 'الأنساب', 'tree'], ['compare', 'المقارنة', 'compare'], ['events', 'الأحداث', 'event'],
  ['journey', 'الرحلات', 'route'], ['sources', 'المصادر', 'book'],
];
const studio = [
  ['studio', 'مساحة العمل', 'home'], ['records', 'السجلات', 'book'], ['studio-map', 'الخريطة', 'map'],
  ['review', 'المراجعة', 'check'], ['release', 'النشر والاستعادة', 'undo'],
];
const main = q('#content');
let current = '';
let settings = null;
const designPath = '#identity';
const studioNames = new Set([...studio.map(([key]) => key), 'edit', 'relationships', 'studio-sources']);
const routes = { ...publicViews, ...studioViews, identity: { render: identity }, states: { render: states, mount: mountStates } };
const isSelected = (key, view) => key === view || (key === 'people' && view === 'person') || (key === 'records' && ['edit','relationships','studio-sources'].includes(view));
function menuLinks(items, view, className) {
  return items.map(([key, label, sprite]) => link(label, '#' + key, className, sprite, isSelected(key, view) ? 'aria-current="page"' : '')).join('');
}

function shell(view) {
  const inStudio = studioNames.has(view);
  const items = inStudio ? studio : explorer;
  const title = inStudio ? 'استوديو الخرائط التاريخية' : 'مستكشف التاريخ الإسلامي';
  const switchLink = inStudio ? link('المستكشف', '#home', 'switch-view', 'map') : link('الاستوديو', '#studio', 'switch-view', 'layers');
  const studioMode = inStudio ? ' studio-mode' : '';
  q('#shell').innerHTML = `
    <header class="masthead${studioMode}"><div class="mast-inner">
      <a class="brand" href="#${inStudio ? 'studio' : 'home'}">
        <span class="brand-mark">${inStudio ? icon('layers', 24) : '<img src="./assets/mark-primary.svg" width="36" height="36" alt="">'}</span>
        <span>${title}</span>
      </a>
      <nav class="desktop-nav" aria-label="${inStudio ? 'تنقل الاستوديو' : 'التنقل الرئيسي'}">${menuLinks(items, view, 'top-link')}</nav>
      <div class="mast-actions">${switchLink}<button class="button icon-button menu-toggle" id="menu-open" type="button" aria-label="القائمة">${icon('menu')}</button></div>
    </div></header>
    <nav class="dock${studioMode}" aria-label="تنقل الهاتف">
      ${menuLinks(inStudio ? items.slice(0, 4) : [items[0], items[1], items[2], items[5]], view, 'dock-link')}
      <button id="dock-more" type="button" class="dock-link">${icon('more')}<span>المزيد</span></button>
    </nav>`;
  function showMenu() {
    modal('انتقل إلى', `<nav class="menu-list" aria-label="كل الأقسام">${menuLinks(items, view, 'menu-link')}${switchLink}${link('هوية المنتج', designPath, 'menu-link', 'arch')}</nav>`, dialog => {
      dialog.querySelectorAll('a').forEach(a => a.addEventListener('click', closeModal));
    });
  }
  bind('menu-open', 'click', showMenu);
  bind('dock-more', 'click', showMenu);
}

function footer() {
  return `<footer class="prototype-footer"><span>مقترح تصميم <bdi>UX-01</bdi> · بيانات تخيّلية</span>
    <a href="${designPath}">هوية المنتج</a></footer>`;
}

let example = 'pending';
const examples = [
  ['pending','قيد التحميل'],['empty','نتيجة فارغة'],['offline','اتصال منقطع'],
  ['disputed','صلة مختلف فيها'],['conflict','تعارض التحرير'],
];
function states() {
  const panels = {
    pending: `<h2>البحث في المستكشف</h2><p class="notice" role="status" aria-busy="true">${icon('clock')} جارٍ البحث عن «سالم»…</p><div class="skeleton" aria-hidden="true"></div>`,
    empty: `<h2>لا توجد نتائج لهذا البحث</h2><p>جرّب الاسم الكامل أو اسمًا بديلًا.</p>${link('العودة إلى البحث', '#home', 'button primary','search')}`,
    offline: `<h2>يتعذر تحديث المصدر</h2><div class="notice warning">انقطع الاتصال. الموضع السابق معروض أدناه ويمكن إعادة المحاولة.</div>${evidence('بطاقة المسار، المحطة ٢')}${button('إعادة المحاولة','example-retry','primary','undo')}`,
    disputed: `<h2>صلة عائلية في المثال</h2>${chip('مختلف فيها','amber')}<p>يعرض النموذج قولين. تبقى هذه الصلة خارج مسار القرابة المحسوب حتى تُراجع أدلتها.</p><details><summary>عرض القولين وموضعيهما</summary>${evidence('بطاقة المقارنة، القول أ والقول ب')}</details>`,
    conflict: `<h2>تغيّرت المسودة منذ بدء التحرير</h2><p class="notice warning">بقي النص المحلي في المحرر. راجع النسخة الحالية قبل إعادة تطبيق التعديل.</p><div class="split-grid section-space"><div class="panel"><h3>النص المحلي</h3><p>وصف المجلس المراجع</p></div><div class="panel"><h3>النسخة المحفوظة <bdi>r4</bdi></h3><p>الملخص الحالي للمجلس</p></div></div>`,
  };
  return `<div class="wrap">${pageHead('حالات الواجهة', 'أمثلة للمراجعة على الشاشات الصغيرة والكبيرة.', link('هوية المنتج','#identity','back-link','right'))}
    <div class="segments" role="group" aria-label="اختر حالة">${examples.map(([key,title]) => `<button class="button" id="state-${key}" type="button" aria-pressed="${key === example}">${title}</button>`).join('')}</div>
    <section class="panel section-space" id="state-content">${panels[example]}</section></div>`;
}
function mountStates(_,render) {
  examples.forEach(([key]) => bind('state-' + key,'click', () => { example=key; render({focusId:'state-' + key}); }));
  bind('example-retry','click', () => { example='pending'; render({focusId:'state-pending'}); announce('جارٍ إعادة المحاولة في المثال.'); });
}

export function renderCurrent(options = {}) {
  const { view, item, selected } = settings;
  main.innerHTML = selected.render(item) + footer();
  selected.mount?.(item, renderCurrent);
  if (options.resetScroll) window.scrollTo(0, 0);
  if (options.focusId) focus(options.focusId);
}

function route() {
  const [requested, item = ''] = location.hash.slice(1).split('/');
  if (requested === 'content') { main.focus(); return; }
  const view = Object.hasOwn(routes, requested) ? requested : 'home';
  const previous = current;
  current = view;
  navigatePublic(previous, view);
  closeModal();
  settings = { view, item, selected: routes[view] };
  settings.selected.prepare?.(item);
  shell(view);
  const homeFocus = view === 'home' ? restoredHomeFocus() : '';
  renderCurrent({ resetScroll: true, focusId: homeFocus || (previous ? 'page-title' : '') });
  document.title = (q('#page-title')?.textContent || 'مقترح التصميم') + ' · UX-01';
}

function identity() {
  return `<div class="wrap">${pageHead('هوية المستكشف والاستوديو', 'خيارات العلامة والألوان للمراجعة.')}
    <div class="identity-panels">
      <section class="panel identity-sample"><img src="./assets/mark-primary.svg" width="64" height="64" alt=""><h2>مستكشف التاريخ الإسلامي</h2><p>الخيار أ · قوس وكتاب ونقطة</p><span lang="en" dir="ltr">Islamic History Explorer</span></section>
      <section class="panel identity-sample dark"><img src="./assets/mark-compact.svg" width="64" height="64" alt=""><h2>مستكشف التاريخ الإسلامي</h2><p>الخيار ب · قوس ونقطة، للاستخدام بحجم صغير</p></section>
      <section class="panel identity-sample"><span class="brand-mark studio-badge">${icon('layers', 32)}</span><h2>استوديو الخرائط التاريخية</h2><p>علامة الاستوديو · طبقات الخرائط</p><span lang="en" dir="ltr">Historical Map Studio</span></section>
    </div>
    <section class="panel section-space"><h2>الألوان والخط</h2><div class="swatches">
      ${[['#FAF8F3','السطح'],['#1F5B52','العلامة والإجراء'],['#24333A','النص'],['#EDE6D8','الرمل'],['#D7E5E8','الضباب'],['#C9A86A','الزخرفة']].map(([paint,name])=>`<div><span style="background:${paint}"></span><strong>${name}</strong><bdi>${paint}</bdi></div>`).join('')}
    </div><p>خط <bdi lang="en">IBM Plex Sans Arabic</bdi> للنص العربي. الخط اللاتيني الاحتياطي <bdi lang="en">Segoe UI</bdi>.</p></section>
    <section class="panel section-space"><h2>عناصر التفاعل</h2><div class="row wrap-row">
      ${link('استكشف الخريطة', '#atlas', 'button primary', 'map')}${link('عرض المصادر', '#sources', 'button', 'book')}
      ${chip('قيد المراجعة','amber')}${chip('محفوظ','green')}${chip('الدليل مفقود','danger')}
    </div>${link('راجع حالات التحميل والاسترداد', '#states', 'button quiet', 'left')}</section>
  </div>`;
}

addEventListener('hashchange', route);
function revealInput() {
  const field = document.activeElement;
  const available = visualViewport?.height ?? innerHeight;
  if (available > 560 || !field?.matches('.editor-panel input, .editor-panel textarea')) return;
  requestAnimationFrame(() => {
    if (field === document.activeElement) field.scrollIntoView({ block:'center', behavior:'instant' });
  });
}
document.addEventListener('focusin', revealInput);
visualViewport?.addEventListener('resize', revealInput);
q('.skip').addEventListener('click', event => { event.preventDefault(); main.focus(); });
route();
