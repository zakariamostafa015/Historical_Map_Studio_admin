import { assets, publicSeed, savedSeed, stop, stops } from './fixtures.mjs';
import { announce, bind, button, chip, closeModal, esc, evidence, focus, icon, link, modal, number, pageHead, q } from './ui.mjs';
import { mapStage, wireMap } from './map.mjs';

const art = './assets/architectural-study.jpg';
const camera = { x: 0, y: 0, z: 1 };
const steps = [['basics','بيانات السجل','edit'],['media','الوسائط','image'],['evidence','الأدلة','book'],['preview','المعاينة','eye']];
const state = {
  working: { ...savedSeed }, saved: { ...savedSeed }, published: { ...publicSeed },
  revision: 3, publicRevision: 2, submitted: null, approved: null, step: 'basics', scope: 'working',
  query: '', filter: '', problems: {}, status: '',
};
const recordSessions = new Map();
const scopeNames = { working: 'قيد التحرير', saved: 'مسودة محفوظة', published: 'نسخة منشورة' };
const statusChip = () => chip(dirty() ? 'تعديلات غير محفوظة' : 'مسودة محفوظة', dirty() ? 'amber' : 'green');
const revision = n => `<bdi dir="ltr">r${n}</bdi>`;
const dirty = () => Object.keys(state.working).some(key => state.working[key] !== state.saved[key]);
const eligible = () => Boolean(state.saved.name.trim() && state.saved.locator.trim() && state.saved.asset !== 'restricted');
const exactApproval = () => !dirty() && state.approved === state.revision && eligible();
const backToRecords = () => link('السجلات', '#records', 'back-link', 'right');
const recordName = () => esc(state.working.name.trim()) || 'سجل جديد';
const currentStep = () => steps.findIndex(([key]) => key === state.step);

function dashboard() {
  const tasks = [
    ['ابحث عن سجل','الاسم أو الكنية أو المعرّف','#records','search'],
    ['حرّر مجلس الواحة','أكمل الحقول والوسائط والدليل','#edit/council','edit'],
    ['راجع التغييرات','قارن المسودة بالنسخة المنشورة','#review','check'],
    ['افتح الخريطة','اعرض ارتباط المكان بالسجل','#studio-map','map'],
    ['راجع صلة قرابة','النوع والاتجاه والمصدر','#relationships','tree'],
    ['راجع المصادر','العمل والموضع والسجلات المرتبطة','#studio-sources','book'],
  ];
  return `<div class="wrap studio-wrap">${pageHead('مساحة العمل', 'اعثر على السجل وأكمل ما يحتاج إلى معالجة.')}
    <div class="studio-dashboard">
      <div class="studio-task-grid">${tasks.map(([title,sub,href,sprite]) => `<a class="panel task-card" href="${href}"><span>${icon(sprite,26)}</span><div><h2>${title}</h2><p>${sub}</p></div>${icon('left',17)}</a>`).join('')}</div>
      <aside class="panel queue"><h2>ما يحتاج إلى متابعة</h2>
        <div class="queue-item">${icon('book')}<div><h3>${esc(state.saved.name)}</h3><p>${state.saved.locator ? 'الموضع مضاف إلى المسودة' : 'الدليل يحتاج إلى موضع محدد'}</p></div></div>
        ${link('عرض حالة المراجعة', '#review', 'button primary', 'left')}
        <p class="meta">مسودة ${revision(state.revision)} · منشور ${revision(state.publicRevision)}</p>
      </aside>
    </div></div>`;
}

