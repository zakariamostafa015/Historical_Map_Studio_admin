import { bind, control, icon, number, q } from './ui.mjs';
import { stops } from './fixtures.mjs';

const path = 'M73 69 C64 66 68 58 61 55 S56 47 53 44';
const basin = 'M-8 78C10 73 13 46 29 43S45 29 53-8H-8Z';
const ridges = [
  'M21 83C31 77 37 57 49 53S60 39 62 25 68 11 83-7',
  'M34 110C39 96 56 91 59 77S76 71 76 55 90 40 95 29',
  'M53 110C58 91 77 96 83 79S98 69 109 64',
  'M-5 57C8 54 9 38 21 34S36 22 41-4',
];
function terrain() {
  const contours = ridges.flatMap((shape, i) => Array.from({ length: 5 }, (_, n) =>
    `<path d="${shape}" transform="translate(${(n - 2) * 1.5} ${(n - 2) * 2.1})" opacity="${i === 3 ? .29 : .52}"/>`)).join('');
  return `<svg class="terrain" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <defs><pattern id="map-grid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" stroke="#465e50" stroke-width=".14" fill="none" opacity=".35"/></pattern>
      <linearGradient id="map-land" x1="0" x2=".9" y1="0" y2="1"><stop stop-color="#f6e9cf"/><stop offset="1" stop-color="#dac29b"/></linearGradient></defs>
    <rect width="100" height="100" fill="url(#map-land)"/>
    <path d="${basin}" fill="#9bbcb5" stroke="#66897d" stroke-width=".4"/>
    <path d="M3 71C13 62 18 49 29 46S48 31 52 8" fill="none" stroke="#e9dfc5" stroke-width=".9" opacity=".75"/>
    <g fill="none" stroke="#a98658" stroke-width=".25">${contours}</g>
    <path d="M68 0Q56 13 53 23T46 43 25 62 11 100M93 5Q76 21 71 35T66 51 50 75 29 103M95 48Q86 57 88 73T68 96" fill="none" stroke="#e7d3aa" stroke-width="3" opacity=".7"/>
    <rect width="100" height="100" fill="url(#map-grid)"/>
  </svg>`;
}

export function mapStage({ selected = '', playback = false, preview = false } = {}) {
  const pins = stops.map((place, i) => preview
    ? `<a class="map-pin" style="--x:${place.x}%;--y:${place.y}%" href="#atlas/${place.id}" aria-label="${place.name}">${icon('pin', 17)}<span>${place.name}</span></a>`
    : `<button class="map-pin" type="button" id="pin-${place.id}" style="--x:${place.x}%;--y:${place.y}%" aria-pressed="${place.id === selected}" aria-label="${place.name}">${playback ? `<b>${number(i + 1)}</b>` : icon('pin', 18)}<span>${place.name}</span></button>`).join('');
  return `<div class="map-viewport ${preview ? 'map-preview' : ''}" id="map-viewport" aria-label="خريطة تخطيطية لأماكن خيالية">
    <div id="map-plane" class="map-plane">
      ${terrain()}
      <span class="map-label water-label" aria-hidden="true">الخليج</span>
      <span class="map-label land-label" aria-hidden="true">وادي السرو</span>
      ${playback ? `<svg class="terrain map-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path id="travel-path" d="${path}" fill="none" stroke="#285d50" stroke-width="3" stroke-dasharray="7 5" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><span id="travel-dot" class="travel-dot" aria-hidden="true"></span>` : ''}
      ${pins}
    </div>
    ${preview ? '' : `<div class="map-tools" role="group" aria-label="أدوات الخريطة">${control('تكبير الخريطة', 'plus', 'map-in')}${control('تصغير الخريطة', 'minus', 'map-out')}${control('إعادة ضبط الخريطة', 'target', 'map-reset')}</div><span class="north" aria-hidden="true">↑<br>شمال</span>`}
    <span class="map-credit">رسم تخطيطي أصلي · أماكن خيالية</span>
  </div>`;
}

export function wireMap(camera, choose) {
  const viewport = q('#map-viewport');
  const plane = q('#map-plane');
  if (!viewport || !plane) return;
  const apply = () => { plane.style.transform = `translate(${camera.x}px,${camera.y}px) scale(${camera.z})`; };
  const zoom = delta => { camera.z = Math.max(1, Math.min(1.8, camera.z + delta)); apply(); };
  bind('map-in', 'click', () => zoom(.2));
  bind('map-out', 'click', () => zoom(-.2));
  bind('map-reset', 'click', () => { Object.assign(camera, { x: 0, y: 0, z: 1 }); apply(); });
  for (const place of stops) bind('pin-' + place.id, 'click', () => choose(place.id));
  let drag = null;
  viewport.addEventListener('pointerdown', e => {
    if (e.target.closest('button, a')) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: camera.x, top: camera.y };
    viewport.setPointerCapture(e.pointerId);
  });
  viewport.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const bound = (n, limit) => Math.max(-limit, Math.min(limit, n));
    camera.x = bound(drag.left + e.clientX - drag.x, viewport.clientWidth * .15);
    camera.y = bound(drag.top + e.clientY - drag.y, viewport.clientHeight * .15);
    apply();
  });
  viewport.addEventListener('lostpointercapture', () => { drag = null; });
  apply();
}

export function paintProgress(progress, index) {
  const dot = q('#travel-dot');
  const line = q('#travel-path');
  if (!dot || !line) return;
  const point = index === 2 ? stops[2] : line.getPointAtLength(line.getTotalLength() * progress);
  dot.style.left = point.x + '%';
  dot.style.top = point.y + '%';
  dot.hidden = index !== 0 || progress === 0;
}
