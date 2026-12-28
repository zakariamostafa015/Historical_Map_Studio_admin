import { people, links, stops, events, journey, person, stop, event, searchCatalogue } from './fixtures.mjs';
import { announce, bind, button, chip, control, emblem, esc, evidence, focus, icon, link, modal, number, pageHead, q } from './ui.mjs';
import { mapStage, paintProgress, wireMap } from './map.mjs';

const art = './assets/architectural-study.jpg';
const camera = { x: 0, y: 0, z: 1 };
const atlas = { place: 'gate', expanded: true, source: false };
const family = { id: 'salim', open: new Set() };
const compare = { ids: ['salim', ''], tab: 'ancestry' };
const playback = { progress: 0, index: 0, running: false, frame: 0, last: 0, details: false };
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let searchText = '';
let resultFocus = '';
const storageKey = 'ux01-public-resume-v1';
const backLink = () => link('الرئيسية', '#home', 'back-link', 'right');
const heroArt = (className = '') => `<figure class="${className}"><img src="${art}" width="1200" height="800" alt="قوس حجري في وادٍ متخيّل"><figcaption>رسم معماري تخيّلي</figcaption></figure>`;

function resumePerson() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    return saved?.version === 1 && saved?.kind === 'person' ? person(saved.id) : undefined;
  } catch { return undefined; }
}
function toggleResume(id) {
  try {
    if (resumePerson()?.id === id) localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, JSON.stringify({ version: 1, kind: 'person', id }));
    return true;
  } catch {
    announce('تعذر تذكّر هذه الشخصية. يمكنك متابعة التصفح.');
    return false;
  }
}
export function restoredHomeFocus() { const id = resultFocus; resultFocus = ''; return id; }

function home() {
  const remembered = resumePerson();
  const shortcuts = [
    ['الشخصيات', '#people', 'person'], ['الأنساب', '#family', 'tree'], ['المقارنة', '#compare', 'compare'],
    ['الأحداث', '#events', 'event'], ['الرحلات', '#journey', 'route'], ['المصادر', '#sources', 'book'],
  ];
  return `<div class="wrap home-layout">
    <section class="hero">
      <div class="hero-copy"><span class="art-line" aria-hidden="true"></span>
        <h1 id="page-title" tabindex="-1">اكتشف التاريخ الإسلامي</h1>
        <p>استكشف الشخصيات والأحداث والرحلات، وتتبّع ما نعرفه إلى مصادره.</p>
        <form id="home-search" class="search-form" role="search">
          <label class="sr-only" for="home-query">ابحث في المستكشف</label>
          <input id="home-query" type="search" dir="auto" placeholder="ابحث عن شخصية أو مكان أو حدث…" value="${esc(searchText)}" autocomplete="off">
          <button type="submit" class="button primary icon-button" aria-label="بحث">${icon('search')}</button>
        </form>
        <div id="home-results" class="search-results"></div>
        <div class="row wrap-row hero-actions">${link('استكشف الخريطة', '#atlas', 'button primary', 'map')}
          ${remembered ? `<div class="resume">${link('تابع استكشاف ' + remembered.name, '#person/' + remembered.id, 'button quiet', 'clock')}${control('إزالة الاستئناف', 'close', 'forget-resume')}</div>` : ''}
        </div>
      </div>${heroArt('hero-art')}
    </section>
    <nav class="discovery-grid" aria-label="طرق الاستكشاف">${shortcuts.map(([label, href, sprite]) =>
      `<a href="${href}" class="discovery"><span>${icon(sprite, 23)}</span><strong>${label}</strong>${icon('left', 16)}</a>`).join('')}</nav>
    <section aria-labelledby="featured"><div class="section-heading"><h2 id="featured">من الأطلس</h2>${link('كل الرحلات', '#journey', 'back-link', 'left')}</div>
      <div class="home-feature">
        <article class="feature-card"><div class="feature-illustration">${icon('route', 58)}</div>
          <div><span class="eyebrow">رحلة توضيحية</span><h3>${journey.name}</h3><p>ثلاث محطات، ومقطع واحد مرسوم.</p>${link('افتح الرحلة', '#journey', 'back-link', 'left')}</div>
        </article>
        ${mapStage({ preview: true })}
      </div>
    </section>
  </div>`;
}