function resultRows() {
  const current = recordSessions.get('demo-council')?.saved ?? savedSeed;
  const rows = [current, { id:'demo-salim', kind:'شخصية', name:'سالم بن راشد', alias:'ابن الوادي' },
    { id:'demo-place', kind:'مكان', name:'واحة السدر', alias:'السدر' },
    { id:'demo-route', kind:'رحلة', name:'من الوادي إلى الواحة', alias:'طريق الوادي' }];
  for (const session of [...recordSessions.values(), state]) {
    const row = session.saved;
    if (!row.name) continue;
    const existing = rows.findIndex(item => item.id === row.id);
    if (existing === -1) rows.push(row);
    else rows[existing] = row;
  }
  const term = state.query.trim().toLowerCase();
  const found = rows.filter(row => (!state.filter || row.kind === state.filter) && (row.name + ' ' + row.alias + ' ' + row.id).toLowerCase().includes(term));
  return `<p class="meta" id="record-count">${number(found.length)} سجلات</p>` + (found.length ? found.map(row => {
    const editable = row.kind === 'شخصية' || row.kind === 'حدث';
    const sprite = ({ 'شخصية':'person', 'حدث':'event','مكان':'pin','رحلة':'route' })[row.kind];
    const href = editable ? '#edit/' + row.id.slice(5) : row.kind === 'مكان' ? '#studio-map' : '#studio-map/route';
    return `<a class="record-row" href="${href}"><span class="record-icon">${icon(sprite)}</span><span><strong>${esc(row.name)}</strong><span class="meta">${row.kind} · <bdi dir="ltr">${row.id}</bdi></span></span>${editable ? chip(row.locator ? 'موضع مضاف' : 'دليل ناقص',row.locator ? 'green' : 'amber') : ''}${icon('left',18)}</a>`;
  }).join('') : '<p class="notice">لا توجد سجلات مطابقة. غيّر البحث أو أزل مرشّح النوع.</p>');
}
function records() {
  return `<div class="wrap studio-wrap">${pageHead('السجلات', 'ابحث في كل أنواع السجلات من مكان واحد.')}
    <section class="panel records">
      <div class="section-heading"><h2>استكشف السجلات</h2>${link('إضافة سجل', '#edit/new', 'button primary','plus')}</div>
      <div class="record-filters"><div><label for="record-query">ابحث بالاسم أو الكنية أو المعرّف</label><input type="search" id="record-query" value="${esc(state.query)}" dir="auto" placeholder="مثال: مجلس الواحة"></div>
      <div><label for="record-kind">نوع السجل</label><select id="record-kind"><option value="">كل الأنواع</option>${['حدث','شخصية','مكان','رحلة'].map(kind => `<option ${state.filter === kind ? 'selected' : ''}>${kind}</option>`).join('')}</select></div></div>
      <div id="record-results">${resultRows()}</div>
      ${button('مسح البحث والمرشّح','records-reset','quiet','close')}
    </section></div>`;
}
function mountRecords() {
  const update = () => { q('#record-results').innerHTML = resultRows(); };
  bind('record-query','input', e => { state.query = e.target.value; update(); });
  bind('record-kind','change', e => { state.filter = e.target.value; update(); announce(q('#record-count').textContent); });
  bind('records-reset','click', () => { state.query=''; state.filter=''; q('#record-query').value=''; q('#record-kind').value=''; update(); focus('record-query'); });
}

