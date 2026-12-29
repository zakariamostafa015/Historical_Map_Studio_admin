// Local visual review. This file has no Studio adapter or persistence.
const $ = id => document.getElementById(id);
const paths = {
  book: '<path d="M3 5c4-1 7 0 9 3 2-3 5-4 9-3v14c-4-1-7 0-9 2-2-2-5-3-9-2zM12 8v13"/>',
  search: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  layers: '<path d="m3 8 9-5 9 5-9 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  calendar: '<rect x="4" y="6" width="16" height="15" rx="2"/><path d="M8 3v6m8-6v6M4 11h16"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  fit: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/><circle cx="12" cy="12" r="2"/>',
  city: '<path d="M3 20h18M5 20V9h5v11m4 0V5h5v15M7 12h1m8-4h1m-1 4h1"/>',
  mountain: '<path d="m2 20 7-13 4 7 3-10 6 16zM7 10l2 2 2-2"/>',
  cave: '<path d="m2 20 3-9 5-6h5l5 6 2 9zM9 20v-5c0-3 6-3 6 0v5"/>',
  landmark: '<path d="M4 9h16L12 4zM6 11v7m6-7v7m6-7v7M4 20h16"/>',
  site: '<path d="M6 21V4m0 1c5-4 7 4 12 0v9c-5 4-7-4-12 0"/>',
  uncertain: '<circle cx="12" cy="12" r="8" stroke-dasharray="2 2"/><path d="M10 9c0-3 5-3 5 0 0 2-3 2-3 4m0 3h.01"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 17 5-5 3 3 4-5 6 7"/><circle cx="8" cy="8" r="1"/>',
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + paths[name] + '</svg>';
const close = '<button class="icon-button" type="button" data-action="close" aria-label="إغلاق">' + icon("close") + '</button>';
const periods = ["كل الحقب", "العهد المكي", "العهد المدني", "خلافة أبي بكر", "خلافة عمر", "خلافة عثمان", "خلافة علي"];
const bPhoto = "https://commons.wikimedia.org/w/index.php?title=File:General_view_of_the_battlefield_and_burial_ground_of_Badr,_Saudi_Arabia,_site_of_the_historic_battle_between_the_Prophet_Muhammad_and_the_Quraysh_in_624_(4).jpg&oldid=962450860";
const sample = [
  { id:"medina", name:"المدينة المنورة", alias:"يثرب", en:"Medina", icon:"city", group:"medina", p:[39.6108,24.4683], eras:[2,3,4,5,6], type:"مدينة" },
  { id:"uhud", name:"جبل أُحد", en:"Mount Uhud", icon:"mountain", group:"medina", p:[39.6139,24.5103], eras:[2], type:"جبل" },
  { id:"quba", name:"قباء", en:"Quba", icon:"landmark", group:"medina", p:[39.617222,24.439167], eras:[2], type:"معلم" },
  { id:"badr", name:"بدر", en:"Badr", icon:"site", p:[38.79047,23.78292], eras:[2], type:"موقع تاريخي" },
  { id:"mecca", name:"مكة", en:"Mecca", icon:"city", group:"mecca", p:[39.8262,21.4225], eras:[1,2], type:"مدينة" },
  { id:"thawr", name:"غار ثور", en:"Cave of Thawr", icon:"cave", group:"mecca", p:[39.850039,21.376819], eras:[2], type:"غار" },
  { id:"hira", name:"غار حراء", en:"Hira", icon:"cave", eras:[1], type:"غار" },
  { id:"saqifa", name:"سقيفة بني ساعدة", en:"Saqifa Bani Saida", icon:"landmark", eras:[3], type:"معلم" },
  { id:"kufa", name:"الكوفة", en:"Kufa", icon:"city", eras:[6], type:"مدينة" },
];
const atlas = document.querySelector(".atlas");
const panel = $("public-panel");
const admin = $("admin-panel");
const mapAdmin = $("map-admin");
const query = new URLSearchParams(location.search);
const state = {
  surface: query.get("screen") === "admin" ? "admin" : "atlas",
  panel: query.get("panel") || "peek",
  chosen: sample.find(record => record.id === query.get("place")) || sample[3],
  period: Number(query.get("period")) || 0,
  zoom: Number(query.get("zoom")) || 1,
  camera: null,
  layers: { places:true, labels:true, regions:true, routes:true },
  missing: query.get("panel") === "offline",
  overlap: "medina",
  adminMode: query.get("panel") === "capture" ? "capture" : "form",
  scope: "working",
  adminName: "بدر",
  storedPoint: [38.79047,23.78292],
  formPoint: [38.79047,23.78292],
  candidate: [38.795,23.79],
};
let previousFocus;
let scale;
let origin;
const toMercator = ([lng,lat]) => [(lng + 180)/360, (1 - Math.asinh(Math.tan(lat * Math.PI/180))/Math.PI)/2];
const position = p => {
  const [x,y] = toMercator(p);
  return [x * scale - origin[0], y * scale - origin[1]];
};
const pointAt = (x,y) => [(x+origin[0])/scale*360-180,
  Math.atan(Math.sinh(Math.PI*(1-2*(y+origin[1])/scale)))*180/Math.PI].map(value => Number(value.toFixed(5)));
const markerLabel = record => record.name;
const eligible = record => !state.period || record.eras.includes(state.period);
const tag = (label, kind = "") => '<span class="tag '+kind+'">'+label+'</span>';
const accuracy = record => record.p ? tag(icon("uncertain")+" موضع تقريبي") : tag(icon("uncertain")+" بلا إحداثيات");
const symbol = (name, size = "") => '<span class="symbol'+size+'">'+icon(name)+'</span>';
const button = (label, action, className = "") => '<button class="'+className+'" type="button" data-action="'+action+'">'+label+'</button>';
const heading = (title, extra = "") => '<div class="panel-head">'+extra+'<h2 tabindex="-1">'+title+'</h2>'+close+'</div>';
const body = html => '<div class="panel-body">'+html+'</div>';
const foot = html => '<div class="panel-foot">'+html+'</div>';
const legend = (label, description) => '<div class="media-row"><div><strong>'+label+'</strong><br><small>'+description+'</small></div></div>';
const list = content => '<ul class="list">'+content.map(row => '<li>'+row+'</li>').join("")+'</ul>';
const linkRow = (title, desc, name, action, pressed) => '<button type="button" class="list-button" data-action="'+action+'"'+
  (pressed === undefined ? "" : ' aria-pressed="'+pressed+'"')+'>'+symbol(name,"-small")+
  '<span><strong>'+title+'</strong><small>'+desc+'</small></span>'+icon("left")+'</button>';

function paintMap() {
  if (!atlas.clientWidth) return;
  const terrain = $("terrain");
  const points = $("map-points");
  const w = atlas.clientWidth;
  const h = atlas.clientHeight;
  const narrow = innerWidth <= 880;
  const adminScreen = state.surface === "admin";
  const center = state.camera || (adminScreen ? [39.35,23.7] : [narrow ? 39.6 : 41,24.05]);
  const anchor = toMercator(center);
  scale = (narrow ? 12400 : 17300) * state.zoom;
  origin = [anchor[0]*scale-w*(narrow ? .54 : .51), anchor[1]*scale-h*(narrow ? .32 : .48)];
  const z = state.zoom > 1.5 ? 6 : 5;
  const tileSize = scale / 2**z;
  const minX = Math.floor(origin[0]/tileSize);
  const minY = Math.floor(origin[1]/tileSize);
  const maxX = Math.floor((origin[0]+w)/tileSize);
  const maxY = Math.floor((origin[1]+h)/tileSize);
  const tiles = [];
  terrain.classList.toggle("unavailable", state.missing);
  if (!state.missing) for (let x=minX;x<=maxX;x++) for (let y=minY;y<=maxY;y++) {
    const img = document.createElement("img");
    img.alt = "";
    img.src = "../../../public/maps/tiles/natural-earth-ii/"+[z,x,y].join("/")+".webp";
    img.style.cssText = "width:"+Math.ceil(tileSize+.5)+"px;height:"+Math.ceil(tileSize+.5)+"px;left:"+(x*tileSize-origin[0])+"px;top:"+(y*tileSize-origin[1])+"px";
    img.onerror = () => img.remove();
    tiles.push(img);
  }
  terrain.replaceChildren(...tiles);
  points.replaceChildren();
  function addLabel(name, p, className) {
    const [x,y] = position(p);
    if (x < 60 || y < 58 || x > w-55 || y > h-54) return;
    const label = document.createElement("span");
    label.className = "region "+className;
    label.textContent = name;
    label.style.cssText = "left:"+x+"px;top:"+y+"px";
    points.append(label);
  }
  if (state.layers.regions && !adminScreen) {
    addLabel("الحجاز",[42.0,25.5],"");
    addLabel("البحر الأحمر",[36.9,21.95],"water");
  }
  function addPin(record, coordinate, count=0, label="", modern=false) {
    const [x,y] = position(coordinate);
    if (x < 21 || y < 18 || x > w-21 || y > h-18) return;
    const pin = document.createElement("button");
    pin.className = count ? "pin group-pin" : "pin";
    pin.type = "button";
    pin.dataset.action = count ? "cluster-"+record.group : "pick-"+record.id;
    pin.style.cssText = "left:"+x+"px;top:"+y+"px";
    pin.setAttribute("aria-label", count ? "مجموعة "+label+" "+count+" مواقع" : label || record.name);
    pin.setAttribute("aria-pressed", String(!count && state.chosen?.id === record.id && !modern));
    if (adminScreen) {
      pin.tabIndex = -1;
      pin.style.pointerEvents = "none";
    }
    const shape = count ? ("cluster "+(state.zoom > 1.5 ? "coincident" : "")) : modern ? "modern" : "approximate";
    pin.innerHTML = '<span class="pin-core '+shape+'">'+(count || icon(modern ? "fit" : record.icon))+'</span>'+
      (state.layers.labels && label ? '<span dir="rtl" class="pin-label" aria-hidden="true">'+label+'</span>' : "");
    points.append(pin);
  }
  if (adminScreen) {
    addPin(sample[3],state.scope === "working" ? state.formPoint : state.storedPoint,0,"الموضع المسجّل");
    if (state.adminMode === "capture") addPin(sample[3],state.candidate,0,"",true);
    return;
  }
  if (!state.layers.places) return;
  const placed = sample.filter(record => record.p && eligible(record));
  for (const group of ["medina","mecca"]) {
    const members = placed.filter(record => record.group === group);
    if (members.length > 1) addPin(members[0],members[0].p,members.length,markerLabel(members[0]));
    else if (members.length) addPin(members[0],members[0].p,0,markerLabel(members[0]));
  }
  placed.filter(record => !record.group).forEach(record => addPin(record,record.p,0,record.name));
}

function photo() {
  if (state.missing) return legend("رسم رمزي للموقع","تُعرض الصورة عند توفر الاتصال.");
  return '<figure class="place-photo"><img src="badr-modern.jpg" alt="جبال وأرض مفتوحة في بدر في صورة حديثة"><figcaption>'+
    'بدر اليوم · ٩ يونيو ٢٠٢١ · <a href="'+bPhoto+'">Prof. Mortel</a> · <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a></figcaption></figure>';
}
function placeSummary(record) {
  if (!record.p) return '<div class="notice">الموضع الدقيق قيد التحقق. يمكنك قراءة الشاهد من دون علامة على الخريطة.</div>';
  if (record.id === "badr") return photo()+
    '<p>يرد اسم بدر في القرآن. تمثّل العلامة موضعًا تقريبيًا قرب بدر الحالية.</p>'+
    '<div class="linked">'+linkRow("غزوة بدر","حدث مرتبط بالموقع","site","evidence")+'</div>';
  return '<div class="media-row">'+symbol(record.icon)+'<div><strong>رمز '+record.type+'</strong><br><small>تظهر الأيقونة عند غياب صورة مرخّصة.</small></div></div>'+
    (record.alias ? '<p>اسم تاريخي متداول: <strong>'+record.alias+'</strong>. نطاق عرض الاسم بحسب السنة قيد المراجعة.</p>' : "")+
    (record.group ? '<div class="linked">'+linkRow("الهجرة إلى المدينة","الرحلة ومحطاتها في الأطلس","layers","journey")+'</div>' : "");
}
function evidence(record) {
  if (record.id === "badr") return '<div class="evidence"><strong>القرآن الكريم</strong><small>آل عمران، الآية ١٢٣ · النص العربي في Quran.com</small>'+
    '<p>تذكر الآية بدرًا بالاسم.</p><a href="https://quran.com/3/123">اقرأ الآية</a></div>'+
    legend("موضع العلامة التقريبي","الإحداثي من سجل بدر الحالي في الاستوديو. تبقى حدود الحدث غير محددة.");
  if (record.id === "hira") return '<div class="evidence"><strong>السيرة النبوية · ابن هشام</strong><small>طبعة السقا والأبياري والشلبي، ١٩٥٥ · فصل ابتداء نزول جبريل</small>'+
    '<p>يورد النص خبر بدء الوحي في حراء.</p><a href="https://khzanah.com/books/23833?pageIndex=105">افتح النص في الخزانة</a></div>';
  if (record.id === "kufa") return '<div class="evidence"><strong>تاريخ الرسل والملوك · الطبري</strong><small>دار المعارف، تحقيق إبراهيم، ج ٥، ص ١٤٣ · أحداث سنة ٤٠ هـ</small>'+
    '<p>تذكر إحدى الروايات الكوفة وتختلف الروايات في تاريخ المقتل داخل السنة.</p><a href="https://usul.ai/ar/t/tarikh-al-tabari/2604">افتح صفحة المصدر</a></div>';
  return legend("مراجعة الشاهد مطلوبة","تظهر هنا الطبعة والموضع المحدد في المصدر بعد مراجعة نصه.");
}
function renderPanel() {
  const r = state.chosen || sample[3];
  panel.hidden = state.surface !== "atlas" || !state.panel || state.panel === "offline";
  if (panel.hidden) { panel.replaceChildren(); return; }
  panel.dataset.mode = state.panel;
  if (state.panel === "preview") {
    panel.innerHTML = heading("معاينة الأطلس",symbol("layers"))+
      body('<p>تصفّح الأماكن أو افتح الخريطة بالحالة نفسها.</p>')+
      foot(button("استكشف الخريطة","expand-atlas","primary"));
  } else if (["peek","place"].includes(state.panel)) {
    const summary = state.panel === "place";
    panel.innerHTML = '<div class="panel-head">'+symbol(r.icon)+'<div class="head-title"><h2 tabindex="-1">'+markerLabel(r)+
      '</h2>'+(!summary ? '<p class="peek-info">'+r.type+' · '+(r.p ? "موضع تقريبي" : "بلا إحداثيات")+'</p>' : '')+'</div>'+close+'</div>'+
      (summary ? body('<div class="row">'+tag(r.type,"green")+accuracy(r)+'</div>'+
        (!eligible(r) ? '<div class="notice">الموقع خارج الحقبة المعروضة.</div>' : '')+placeSummary(r)) : "")+
      foot(summary ? button("طي التفاصيل","peek","plain")+button("الشواهد","evidence","primary") :
        button("التفاصيل","place","primary")+button("الشواهد","evidence","plain"));
  } else if (state.panel === "evidence") {
    panel.innerHTML = heading("شواهد "+markerLabel(r),symbol("book"))+body(evidence(r))+foot(button("العودة إلى الموقع","place","plain"));
  } else if (state.panel === "period") {
    const dates = ["عرض سجل الأماكن","نحو ٦١٠–٦٢٢ م","٦٢٢–٦٣٢ م","٦٣٢–٦٣٤ م","٦٣٤–٦٤٤ م","٦٤٤–٦٥٦ م","٦٥٦–٦٦١ م"];
    panel.innerHTML = heading("الحقب التاريخية",symbol("calendar"))+body(list(periods.map((name,i) =>
      linkRow(name,dates[i],"calendar","period-"+i,state.period === i))));
  } else if (state.panel === "overlap") {
    const matches = sample.filter(record => record.group === state.overlap && eligible(record));
    panel.innerHTML = heading("مواقع متقاربة",symbol("layers"))+body(
      '<p>اختر موقعًا قرب '+(state.overlap === "medina" ? "المدينة المنورة" : "مكة")+'.</p>'+
      list(matches.map(record => linkRow(markerLabel(record),record.type+" · موضع تقريبي",record.icon,"pick-"+record.id))));
  } else if (state.panel === "search" || state.panel === "unlocated") {
    panel.innerHTML = heading(state.panel === "search" ? "البحث في الأطلس" : "أماكن بلا إحداثيات",symbol("search"))+
      body((state.panel === "search" ? '<input id="query" class="search-field" aria-label="اسم المكان أو الاسم البديل" placeholder="جرّب بدر أو يثرب">' : '')+
      '<div id="search-results" aria-live="polite"></div>');
    updateResults("");
  } else if (state.panel === "layers") {
    panel.innerHTML = heading("طبقات الخريطة",symbol("layers"))+body(
      [["places","المواقع والمعالم"],["labels","الأسماء"],["regions","الأقاليم"],["routes","الرحلات"]].map(([key,name]) =>
        '<label class="check-row"><input type="checkbox" data-layer="'+key+'" '+(state.layers[key]?"checked":"")+'> '+name+'</label>').join("")+
      '<div class="linked">'+button("أماكن بلا إحداثيات","unlocated")+button("اختبار تعذّر الخلفية","offline","plain")+'</div>'+
      '<small>خريطة تاريخية · Natural Earth II. يفتح الإصدار المتكامل الخريطة المرجعية من هذا الموضع.</small>');
  } else if (state.panel === "journey") {
    panel.innerHTML = heading("الهجرة إلى المدينة",symbol("layers"))+body(
      '<p>محطات الرحلة</p>'+list([sample[4],sample[5],sample[2],sample[0]].map(record => linkRow(record.name,record.type,record.icon,"pick-"+record.id)))+
      '<small>تبقى فجوات المسار ظاهرة بين المحطات التي لا تتوفر لها هندسة موثقة.</small>');
  }
}

function updateResults(input) {
  const normal = text => text.normalize("NFD").replace(/[\u064b-\u065f\u0670]/g,"").toLowerCase().trim();
  const matches = sample.filter(record => eligible(record) && (state.panel !== "unlocated" || !record.p) &&
    [record.name,record.alias,record.en].some(value => value && normal(value).includes(normal(input))));
  $("search-results").innerHTML = matches.length ? list(matches.map(record =>
    linkRow(record.name,record.p ? record.type+" · موضع تقريبي" : "متاح للقراءة · بلا إحداثيات",record.icon,"find-"+record.id))) :
    '<p class="notice">لا توجد نتائج في الحقبة المعروضة.</p>'+button("عرض كل الحقب","period-0");
}

function renderAdmin() {
  const visible = state.surface === "admin";
  admin.hidden = !visible;
  mapAdmin.hidden = !visible;
  $("workspace").classList.toggle("admin",visible);
  $("workspace").classList.toggle("compact-preview",!visible && state.panel === "preview");
  $("workspace").classList.toggle("admin-map-view",visible && state.adminMode !== "form");
  $("atlas-tab").setAttribute("aria-pressed",String(!visible));
  $("admin-tab").setAttribute("aria-pressed",String(visible));
  if (!visible) return;
  const escaped = state.adminName.replace(/[&<"]/g, char => ({"&":"&amp;","<":"&lt;",'"':"&quot;"})[char]);
  admin.innerHTML = '<div class="admin-lead"><small>السجلات / المواقع</small><h1>تحرير موقع</h1><div class="row">'+tag("نسخة العمل","green")+tag("قيد التحقق")+'</div></div>'+
    '<div class="admin-form">'+
    '<label>ابحث في المواقع<input id="admin-search" type="search" placeholder="ابحث عن اسم أو اسم بديل"></label>'+
    '<details open><summary>الموقع والتسمية</summary><label>الاسم بالعربية<input id="admin-name" value="'+escaped+'"></label>'+
    '<div class="form-grid"><label>نوع الموقع<select><option>موقع تاريخي</option><option>مدينة</option><option>غار</option></select></label>'+
    '<label>الحقبة<select><option>العهد المدني</option><option>العهد المكي</option></select></label></div></details>'+
    '<section class="admin-block"><h3>الموضع التاريخي</h3><div class="row">'+tag("تقريبي")+'<bdi dir="ltr">'+state.formPoint.join(", ")+'</bdi></div>'+
    '<small>مرجع حديث مستقل عن موضع الحدث التاريخي.</small>'+button("تصحيح الموضع على الخريطة","capture","primary")+
    button("معاينة على الخريطة","map-preview","plain")+'</section>'+
    '<details><summary>الأسماء والارتباطات</summary>'+legend("الأسماء البديلة","أضف الاسم وفترة استخدامه وشاهده.")+legend("الارتباطات","غزوة بدر · حدث مرتبط")+'</details>'+
    '<details><summary>الأيقونة والوسائط</summary>'+legend("أيقونة موقع","علامة على الخريطة + رمز بديل")+
    '<div class="media-row">'+symbol("image")+'<div><strong>بدر اليوم</strong><br><small>صورة معاصرة · Prof. Mortel · CC BY 2.0</small></div></div>'+
    legend("صورة مراجعتها معلّقة","تظهر الأيقونة البديلة إلى حين التحقق من إذن العرض.")+'</details>'+
    '<details><summary>الشواهد والمراجعة</summary>'+evidence(sample[3])+'<p class="notice">تحتاج دقة الموضع إلى مراجعة قبل النشر.</p></details>'+
    button("مراجعة التغييرات","review","plain")+'</div>';
  const scopeSelector = '<label>نطاق المعاينة<select id="preview-scope">'+
    [["working","نسخة العمل"],["saved","المسودة المحفوظة"],["published","النسخة المنشورة"]].map(([id,label])=>
      '<option value="'+id+'" '+(state.scope===id?"selected":"")+'>'+label+'</option>').join("")+'</select></label>';
  if (state.adminMode === "capture") {
    mapAdmin.innerHTML = '<div class="panel-head">'+symbol("fit")+'<div class="head-title"><h2>تصحيح الموضع</h2><small>الموضع التاريخي · نسخة العمل</small></div></div>'+
      body('<div class="row">'+tag("تقريبي")+tag("نقطة قيد التعديل","green")+'</div>'+
        '<p class="delta" dir="ltr">'+state.formPoint.join(", ")+' → <b id="candidate-delta">'+state.candidate.join(", ")+'</b></p>'+
        '<div class="form-grid"><label>خط الطول<input id="candidate-lng" dir="ltr" type="number" step="any" value="'+state.candidate[0]+'"></label>'+
        '<label>خط العرض<input id="candidate-lat" dir="ltr" type="number" step="any" value="'+state.candidate[1]+'"></label></div>'+
        '<small>يعود التطبيق إلى نموذج العمل. تُراجع المسودة وتُحفظ في خطوة مستقلة.</small>')+
      foot(button("تطبيق على النموذج","apply","primary")+button("إلغاء","cancel","plain"));
  } else {
    mapAdmin.innerHTML = '<div class="panel-head">'+symbol("layers")+'<div class="head-title"><h2>معاينة الموقع</h2><small>بدر · موضع تقريبي</small></div></div>'+
      body('<div class="preview-controls">'+scopeSelector+'</div><small>تظل المسودة والنسخة المنشورة منفصلتين عن تعديل النموذج.</small>')+
      (state.adminMode === "preview" ? foot(button("العودة إلى المحرر","cancel","plain")) : "");
  }
}

function redraw() {
  $("period-label").textContent = periods[state.period];
  const notice = $("atlas-notice");
  notice.hidden = !state.missing && state.zoom <= 1.5;
  notice.innerHTML = state.missing ? "تعذّر تحميل الخلفية "+button("إعادة المحاولة","retry") : "التضاريس للعرض الإقليمي";
  renderAdmin();
  renderPanel();
  paintMap();
  measure();
}
function measure() {
  const shelf = state.surface === "admin" ? mapAdmin : panel;
  atlas.style.setProperty("--sheet",shelf.offsetHeight+"px");
}
function openPanel(name, trigger) {
  if (trigger && !panel.contains(trigger)) previousFocus = {id:trigger.id, action:trigger.dataset.action, tool:trigger.dataset.panel};
  state.panel = name;
  redraw();
  (name === "search" ? $("query") : panel.querySelector("h2"))?.focus({preventScroll:true});
}
function closePanel() {
  state.panel = "";
  redraw();
  const lookup = previousFocus;
  if (lookup) (document.getElementById(lookup.id) || document.querySelector('[data-panel="'+lookup.tool+'"]') ||
    document.querySelector('[data-action="'+lookup.action+'"]'))?.focus({preventScroll:true});
}
function changeSurface(surface) {
  state.surface = surface;
  state.camera = null;
  state.zoom = 1;
  state.adminMode = "form";
  redraw();
}
function dispatch(action, trigger) {
  if (action.startsWith("period-")) {
    state.period = Number(action.slice(7));
    openPanel("period",trigger);
    panel.querySelector('button[aria-pressed="true"]')?.focus();
  } else if (action.startsWith("cluster-")) {
    state.overlap = action.slice(8);
    if (state.zoom < 1.5) {
      state.zoom = 1.75;
      state.camera = sample.find(record => record.group === state.overlap).p;
    }
    openPanel("overlap",trigger);
  } else if (action.startsWith("pick-") || action.startsWith("find-")) {
    state.chosen = sample.find(record => record.id === action.slice(5));
    if (action.startsWith("find-") && state.chosen.p) state.camera = state.chosen.p;
    openPanel("peek",trigger);
  } else if (action === "expand-atlas") {
    openPanel("peek",trigger);
  } else if (action === "close") {
    closePanel();
  } else if (action === "offline" || action === "retry") {
    state.missing = action === "offline";
    openPanel(state.missing ? "offline" : "layers",trigger);
    if (state.missing) $("atlas-notice").querySelector("button").focus();
  } else if (action === "capture" || action === "map-preview") {
    state.adminMode = action === "capture" ? "capture" : "preview";
    state.scope = "working";
    state.candidate = [...state.formPoint];
    redraw();
    mapAdmin.querySelector("h2").setAttribute("tabindex","-1");
    mapAdmin.querySelector("h2").focus({preventScroll:true});
  } else if (action === "apply" || action === "cancel") {
    if (action === "apply") state.formPoint = [...state.candidate];
    state.adminMode = "form";
    redraw();
    admin.querySelector('[data-action="capture"]').focus({preventScroll:true});
  } else if (action === "review") {
    const review = admin.querySelector(".admin-form details:last-of-type");
    review.open = true;
    review.scrollIntoView({block:"nearest"});
    review.querySelector("summary").focus({preventScroll:true});
  } else openPanel(action,trigger);
}

$("brand-icon").innerHTML = icon("book");
document.querySelectorAll("[data-icon]").forEach(element => element.innerHTML = icon(element.dataset.icon));
document.addEventListener("click", event => {
  const control = event.target.closest("button");
  if (!control) {
    if (state.surface === "admin" && state.adminMode === "capture" && atlas.contains(event.target)
        && !event.target.closest("aside, .map-admin, .map-credits, .map-actions")) {
      const rect = atlas.getBoundingClientRect();
      state.candidate = pointAt(event.clientX-rect.left,event.clientY-rect.top);
      redraw();
    }
    return;
  }
  if (control.dataset.panel) openPanel(control.dataset.panel,control);
  if (control.dataset.action) dispatch(control.dataset.action,control);
});
$("atlas-tab").addEventListener("click",() => changeSurface("atlas"));
$("admin-tab").addEventListener("click",() => changeSurface("admin"));
$("zoom-in").addEventListener("click",() => { state.zoom = Math.min(2.5,state.zoom*1.22); paintMap(); });
$("zoom-out").addEventListener("click",() => { state.zoom = Math.max(.65,state.zoom/1.22); paintMap(); });
$("fit").addEventListener("click",() => { state.zoom = 1; state.camera = null; redraw(); });
document.addEventListener("input", event => {
  const control = event.target;
  if (control.id === "query") updateResults(control.value);
  if (control.id === "admin-name") state.adminName = control.value;
  if (control.id === "candidate-lng" || control.id === "candidate-lat") {
    const lng = $("candidate-lng").valueAsNumber;
    const lat = $("candidate-lat").valueAsNumber;
    const apply = mapAdmin.querySelector('[data-action="apply"]');
    apply.disabled = !(lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90);
    if (!apply.disabled) {
      state.candidate = [lng,lat];
      $("candidate-delta").textContent = state.candidate.join(", ");
      paintMap();
    }
  }
});
document.addEventListener("change", event => {
  if (event.target.dataset.layer) {
    state.layers[event.target.dataset.layer] = event.target.checked;
    paintMap();
  }
  if (event.target.id === "preview-scope") {
    state.scope = event.target.value;
    paintMap();
  }
});
document.addEventListener("error",event => {
  if (!event.target.matches?.(".place-photo img")) return;
  event.target.closest("figure").outerHTML = legend("رسم رمزي للموقع","الصورة غير متاحة الآن.");
},true);
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (state.surface === "admin" && state.adminMode !== "form") dispatch("cancel");
  else if (state.panel === "evidence") openPanel("place");
  else if (state.surface === "atlas" && state.panel) closePanel();
});
addEventListener("resize", () => { paintMap(); measure(); });
new ResizeObserver(measure).observe(panel);
new ResizeObserver(measure).observe(mapAdmin);
redraw();