function mountHome(_, render) {
  const input = q('#home-query');
  const show = (speak = false) => {
    const list = searchCatalogue(searchText);
    q('#home-results').innerHTML = !searchText.trim() ? '' : list.length ? `<p class="meta">${number(list.length)} نتائج</p><ul class="result-list">${list.map((entry, i) => `<li><a id="home-result-${i}" href="${entry.href}"><strong>${esc(entry.name)}</strong><span>${entry.kind} · ${esc(entry.extra)}</span>${icon('left', 16)}</a></li>`).join('')}</ul>` : '<p class="notice">لا توجد نتائج. جرّب اسمًا آخر أو كنية.</p>';
    q('#home-results').querySelectorAll('a').forEach(a => a.addEventListener('click', () => { resultFocus = a.id; }));
    if (speak) announce(list.length ? `عدد النتائج ${number(list.length)}` : 'لا توجد نتائج');
  };
  show();
  bind('home-query', 'input', () => { searchText = input.value; show(); });
  bind('home-query', 'keydown', e => {
    if (e.key === 'ArrowDown' && q('#home-result-0')) { e.preventDefault(); focus('home-result-0'); }
    if (e.key === 'Escape') { input.value = ''; searchText = ''; show(); }
  });
  bind('home-search', 'submit', e => { e.preventDefault(); show(true); });
  bind('forget-resume', 'click', () => {
    if (toggleResume(resumePerson()?.id)) render({ focusId: 'home-query' });
  });
}

function peoplePage() {
  return `<div class="wrap">${pageHead('الشخصيات', 'أسماء من القصة التوضيحية. اختر شخصية لقراءة ملخصها وعلاقاتها.', backLink())}
    <div class="directory">${people.map(entry => `<article class="panel person-tile">${emblem(entry, 'large')}
        <div><h2>${entry.name}</h2><p class="meta">${entry.alias}</p></div>
        ${link('افتح الملف', '#person/' + entry.id, 'button', 'left', `aria-label="افتح ملف ${entry.name}"`)}
      </article>`).join('')}</div></div>`;
}

function profile(id) {
  const entry = person(id);
  if (!entry) return `<div class="wrap">${pageHead('الشخصية غير متاحة')}${link('عرض الشخصيات', '#people', 'button primary')}</div>`;
  return `<div class="wrap">${pageHead(entry.name, entry.alias, link('الشخصيات', '#people', 'back-link', 'right'))}
    <div class="split-grid">
      <section class="panel profile"><div class="row">${emblem(entry,'large')}<div>${chip('شخصية تخيّلية','amber')}<h2>نبذة</h2></div></div>
        <p>${entry.description}</p>
        <div class="row wrap-row">${link('استكشف الأنساب', '#family/' + entry.id, 'button primary', 'tree')}${link('قارن الشخصية', '#compare/' + entry.id, 'button', 'compare')}</div>
        ${button(resumePerson()?.id === id ? 'إزالة الاستئناف' : 'تذكّر الشخصية للزيارة القادمة', 'remember-profile', 'quiet', 'clock')}
        <p id="resume-status" class="meta"></p>
      </section>
      <section class="panel"><h2>أحداث مرتبطة</h2>${events.filter(e => e.participants.includes(id)).map(e => `<p>${link(e.name, '#events/' + e.id, 'back-link', 'event')}</p>`).join('') || '<p>لا توجد أحداث مرتبطة في المثال.</p>'}
        <details><summary>المصدر والوسائط</summary>${evidence('بطاقة العائلة', 'الاسم والنبذة أمثلة واجهة. استُخدم الحرف الأول بدل صورة شخصية.')}</details>
      </section>
    </div></div>`;
}
function mountProfile(id, render) {
  bind('remember-profile','click', () => {
    if (toggleResume(id)) {
      render({ focusId: 'remember-profile' });
      q('#resume-status').textContent = resumePerson()?.id === id ? 'ستجد رابط المتابعة في الرئيسية.' : 'أُزيل رابط المتابعة.';
      announce(q('#resume-status').textContent);
    } else q('#resume-status').textContent = 'تعذر تذكّر الشخصية في هذا المتصفح.';
  });
}