function prepareEdit(id) {
  if (!id || state.working.id === 'demo-' + id) return;
  const target = 'demo-' + id;
  if (!recordSessions.has(target) && !['new','salim','council'].includes(id)) return;
  const { working, saved, published, revision, publicRevision, submitted, approved, step, scope, problems, status } = state;
  recordSessions.set(working.id, { working, saved, published, revision, publicRevision, submitted, approved, step, scope, problems, status });
  if (recordSessions.has(target)) {
    Object.assign(state, recordSessions.get(target));
    recordSessions.delete(target);
    return;
  }
  let template = savedSeed;
  if (id === 'new') {
    template = { id:'demo-new', kind:'حدث', name:'', alias:'', summary:'', asset:'none', locator:'', location:'' };
  } else if (id === 'salim') {
    template = { id:'demo-salim', kind:'شخصية', name:'سالم بن راشد', alias:'ابن الوادي', summary:'رحّالة في القصة التوضيحية.', asset:'none', locator:'', location:'valley' };
  }
  Object.assign(state, {
    working: { ...template }, saved: { ...template }, published: { ...template, name: '', summary: '' },
    revision: 0, publicRevision: 0, submitted: null, approved: null, step: 'basics', scope: 'working', problems: {}, status: '',
  });
}
function assetCard(value, large = false) {
  const asset = assets.find(row => row.id === value) || assets[0];
  if (asset.id === 'scene') return `<figure class="media-sample ${large ? 'large-media' : ''}"><img src="${art}" width="1200" height="800" alt="رسم تخيلي لقوس حجري في وادٍ"><figcaption>رسم تخيّلي · عرض محلي</figcaption></figure>`;
  const chosen = asset.id === 'restricted' ? 'arch' : asset.icon;
  return `<div class="media-fallback"><span>${icon(chosen,34)}</span><p>${asset.id === 'restricted' ? 'الحقوق غير متاحة. يظهر الرمز البديل.' : esc(asset.name)}</p></div>`;
}
function snapshot(scope) {
  const row = state[scope];
  const working = scope === 'working';
  return `<article class="public-preview"><div class="section-heading">
    ${chip(scopeNames[scope], working ? 'amber' : 'green')}
    <span class="meta">${working ? 'معاينة خاصة' : revision(scope === 'published' ? state.publicRevision : state.revision)}</span></div>
    ${scope === 'published' && !row.name ? '<p class="empty-inline">لم يُنشر هذا السجل في المثال.</p></article>' : `
    ${assetCard(row.asset,true)}
    <h3>${esc(row.name) || 'اسم السجل'}</h3>
    <p>${esc(row.summary) || 'الملخص غير مضاف.'}</p>
    ${row.location ? `<p class="meta">${icon('pin',16)} ${stop(row.location).name}</p>` : '<p class="meta">لم يُحدّد الموقع.</p>'}
    ${row.locator ? `<details><summary>المصدر والموضع</summary>${evidence(row.locator)}</details>` : '<p class="note">موضع الدليل غير مضاف.</p>'}`}
  </article>`;
}
function issue(id) {
  return state.problems[id] ? `<p class="field-error" id="${id}-error">${state.problems[id]}</p>` : '';
}
function field(key,label,hint,options = {}) {
  const id = 'field-' + key;
  const value = esc(state.working[key]);
  const attrs = `id="${id}" data-field="${key}" dir="auto" aria-describedby="${id}-hint${state.problems[id] ? ' ' + id + '-error' : ''}" ${state.problems[id] ? 'aria-invalid="true"' : ''}`;
  return `<div class="field"><label for="${id}">${label}</label><p id="${id}-hint" class="meta">${hint}</p>
    ${options.multi ? `<textarea ${attrs} rows="4">${value}</textarea>` : `<input ${attrs} value="${value}" ${options.required ? 'required' : ''} autocomplete="off">`}${issue(id)}</div>`;
}
function fieldsByStep() {
  switch (state.step) {
    case 'basics': return `<h2>البيانات الأساسية</h2>
      <div class="field"><label for="field-kind">نوع السجل</label><select id="field-kind" data-field="kind"><option ${state.working.kind==='حدث'?'selected':''}>حدث</option><option ${state.working.kind==='شخصية'?'selected':''}>شخصية</option></select></div>
      ${field('name','الاسم','مطلوب. يظهر في البحث والمعاينة.',{required:true})}
      ${field('alias','الاسم البديل','اختياري. يتيح العثور على السجل بهذه الصيغة.')}
      ${field('summary','ملخص للزائر','اختياري. اكتب وصفًا قصيرًا مناسبًا للقراءة على الهاتف.',{multi:true})}
      ${state.working.kind === 'شخصية' ? link('مراجعة صلة قرابة', '#relationships', 'button', 'tree') : ''}
      <div class="field"><strong>المكان المرتبط</strong><p class="meta">${stop(state.working.location)?.name ?? 'لم يُحدّد الموقع'}</p>${button('اختيار مكان','choose-place','', 'map')}</div>`;
    case 'media': return `<h2>الوسائط</h2><p>اختر صورة أو رمزًا من مكتبة النموذج. يظهر البديل عند غياب إذن العرض.</p>
      ${assetCard(state.working.asset)}${button('اختيار صورة أو رمز','choose-asset','primary','image')}
      <p class="meta">تُعرض حقوق الاستخدام في بطاقة كل وسيط.</p>
      <details><summary>متطلبات إضافة وسيط</summary>
        <ol><li>اختر ملفًا أو أدخل رابط المصدر.</li><li>سجّل نوع التمثيل والإذن والائتمان.</li><li>أضف وصفًا بديلًا وحدّد القصّ إن كان مسموحًا.</li><li>تحقّق من المعاينة قبل إرسال التغييرات.</li></ol>
        <p class="note">رفع الملف مقترح لمرحلة الوسائط.</p></details>`;
    case 'evidence': return `<h2>الدليل</h2><p>المصدر: ملف الأمثلة التوضيحية.</p>
      ${field('locator','موضع الدليل','مطلوب للمراجعة. استخدم مثلًا: بطاقة المجلس، الفقرة ٢.')}
      <div class="notice ${state.working.locator ? 'good' : 'warning'}">${state.working.locator ? 'الموضع موجود في النسخة قيد التحرير.' : 'موضع الدليل ناقص. أضفه ثم احفظ المسودة قبل طلب المراجعة.'}</div>`;
    default: return `<h2>معاينة الزائر</h2><div class="segments" role="group" aria-label="لقطة المعاينة">
      ${Object.entries(scopeNames).map(([key,name]) => `<button id="scope-${key}" class="button" type="button" aria-pressed="${key === state.scope}">${name}</button>`).join('')}
      </div><div class="section-space">${snapshot(state.scope)}</div>`;
  }
}
function edit() {
  const problems = Object.entries(state.problems);
  return `<div class="wrap studio-wrap">${pageHead(recordName(), '', backToRecords())}
    <div class="editor-state"><span class="row">${icon('edit')} محرر السجل</span><span id="dirty-status">${statusChip()}</span>
      <span class="meta">المسودة ${revision(state.revision)} · المنشور ${revision(state.publicRevision)}</span></div>
    <div class="editor-layout">
      <nav class="panel editor-steps" aria-label="خطوات المحرر">${steps.map(([key,label,sprite]) =>
        `<button class="step" type="button" id="step-${key}" ${state.step === key ? 'aria-current="step"' : ''}>${icon(sprite,19)}${label}</button>`).join('')}</nav>
      <section class="panel editor-panel">
        ${problems.length ? `<div class="notice warning" id="editor-errors" tabindex="-1"><strong>تحقّق من الحقول</strong>${problems.map(([id,message]) => `<button type="button" class="button quiet" data-error-to="${id}">${message}</button>`).join('')}</div>` : ''}
        <div id="step-content">${fieldsByStep()}</div>
        <div class="editor-actions row wrap-row">
          ${state.step !== 'preview' ? button('الخطوة التالية','editor-next','primary','left') : link('افتح المراجعة', '#review', 'button primary', 'check')}
          ${button('حفظ مسودة النموذج','editor-save','', 'check')}
        </div>
        <p class="meta" id="editor-status" role="status">${esc(state.status)}</p>
      </section>
    </div></div>`;
}

