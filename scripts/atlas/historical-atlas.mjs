import { addIllustrativeRegions } from "./illustrative-regions.mjs";

// Phase 09 local replacement. This module describes records and performs no I/O.
const at = "2026-11-29T00:00:00.000Z";
const l = (ar, en) => ({ ar, en });
const yr = year => ({ precision: "year", year });
const year = (calendar, value, originalText, certainty = "stated") =>
  ({ kind: "point", calendar, date: yr(value), certainty, originalText });
const span = (calendar, first, last, originalText, certainty = "stated") =>
  ({ kind: "range", calendar, start: yr(first), end: yr(last), certainty, originalText });
const unknown = originalText => ({ kind: "unknown", calendar: null, certainty: "unknown", originalText });
const pt = coordinates => ({ type: "Point", coordinates });
const bukhari = "sahih-al-bukhari";
const madelung = "source-madelung-succession";
const chronology = "source-cambridge-islam-chronology";
const brockopp = "source-brockopp-companion-introduction";
const kufaStudy = "source-haider-kufa";
const encyclopedia = "source-ei-hudaybiya";
const wikidata = "source-wikidata-landmarks";
const gazetteer = "gazetteer-geonames";
const chronoUrl = "https://assets.cambridge.org/97811074/56945/frontmatter/9781107456945_frontmatter.pdf";
const companionUrl = "https://assets.cambridge.org/97805217/13726/excerpt/9780521713726_excerpt.pdf#page=9";
const madelungUrl = "https://www.cambridge.org/core/books/succession-to-muhammad/1F8CA4D35B362EF97EE20004F53763B2";
const kufaUrl = "https://www.cambridge.org/core/books/abs/origins-of-the-shia/kufa-and-the-classical-narratives-of-early-shiism/3FEDF22E300099D526C0888477A30560";
const eiUrl = "https://isamveri.org/pdfdkm/08/DKM081391.pdf";
const retainedAbuBakr = "citation-abu-bakr-hijra-3905";
const mecca = "location-9fb27e92-5c3d-488d-abcb-07659de04ecc";
const medina = "location-8e326210-17cd-4e88-9053-dae50aad6497";
const prophet = "prophet-muhammad";
const abuBakr = "abu-bakr-al-siddiq";
const umar = "umar-ibn-al-khattab";
const uthman = "uthman-ibn-affan";
const ali = "ali-ibn-abi-talib";
const aisha = "aisha-bint-abi-bakr";
const khadija = "khadija-bint-khuwaylid";
const asma = "asma-bint-abi-bakr";
const alAs = "al-as-ibn-wail";
const hijrah = year("hijri", 1, "1 AH / 622 CE");
const hudaybiyyah = { ...year("hijri", 6, "Dhū al-Qaʿda, 6 AH"), date: { precision: "month", year: 6, month: 11 } };
const interruption = unknown("«خرج أبو بكر مهاجرًا نحو أرض الحبشة» (البخاري 3905)");
const meccanEra = l("العهد النبوي", "Prophetic era");
const rashidunEra = l("عهد الخلفاء الراشدين", "Rashidun era");

export const atlasDisplay = {
  title: l("أطلس صدر الإسلام", "Atlas of Early Islam"),
  initialCamera: { center: [39.5, 23], zoom: 6, bounds: [38.3, 21.1, 40.5, 24.9] },
};

export const obsoleteCitations = new Set(["citation-aisha-qasim-5211", "citation-aisha-urwa-4450", "citation-umar-succession"]);
export const retirementIds = {
  regions: ["region-22813203-de1c-4b71-83f7-04844cd9075e", "region-73ba8f1a-2cf9-4a63-ae42-6abb564042c9"],
  characters: ["al-qasim-ibn-muhammad", "said-ibn-al-musayyib", "urwa-ibn-al-zubayr"],
  events: ["event-aisha-knowledge-transmission", "event-said-medina-scholarship"],
  "event-participants": ["participant-16a999c7-e778-49e2-87cb-57b28a69805a", "participant-18827a56-bca8-450c-8c87-1e778f196bf6",
    "participant-54076f27-56ca-4082-9e94-c54fe888ffec", "participant-62b9ff39-279f-42ec-8cb8-7b021f289e05",
    "participant-f381c3da-6e9f-4d8d-acd8-fa29b305f7ab", "participant-fc1d7ae1-ba42-4f35-8c4b-ef72f882e897"],
  "event-locations": ["event-location-3e3cc33f-fc48-42ef-beb4-1e9de4d03c55", "event-location-847688d9-d7cc-4297-806a-263053d91103",
    "event-location-da607cff-1035-45d1-a30d-e540a13425c3"],
  "person-locations": ["person-location-2b830969-dd21-4e32-ba95-e68ff7f06e5d", "person-location-32a213e2-e8ea-4a8e-81c2-d2f89f13e095",
    "person-location-698b49f9-6f88-4f61-847b-0a901bfad078", "person-location-7aa18578-a785-4a7b-b4b6-d725fedfbc6c",
    "person-location-ad9a18f4-865a-4e20-a349-a22999771b38", "person-location-f194c62e-563d-4ea9-9337-820c7db81fc9"],
};
export const stableUpdates = new Set([abuBakr, umar, aisha, "event-umar-caliphate-13ah", medina, mecca, "studio-settings"]);
export const preservedIds = new Set(["natural-earth-ii", "openstreetmap-standard", "appearance-d10872e81e168578",
  "appearance-d612b47552ba4d1d", gazetteer, "natural-earth", "openstreetmap", bukhari, madelung,
  "natural-earth-raster", "osm-standard-tiles", "gazetteer-reference-geonames-104515",
  "gazetteer-reference-geonames-109223", retainedAbuBakr]);