function atlasPage() {
  const entry = stop(atlas.place);
  return `<div class="wrap atlas-wrap">${pageHead('أطلس الأماكن', '', backLink())}
    <div class="atlas-layout">
      ${mapStage({ selected: entry.id })}
      <section class="panel map-sheet" aria-label="ملخص المكان">
        <div class="section-heading"><span class="eyebrow">${icon('pin',17)} موقع تخيّلي</span>${control(atlas.expanded ? 'طي وصف المكان' : 'توسيع وصف المكان', atlas.expanded ? 'down' : 'left', 'atlas-expand', 'aria-expanded="' + atlas.expanded + '" aria-controls="atlas-description"')}</div>
        <h2>${entry.name}</h2>
        <div id="atlas-description" ${atlas.expanded ? '' : 'hidden'}><p>${entry.note}</p>
          <button class="button" id="atlas-evidence" type="button" aria-expanded="${atlas.source}" aria-controls="atlas-source">${icon('book')}المصدر والموضع</button>
          <div id="atlas-source" ${atlas.source ? '' : 'hidden'}>${evidence(entry.locator, entry.descriptor)}</div>
        </div>
        <div class="state-row"><label for="atlas-places">انتقل إلى مكان</label><select id="atlas-places">${stops.map(place => `<option value="${place.id}" ${place.id === entry.id ? 'selected' : ''}>${place.name}</option>`).join('')}</select></div>
        ${link('اعرض الرحلة على الخريطة', '#journey', 'button primary', 'route')}
      </section>
    </div>
  </div>`;
}
function mountAtlas(_, render) {
  function choose(key, focusId) {
    atlas.place = key;
    history.replaceState(null, '', '#atlas/' + key);
    atlas.expanded = true;
    atlas.source = false;
    render({ focusId });
    announce(stop(key).name);
  }
  wireMap(camera, key => choose(key, 'pin-' + key));
  bind('atlas-places', 'change', e => choose(e.target.value, 'atlas-places'));
  bind('atlas-expand', 'click', () => { atlas.expanded = !atlas.expanded; render({ focusId: 'atlas-expand' }); });
  bind('atlas-evidence', 'click', () => { atlas.source = !atlas.source; render({ focusId: 'atlas-evidence' }); });
}

function branch(id, direction, level = 0) {
  const rows = links.filter(claim => direction === 'up' ? claim.child === id : claim.parent === id);
  if (!rows.length) return level ? '' : '<p class="empty-inline">لا تظهر علاقات أخرى في بيانات المثال.</p>';
  return `<ul class="family-branch">${rows.map(claim => {
    const other = person(direction === 'up' ? claim.parent : claim.child);
    const key = direction + '-' + claim.id;
    const open = family.open.has(key);
    const hasMore = links.some(edge => direction === 'up' ? edge.child === other.id : edge.parent === other.id);
    return `<li><div class="family-node">${emblem(other)}<div><strong>${other.name}</strong><span>${direction === 'up' ? claim.type : 'من الأبناء'}</span></div>
      ${control('تفاصيل صلة ' + other.name, 'book', 'claim-' + key, `data-claim="${claim.id}"`)}
      ${hasMore ? control((open ? 'طي فرع ' : 'توسيع فرع ') + other.name, open ? 'minus' : 'plus', 'branch-' + key, `data-branch="${key}" aria-expanded="${open}" aria-controls="children-${key}"`) : ''}
    </div>${hasMore ? `<div id="children-${key}" ${open ? '' : 'hidden'}>${open ? branch(other.id, direction, level + 1) : ''}</div>` : ''}</li>`;
  }).join('')}</ul>`;
}
function familyPage() {
  const entry = person(family.id);
  return `<div class="wrap">${pageHead('الأنساب', 'تتبّع الأجداد والذرية، وافتح تفاصيل كل صلة.', backLink())}
    <section class="panel family-root"><div class="row">${emblem(entry, 'large')}<div><span class="eyebrow">الشخصية المحورية</span><h2>${entry.name}</h2></div></div>
      <div class="state-row"><label for="family-person">اختر شخصية</label><select id="family-person">${people.map(p => `<option value="${p.id}" ${p.id === entry.id ? 'selected' : ''}>${p.name}</option>`).join('')}</select></div>
    </section>
    <div class="split-grid tree-grid section-space">
      <section class="panel"><h2 class="row">${icon('tree')} الأجداد</h2>${branch(entry.id,'up')}</section>
      <section class="panel"><h2 class="row">${icon('tree')} الذرية</h2>${branch(entry.id,'down')}</section>
    </div>
    <p class="note">الشجرة تعرض صلات عائلة تخيّلية. ترتيب الفروع للقراءة.</p></div>`;
}
function mountFamily(_, render) {
  bind('family-person','change', e => {
    family.id = e.target.value;
    family.open.clear();
    history.replaceState(null, '', '#family/' + family.id);
    render({ focusId: 'family-person' });
  });
  document.querySelectorAll('[data-branch]').forEach(control => control.addEventListener('click', () => {
    const key = control.dataset.branch;
    if (family.open.has(key)) family.open.delete(key); else family.open.add(key);
    render({ focusId: control.id });
  }));
  document.querySelectorAll('[data-claim]').forEach(control => control.addEventListener('click', () => {
    const claim = links.find(row => row.id === control.dataset.claim);
    modal('تفاصيل الصلة', `<h3>${person(claim.parent).name} ← ${person(claim.child).name}</h3>
      <p>${claim.type} في المثال التوضيحي.</p>${evidence(claim.locator)}
      ${link('عرض ملف ' + person(claim.parent).name, '#person/' + claim.parent, 'button', 'person')}`, dialog => {
      q('a',dialog).addEventListener('click', () => dialog.close());
    });
  }));
}