function mountEdit(_, render) {
  function showStep(key, target = 'step-' + key) {
    state.step = key;
    render({ focusId: target });
  }
  function assign(key,value) {
    state.working[key] = value;
    if (key === 'name') q('#page-title').textContent = state.working.name.trim() || 'سجل جديد';
    q('#dirty-status').innerHTML = statusChip();
    state.status = '';
    q('#editor-status').textContent = '';
  }
  function save(continueStep) {
    if (!state.working.name.trim()) {
      state.problems = { 'field-name':'أدخل اسم السجل.' };
      showStep('basics','editor-errors');
      return;
    }
    state.problems = {};
    if (continueStep) {
      showStep(steps[currentStep() + 1][0]);
      return;
    }
    if (dirty()) {
      state.saved = { ...state.working };
      state.revision += 1;
      state.approved = state.submitted = null;
    }
    state.status = 'حُفظت مسودة النموذج لهذه الجلسة.';
    render({ focusId: 'editor-save' });
    announce(state.status);
  }
  document.querySelectorAll('[data-field]').forEach(field => {
    const fieldEvent = field.tagName === 'SELECT' ? 'change' : 'input';
    field.addEventListener(fieldEvent, () => assign(field.dataset.field, field.value));
  });
  document.querySelectorAll('[data-error-to]').forEach(action => action.addEventListener('click', () => focus(action.dataset.errorTo)));
  steps.forEach(([key]) => bind('step-' + key,'click', () => showStep(key)));
  bind('editor-next','click', () => save(true));
  bind('editor-save','click', () => save(false));
  Object.keys(scopeNames).forEach(key => bind('scope-' + key,'click', () => { state.scope = key; render({ focusId: 'scope-' + key }); }));
  bind('choose-place','click', () => modal('المكان المرتبط', `<label for="place-choice">المكان</label><select id="place-choice">
    <option value="">غير محدد</option>${stops.map(place => `<option value="${place.id}" ${state.working.location === place.id ? 'selected' : ''}>${place.name}</option>`).join('')}
    </select><div class="row wrap-row section-space">${button('تطبيق','apply-place','primary','check')}${button('إلغاء','cancel-place')}</div>`, () => {
      bind('cancel-place','click', closeModal);
      bind('apply-place','click', () => { state.working.location=q('#place-choice').value; closeModal(); render({ focusId:'choose-place' }); });
    }));
  bind('choose-asset','click', () => modal('اختيار صورة أو رمز', `<div class="asset-picker">${assets.map(asset =>
    `<button type="button" class="asset-option" data-asset="${asset.id}" aria-pressed="${state.working.asset === asset.id}">
      <span>${icon(asset.icon,24)}</span><span><strong>${asset.name}</strong><small>${asset.detail}</small></span>
    </button>`).join('')}</div>`, dialog => {
      dialog.querySelectorAll('[data-asset]').forEach(option => option.addEventListener('click', () => {
        state.working.asset=option.dataset.asset; closeModal(); render({ focusId:'choose-asset' });
      }));
    }));
}