export function buildHistoricalAtlas(baseline) {
  const dataset = structuredClone(baseline);
  const stores = dataset.collections;
  for (const [collection, ids] of Object.entries(retirementIds)) {
    stores[collection] = stores[collection].filter(record => !ids.includes(record.id));
  }
  function put(collection, id, content) {
    const index = stores[collection].findIndex(record => record.id === id);
    const prior = stores[collection][index];
    const record = { id, schemaVersion: 1, createdAt: prior?.createdAt ?? at, updatedAt: prior?.updatedAt ?? at,
      revision: prior?.revision ?? 1, editorialStatus: prior?.editorialStatus ?? "draft",
      ...(prior?.author ? { author: prior.author } : {}), ...content };
    if (index === -1) stores[collection].push(record);
    else stores[collection][index] = record;
    return id;
  }
  const rights = "Linked reference and original editorial paraphrase. No source text, illustrations, or map geometry reproduced.";
  function source(id, kind, title, authors, publisher, url, license = rights) {
    put("sources", id, { kind, title, authors, publisher, url, rights: license, attribution: authors.join("; ") || publisher });
  }
  function cite(id, sourceId, kind, value, url, claim) {
    return put("citations", `evidence-${id}`, { sourceId, claim, locator: { kind, value }, url });
  }
  const hadith = (id, number, claim, url = `https://sunnah.com/bukhari:${number}`) =>
    cite(id, bukhari, "narration", `Ṣaḥīḥ al-Bukhārī ${number}`, url, claim);
  const epoch = (id, claim) => cite(id, chronology, "section", "Chronology, pp. xxiii–xxiv", chronoUrl, claim);

  source(chronology, "book", l("التسلسل الزمني في تاريخ كامبريدج الجديد للإسلام", "The New Cambridge History of Islam, vol. 1, Chronology"),
    ["Chase F. Robinson (editor)"], "Cambridge University Press", chronoUrl);
  source(brockopp, "book", l("مقدمة رفيق كامبريدج إلى محمد ﷺ", "The Cambridge Companion to Muhammad, Introduction"),
    ["Jonathan E. Brockopp"], "Cambridge University Press", companionUrl);
  source(kufaStudy, "book", l("الكوفة والروايات عن التشيع المبكر", "Kūfa and the Classical Narratives of Early Shīʿism"),
    ["Najam Haider"], "Cambridge University Press", kufaUrl);
  source(encyclopedia, "article", l("الحديبية في دائرة المعارف الإسلامية", "Al-Ḥudaybiya, Encyclopaedia of Islam, second edition"),
    ["W. Montgomery Watt"], "Brill", eiUrl);
  source(wikidata, "dataset", l("إحداثيات المعالم الحديثة في ويكي بيانات", "Wikidata modern landmark coordinates"),
    ["Wikidata contributors"], "Wikimedia Foundation", "https://www.wikidata.org/wiki/Wikidata:Licensing",
    "CC0 1.0 for structured data. Atlas identifies the items and uses the points as modern references.");
  source("source-saudi-badr", "website", l("موقع غزوة بدر", "The Site of the Battle of Badr"),
    [], "Saudipedia", "https://saudipedia.com/en/the-site-of-the-battle-of-badr");
  source("source-discover-makkah-hira", "website", l("جبل النور وغار حراء", "Mount al-Nour and Cave of Hira"),
    [], "Discover Makkah", "https://discovermakkah.sa/en/places-worth-visiting/stories-from-the-heart-of-mecca/mount-al-nour-and-cave-of-hira");
  source("source-hudaybiyyah-modern-pin", "map", l("مرجع موضع الحديبية الحديث", "Modern Hudaybiyyah location reference"),
    ["Abou Ahmed"], "Visit Arabia", "https://visitearabie.com/en/lieu/site-sulh-al-hudaybiyya");
  const opening = hadith("first-revelation", "3", l("تروي عائشة بدء الوحي للنبي ﷺ في حراء وعودته إلى خديجة.",
    "Aisha narrates the beginning of revelation to the Prophet ﷺ at Hira and his return to Khadija."));
  const firstYear = epoch("first-revelation-chronology", l("يؤرّخ التسلسل بداية الوحي بنحو ٦١٠م.", "The chronology places the first revelations around 610 CE."));
  const prophetMigration = hadith("prophet-migration-permission", "3905", l("يروي الحديث إذن الهجرة للنبي ﷺ وخروجه في صحبة أبي بكر.",
    "The account records the Prophet’s permission to migrate and departure in Abu Bakr’s company."));
  const migrationYear = epoch("hijrah-chronology", l("تضع قائمة التسلسل الهجرة في ١هـ / ٦٢٢م.", "The chronology dates the migration to 1 AH / 622 CE."));
  const cave = hadith("hijrah-thawr", "3905", l("مكث النبي ﷺ وأبو بكر ثلاث ليالٍ في غار ثور قبل متابعة السير.",
    "The Prophet ﷺ and Abu Bakr stayed three nights in the cave on Thawr before continuing."));
  const asmaProvisions = hadith("asma-provisions", "3905", l("أعدّت أسماء متاع السفر وربطت وعاء الزاد بقطعة من نطاقها.",
    "Asma helped prepare supplies for the migration and tied the provision bag with part of her belt."));
  const guide = hadith("hijrah-guide", "3905", l("استُؤجر دليل وأخذ بهما طريق الساحل بعد الخروج من ثور.",
    "A hired guide led the two travelers by a coastal route after they left Thawr."));
  const quba = hadith("hijrah-quba-arrival", "3906", l("يصف الخبر وصول النبي ﷺ وأبي بكر إلى بني عمرو بن عوف.",
    "The account describes the Prophet ﷺ and Abu Bakr arriving among Banu Amr ibn Awf at Quba."));
  const prophetCity = hadith("prophet-medina-arrival", "3906", l("يصف الخبر إقامة النبي ﷺ عند بني عمرو بن عوف ثم انتقاله إلى موضع مسجده بالمدينة.",
    "The narration follows the Prophet ﷺ from his stay with Banu Amr ibn Awf to the site of his mosque in Medina."));
  const abuCity = hadith("abu-bakr-medina-presence", "3926", l("تذكر عائشة مرض أبي بكر في المدينة بعد الهجرة وزيارتها له.",
    "Aisha recalls Abu Bakr’s illness in Medina after the migration and describes visiting him there."));
  const attempted = hadith("interrupted-departure", "3905", l("خرج أبو بكر يريد الهجرة إلى الحبشة وبلغ برك الغماد ثم عاد في جوار ابن الدغنة.",
    "Abu Bakr set out intending to migrate to Abyssinia, reached Bark al-Ghimad, and returned under Ibn al-Daghina’s protection."));
  const umarEarly = hadith("umar-al-as-protection", "3864", l("يروي ابن عمر جوار العاص بن وائل لعمر بعد أن شاع إسلامه، ويذكر تحالف القومين.",
    "Ibn Umar recounts al-As ibn Wail extending protection after Umar’s conversion became known and recalls the two groups’ alliance."));
  const badrDate = cite("badr-chronology", brockopp, "page", "Introduction, p. 9 (Badr date)", companionUrl,
    l("يؤرَّخ لقاء بدر في ٢هـ / ٦٢٤م.", "The Battle of Badr is dated 2 AH / 624 CE."));
  const atBadr = cite("prophet-badr", brockopp, "page", "Introduction, p. 9 (Badr encounter)", companionUrl,
    l("يذكر المصدر حضور النبي ﷺ مع أصحابه عند لقاء جيش مكة في بدر.",
      "The account places Muhammad ﷺ and his followers at the encounter with the Meccan force at Badr."));
  const badrPlace = cite("badr-site", "source-saudi-badr", "section", "Site of the Battle of Badr",
    "https://saudipedia.com/en/the-site-of-the-battle-of-badr", l("تقع ساحة المعركة التاريخية في بدر ضمن منطقة المدينة.",
      "The historical battle site is in Badr, in the Medina region."));
  const uhudDate = cite("uhud-chronology", brockopp, "page", "Introduction, p. 9 (Uhud date)", companionUrl,
    l("يؤرَّخ لقاء أحد في ٣هـ / ٦٢٥م.", "The Battle of Uhud is dated 3 AH / 625 CE."));
  const uhud = hadith("prophet-uhud", "4043–4044", l("تصف الرواية حضور النبي ﷺ يوم أحد وتعيينه قائد الرماة.",
    "The account describes the Prophet ﷺ at Uhud appointing the archers’ commander."), "https://sunnah.com/bukhari:4044");
  const uthmanUhud = hadith("uthman-uhud", "3699", l("تذكر الرواية انسحاب عثمان يوم أحد وتوضح أنه لم يشهد بدرًا.",
    "The narration recounts Uthman’s flight at Uhud and distinguishes his absence from Badr."));
  const hudayDate = cite("hudaybiyyah-chronology", encyclopedia, "section", "Al-Ḥudaybiya, opening account (Dhū al-Qaʿda 6)",
    eiUrl, l("تؤرخ المادة خروج النبي ﷺ من المدينة إلى الحديبية في ذي القعدة سنة ٦هـ.",
      "The entry dates the Prophet’s departure from Medina for Hudaybiyyah to Dhu al-Qaʿda 6 AH."));
  const treaty = hadith("hudaybiyyah-treaty", "2731–2732", l("تصف الرواية وصول النبي ﷺ إلى الحديبية والتفاوض وتذكر سؤال عمر.",
    "The account describes the Prophet ﷺ reaching Hudaybiyyah and the negotiations, including Umar’s question."), "https://sunnah.com/bukhari/54/19");
  const aliTreaty = hadith("ali-hudaybiyyah-scribe", "2698", l("يذكر الخبر أن عليًا كتب نص الصلح.", "The account identifies Ali as the treaty scribe."));
  const kufaCapital = cite("ali-kufa-capital", kufaStudy, "section", "Kūfa and the Classical Narratives of Early Shīʿism, Summary", kufaUrl,
    l("اتخذ عليّ الكوفة عاصمة للخلافة.", "Kufa became the caliphal capital during Ali’s rule."));

  const reigns = [
    [abuBakr, "abu-bakr", "أبو بكر الصديق", "Abu Bakr al-Siddiq", 11, 13, "28–56", "#0f766e"],
    [umar, "umar", "عمر بن الخطاب", "Umar ibn al-Khattab", 13, 23, "57–77", "#486127"],
    [uthman, "uthman", "عثمان بن عفان", "Uthman ibn Affan", 23, 35, "78–140", "#775939"],
    [ali, "ali", "علي بن أبي طالب", "Ali ibn Abi Talib", 35, 40, "141–310", "#4263a0"],
  ];
  function person(id, name, color, citationIds, biography) {
    put("characters", id, { name, color, aliases: [], citationIds,
      ...(biography ? { biography, biographyCitationIds: citationIds } : {}) });
  }
  function event(id, title, category, date, citationIds, summary, confidence = "documented", periodId) {
    return put("events", id, { title, summary, category, date, citationIds, summaryCitationIds: citationIds, confidence,
      ...(periodId ? { regionIds: [periodId] } : {}) });
  }
  const participant = (eventId, personId, role, citationIds) =>
    put("event-participants", `assoc-${eventId.slice(6)}-${personId}`, { eventId, personId, role, citationIds });
  const venue = (eventId, locationId, key, role, citationIds) =>
    put("event-locations", `site-${eventId.slice(6)}-${key}`, { eventId, locationId, role, citationIds, confidence: "documented" });
  function period(id, name, era, validDuring, citationIds, confidence = "documented") {
    put("regions", id, { name, era, validDuring, citationIds, confidence, alternateNames: [], geometry: null, labelAnchor: null,
      minZoom: 0, maxZoom: 24, softBorder: false,
      notes: l("فترة زمنية للتصفح. حدودها على مستوى السنة، وقد تتداخل السنوات الانتقالية.",
        "Chronological browsing label at year precision. Transition years can overlap.") });
  }
  period("period-prophetic-meccan", l("الفترة المكية", "Meccan period"), meccanEra,
    span("gregorian", 610, 622, "c. 610–622 CE", "approximate"), [firstYear, migrationYear], "approximate");
  const endOfProphetic = epoch("end-of-prophetic-period", l("تضع قائمة التسلسل وفاة النبي ﷺ في ١١هـ / ٦٣٢م.",
    "The chronology dates the Prophet’s death to 11 AH / 632 CE."));
  period("period-prophetic-medinan", l("الفترة المدنية", "Medinan period"), meccanEra,
    span("hijri", 1, 11, "1–11 AH"), [migrationYear, endOfProphetic]);
  for (const [id, key, ar, en, first, last, pages, color] of reigns) {
    const chronologicalClaim = epoch(`${key}-reign-dates`, l(`تؤرّخ قائمة التسلسل خلافة ${ar} بين ${first} و${last}هـ.`,
      `The chronology dates the caliphate of ${en} to ${first}–${last} AH.`));
    const accessionClaim = cite(`${key}-succession`, madelung, "section", `Corresponding caliphate chapter, pp. ${pages}`, madelungUrl,
      l(`تتناول الدراسة تولّي ${ar} الخلافة وسياقه.`, `Madelung discusses the accession of ${en} and its context.`));
    person(id, l(ar, en), color, [accessionClaim]);
    const title = l(`خلافة ${id === abuBakr ? "أبي بكر الصديق" : ar}`, `Caliphate of ${en}`);
    period(`period-rashidun-${key}`, title, rashidunEra, span("hijri", first, last, `${first}–${last} AH`),
      [chronologicalClaim, accessionClaim]);
    const idEvent = event(`event-${key}-caliphate-${first}ah`, l(`تولّي ${ar} الخلافة`, `Accession of ${en}`),
      "political", year("hijri", first, `${first} AH`), [chronologicalClaim, accessionClaim],
      l(`تولى ${ar} الخلافة في سنة ${first}هـ.`, `${en} became caliph in ${first} AH.`), "documented", `period-rashidun-${key}`);
    participant(idEvent, id, "incoming-caliph", [accessionClaim]);
  }
  person(prophet, l("محمد ﷺ", "Muhammad ﷺ"), "#166d59", [opening, prophetMigration]);
  person(aisha, l("عائشة بنت أبي بكر", "Aisha bint Abi Bakr"), "#8e4e83", [opening, abuCity],
    l("روت خبر بدء الوحي، وذكرت زيارتها لأبي بكر في المدينة.", "She narrated the account of the first revelation and recalled visiting Abu Bakr in Medina."));
  person(khadija, l("خديجة بنت خويلد", "Khadija bint Khuwaylid"), "#795189", [opening],
    l("يصف حديث بدء الوحي رجوع النبي ﷺ إليها بعد لقائه في حراء.", "The account of the first revelation describes the Prophet ﷺ returning to her after the encounter at Hira."));
  person(asma, l("أسماء بنت أبي بكر", "Asma bint Abi Bakr"), "#39717e", [asmaProvisions]);
  person(alAs, l("العاص بن وائل", "Al-As ibn Wail"), "#87554a", [umarEarly]);

  function location(id, name, featureType, claim, options = {}) {
    const { modern, pin, notes } = options;
    return put("locations", id, { name, featureType, geometry: pin ? pt(pin.position) : null,
      modernReference: modern ? { name, centroid: pt(modern.position), citationIds: [modern.citation] } : null,
      coordinateProvenance: pin ? { description: pin.description ?? "Rounded modern landmark reference; historical map placement is approximate.",
        citationIds: [pin.citation] } : null,
      accuracy: pin ? "approximate" : "unknown", uncertaintyRadiusMeters: null, uncertaintyArea: null,
      confidence: pin ? "approximate" : "unknown", citationIds: [claim], notes });
  }
  const landmark = (id, item, position, claim) => ({ position, citation: cite(id, wikidata, "section", `${item}, coordinate location (P625)`,
    `https://www.wikidata.org/wiki/${item}`, claim) });
  const geonames = (id, item, path, position, claim) => ({ position, citation: cite(id, gazetteer, "archive-id", `geonames-${item}`,
    `https://www.geonames.org/${item}/${path}.html`, claim) });
  location(mecca, l("مكة", "Mecca"), "city", prophetMigration, {
    pin: landmark("mecca-map-anchor", "Q16348080", [39.8262, 21.4225],
      l("نقطة الكعبة الحالية مرجع تقريبي لعرض مكة.", "The present Kaaba is an approximate map anchor for Mecca.")),
    modern: { position: [39.82563, 21.42664], citation: "gazetteer-reference-geonames-104515" },
    notes: l("مكة موضع الانطلاق في خبر الهجرة. تشير العلامة إلى الكعبة مرجعًا للمدينة.",
      "Mecca is the point of departure in the migration account. The pin uses the Kaaba as a city reference.") });
  location(medina, l("المدينة المنورة", "Medina"), "city", prophetCity, {
    pin: landmark("medina-map-anchor", "Q486080", [39.6108, 24.4683],
      l("نقطة المسجد النبوي الحالي مرجع تقريبي لعرض المدينة.", "The present Prophet’s Mosque is an approximate map anchor for Medina.")),
    modern: { position: [39.61417, 24.46861], citation: "gazetteer-reference-geonames-109223" },
    notes: l("وصل النبي ﷺ إلى المدينة بعد إقامته في قباء. تشير العلامة إلى المسجد النبوي مرجعًا للمدينة.",
      "The Prophet ﷺ reached Medina after his stay at Quba. The pin uses the Prophet’s Mosque as a city reference.") });
  const thawrPin = landmark("thawr-modern-point", "Q6025084", [39.850039, 21.376819],
    l("يحدد السجل موضع غار ثور المعاصر.", "The item supplies a modern point for the Cave of Thawr."));
  const thawr = location("location-thawr-cave", l("غار ثور", "Cave of Thawr"), "cave", cave, { pin: thawrPin, modern: thawrPin });
  const hiraModern = cite("hira-modern-site", "source-discover-makkah-hira", "section", "Mount al-Nour and Cave of Hira",
    "https://discovermakkah.sa/en/places-worth-visiting/stories-from-the-heart-of-mecca/mount-al-nour-and-cave-of-hira",
    l("يحدد الدليل غار حراء ضمن جبل النور.", "The guide identifies the Cave of Hira on Mount al-Nour."));
  const hiraPoint = landmark("hira-modern-point", "Q850602", [39.8594, 21.4575],
    l("مرجع نقطة تقريبية لموضع غار حراء اليوم.", "Modern approximate Cave of Hira map reference."));
  const hira = location("location-hira-cave", l("غار حراء", "Cave of Hira"), "cave", opening, {
    pin: hiraPoint, modern: hiraPoint,
    notes: l("الغار في جبل النور بحسب الدليل المحلي.", "The local guide places the cave on Mount al-Nour.") });
  stores.locations.find(record => record.id === hira).citationIds.push(hiraModern);
  const qubaPin = landmark("quba-modern-point", "Q276569", [39.617222, 24.439167],
    l("يشير الإحداثي إلى مسجد قباء الحالي.", "The coordinate identifies the present Quba Mosque."));
  const qubaSite = location("location-quba", l("قباء", "Quba"), "city", quba, {
    pin: qubaPin, modern: qubaPin,
    notes: l("المسجد الحالي مرجع تقريبي للحي الذي يرد في خبر الوصول.",
      "The present mosque serves as an approximate reference for the settlement in the arrival account.") });
  const badrPin = geonames("badr-modern-point", "107744", "badr-hunayn", [38.79047, 23.78292],
    l("مرجع لنقطة بلدة بدر الحديثة.", "Modern town reference for Badr."));
  const badr = location("location-badr", l("بدر", "Badr"), "city", badrPlace, {
    pin: badrPin, modern: badrPin,
    notes: l("تحدد العلامة البلدة الحديثة مرجعًا عامًا لمكان المعركة.", "The pin gives the modern town as a general reference for the battle site.") });
  const uhudPin = landmark("uhud-modern-point", "Q1436040", [39.6139, 24.5103],
    l("يشير الإحداثي إلى جبل أحد.", "The coordinate identifies Mount Uhud."));
  const uhudSite = location("location-mount-uhud", l("جبل أحد", "Mount Uhud"), "mountain", uhud, {
    pin: uhudPin, modern: uhudPin,
    notes: l("تشير العلامة إلى الجبل مرجعًا عامًا لموضع الغزوة.", "The map pin gives the mountain as a general reference for the battle.") });
  const hudayPin = { position: [39.6261, 21.4404], citation: cite("hudaybiyyah-modern-point", "source-hudaybiyyah-modern-pin",
    "section", "Sulh Al-Hudaybiyya Site, GPS coordinates", "https://visitearabie.com/en/lieu/site-sulh-al-hudaybiyya",
    l("مرجع تقريبي في نطاق الحديبية.", "Approximate Hudaybiyyah locality reference.")) };
  const hudaySite = location("location-hudaybiyyah", l("الحديبية", "Hudaybiyyah"), "landmark", treaty, {
    pin: hudayPin, modern: hudayPin,
    notes: l("تشير العلامة إلى النطاق المعاصر التقريبي للحديبية.", "The pin indicates the approximate modern locality of Hudaybiyyah.") });
  const kufaPin = geonames("kufa-modern-point", "99135", "kufa", [44.44017, 32.05114],
    l("مرجع لنقطة الكوفة الحديثة.", "Modern city reference for Kufa."));
  const kufa = location("location-kufa", l("الكوفة", "Kufa"), "city", kufaCapital, {
    pin: kufaPin, modern: kufaPin, notes: l("أصبحت الكوفة مقر الخلافة في عهد علي. العلامة مرجع للمدينة الحديثة.",
      "Kufa became the caliphal capital in Ali’s reign. The pin represents the modern city.") });
  const bark = location("location-bark-al-ghimad", l("برك الغماد", "Bark al-Ghimad"), "other", attempted, {
    notes: l("يرد الاسم ضمن خبر خروج أبي بكر ورجوعه. لم يثبت موضع يمكن تحديده على الخريطة.",
      "The account names this stop on Abu Bakr’s attempted departure and return. Its map location is unresolved.") });

  const revelationEvent = event("event-first-revelation", l("بدء الوحي في حراء", "First revelation at Hira"), "religious",
    year("gregorian", 610, "c. 610 CE", "approximate"), [opening, firstYear],
    l("تصف عائشة بدء الوحي في حراء والرجوع إلى خديجة. التأريخ نحو ٦١٠م تقريبي.",
      "Aisha narrates the first revelation at Hira and the return to Khadija. The date around 610 CE is approximate."), "approximate", "period-prophetic-meccan");
  participant(revelationEvent, prophet, "recipient", [opening]);
  participant(revelationEvent, aisha, "narrator", [opening]);
  participant(revelationEvent, khadija, "received-prophet-afterward", [opening]);
  venue(revelationEvent, hira, "hira", "site", [opening]);
  const umarEvent = event("event-umar-conversion-and-protection", l("إسلام عمر وجوار العاص", "Umar’s conversion and al-As’s protection"),
    "religious", unknown("Al-Bukhari 3864 recounts the sequence without giving a year."), [umarEarly],
    l("يروي ابن عمر أن العاص بن وائل أجار عمر بعد أن شاع إسلامه. وتذكر الرواية تحالف قوميهما.",
      "Ibn Umar recounts that al-As ibn Wail protected Umar after his conversion became known and records an alliance between their groups."),
    "documented", "period-prophetic-meccan");
  participant(umarEvent, umar, "convert", [umarEarly]);
  participant(umarEvent, alAs, "protector", [umarEarly]);
  const flightEvent = event("event-abu-bakr-interrupted-departure", l("خروج أبي بكر ورجوعه", "Abu Bakr’s interrupted departure"),
    "migration", interruption, [attempted],
    l("بلغ أبو بكر برك الغماد وهو يقصد الهجرة إلى الحبشة، ثم عاد في جوار ابن الدغنة.",
      "Abu Bakr reached Bark al-Ghimad intending to migrate to Abyssinia, then returned under Ibn al-Daghina’s protection."),
    "documented", "period-prophetic-meccan");
  participant(flightEvent, abuBakr, "traveler", [attempted]);
  venue(flightEvent, bark, "bark", "attested-stop", [attempted]);
  const migrationEvent = event("event-hijrah-to-medina", l("الهجرة إلى المدينة", "Hijrah to Medina"), "migration", hijrah,
    [prophetMigration, migrationYear, quba, prophetCity, asmaProvisions],
    l("يروي البخاري خروج النبي ﷺ وأبي بكر، وإعداد أسماء للزاد، ووصولهما إلى قباء. وتتابع الرواية انتقال النبي ﷺ إلى المدينة.",
      "Al-Bukhari recounts the departure of the Prophet ﷺ and Abu Bakr, Asma’s help with provisions, and the arrival at Quba. The account follows the Prophet ﷺ onward into Medina."),
    "documented", "period-prophetic-medinan");
  participant(migrationEvent, prophet, "traveler", [prophetMigration, quba, prophetCity]);
  participant(migrationEvent, abuBakr, "travel-companion", [cave, quba]);
  participant(migrationEvent, asma, "provisioning", [asmaProvisions]);
  for (const [id, key, role, citation] of [[mecca, "mecca", "departure", prophetMigration], [thawr, "thawr", "attested-stop", cave],
    [qubaSite, "quba", "attested-stop", quba], [medina, "medina", "destination", prophetCity]]) venue(migrationEvent, id, key, role, [citation]);
  const badrEvent = event("event-battle-of-badr", l("غزوة بدر", "Battle of Badr"), "battle", year("hijri", 2, "2 AH / 624 CE"), [badrDate, atBadr],
    l("وقعت غزوة بدر في السنة الثانية للهجرة. يذكر المصدر لقاء النبي ﷺ وأصحابه بجيش مكة في بدر.",
      "The Battle of Badr took place in 2 AH. The source records Muhammad ﷺ and his followers meeting the Meccan force at Badr."),
    "documented", "period-prophetic-medinan");
  participant(badrEvent, prophet, "present-at-badr", [atBadr]);
  venue(badrEvent, badr, "badr", "site", [badrPlace]);
  const uhudEvent = event("event-battle-of-uhud", l("غزوة أحد", "Battle of Uhud"), "battle", year("hijri", 3, "3 AH / 625 CE"), [uhudDate, uhud],
    l("وقعت غزوة أحد في السنة الثالثة للهجرة. يذكر الخبر أن النبي ﷺ عيّن قائد الرماة.",
      "The Battle of Uhud took place in 3 AH. The account describes the Prophet ﷺ appointing the archers’ commander."),
    "documented", "period-prophetic-medinan");
  venue(uhudEvent, uhudSite, "uhud", "site", [uhud]);
  participant(uhudEvent, prophet, "commander", [uhud]);
  participant(uhudEvent, uthman, "combatant", [uthmanUhud]);
  const treatyEvent = event("event-treaty-of-hudaybiyyah", l("صلح الحديبية", "Treaty of Hudaybiyyah"), "political", hudaybiyyah, [hudayDate, treaty],
    l("وصل النبي ﷺ إلى الحديبية في ذي القعدة سنة ٦هـ، وجرى التفاوض على الصلح.",
      "The Prophet ﷺ reached Hudaybiyyah in Dhu al-Qaʿda 6 AH, where the parties negotiated a treaty."), "documented", "period-prophetic-medinan");
  participant(treatyEvent, prophet, "negotiator", [treaty]);
  participant(treatyEvent, umar, "present-in-camp", [treaty]);
  participant(treatyEvent, ali, "scribe", [aliTreaty]);
  venue(treatyEvent, hudaySite, "hudaybiyyah", "negotiation-site", [treaty]);
  for (const [personId, locationId, key, role, date, citation] of [
    [prophet, medina, "prophet-medina", "arrival", hijrah, prophetCity],
    [abuBakr, medina, "abu-bakr-medina", "attested-presence", unknown("Al-Bukhari 3926 describes illness after arrival in Medina."), abuCity],
    [aisha, medina, "aisha-medina", "attested-presence", unknown("Al-Bukhari 3926 records Aisha visiting Abu Bakr in Medina after arrival."), abuCity],
    [ali, kufa, "ali-kufa", "caliphal-seat", unknown("Haider assigns the move to Ali’s reign. The summary does not date the move to a specific year."), kufaCapital],
  ]) {
    put("person-locations", `association-${key}`, { personId, locationId, role, date, confidence: "documented", citationIds: [citation] });
  }

  const gap = l("يذكر المصدر المحطتين، ويظل المسار الدقيق بينهما غير موثق جغرافيًا.",
    "The evidence identifies the stops. The exact path between them remains geographically unverified.");
  const coastalGap = l("يذكر الخبر دليلًا وطريقًا ساحليًا. تفاصيل خط السير بين ثور وقباء غير متوفرة للرسم.",
    "The account names a guide and a coastal route. The trace between Thawr and Quba lacks enough geographic detail to draw.");
  const barkGap = l("موضع برك الغماد وتفاصيل الطريق غير مثبتة، لذلك تظل هذه المرحلة بلا خط مرسوم.",
    "The location of Bark al-Ghimad and the course of this leg remain unresolved, so this leg has no line.");
  const shared = (id, title, startLocationId, endLocationId, citationIds, explanation) =>
    put("shared-route-legs", id, { title, startLocationId, endLocationId, citationIds, explanation,
      confidence: "documented", status: "undrawn", geometry: null, waypointIds: [], travelMode: "land" });
  const meccaThawr = shared("shared-hijrah-mecca-thawr", l("مكة إلى ثور", "Mecca to Thawr"), mecca, thawr, [cave, prophetMigration], gap);
  const thawrQuba = shared("shared-hijrah-thawr-quba", l("ثور إلى قباء", "Thawr to Quba"), thawr, qubaSite, [guide, quba], coastalGap);
  const link = (start, end, citations, explanation, sharedLegId) => ({ start, end, citations, explanation, sharedLegId });
  function journey(id, personId, title, date, dateCitations, participation, movementContext, explanation, legs, eventId, eventCitation) {
    const segmentIds = legs.map(({ start, end, citations, explanation, sharedLegId }, sequence) =>
      put("route-segments", `${id}-leg-${sequence + 1}`, { routeId: id, sequence, startLocationId: start, endLocationId: end,
        citationIds: citations, status: sharedLegId ? "shared" : "undrawn", ...(sharedLegId ? { sharedLegId, sharedDirection: "forward" } : {}),
        confidence: "documented", geometry: null, waypointIds: [], explanation, travelMode: "land" }));
    put("routes", id, { personId, title, date, citationIds: dateCitations, participationCitationIds: [participation], movementContext, explanation,
      segmentIds, confidence: "documented", regionIds: [id.includes("interrupted") ? "period-prophetic-meccan" : "period-prophetic-medinan"],
      sourceIds: [bukhari, ...(id.includes("hijrah") ? [chronology] :
        id.includes("hudaybiyyah") ? [encyclopedia] : [])], interpretation: "stops-only", visible: true, allowAnimation: false });
    put("route-event-links", `link-${id}`, { routeId: id, eventId, citationIds: [eventCitation] });
  }
  const nearMedina = l("تصف الرواية الانتقال من قباء إلى موضع المسجد. تفاصيل أثر الطريق غير متوفرة للرسم.",
    "The account describes the movement from Quba to the mosque site. It gives insufficient geographic detail to trace that movement.");
  const hijrahLegs = [link(mecca, thawr, [cave], gap, meccaThawr), link(thawr, qubaSite, [guide, quba], coastalGap, thawrQuba)];
  journey("journey-prophet-hijrah", prophet, l("هجرة النبي ﷺ", "The Prophet’s Hijrah"), hijrah, [migrationYear, prophetMigration],
    prophetMigration, l("الهجرة من مكة إلى المدينة.", "Migration from Mecca to Medina."),
    l("تسلسل المحطات موثق في الروايات. تظهر المحطات مع بيان ما يتوفر عن كل مرحلة.",
      "The accounts record an order of stops. Each leg describes the evidence available for that interval."),
    [...hijrahLegs, link(qubaSite, medina, [prophetCity], nearMedina)], migrationEvent, prophetMigration);
  journey("journey-abu-bakr-hijrah", abuBakr, l("هجرة أبي بكر", "Abu Bakr’s Hijrah"), hijrah, [migrationYear, quba], retainedAbuBakr,
    l("خرج أبو بكر في صحبة النبي ﷺ ووصل معه إلى قباء.", "Abu Bakr departed with the Prophet ﷺ and arrived with him at Quba."),
    l("تذكر رواية أخرى وجود أبي بكر لاحقًا في المدينة. ينتهي هذا التسلسل في قباء حيث تثبت الرواية وصوله.",
      "A separate account places Abu Bakr later in Medina. This itinerary ends at his attested arrival at Quba."),
    hijrahLegs, migrationEvent, quba);
  journey("journey-abu-bakr-interrupted", abuBakr, l("محاولة أبي بكر الخروج", "Abu Bakr’s interrupted departure"), interruption, [attempted], attempted,
    l("خروج بقصد الهجرة إلى الحبشة ثم الرجوع إلى مكة.", "Departure intending to migrate to Abyssinia, followed by return to Mecca."),
    l("يسجل الخبر الترتيب قبل الهجرة. موضع برك الغماد غير محسوم.", "The account places the sequence before the Hijrah. Bark al-Ghimad remains unlocated."),
    [link(mecca, bark, [attempted], barkGap), link(bark, mecca, [attempted], barkGap)], flightEvent, attempted);
  journey("journey-prophet-hudaybiyyah", prophet, l("مسير النبي ﷺ إلى الحديبية", "The Prophet’s journey to Hudaybiyyah"), hudaybiyyah,
    [hudayDate, treaty], treaty, l("خرج من المدينة قاصدًا العمرة، وانتهى السفر إلى مفاوضات الحديبية.",
      "The Prophet ﷺ departed Medina intending pilgrimage. The journey led to the Hudaybiyyah negotiations."),
    l("تشير الرواية إلى معالم أثناء المسير. لا تكفي لتحديد أثر متصل على الخريطة.",
      "The narrative mentions features encountered en route. It gives insufficient geographic evidence for a continuous trace."),
    [link(medina, hudaySite, [hudayDate, treaty], gap)], treatyEvent, treaty);

  const settings = stores.settings.find(record => record.id === "studio-settings");
  if (!settings) throw new Error("Expected existing studio-settings.");
  settings.atlasDisplay = atlasDisplay;
  const yathribUrl = "https://www.cambridge.org/core/books/abs/the-new-cambridge-history-of-islam/the-rise-of-islam-600705/597D4B95CB90B058D31415DF6CC272FB";
  source("source-robinson-yathrib-context", "book", l("ظهور الإسلام، ٦٠٠–٧٠٥", "The Rise of Islam, 600–705"),
    ["Chase F. Robinson"], "Cambridge University Press", yathribUrl);
  const yathrib = cite("medina-yathrib-name", "source-robinson-yathrib-context", "section", "Summary, opening paragraph on the Hijra",
    yathribUrl, l("يحدد روبنسون يثرب وجهة الهجرة سنة ٦٢٢م ويذكر أن البلدة عُرفت لاحقًا بالمدينة.",
      "Robinson names Yathrib as the 622 CE destination and explains the subsequent name Medina."));
  epoch("abu-bakr-arabian-context", l("تربط قائمة التسلسل خلافة أبي بكر باندلاع حروب الردة.",
    "The chronology associates Abu Bakr’s reign with the outbreak of the Ridda wars."));
  epoch("umar-conquests-context", l("تذكر قائمة التسلسل فتوحات شمال شرقي إفريقيا والهلال الخصيب والهضبة الإيرانية في عهد عمر.",
    "The chronology names northeast Africa, the Fertile Crescent and the Iranian Plateau in connection with Umar’s reign."));
  const khurasanUrl = "https://www.cambridge.org/core/journals/bulletin-of-the-school-of-oriental-and-african-studies/article/abs/mutasim-and-the-turks1/15E7A77E54E802385A8B04FFC013C3D6";
  source("source-ismail-khurasan-context", "article", l("المعتصم والأتراك", "Muʿtaṣim and the Turks"),
    ["Osman S. A. Ismail"], "Cambridge University Press", khurasanUrl);
  cite("uthman-khurasan-context", "source-ismail-khurasan-context", "section", "Opening extract, Khurāsān under ʿUthmān", khurasanUrl,
    l("تشير الدراسة إلى سياق فتح خراسان في عهد عثمان.", "The article places the conquest of Khurasan in the context of Uthman’s reign."));
  epoch("ali-civil-war-context", l("تؤرخ قائمة التسلسل بداية الفتنة الأولى في سنة ٣٥هـ وخلافة علي في ٣٥–٤٠هـ.",
    "The chronology places the outbreak of the first civil war in 35 AH, at the beginning of Ali’s 35–40 AH reign."));
  addIllustrativeRegions(stores.regions, {
    name: l("الفترة المدنية (يثرب)", "Medinan period (Yathrib)"),
    validDuring: hijrah,
    citationIds: [yathrib],
    preferredForDisplay: true,
    explanation: l("يثرب اسم البلدة في سياق الهجرة. أضيف الاسم إلى التسمية التحريرية للفترة عند عرض سنة الهجرة.",
      "Yathrib is the town name in the migration account. The atlas adds it to the period label when browsing the Hijrah year."),
  });
  return dataset;
}