function familyTrail(start) {
  const seen = new Map();
  let subject = start;
  let path = [start];
  while (subject) {
    const claim = links.find(row => row.child === subject);
    if (!claim || seen.has(claim.parent)) break;
    path = [...path, claim.parent];
    seen.set(claim.parent, path);
    subject = claim.parent;
  }
  return seen;
}
function comparePage() {
  const roster = compare.ids.map(person);
  const hasBoth = roster.every(Boolean);
  const tabs = [['ancestry','الأجداد'],['events','الأحداث'],['connections','الصلات']];
  const left = hasBoth ? familyTrail(roster[0].id) : new Map();
  const right = hasBoth ? familyTrail(roster[1].id) : new Map();
  const common = Array.from(left.keys()).filter(id => right.has(id)).sort((a,b) => left.get(a).length + right.get(a).length - left.get(b).length - right.get(b).length)[0];
  const relevant = events.filter(e => roster.some(p => p && e.participants.includes(p.id)));
  const places = [...new Set(relevant.map(e => e.place).filter(Boolean))].map(stop);
  const sections = {
    ancestry: common ? `<div class="shared-ancestor">${emblem(person(common), 'large')}<div><span class="eyebrow">أقرب جدّ مشترك في المثال</span><h2>${person(common).name}</h2></div></div>
      <div class="split-grid">${[left,right].map(trail => `<div class="comparison-path">${trail.get(common).map(id => `<span>${person(id).name}</span>`).join('')}</div>`).join('')}</div>`
      : '<p class="empty-inline">لا يظهر جدّ مشترك في العلاقات المتاحة لهذا الاختيار.</p>',
    events: relevant.map(e => `<article class="inline-record"><div><h3>${e.name}</h3><p>${e.descriptor}</p></div>${chip(roster.every(p => p && e.participants.includes(p.id)) ? 'حدث مشترك' : 'صلة بإحدى الشخصيتين','green')}${link('افتح الحدث', '#events/' + e.id, 'back-link', 'left')}</article>`).join('') || '<p class="empty-inline">لا توجد أحداث مرتبطة بهذا الاختيار.</p>',
    connections: (places.length ? places.map(place => `<div class="inline-record"><div><h3>${place.name}</h3><p>${relevant.filter(e => e.place === place.id).map(e => e.name).join('، ')}</p></div>${link('عرض على الخريطة', '#atlas/' + place.id, 'button', 'pin')}</div>`).join('')
      : '<p class="empty-inline">لا توجد أماكن مرتبطة بالأحداث المعروضة.</p>') + (common ? `<details><summary>قراءة أدلة العلاقات</summary>${evidence([left.get(common),right.get(common)].flatMap(trail => trail.slice(0,-1).map(child => links.find(claim => claim.child === child).locator)).join('؛ '),'مسارا القرابة في مجموعة الأمثلة.')}</details>` : ''),
  };
  return `<div class="wrap">${pageHead('مقارنة الشخصيات', 'اختر شخصيتين، ثم استكشف ما يربط بينهما.', backLink())}
    <div class="compare-roster">${roster.map((entry,i) => `<section class="panel roster-card"><div class="row">${entry ? emblem(entry,'large') : `<span class="emblem large gold">${icon('person')}</span>`}<div><span class="eyebrow">الشخصية ${i ? 'الثانية' : 'الأولى'}</span><h2>${entry ? entry.name : 'اختر شخصية'}</h2></div></div>
      <label class="sr-only" for="compare-person-${i}">الشخصية ${i ? 'الثانية' : 'الأولى'}</label><select id="compare-person-${i}"><option value="">اختر شخصية</option>${people.map(p => `<option value="${p.id}" ${entry?.id === p.id ? 'selected' : ''} ${roster[1-i]?.id === p.id ? 'disabled' : ''}>${p.name}</option>`).join('')}</select>
    </section>`).join('')}</div>
    <section class="panel section-space"><div class="segments" role="group" aria-label="أقسام المقارنة">${tabs.map(([key,label]) => `<button class="button" type="button" id="compare-${key}" aria-pressed="${compare.tab === key}" ${hasBoth ? '' : 'disabled'}>${label}</button>`).join('')}</div>
      <div id="compare-content" class="section-space">${hasBoth ? sections[compare.tab] : '<p class="empty-inline">أضف شخصية ثانية لعرض المقارنة.</p>'}</div>
    </section></div>`;
}
function mountCompare(_, render) {
  [0,1].forEach(i => bind('compare-person-' + i,'change', e => {
    compare.ids[i] = e.target.value;
    if (i === 0) history.replaceState(null, '', '#compare' + (compare.ids[0] ? '/' + compare.ids[0] : ''));
    render({ focusId: 'compare-person-' + i });
    announce('حُدّث اختيار المقارنة.');
  }));
  ['ancestry','events','connections'].forEach(key => bind('compare-' + key,'click', () => {
    compare.tab = key;
    render({ focusId: 'compare-' + key });
  }));
}