function blockers() {
  const reasons = [];
  if (dirty()) reasons.push('احفظ التعديلات قبل مراجعة النسخة.');
  if (!state.saved.locator.trim()) reasons.push('موضع الدليل مفقود من المسودة المحفوظة.');
  if (state.saved.asset === 'restricted') reasons.push('إذن عرض الوسيط غير متاح.');
  return reasons;
}
function review() {
  const reasons = blockers();
  const ready = exactApproval();
  const submitted = state.submitted === state.revision;
  return `<div class="wrap studio-wrap">${pageHead('مراجعة السجل', 'قارن النسخ واقرأ موضع الدليل قبل اعتماد المسودة.', backToRecords())}
    <div class="review-layout">
      <section class="panel"><div class="section-heading"><h2>${esc(state.saved.name)}</h2>${chip(ready ? 'مسودة معتمدة في النموذج' : submitted ? 'قيد المراجعة' : 'مسودة محفوظة',ready ? 'green' : 'amber')}</div>
        <div class="split-grid review-comparison">${snapshot('saved')}${snapshot('published')}</div>
        <details><summary>حقول السجل وأثر التغيير</summary><dl class="evidence-list"><div><dt>الاسم السابق</dt><dd>${esc(state.published.name)}</dd></div>
        <div><dt>الاسم في المسودة</dt><dd>${esc(state.saved.name)}</dd></div><div><dt>موضع الدليل</dt><dd>${esc(state.saved.locator) || 'ناقص'}</dd></div></dl></details>
      </section>
      <aside class="panel review-actions"><h2>قرار المراجعة</h2><p class="meta">المسودة ${revision(state.revision)} · النسخة المنشورة ${revision(state.publicRevision)}</p>
        ${reasons.length ? `<div class="notice warning"><strong>تحتاج المسودة إلى تصحيح</strong><ul>${reasons.map(reason => `<li>${reason}</li>`).join('')}</ul></div><button type="button" id="fix-evidence" class="button primary">${icon('edit')}العودة إلى المحرر</button>`
          : ready ? `<p class="notice good">المسودة مؤهلة في المحاكاة. النسخة المنشورة لم تتغير.</p>`
          : button(submitted ? 'اعتماد النسخة في المحاكاة' : 'إرسال النسخة للمراجعة في المحاكاة', 'review-advance', 'primary', 'check')}
        ${link('حالة النشر والاستعادة', '#release', 'button', 'lock')}
      </aside>
    </div></div>`;
}
function mountReview(_, render) {
  bind('fix-evidence','click', () => { state.step = dirty() && state.saved.locator ? 'basics' : 'evidence'; location.hash='#edit'; });
  bind('review-advance','click', () => {
    if (!eligible() || dirty()) return;
    if (state.submitted === state.revision) state.approved = state.revision;
    else state.submitted = state.revision;
    render({ focusId: state.approved === state.revision ? 'page-title' : 'review-advance' });
    announce(state.approved === state.revision ? 'اعتمدت المسودة في المحاكاة.' : 'أُرسلت المسودة المحددة للمراجعة في المحاكاة.');
  });
}
function release() {
  const ready = exactApproval();
  return `<div class="wrap studio-wrap">${pageHead('النشر والاستعادة', 'اطّلع على النسخة الحالية وشروط النشر.', link('المراجعة','#review','back-link','right'))}
    <div class="split-grid">
      <section class="panel"><span class="eyebrow">النسخة العامة الحالية</span><h2>${state.published.name ? revision(state.publicRevision) : 'غير منشور'}</h2><p>${esc(state.published.name)}</p>
        <details><summary>معاينة النسخة العامة</summary>${snapshot('published')}</details></section>
      <section class="panel"><h2>النشر متوقف</h2><div class="notice warning" id="release-reason">${ready ? 'المسودة مؤهلة في المحاكاة. النشر الفعلي غير متاح في النموذج.' : 'تحتاج المسودة إلى دليل ومراجعة للنسخة المحددة. النشر الفعلي غير متاح في النموذج.'}</div>
        <button type="button" class="button primary" disabled aria-describedby="release-reason">${icon('lock')}نشر</button>
        <details><summary>معاينة استعادة نسخة</summary><p>عند الاستعادة الفعلية سيظهر رقم النسخة المستهدفة وأثرها على القراءة العامة. تحتفظ المسودة بنسختها منفصلة.</p><button type="button" class="button" disabled>استعادة</button></details>
      </section>
    </div></div>`;
}

