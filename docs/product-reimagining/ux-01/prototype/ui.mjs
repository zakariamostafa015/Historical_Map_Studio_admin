const paths = {
  home: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',
  map: '<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  tree: '<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="19" r="2.5"/><circle cx="19" cy="19" r="2.5"/><path d="M12 7.5v5m-7 4v-4h14v4"/>',
  event: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4m8-4v4m-9 8h3m4 0h3"/>',
  route: '<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M8 6h8a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h8"/>',
  book: '<path d="M12 6C9 3.5 6 3 3 4v15c3-1 6-.5 9 2 3-2.5 6-3 9-2V4c-3-1-6-.5-9 2Zm0 0v15"/>',
  compare: '<rect x="3" y="5" width="7" height="14" rx="2"/><rect x="14" y="5" width="7" height="14" rx="2"/><path d="M5.5 10h2m9 4h2"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
  right: '<path d="m10 5 7 7-7 7"/>',
  left: '<path d="m14 5-7 7 7 7"/>',
  down: '<path d="m5 9 7 7 7-7"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.2"/>',
  play: '<path d="m8 4 13 8-13 8z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M9 5v14m6-14v14" stroke-width="3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  target: '<circle cx="12" cy="12" r="6"/><path d="M12 3v4m0 10v4M3 12h4m10 0h4"/>',
  check: '<path d="m4 12 5 5 11-11"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>',
  warn: '<path d="m12 3 10 17H2zM12 9v4m0 3v.2"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  arch: '<path d="M4 21V11c0-4 4-6 8-9 4 3 8 5 8 9v10H4Zm5 0v-7a3 3 0 0 1 6 0v7"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="8" r="2"/><path d="m3 18 6-5 3 3 4-5 5 6"/>',
  edit: '<path d="m5 19 4-1L20 7l-3-3L6 15zM14 7l3 3M3 21h18"/>',
  eye: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  undo: '<path d="M9 5 4 10l5 5m-5-5h10a5 5 0 0 1 0 10h-3"/>',
};
export const icon = (name, size = 21) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${paths[name] ?? ''}</svg>`;
export const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
export const number = value => new Intl.NumberFormat('ar-SA').format(value);
export const q = (selector, root = document) => root.querySelector(selector);
export const focus = id => document.getElementById(id)?.focus({ preventScroll: false });
export const announce = value => { q('#announce').textContent = value; };
export const pageHead = (title, lead = '', before = '') =>
  `<header class="page-head">${before}<h1 id="page-title" tabindex="-1">${title}</h1>${lead ? `<p>${lead}</p>` : ''}</header>`;
export const chip = (value, theme = '') => `<span class="chip ${theme}">${value}</span>`;
export const emblem = (entry, size = '') => `<span class="emblem ${entry.color} ${size}" aria-hidden="true">${esc(entry.initials)}</span>`;
export const control = (label, sprite, id, extra = '') => `<button type="button" id="${id}" class="button icon-button" aria-label="${label}" title="${label}" ${extra}>${icon(sprite, 20)}</button>`;
export const button = (label, id, classes = '', sprite = '') =>
  `<button type="button" id="${id}" class="button ${classes}">${sprite ? icon(sprite) : ''}${label}</button>`;
export const link = (label, href, classes = '', sprite = '', extra = '') =>
  `<a class="${classes}" href="${href}" ${extra}>${sprite ? icon(sprite) : ''}${label}</a>`;
export const bind = (id, event, fn) => document.getElementById(id)?.addEventListener(event, fn);

export function modal(title, body, onOpen) {
  const dialog = q('#dialog');
  dialog.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2><form method="dialog">${control('إغلاق', 'close', 'dialog-close')}</form></div><div class="dialog-body">${body}</div>`;
  q('#dialog-close', dialog).addEventListener('click', () => dialog.close());
  dialog.showModal();
  onOpen?.(dialog);
}
export const closeModal = () => { const dialog = q('#dialog'); if (dialog.open) dialog.close(); };

export function evidence(locator, claim = '') {
  return `<dl class="evidence-list"><div><dt>المصدر</dt><dd>ملف الأمثلة التوضيحية</dd></div><div><dt>الموضع داخل المصدر</dt><dd>${esc(locator)}</dd></div>${claim ? `<div><dt>ما يوضّحه المثال</dt><dd>${esc(claim)}</dd></div>` : ''}</dl><p class="note">موضع اصطناعي لاختبار العرض. لا يُستند إليه في البحث التاريخي.</p>`;
}