function eventsPage(id) {
  const selected = event(id) || events[0];
  return `<div class="wrap">${pageHead('الأحداث والخط الزمني', 'اختر حدثًا لقراءة ملخصه وتاريخه كما ورد في المثال.', backLink())}
    <div class="split-grid"><section class="panel"><h2>أحداث المثال</h2>
      <div class="timeline-list">${events.map(e => `<a class="timeline-entry" href="#events/${e.id}" ${e.id === selected.id ? 'aria-current="true"' : ''}><span>${e.year ? number(e.year) + ' هـ' : 'تاريخ غير محدد'}</span><strong>${e.name}</strong>${icon('left',17)}</a>`).join('')}</div></section>
    <article class="panel"><span class="eyebrow">${selected.descriptor}</span><h2>${selected.name}</h2>
      <p>${selected.description}</p><div class="row wrap-row">${selected.participants.map(id => link(person(id).name, '#person/' + id, 'button quiet', 'person')).join('')}</div>
      ${selected.place ? link('اعرض المكان', '#atlas/' + selected.place, 'button primary', 'pin') : '<p class="note">لم يُحدّد الموقع.</p>'}
      <details><summary>المصدر والتاريخ</summary>${evidence(selected.locator, selected.descriptor)}</details>
    </article></div></div>`;
}
function sourcesPage() {
  return `<div class="wrap">${pageHead('المصادر والأدلة', 'تظهر إحالة المصدر بجانب الصلة أو الحدث أو المحطة التي يوضحها.', backLink())}
    <section class="panel"><h2>ملف الأمثلة التوضيحية</h2><p>بطاقات مصممة لتجربة طريقة قراءة المواضع والعلاقات. جميع الأسماء والأماكن والمواضع خاصة بالنموذج.</p>
    <details><summary>بطاقة العائلة</summary>${evidence('الأسطر ٢–٧')}${link('اعرض الأنساب', '#family', 'button', 'tree')}</details>
    <details><summary>بطاقة المجلس</summary>${evidence('الفقرتان ٢ و٣')}${link('اعرض الأحداث', '#events', 'button', 'event')}</details>
    <details><summary>بطاقة المسار</summary>${evidence('المحطات ١–٣')}${link('اعرض الرحلة', '#journey', 'button', 'route')}</details></section></div>`;
}