let spatialPlace = 'oasis';
function studioMap(id) {
  const current = stop(spatialPlace);
  return `<div class="wrap studio-wrap">${pageHead(id === 'route' ? 'مراجعة مسار الرحلة' : 'الخريطة في الاستوديو', '', backToRecords())}
    <div class="atlas-layout">${mapStage({ selected: current.id, playback: id === 'route' })}
      <section class="panel map-sheet"><span class="eyebrow">${id === 'route' ? 'محطة الرحلة' : 'سجل المكان'}</span><h2>${current.name}</h2>
        <p>${current.note}</p><div class="state-row"><label for="spatial-place">اختيار مكان</label><select id="spatial-place">
          ${stops.map(place => `<option value="${place.id}" ${place.id === current.id ? 'selected' : ''}>${place.name}</option>`).join('')}</select></div>
        <details><summary>بيانات الموقع واليقين</summary><p>رسم تخطيطي للنموذج. لا توجد إحداثيات تاريخية لهذا المثال.</p>
          <p class="note">${id === 'route' ? 'ترتيب المحطات محفوظ. الجزء الأخير يظهر كفجوة.' : 'إدخال الإحداثيات في التحرير الفعلي اختياري عند غياب الدليل.'}</p></details>
        <details><summary>موضع الدليل</summary>${evidence(current.locator)}</details>
        ${link(id === 'route' ? 'العودة إلى السجلات' : 'افتح السجل المرتبط', id === 'route' ? '#records' : '#edit/council', 'button primary','edit')}
      </section>
    </div></div>`;
}
function mountStudioMap(_,render) {
  wireMap(camera,id => { spatialPlace=id; render({ focusId:'pin-' + id }); });
  bind('spatial-place','change', e => { spatialPlace=e.target.value; render({ focusId:'spatial-place' }); });
}

