// Presentation fixtures for UX-01 only. Coordinates are relative to a fictional map.
/** @typedef {{ id: string, name: string, alias: string, initials: string, description: string, color: string }} Person */
/** @type {Person[]} */
export const people = [
  { id: 'salim', name: 'سالم بن راشد', alias: 'ابن الوادي', initials: 'س', description: 'رحّالة من وادي السرو في القصة التوضيحية. يظهر في مجلس الواحة ويتصل اسمه بمحطات طريق الوادي.', color: 'pine' },
  { id: 'maryam', name: 'مريم بنت ليلى', alias: 'مريم الكاتبة', initials: 'م', description: 'كاتبة في القصة التوضيحية تجمع ملاحظات عن مجلس الواحة. ترتبط بسالم من جهة الأجداد.', color: 'plum' },
  { id: 'rashid', name: 'راشد بن ناصر', alias: 'راشد', initials: 'ر', description: 'والد سالم في عائلة النموذج.', color: 'gold' },
  { id: 'layla', name: 'ليلى بنت ناصر', alias: 'ليلى', initials: 'ل', description: 'والدة مريم في عائلة النموذج.', color: 'plum' },
  { id: 'nasir', name: 'ناصر بن هلال', alias: 'ناصر', initials: 'ن', description: 'الجد المشترك في عائلة النموذج.', color: 'gold' },
  { id: 'hana', name: 'هناء بنت سالم', alias: 'هناء', initials: 'هـ', description: 'ابنة سالم في عائلة النموذج.', color: 'pine' },
  { id: 'yasir', name: 'ياسر بن هناء', alias: 'ياسر', initials: 'ي', description: 'حفيد سالم من ابنته هناء في عائلة النموذج.', color: 'pine' },
];

export const links = [
  { id: 'r-s', parent: 'rashid', child: 'salim', type: 'أب', locator: 'بطاقة العائلة، السطر ٢' },
  { id: 'l-m', parent: 'layla', child: 'maryam', type: 'أم', locator: 'بطاقة العائلة، السطر ٣' },
  { id: 'n-r', parent: 'nasir', child: 'rashid', type: 'أب', locator: 'بطاقة العائلة، السطر ٤' },
  { id: 'n-l', parent: 'nasir', child: 'layla', type: 'أب', locator: 'بطاقة العائلة، السطر ٥' },
  { id: 's-h', parent: 'salim', child: 'hana', type: 'أب', locator: 'بطاقة العائلة، السطر ٦' },
  { id: 'h-y', parent: 'hana', child: 'yasir', type: 'أم', locator: 'بطاقة العائلة، السطر ٧' },
];

export const stops = [
  { id: 'valley', name: 'وادي السرو', descriptor: 'بداية الرحلة', note: 'يبدأ العرض عند الوادي. يظهر المقطع الأول بخط متقطع للدلالة على أنه توضيحي.', locator: 'بطاقة المسار، المحطة ١', x: 73, y: 69 },
  { id: 'gate', name: 'باب الوادي', descriptor: 'محطة في منتصف القصة', note: 'باب حجري تخيّلي تظهر عنده بطاقة سياق. ينتهي هنا الجزء المرسوم من المسار.', locator: 'بطاقة المسار، المحطة ٢', x: 53, y: 44 },
  { id: 'oasis', name: 'واحة السدر', descriptor: 'محطة بلا مسار مرسوم إليها', note: 'يمكن فتح المحطة مباشرة. المقطع من باب الوادي إلى الواحة غير مرسوم.', locator: 'بطاقة المسار، المحطة ٣', x: 32, y: 30 },
];

export const events = [
  { id: 'council', name: 'مجلس الواحة', descriptor: 'لقاء · السنة ١٢ هـ', year: 12, description: 'يجتمع سالم ومريم في الواحة في القصة التوضيحية. السنة معروضة بدقة سنة واحدة في المثال.', participants: ['salim', 'maryam'], locator: 'بطاقة المجلس، الفقرة ٢', place: 'oasis' },
  { id: 'notebook', name: 'تدوين أخبار الوادي', descriptor: 'نشاط معرفي · تاريخ غير محدد', year: null, description: 'تعمل مريم على جمع ملاحظات القصة. الموقع غير محدد في المثال.', participants: ['maryam'], locator: 'بطاقة المجلس، الفقرة ٣', place: null },
];

export const journey = { id: 'valley-route', name: 'من الوادي إلى الواحة', person: 'salim', descriptor: 'رحلة تصورية · ثلاث محطات' };
export const person = id => people.find(entry => entry.id === id);
export const stop = id => stops.find(entry => entry.id === id);
export const event = id => events.find(entry => entry.id === id);

const catalogue = [
  ...people.map(entry => ({ ...entry, kind: 'شخصية', href: '#person/' + entry.id, extra: entry.alias })),
  ...stops.map(entry => ({ ...entry, kind: 'مكان', href: '#atlas/' + entry.id, extra: entry.descriptor })),
  ...events.map(entry => ({ ...entry, kind: 'حدث', href: '#events/' + entry.id, extra: entry.descriptor })),
  { ...journey, kind: 'رحلة', href: '#journey', extra: journey.descriptor },
];
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').trim();
export function searchCatalogue(query) {
  const key = normalize(query);
  return key ? catalogue.filter(entry => normalize(entry.name + ' ' + entry.extra).includes(key)) : [];
}

/** @typedef {{ id: string, kind: string, name: string, alias: string, summary: string, asset: string, locator: string, location: string }} Draft */
/** @type {Draft} */
export const savedSeed = {
  id: 'demo-council', kind: 'حدث', name: 'مجلس الواحة', alias: 'مجلس السدر',
  summary: 'يلتقي سالم ومريم في مجلس الواحة في القصة التوضيحية.',
  asset: 'none', locator: '', location: 'oasis',
};
/** @type {Draft} */
export const publicSeed = {
  ...savedSeed, name: 'لقاء في الواحة', alias: '', summary: 'الملخص السابق للقصة التوضيحية.',
};

export const assets = [
  { id: 'none', name: 'بلا صورة', detail: 'يظهر رمز النوع والاسم.', icon: 'book' },
  { id: 'arch', name: 'رمز القوس', detail: 'رمز محلي. يظهر مع اسم السجل.', icon: 'arch' },
  { id: 'scene', name: 'رسم معماري', detail: 'رسم تخيلي للنموذج · مسموح في العرض المحلي.', icon: 'image' },
  { id: 'restricted', name: 'صورة مقيّدة', detail: 'ترخيص العرض غير متاح. سيظهر رمز بديل.', icon: 'lock' },
];