function pause() {
  playback.running = false;
  cancelAnimationFrame(playback.frame);
  playback.last = 0;
}
export function navigatePublic(previous, view) {
  if (previous === 'journey' && view !== 'journey') pause();
}
function journeyPage() {
  const selected = stops[playback.index];
  const renderMotion = !reducedMotion.matches;
  return `<div class="wrap atlas-wrap">${pageHead(journey.name, 'مسار تصوّري للتوضيح، وليس طريقًا تاريخيًا موثقًا.', backLink())}
    <div class="atlas-layout">${mapStage({ selected: selected.id, playback: true })}
      <div class="journey-stack">
        <section class="panel transport" aria-label="تشغيل الرحلة">
          <div class="section-heading"><h2>محطات الرحلة</h2><span id="stop-count" class="meta">المحطة ${number(playback.index + 1)} من ${number(stops.length)}</span></div>
          <div class="transport-actions">
            ${control('المحطة السابقة','right','journey-prev',playback.index ? '' : 'disabled')}
            ${renderMotion ? button(playback.running ? 'إيقاف مؤقت' : (playback.index ? 'إعادة المقطع' : 'تشغيل'), 'journey-play', 'primary', playback.running ? 'pause' : 'play') : '<span class="chip green">عرض دون حركة</span>'}
            ${control('المحطة التالية','left','journey-next',playback.index < stops.length-1 ? '' : 'disabled')}
          </div>
          <div class="stop-picker" role="group" aria-label="اختر محطة">${stops.map((place,i) => `<button id="stop-${i}" class="button" type="button" aria-label="${place.name}" aria-pressed="${i === playback.index}">${number(i+1)}</button>`).join('')}</div>
          <p class="meta">زمن التشغيل يخص العرض. الجزء إلى الواحة غير مرسوم.</p>
        </section>
        <section class="panel journey-story"><span class="eyebrow">${selected.descriptor}</span><h2 id="journey-place">${selected.name}</h2><p>${selected.note}</p>
          <button id="journey-evidence" class="button" type="button" aria-controls="journey-source" aria-expanded="${playback.details}">${icon('book')}السياق والمصدر</button>
          <div id="journey-source" ${playback.details ? '' : 'hidden'}>${evidence(selected.locator, selected.descriptor)}</div>
        </section>
      </div>
    </div></div>`;
}
function mountJourney(_, render) {
  const paint = () => paintProgress(playback.progress, playback.index);
  const move = (index, focusId) => {
    pause();
    playback.index = index;
    playback.progress = index ? 1 : 0;
    playback.details = false;
    render({ focusId });
    announce('المحطة ' + stops[index].name);
  };
  const tick = now => {
    if (!playback.running) return;
    if (playback.last) playback.progress = Math.min(1, playback.progress + (now - playback.last)/5200);
    playback.last = now;
    paint();
    if (playback.progress >= 1) move(1, 'journey-play');
    else playback.frame = requestAnimationFrame(tick);
  };
  paint();
  wireMap(camera, id => move(stops.findIndex(place => place.id === id), 'pin-' + id));
  stops.forEach((_,i) => bind('stop-' + i,'click', () => move(i,'stop-' + i)));
  bind('journey-prev','click', () => move(playback.index - 1,'stop-' + (playback.index-1)));
  bind('journey-next','click', () => move(playback.index + 1,'stop-' + (playback.index+1)));
  bind('journey-play','click', () => {
    if (playback.running) { pause(); render({ focusId: 'journey-play' }); return; }
    if (playback.index || playback.progress >= 1) { playback.index = 0; playback.progress = 0; }
    playback.details = false;
    playback.running = true;
    render({ focusId: 'journey-play' });
    playback.frame = requestAnimationFrame(tick);
  });
  bind('journey-evidence','click', () => {
    pause(); playback.details = !playback.details; render({ focusId: 'journey-evidence' });
  });
}
function pauseOnPreferenceChange() {
  if (location.hash !== '#journey') return;
  pause();
  dispatchEvent(new HashChangeEvent('hashchange'));
}
reducedMotion.addEventListener('change', pauseOnPreferenceChange);
document.addEventListener('visibilitychange', () => { if (document.hidden && playback.running) pauseOnPreferenceChange(); });

export const publicViews = {
  home: { render: home, mount: mountHome },
  people: { render: peoplePage },
  person: { render: profile, mount: mountProfile },
  atlas: { prepare: id => { if (stop(id)) atlas.place = id; }, render: atlasPage, mount: mountAtlas },
  family: { prepare: id => { if (person(id) && id !== family.id) { family.id = id; family.open.clear(); } }, render: familyPage, mount: mountFamily },
  compare: { prepare: id => { if (person(id)) { compare.ids[0] = id; if (compare.ids[1] === id) compare.ids[1] = ''; } }, render: comparePage, mount: mountCompare },
  events: { render: eventsPage },
  journey: { render: journeyPage, mount: mountJourney },
  sources: { render: sourcesPage },
};