function relationships() {
  return `<div class="wrap studio-wrap">${pageHead('تحرير صلة قرابة','سجّل نوع الصلة واتجاهها والموضع الذي يدعمها.',backToRecords())}
    <div class="split-grid">
      <section class="panel"><h2>صلة سالم وراشد</h2>
        <div class="field"><label for="relationship-parent">الأصل في الصلة</label><input id="relationship-parent" value="راشد بن ناصر" readonly></div>
        <div class="field"><label for="relationship-child">الفرع في الصلة</label><input id="relationship-child" value="سالم بن راشد" readonly></div>
        <div class="field"><label for="relationship-role">نوع الصلة</label><input id="relationship-role" value="أب" readonly></div>
        ${link('راجع المصدر', '#studio-sources', 'button primary','book')}
      </section>
      <section class="panel"><h2>ما سيظهر في الأنساب</h2><p>راشد بن ناصر ← سالم بن راشد</p>
        <details open><summary>موضع الدليل</summary>${evidence('بطاقة العائلة، السطر ٢')}</details>
        ${link('معاينة صلة الزائر', '#family/salim', 'button','eye')}
        <p class="note">عرض مقترح للحقول والارتباطات.</p>
      </section>
    </div></div>`;
}
function studioSources() {
  return `<div class="wrap studio-wrap">${pageHead('المصادر والأدلة','راجع العمل والموضع والصلات التي تستند إليه.',backToRecords())}
    <div class="split-grid">
      <section class="panel"><h2>ملف الأمثلة التوضيحية</h2>
        <div class="field"><label for="source-title">عنوان العمل</label><input id="source-title" value="ملف الأمثلة التوضيحية" readonly></div>
        <div class="field"><label for="source-locator">الموضع</label><input id="source-locator" value="بطاقة العائلة، السطر ٢" readonly></div>
        <div class="notice">الموضع اصطناعي للاختبار.</div>
      </section>
      <section class="panel"><h2>السجلات المرتبطة</h2><p>يصل الموضع بين راشد وسالم في شجرة العائلة التوضيحية.</p>
        ${link('عرض صلة القرابة', '#relationships', 'button primary','tree')}
        ${link('تصحيح دليل مجلس الواحة', '#edit/council', 'button','edit')}
      </section>
    </div></div>`;
}

export const studioViews = {
  studio: { render: dashboard },
  records: { render: records, mount: mountRecords },
  edit: { prepare: prepareEdit, render: edit, mount: mountEdit },
  'studio-map': { render: studioMap, mount: mountStudioMap },
  review: { render: review, mount: mountReview },
  release: { render: release },
  relationships: { render: relationships },
  'studio-sources': { render: studioSources },
};
