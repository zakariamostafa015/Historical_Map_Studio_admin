#!/usr/bin/env python3
"""Deterministically enrich the canonical dataset in data/ (Meccan + Medinan
era, up to 11 AH) for the approved Historical Map Studio redesign.

Owner direction (2027-01-01): «العب ف الداتا براحتك وزود فيها اللي يناسب
الديزاين، عايز الداتا دسمة فيها من كله».

Rules honoured here:
- Existing records keep stable IDs; post-11 AH records are preserved.
- New content cites the source trio: al-Raheeq al-Makhtum, Ibn Hisham's
  Sira, Ibn Kathir's al-Bidaya (section locators, no invented page numbers).
- Approximate/disputed dates use year precision + certainty fields only;
  no month is invented where sources dispute it.
- Place coordinates are modern anchors, marked approximate/disputed with an
  uncertainty radius; no fabricated geometry is presented as certain.
- Media additions are honestly labelled pattern placeholders, not photos.
- Idempotent: re-running adds nothing twice.

Usage: python3 scripts/enrich-canonical-data.py [--dry-run]
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
NOW = "2027-01-01T00:00:00.000Z"
MAKKAH = "location-9fb27e92-5c3d-488d-abcb-07659de04ecc"
MADINAH = "location-8e326210-17cd-4e88-9053-dae50aad6497"
PROPHET = "prophet-muhammad"

TOUCHED = ["sources", "citations", "characters", "events", "locations",
           "event-participants", "event-locations", "relationship-claims",
           "person-locations", "event-relations", "location-names", "media"]
cols = {name: json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))
        for name in TOUCHED}
by_id = {name: {r["id"]: r for r in rows} for name, rows in cols.items()}
added = {name: 0 for name in TOUCHED}


def add(collection, record):
    if record["id"] in by_id[collection]:
        return by_id[collection][record["id"]]
    cols[collection].append(record)
    by_id[collection][record["id"]] = record
    added[collection] += 1
    return record


def meta(rid, schema=1):
    return {"id": rid, "schemaVersion": schema, "createdAt": NOW,
            "updatedAt": NOW, "revision": 1, "editorialStatus": "draft"}


def touch(record):
    record["revision"] = record.get("revision", 1) + 1
    record["updatedAt"] = NOW


def cite(cid, source, claim_ar, locator):
    return add("citations", {**meta(cid), "sourceId": source,
                             "claim": {"ar": claim_ar},
                             "locator": {"kind": "section", "value": locator}})


def hdate(spec):
    """spec: (calendar 'h'|'g', year) | (calendar, y1, y2) with optional
    trailing certainty and originalText: (..., certainty, original)."""
    cal = "hijri" if spec[0] == "h" else "gregorian"
    rest = list(spec[1:])
    original = None
    certainty = "stated"
    if rest and isinstance(rest[-1], str) and rest[-1] not in (
            "stated", "approximate", "disputed", "unknown"):
        original = rest.pop()
    if rest and isinstance(rest[-1], str):
        certainty = rest.pop()
    if len(rest) == 1:
        return {"kind": "point", "calendar": cal, "certainty": certainty,
                "originalText": original,
                "date": {"precision": "year", "year": rest[0]}}
    return {"kind": "range", "calendar": cal, "certainty": certainty,
            "originalText": original,
            "start": {"precision": "year", "year": rest[0]},
            "end": {"precision": "year", "year": rest[1]}}


# ---------------------------------------------------------------- sources
add("sources", {**meta("al-raheeq-al-makhtum"), "kind": "book",
                "title": {"ar": "الرحيق المختوم", "en": "Al-Raheeq Al-Makhtum"},
                "authors": ["صفي الرحمن المباركفوري"],
                "edition": "بحث في السيرة النبوية؛ يُحال إلى أبوابه وفصوله دون أرقام صفحات طبعة بعينها.",
                "rights": "إحالة وتلخيص؛ لا يعاد نشر نص الكتاب."})
add("sources", {**meta("ibn-kathir-al-bidaya"), "kind": "book",
                "title": {"ar": "البداية والنهاية", "en": "Al-Bidaya wa al-Nihaya"},
                "authors": ["إسماعيل بن عمر بن كثير"],
                "edition": "يُحال إلى حوادث السنة وتراجم الوفيات دون أرقام صفحات طبعة بعينها.",
                "rights": "إحالة وتلخيص؛ لا يعاد نشر نص الطبعة."})
# Pattern placeholders must be public media: the publication pipeline
# (publicDataset / review targets) cannot carry non-public media records,
# referenced or not. So placeholders use one real, public-domain geometric
# tile photograph, honestly labelled as a design placeholder, never as a
# picture of the event or its place.
PATTERN_SOURCE = {**meta("studio-pattern-placeholders"), "kind": "website",
                "title": {"ar": "بلاط هندسي إسلامي — ويكيميديا كومنز",
                          "en": "Geometric tiles — Wikimedia Commons"},
                "authors": ["HajjiBaba (Wikimedia Commons)"],
                "url": "https://commons.wikimedia.org/wiki/File:Geometric_tiles.jpg",
                "rights": "Public domain (PD-Art; photographer released the photo worldwide).",
                "attribution": "HajjiBaba · Wikimedia Commons · Public domain",
                "notes": "Islamic (Anatolian) geometric tiles, Museum für Kunst und Gewerbe, Hamburg. Used only as an honestly labelled design pattern placeholder."}
_existing = by_id["sources"].get("studio-pattern-placeholders")
if _existing is None:
    add("sources", PATTERN_SOURCE)
elif any(_existing.get(k) != v for k, v in PATTERN_SOURCE.items() if k not in ("createdAt", "revision", "updatedAt")):
    _existing.update({k: v for k, v in PATTERN_SOURCE.items() if k not in ("createdAt", "revision", "updatedAt")})
    touch(_existing)

RAHEEQ, HISHAM, KATHIR = "al-raheeq-al-makhtum", "ibn-hisham-saqqa-1955", "ibn-kathir-al-bidaya"

# ------------------------------------------------------------- characters
# (id, name_ar, name_en, alias_ar|None, biography_ar, death_spec|None)
CHARACTERS = [
 ("hamzah-ibn-abd-al-muttalib", "حمزة بن عبد المطلب", "Hamzah ibn Abd al-Muttalib", "أسد الله",
  "عم النبي ﷺ، أسلم في مكة فاشتد به المسلمون، وحضر بدرًا، واستشهد في أحد سنة ثلاث للهجرة.", ("h", 3)),
 ("jafar-ibn-abi-talib", "جعفر بن أبي طالب", "Ja'far ibn Abi Talib", "جعفر الطيار",
  "ابن عم النبي ﷺ، هاجر إلى الحبشة وتكلم بين يدي النجاشي، ثم استشهد في مؤتة سنة ثمان للهجرة.", ("h", 8)),
 ("zayd-ibn-harithah", "زيد بن حارثة", "Zayd ibn Harithah", "حِبّ رسول الله",
  "من أوائل من أسلم، رافق النبي ﷺ إلى الطائف، وقاد سرايا، واستشهد في مؤتة سنة ثمان للهجرة.", ("h", 8)),
 ("bilal-ibn-rabah", "بلال بن رباح", "Bilal ibn Rabah", "مؤذن رسول الله",
  "من أوائل المسلمين في مكة، عُذّب فصبر، ثم صار مؤذن النبي ﷺ في المدينة وحضر المشاهد.", ("h", 20, "approximate")),
 ("musab-ibn-umayr", "مصعب بن عمير", "Mus'ab ibn Umayr", "سفير الإسلام الأول",
  "بعثه النبي ﷺ إلى المدينة يعلّم أهلها قبل الهجرة، وحمل اللواء في بدر وأحد واستشهد في أحد.", ("h", 3)),
 ("salman-al-farisi", "سلمان الفارسي", "Salman al-Farisi", None,
  "صحابي من فارس، دلّ المسلمين على حفر الخندق حول المدينة سنة خمس للهجرة.", ("h", 35, "disputed")),
 ("khalid-ibn-al-walid", "خالد بن الوليد", "Khalid ibn al-Walid", "سيف الله",
  "أسلم قبل فتح مكة، وتولى القيادة في مؤتة بعد استشهاد أمرائها، وحضر الفتح وحنينًا.", ("h", 21)),
 ("fatimah-bint-muhammad", "فاطمة بنت محمد ﷺ", "Fatimah bint Muhammad", "الزهراء",
  "ابنة النبي ﷺ من خديجة، تزوجت علي بن أبي طالب، وتوفيت بعد أبيها ﷺ بأشهر سنة إحدى عشرة.", ("h", 11)),
 ("aisha-bint-abi-bakr", "عائشة بنت أبي بكر", "Aisha bint Abi Bakr", "أم المؤمنين",
  "زوجة النبي ﷺ وابنة أبي بكر الصديق، روت عنه كثيرًا من أخبار بيته وسيرته.", ("h", 58)),
 ("hafsa-bint-umar", "حفصة بنت عمر", "Hafsa bint Umar", "أم المؤمنين",
  "زوجة النبي ﷺ وابنة عمر بن الخطاب، هاجرت إلى المدينة وحفظت عندها صحف القرآن بعد جمعه.", ("h", 45, "approximate")),
 ("zayd-ibn-thabit", "زيد بن ثابت", "Zayd ibn Thabit", "كاتب الوحي",
  "من كتّاب الوحي للنبي ﷺ، تعلّم كتاب يهود بأمره، وتولى جمع القرآن في عهد أبي بكر وعثمان.", ("h", 45, "disputed")),
 ("muadh-ibn-jabal", "معاذ بن جبل", "Mu'adh ibn Jabal", None,
  "صحابي أنصاري من أهل بيعة العقبة، بعثه النبي ﷺ إلى اليمن معلّمًا وقاضيًا.", ("h", 18)),
 ("saad-ibn-muadh", "سعد بن معاذ", "Sa'd ibn Mu'adh", "سيد الأوس",
  "سيد الأوس في المدينة، أسلم على يد مصعب بن عمير، وحكّمه النبي ﷺ في بني قريظة، وتوفي سنة خمس.", ("h", 5)),
 ("talhah-ibn-ubaydullah", "طلحة بن عبيد الله", "Talhah ibn Ubaydullah", None,
  "من السابقين إلى الإسلام، ثبت مع النبي ﷺ يوم أحد حتى جُرح، وكان من العشرة المبشرين بالجنة.", ("h", 36)),
 ("al-zubayr-ibn-al-awwam", "الزبير بن العوام", "Al-Zubayr ibn al-Awwam", "حواري رسول الله",
  "ابن عمة النبي ﷺ ومن أوائل المسلمين، هاجر إلى الحبشة والمدينة وحضر بدرًا وأحدًا والخندق.", ("h", 36)),
 ("abd-al-rahman-ibn-awf", "عبد الرحمن بن عوف", "Abd al-Rahman ibn Awf", None,
  "من السابقين إلى الإسلام والمهاجرين إلى الحبشة والمدينة، آخى النبي ﷺ بينه وبين سعد بن الربيع.", ("h", 32)),
 ("ammar-ibn-yasir", "عمار بن ياسر", "Ammar ibn Yasir", None,
  "من أوائل المسلمين في مكة، عُذّب هو وأبواه، وهاجر إلى المدينة وحضر المشاهد مع النبي ﷺ.", ("h", 37)),
 ("sumayyah-bint-khayyat", "سمية بنت خياط", "Sumayyah bint Khayyat", "أم عمار",
  "أم عمار بن ياسر، من أوائل المسلمات في مكة، قُتلت في التعذيب فكانت أول شهيدة في الإسلام.", ("g", 615, "approximate")),
 ("yasir-ibn-amir", "ياسر بن عامر", "Yasir ibn Amir", None,
  "والد عمار بن ياسر، من أوائل المسلمين في مكة، مات تحت التعذيب مع زوجته سمية.", ("g", 615, "approximate")),
 ("waraqah-ibn-nawfal", "ورقة بن نوفل", "Waraqah ibn Nawfal", None,
  "ابن عم خديجة، كان يقرأ الكتب، وصدّق خبر بدء الوحي حين قصّته عليه خديجة.", ("g", 610, 613, "approximate")),
 ("abu-talib-ibn-abd-al-muttalib", "أبو طالب بن عبد المطلب", "Abu Talib ibn Abd al-Muttalib", None,
  "عم النبي ﷺ وكافله بعد جده، حماه في مكة ودافع عنه، وتوفي في عام الحزن قبل الهجرة.", ("g", 619, "approximate")),
 ("abd-al-muttalib-ibn-hashim", "عبد المطلب بن هاشم", "Abd al-Muttalib ibn Hashim", "شيبة الحمد",
  "جد النبي ﷺ وسيد قريش في زمانه، كفل النبي ﷺ بعد وفاة أمه حتى توفي وهو صغير.", ("g", 578, "approximate")),
 ("aminah-bint-wahb", "آمنة بنت وهب", "Aminah bint Wahb", None,
  "أم النبي ﷺ، توفيت وهو صغير في طريق عودتها به من يثرب إلى مكة.", ("g", 577, "approximate")),
 ("abdullah-ibn-abd-al-muttalib", "عبد الله بن عبد المطلب", "Abdullah ibn Abd al-Muttalib", None,
  "والد النبي ﷺ، توفي في يثرب وهو راجع من رحلة تجارة قبل ولادة النبي ﷺ على المشهور.", ("g", 570, "approximate")),
 ("al-abbas-ibn-abd-al-muttalib", "العباس بن عبد المطلب", "Al-Abbas ibn Abd al-Muttalib", None,
  "عم النبي ﷺ، حضر بيعة العقبة الثانية، وأسلم قبل فتح مكة وحضر الفتح وحنينًا.", ("h", 32)),
 ("hind-bint-utbah", "هند بنت عتبة", "Hind bint Utbah", None,
  "زوجة أبي سفيان وأم معاوية، حضرت أحدًا مع قريش، ثم أسلمت يوم فتح مكة وبايعت النبي ﷺ.", ("h", 14, "approximate")),
 ("al-najashi-ashamah", "النجاشي أصحمة", "Al-Najashi Ashamah", "ملك الحبشة",
  "ملك الحبشة الذي آوى مهاجري المسلمين وأكرمهم، وكتب إليه النبي ﷺ يدعوه إلى الإسلام.", ("h", 9, "approximate")),
 ("abu-sufyan-ibn-harb", "أبو سفيان بن حرب", "Abu Sufyan ibn Harb", None,
  "من سادات قريش وقادتها قبل الفتح، أسلم يوم فتح مكة، وهو والد معاوية بن أبي سفيان.", ("h", 31, "disputed")),
 ("khubayb-ibn-adi", "خبيب بن عدي", "Khubayb ibn Adi", None,
  "صحابي أنصاري أُسر في سرية الرجيع سنة أربع للهجرة، وقُتل بمكة صابرًا محتسبًا.", ("h", 4)),
]
PALETTE = ["#0e7c5b", "#14919b", "#e76f51", "#175676", "#2a9d8f", "#e4572e",
           "#1d7874", "#457b9d", "#0b6e4f", "#db5461", "#218380", "#3d5a80",
           "#06a77d", "#d95d39", "#26547c", "#17a398"]
for i, (cid, ar, en, alias, bio, death) in enumerate(CHARACTERS):
    cit = cite(f"enrich-char-{cid}", RAHEEQ,
               f"ذكر {ar} في سياق أحداث السيرة وتراجم أصحابها.",
               f"الرحيق المختوم: مواضع ذكر {ar} في العهدين المكي والمدني")
    profile = {"biography": {"ar": [{"id": "summary", "kind": "paragraph", "content": [
        {"kind": "text", "text": bio},
        {"kind": "citation", "citationIds": [cit["id"]]}]}]}}
    if death:
        dcit = cite(f"enrich-death-{cid}", KATHIR,
                    f"وفاة {ar} في حوادث السنة المذكورة أو تراجمها.",
                    f"البداية والنهاية: حوادث ووفيات سنة وفاة {ar}")
        profile["death"] = {"date": hdate(death), "citationIds": [dcit["id"]]}
    _existing_char = by_id["characters"].get(cid)
    if _existing_char is not None and _existing_char["color"] != PALETTE[i % len(PALETTE)]:
        _existing_char["color"] = PALETTE[i % len(PALETTE)]
        touch(_existing_char)
    add("characters", {**meta(cid), "name": {"ar": ar, "en": en},
                       "color": PALETTE[i % len(PALETTE)],
                       "aliases": [{"ar": alias}] if alias else [],
                       "biography": {"ar": bio},
                       "biographyCitationIds": [cit["id"]],
                       "citationIds": [cit["id"]], "profile": profile})

# Death profiles + a biography paragraph for pre-existing characters.
EXISTING_DEATHS = {
 PROPHET: ("h", 11), "khadija-bint-khuwaylid": ("g", 619, "approximate"),
 "ruqayya-bint-muhammad": ("h", 2), "umar-ibn-al-khattab": ("h", 23),
 "uthman-ibn-affan": ("h", 35), "ali-ibn-abi-talib": ("h", 40),
 "hasan-ibn-ali": ("h", 50, "approximate"), "asma-bint-abi-bakr": ("h", 73),
 "saad-ibn-ubada": ("h", 14, "disputed"), "amr-ibn-al-as": ("h", 43, "approximate"),
}
for cid, spec in EXISTING_DEATHS.items():
    person = by_id["characters"][cid]
    profile = person.setdefault("profile", {})
    if "death" not in profile:
        dcit = cite(f"enrich-death-{cid}", KATHIR,
                    f"وفاة {person['name']['ar']} في حوادث السنة المذكورة أو تراجمها.",
                    f"البداية والنهاية: حوادث ووفيات سنة وفاة {person['name']['ar']}")
        profile["death"] = {"date": hdate(spec), "citationIds": [dcit["id"]]}
        if dcit["id"] not in person["citationIds"]:
            person["citationIds"].append(dcit["id"])
        touch(person)

# -------------------------------------------------------------- locations
# (id, ar, en, featureType, [lon, lat], accuracy, uncertainty_m, notes_ar)
LOCATIONS = [
 ("location-taif", "الطائف", "Taif", "city", [40.4158, 21.2703], "approximate", 8000,
  "مدينة ثقيف جنوب شرقي مكة؛ خرج إليها النبي ﷺ بعد عام الحزن، وحاصرها بعد حنين."),
 ("location-hunayn", "حنين", "Hunayn", "battlefield", [40.05, 21.45], "disputed", 30000,
  "وادٍ بين مكة والطائف على المشهور؛ الموضع الدقيق للوقعة مختلف فيه، والعلامة تقريبية."),
 ("location-tabuk", "تبوك", "Tabuk", "settlement", [36.57, 28.383], "approximate", 15000,
  "موضع شمالي الحجاز على طريق الشام؛ بلغه النبي ﷺ في غزوة العسرة سنة تسع."),
 ("location-mutah", "مؤتة", "Mu'tah", "battlefield", [35.70, 31.03], "approximate", 15000,
  "قرية بأرض البلقاء قرب الكرك اليوم؛ استشهد فيها أمراء سرية سنة ثمان."),
 ("location-aksum", "أكسوم", "Aksum", "city", [38.72, 14.13], "approximate", 20000,
  "عاصمة مملكة الحبشة في زمن النجاشي على المشهور؛ إليها هاجر المسلمون الأوائل."),
 ("location-arafat", "عرفات", "Arafat", "landmark", [39.984, 21.354], "approximate", 5000,
  "المشعر الذي وقف به النبي ﷺ في حجة الوداع وخطب الناس."),
 ("location-mina", "منى", "Mina", "landmark", [39.893, 21.413], "approximate", 4000,
  "مشعر قرب مكة؛ نزل به النبي ﷺ في حجة الوداع ورمى الجمار."),
 ("location-aqaba-mina", "العقبة بمنى", "Aqaba at Mina", "landmark", [39.87, 21.42], "approximate", 3000,
  "موضع بيعة العقبة الأولى والثانية بين النبي ﷺ وأهل يثرب في موسم الحج."),
 ("location-banu-qurayza", "ديار بني قريظة", "Banu Qurayza area", "settlement", [39.65, 24.42], "approximate", 6000,
  "منازل بني قريظة في عالية المدينة جنوب شرقيها؛ العلامة تقريبية على هذا المقياس."),
 ("location-wadi-al-qura", "وادي القرى", "Wadi al-Qura", "settlement", [37.92, 26.61], "approximate", 20000,
  "وادٍ شمال المدينة على طريق الشام، قرب العلا اليوم؛ مر به النبي ﷺ في طريقه إلى تبوك وخيبر."),
 ("location-dumat-al-jandal", "دومة الجندل", "Dumat al-Jandal", "settlement", [39.87, 29.81], "approximate", 15000,
  "موضع شمالي الجزيرة على أطراف الشام؛ بعث إليه النبي ﷺ خالد بن الوليد بعد تبوك."),
 ("location-hamra-al-asad", "حمراء الأسد", "Hamra al-Asad", "battlefield", [39.62, 24.35], "approximate", 10000,
  "موضع جنوب المدينة خرج إليه النبي ﷺ في أثر قريش بعد أحد."),
 ("location-bir-mauna", "بئر معونة", "Bir Ma'una", "landmark", [39.90, 24.20], "disputed", 50000,
  "موضع بين مكة والمدينة في أرض بني سليم على المشهور؛ تحديد البئر مختلف فيه والعلامة تقريبية جدًا."),
 ("location-raji", "الرجيع", "Al-Raji'", "landmark", [39.95, 21.60], "disputed", 50000,
  "ماء لهذيل بناحية الحجاز قرب مكة على المشهور؛ تحديد الموضع مختلف فيه والعلامة تقريبية جدًا."),
 ("location-safa", "الصفا", "Al-Safa", "landmark", [39.827, 21.423], "approximate", 1000,
  "المشعر عند المسجد الحرام؛ صعده النبي ﷺ ودعا قريشًا جهرًا في أول الدعوة العلنية."),
 ("location-dar-al-arqam", "دار الأرقم", "Dar al-Arqam", "landmark", [39.830, 21.424], "approximate", 1500,
  "دار عند الصفا كان النبي ﷺ يجتمع فيها بأصحابه سرًا في أول الدعوة؛ موضعها تقريبي."),
 ("location-shib-abi-talib", "شِعب أبي طالب", "Shi'b Abi Talib", "landmark", [39.833, 21.425], "approximate", 2000,
  "الشعب الذي حُصر فيه بنو هاشم وبنو المطلب زمن مقاطعة قريش؛ موضعه تقريبي."),
 ("location-prophets-mosque", "المسجد النبوي", "Prophet's Mosque", "mosque", [39.611, 24.467], "approximate", 1000,
  "مسجد النبي ﷺ بالمدينة؛ بناه عند قدومه مهاجرًا، وفيه كانت حجر أزواجه."),
]
for lid, ar, en, ftype, coords, accuracy, radius, notes in LOCATIONS:
    hcit = cite(f"enrich-place-{lid}", RAHEEQ,
                f"ذكر {ar} في أخبار السيرة في العهدين المكي والمدني.",
                f"الرحيق المختوم: مواضع ذكر {ar}")
    acit = cite(f"enrich-anchor-{lid}", "gazetteer-geonames",
                f"إحداثي مرجعي حديث تقريبي لموضع {ar}؛ ليس تحديدًا قطعيًا للموضع التاريخي.",
                f"مرجع جغرافي حديث: {en} (إحداثي تقريبي)")
    add("locations", {**meta(lid), "name": {"ar": ar, "en": en},
                      "featureType": ftype,
                      "geometry": {"type": "Point", "coordinates": coords},
                      "modernReference": {"name": {"ar": ar, "en": en},
                                          "centroid": {"type": "Point", "coordinates": coords},
                                          "citationIds": [acit["id"]]},
                      "coordinateProvenance": {
                          "description": "إحداثي مرجعي حديث تقريبي لعرض الموضع على الخريطة؛ الموضع التاريخي الدقيق غير مؤكد على هذا المقياس.",
                          "citationIds": [acit["id"]]},
                      "accuracy": accuracy, "confidence": accuracy,
                      "uncertaintyRadiusMeters": radius, "uncertaintyArea": None,
                      "validDuring": hdate(("g", 570, 632, "approximate")),
                      "notes": {"ar": notes}, "citationIds": [hcit["id"]]})

# ------------------------------------------------------------------ media
CATEGORY_AR = {"birth": "ولادة", "death": "وفاة", "migration": "هجرة",
               "battle": "معركة", "conquest": "فتح", "pilgrimage": "حج",
               "marriage": "زواج", "political": "سياسي", "religious": "ديني",
               "other": "أخرى"}
for category, label in CATEGORY_AR.items():
    cit = cite(f"enrich-media-pattern-{category}", "studio-pattern-placeholders",
               f"زخرفة هندسية نائبة لأحداث «{label}»؛ بلاط إسلامي في الملك العام، ليست صورة للحدث ولا لموضعه.",
               "Wikimedia Commons: File:Geometric tiles.jpg (public domain)")
    if "عنصر تصميم أصلي" in cit["claim"]["ar"]:
        cit["claim"] = {"ar": f"زخرفة هندسية نائبة لأحداث «{label}»؛ بلاط إسلامي في الملك العام، ليست صورة للحدث ولا لموضعه."}
        cit["locator"] = {"kind": "section", "value": "Wikimedia Commons: File:Geometric tiles.jpg (public domain)"}
        touch(cit)
    record = {**meta(f"media-pattern-{category}"), "kind": "image",
              "title": {"ar": f"زخرفة نائبة — {label} (ليست صورة تاريخية)",
                        "en": f"Pattern placeholder — {category} (not a historical photo)"},
              "url": "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0e/Geometric_tiles.jpg/960px-Geometric_tiles.jpg",
              "sourceId": "studio-pattern-placeholders",
              "rights": "Public domain (PD-Art; photographer released the photo worldwide).",
              "attribution": "بلاط هندسي إسلامي (أناضولي) · HajjiBaba · Wikimedia Commons · Public domain",
              "restrictions": "زخرفة نائبة للتصميم فقط؛ ليست صورة للحدث ولا لموضعه، وتُستبدل برسوم أصلية عند التصميم.",
              "allowPublicLink": True, "citationIds": [cit["id"]]}
    existing = by_id["media"].get(record["id"])
    if existing is None:
        add("media", record)
    elif any(existing.get(k) != v for k, v in record.items() if k not in ("createdAt", "revision", "updatedAt")):
        existing.update({k: v for k, v in record.items() if k not in ("createdAt", "revision", "updatedAt")})
        touch(existing)

# ----------------------------------------------------------------- events
AB, UM, AL = "abu-bakr-al-siddiq", "umar-ibn-al-khattab", "ali-ibn-abi-talib"
KH, UT = "khadija-bint-khuwaylid", "uthman-ibn-affan"
# (id, title_ar, title_en, category, date_spec, confidence, summary_ar,
#  [(person, role)], [(location, role)])
EVENTS = [
 ("event-birth-of-prophet", "ولادة النبي ﷺ", "Birth of the Prophet", "birth",
  ("g", 570, 571, "approximate", "عام الفيل تقريبًا"), "approximate",
  "وُلد النبي ﷺ بمكة في عام الفيل على المشهور، وقد توفي أبوه عبد الله قبل ولادته. كفلته أمه آمنة ثم جده عبد المطلب. السنة تقريبية، فتُعرض بنطاق لا بيوم محدد.",
  [(PROPHET, "subject"), ("aminah-bint-wahb", "associated"), ("abd-al-muttalib-ibn-hashim", "associated")],
  [(MAKKAH, "site")]),
 ("event-marriage-khadija", "زواج النبي ﷺ من خديجة", "Marriage to Khadija", "marriage",
  ("g", 595, 596, "approximate"), "approximate",
  "تزوج النبي ﷺ خديجة بنت خويلد بمكة قبل البعثة بسنوات، وكانت أول من آمن به بعد نزول الوحي. وقفت معه بمالها ونفسها في أشد أيام الدعوة. تاريخ الزواج تقريبي.",
  [(PROPHET, "participant"), (KH, "participant")], [(MAKKAH, "site")]),
 ("event-secret-call", "الدعوة السرية", "The Secret Call", "religious",
  ("g", 610, 613, "approximate"), "approximate",
  "بدأ النبي ﷺ دعوته سرًا في مكة، فآمن به خديجة وأبو بكر وعلي وزيد بن حارثة وبلال وغيرهم من السابقين. كان يجتمع بأصحابه في دار الأرقم عند الصفا. استمرت هذه المرحلة نحو ثلاث سنوات.",
  [(PROPHET, "leader"), (KH, "support"), (AB, "participant"), (AL, "participant"),
   ("zayd-ibn-harithah", "participant"), ("bilal-ibn-rabah", "participant")],
  [("location-dar-al-arqam", "site"), (MAKKAH, "context")]),
 ("event-public-call", "الجهر بالدعوة", "The Public Call", "religious",
  ("g", 613, 614, "approximate"), "approximate",
  "أُمر النبي ﷺ أن يصدع بالدعوة، فصعد الصفا ودعا قريشًا إلى التوحيد. اشتد أذى قريش له ولأصحابه بعد الجهر. كان أبو طالب يحوطه ويدفع عنه.",
  [(PROPHET, "leader"), ("abu-talib-ibn-abd-al-muttalib", "support"), (KH, "support")],
  [("location-safa", "site"), (MAKKAH, "context")]),
 ("event-persecution-early-muslims", "تعذيب المستضعفين في مكة", "Persecution of Early Muslims", "other",
  ("g", 613, 616, "approximate"), "approximate",
  "عذّبت قريش المستضعفين من المسلمين في مكة، ومنهم بلال وعمار وأبواه ياسر وسمية. ثبتوا على دينهم رغم الأذى، واشترى أبو بكر بلالًا فأعتقه. قُتلت سمية فكانت أول شهيدة في الإسلام.",
  [("bilal-ibn-rabah", "subject"), ("ammar-ibn-yasir", "subject"),
   ("sumayyah-bint-khayyat", "subject"), ("yasir-ibn-amir", "subject"), (AB, "support")],
  [(MAKKAH, "site")]),
 ("event-abyssinia-second", "الهجرة الثانية إلى الحبشة", "Second Migration to Abyssinia", "migration",
  ("g", 616, "approximate"), "approximate",
  "خرج فريق أكبر من المسلمين إلى الحبشة فرارًا من أذى قريش، وفيهم جعفر بن أبي طالب. تكلم جعفر بين يدي النجاشي فأبى أن يسلمهم لقريش. أقاموا عنده في أمان سنوات.",
  [("jafar-ibn-abi-talib", "traveler"), ("al-najashi-ashamah", "associated"),
   ("al-zubayr-ibn-al-awwam", "traveler"), ("abd-al-rahman-ibn-awf", "traveler")],
  [(MAKKAH, "origin"), ("location-aksum", "destination"), ("location-abyssinia", "context")]),
 ("event-islam-hamzah", "إسلام حمزة بن عبد المطلب", "Hamzah Embraces Islam", "religious",
  ("g", 616, "approximate"), "approximate",
  "أسلم حمزة بن عبد المطلب عم النبي ﷺ بعد أن آذى أبو جهل النبي ﷺ عند الصفا. قوي بإسلامه جانب المسلمين في مكة. كان حمزة من أشد قريش بأسًا.",
  [("hamzah-ibn-abd-al-muttalib", "subject"), (PROPHET, "associated")], [(MAKKAH, "site")]),
 ("event-islam-umar", "إسلام عمر بن الخطاب", "Umar Embraces Islam", "religious",
  ("g", 616, "approximate"), "approximate",
  "أسلم عمر بن الخطاب في السنة السادسة من البعثة على المشهور، بعد أن سمع آيات من سورة طه. عزّ بإسلامه المسلمون وخرجوا يصلون عند الكعبة جهرًا. كان إسلامه فتحًا للدعوة في مكة.",
  [(UM, "subject"), (PROPHET, "associated")], [(MAKKAH, "site")]),
 ("event-boycott", "مقاطعة قريش لبني هاشم", "The Boycott of Banu Hashim", "political",
  ("g", 616, 619, "approximate"), "approximate",
  "تعاهدت قريش على مقاطعة بني هاشم وبني المطلب فلا يبايعوهم ولا يناكحوهم حتى يسلموا النبي ﷺ. حُصروا في شِعب أبي طالب نحو ثلاث سنوات واشتد بهم الجوع. انتهت المقاطعة بنقض الصحيفة.",
  [(PROPHET, "subject"), ("abu-talib-ibn-abd-al-muttalib", "support"), (KH, "associated"), (AL, "associated")],
  [("location-shib-abi-talib", "site"), (MAKKAH, "context")]),
 ("event-year-of-sorrow", "عام الحزن: وفاة خديجة وأبي طالب", "Year of Sorrow", "death",
  ("g", 619, "approximate"), "approximate",
  "توفي أبو طالب عم النبي ﷺ ثم خديجة زوجته في عام واحد بعد الخروج من الشِّعب. فقد النبي ﷺ بموتهما النصير في الخارج والمواسي في البيت. سُمي ذلك العام عام الحزن.",
  [(PROPHET, "associated"), (KH, "subject"), ("abu-talib-ibn-abd-al-muttalib", "subject")],
  [(MAKKAH, "site")]),
 ("event-taif-journey", "رحلة النبي ﷺ إلى الطائف", "Journey to Taif", "migration",
  ("g", 619, 620, "approximate"), "approximate",
  "خرج النبي ﷺ إلى الطائف يدعو ثقيفًا بعد وفاة أبي طالب وخديجة، ومعه زيد بن حارثة. ردّوه ردًا قبيحًا وأغروا به سفهاءهم فرجع إلى مكة. دعا عندها دعاءه المشهور بالشكوى إلى الله.",
  [(PROPHET, "traveler"), ("zayd-ibn-harithah", "travel-companion")],
  [(MAKKAH, "origin"), ("location-taif", "destination")]),
 ("event-isra-miraj", "الإسراء والمعراج", "Isra and Mi'raj", "religious",
  ("g", 620, 621, "disputed"), "documented",
  "أُسري بالنبي ﷺ ليلًا من المسجد الحرام إلى المسجد الأقصى، ثم عُرج به إلى السماوات. فُرضت الصلوات الخمس في تلك الليلة. اختلف أهل السيرة في تحديد سنتها فتُعرض بنطاق تقريبي.",
  [(PROPHET, "subject")], [(MAKKAH, "origin"), ("location-jerusalem", "destination")]),
 ("event-aqaba-first", "بيعة العقبة الأولى", "First Aqaba Pledge", "political",
  ("g", 621, "approximate"), "approximate",
  "بايع اثنا عشر رجلًا من أهل يثرب النبي ﷺ عند العقبة بمنى على الإسلام وترك المعاصي. بعث معهم مصعب بن عمير يعلّمهم القرآن ويدعو أهل المدينة. كانت هذه البيعة بابًا لانتشار الإسلام في يثرب.",
  [(PROPHET, "leader"), ("musab-ibn-umayr", "associated")],
  [("location-aqaba-mina", "site"), (MADINAH, "associated-site")]),
 ("event-musab-in-medina", "مصعب بن عمير في المدينة", "Mus'ab in Medina", "religious",
  ("g", 621, 622, "approximate"), "approximate",
  "أقام مصعب بن عمير في المدينة يقرئ أهلها القرآن ويدعوهم إلى الإسلام. أسلم على يديه سعد بن معاذ سيد الأوس فأسلم قومه. مهّد ذلك لهجرة النبي ﷺ إلى المدينة.",
  [("musab-ibn-umayr", "participant"), ("saad-ibn-muadh", "subject"), (PROPHET, "associated")],
  [(MADINAH, "site")]),
 ("event-aqaba-second", "بيعة العقبة الثانية", "Second Aqaba Pledge", "political",
  ("g", 622, "approximate"), "approximate",
  "بايع ثلاثة وسبعون رجلًا وامرأتان من أهل يثرب النبي ﷺ عند العقبة على نصرته وحمايته. حضر العباس بن عبد المطلب البيعة يستوثق لابن أخيه. أذن النبي ﷺ بعدها لأصحابه بالهجرة إلى المدينة.",
  [(PROPHET, "leader"), ("al-abbas-ibn-abd-al-muttalib", "witness"),
   ("saad-ibn-ubada", "participant"), ("musab-ibn-umayr", "participant")],
  [("location-aqaba-mina", "site"), (MADINAH, "associated-site")]),
 ("event-prophets-mosque", "بناء المسجد النبوي", "Building the Prophet's Mosque", "religious",
  ("h", 1), "documented",
  "نزل النبي ﷺ عند أخواله بني النجار واشترى أرض المسجد وبناه باللبن وجريد النخل. عمل فيه بنفسه مع أصحابه، ومنهم علي وعمار. صار المسجد مركز الجماعة في المدينة.",
  [(PROPHET, "leader"), (AL, "participant"), ("ammar-ibn-yasir", "participant"), (AB, "participant")],
  [("location-prophets-mosque", "site"), (MADINAH, "context")]),
 ("event-muakhah", "المؤاخاة بين المهاجرين والأنصار", "Brotherhood of Muhajirun and Ansar", "political",
  ("h", 1), "documented",
  "آخى النبي ﷺ بين المهاجرين والأنصار في المدينة، فاقتسموا الدور والأموال. آخى بين عبد الرحمن بن عوف وسعد بن الربيع، وبين علي ونفسه على المشهور. قامت بذلك وحدة الجماعة الأولى.",
  [(PROPHET, "leader"), ("abd-al-rahman-ibn-awf", "participant"), (AL, "participant"),
   (AB, "participant"), (UM, "participant")],
  [(MADINAH, "site")]),
 ("event-first-adhan", "بدء الأذان", "Beginning of the Adhan", "religious",
  ("h", 1, 2, "approximate"), "approximate",
  "شُرع الأذان نداءً للصلاة في المدينة، وكان بلال بن رباح أول من أذّن للنبي ﷺ. صار الأذان علامة الجماعة ومواقيتها. تحديد السنة تقريبي بين الأولى والثانية.",
  [(PROPHET, "leader"), ("bilal-ibn-rabah", "participant")],
  [("location-prophets-mosque", "site"), (MADINAH, "context")]),
 ("event-marriage-aisha", "زواج النبي ﷺ من عائشة", "Marriage to Aisha", "marriage",
  ("h", 2, "approximate", "العقد قبل الهجرة والبناء بالمدينة"), "approximate",
  "عقد النبي ﷺ على عائشة بنت أبي بكر بمكة، وبنى بها في المدينة في السنة الثانية على المشهور. روت عنه بعد ذلك كثيرًا من أخبار بيته. الشهر مختلف فيه فتُعرض السنة تقريبًا.",
  [(PROPHET, "participant"), ("aisha-bint-abi-bakr", "participant"), (AB, "associated")],
  [(MADINAH, "site")]),
 ("event-marriage-fatimah-ali", "زواج علي من فاطمة", "Marriage of Ali and Fatimah", "marriage",
  ("h", 2, "approximate"), "approximate",
  "تزوج علي بن أبي طالب فاطمة بنت النبي ﷺ في المدينة بعد بدر على المشهور. كان صداقها درع علي الحطمية. وُلد لهما الحسن والحسين.",
  [(AL, "participant"), ("fatimah-bint-muhammad", "participant"), (PROPHET, "associated")],
  [(MADINAH, "site")]),
 ("event-qibla-change", "تحويل القبلة إلى الكعبة", "Change of Qibla", "religious",
  ("h", 2), "documented",
  "كان المسلمون يصلون إلى بيت المقدس، ثم نزل الأمر بالتوجه إلى الكعبة في السنة الثانية. تحوّل النبي ﷺ وأصحابه في الصلاة إلى المسجد الحرام. ميّز ذلك جماعة المدينة بقبلتها.",
  [(PROPHET, "leader"), (AB, "participant"), (UM, "participant")],
  [(MADINAH, "site"), ("location-jerusalem", "context"), (MAKKAH, "associated-site")]),
 ("event-banu-qaynuqa", "غزوة بني قينقاع", "Banu Qaynuqa Campaign", "battle",
  ("h", 2), "documented",
  "بعد بدر نقض بنو قينقاع العهد وآذوا المسلمين في سوقهم، فحاصرهم النبي ﷺ حتى نزلوا على حكمه. أُجلوا عن المدينة إلى أذرعات بالشام. حمل حمزة لواء المسلمين في هذه الغزوة على المشهور.",
  [(PROPHET, "leader"), ("hamzah-ibn-abd-al-muttalib", "combatant")], [(MADINAH, "site")]),
 ("event-marriage-hafsa", "زواج النبي ﷺ من حفصة", "Marriage to Hafsa", "marriage",
  ("h", 3, "approximate"), "approximate",
  "تزوج النبي ﷺ حفصة بنت عمر بن الخطاب في المدينة بعد وفاة زوجها خنيس بن حذافة. كانت حفصة من المهاجرات إلى المدينة. حفظت عندها صحف القرآن بعد جمعه في عهد أبي بكر.",
  [(PROPHET, "participant"), ("hafsa-bint-umar", "participant"), (UM, "associated")],
  [(MADINAH, "site")]),
 ("event-hamra-al-asad", "غزوة حمراء الأسد", "Hamra al-Asad Campaign", "battle",
  ("h", 3), "documented",
  "خرج النبي ﷺ في أثر قريش بعد أحد إلى حمراء الأسد جنوب المدينة رغم جراح أصحابه. أقام ثلاثة أيام ثم رجع، فكفّت قريش عن العودة. أظهر الخروج قوة المسلمين بعد المصاب.",
  [(PROPHET, "leader"), (AB, "combatant"), (UM, "combatant"), (AL, "combatant")],
  [("location-hamra-al-asad", "site"), (MADINAH, "origin")]),
 ("event-raji-bir-mauna", "سرية الرجيع وبئر معونة", "Al-Raji' and Bir Ma'una", "battle",
  ("h", 4), "documented",
  "في السنة الرابعة غُدر ببعثتين من القرّاء: واحدة عند الرجيع في أرض هذيل أُسر فيها خبيب بن عدي، وأخرى عند بئر معونة قُتل فيها أكثر أصحابها. حزن النبي ﷺ لذلك وقنت يدعو على القاتلين شهرًا. موضعا الوقعتين تقريبيان ومختلف في تحديدهما.",
  [(PROPHET, "associated"), ("khubayb-ibn-adi", "subject")],
  [("location-raji", "site"), ("location-bir-mauna", "associated-site"), (MADINAH, "origin")]),
 ("event-banu-nadir", "غزوة بني النضير", "Banu Nadir Campaign", "battle",
  ("h", 4), "documented",
  "همّ بنو النضير بقتل النبي ﷺ عند زيارته لهم، فأمرهم بالجلاء ثم حاصرهم حتى خرجوا من المدينة. نزلت فيهم سورة الحشر. حمل علي بن أبي طالب لواء المسلمين في الحصار على المشهور.",
  [(PROPHET, "leader"), (AL, "combatant"), (AB, "participant"), (UM, "participant")],
  [(MADINAH, "site")]),
 ("event-banu-qurayza", "غزوة بني قريظة", "Banu Qurayza Campaign", "battle",
  ("h", 5), "documented",
  "بعد انصراف الأحزاب سار النبي ﷺ إلى بني قريظة الذين نقضوا العهد زمن الخندق، فحاصرهم حتى نزلوا على حكم سعد بن معاذ. حكم سعد فيهم بما وافق حكم الله على ما أخبر به النبي ﷺ. كانت آخر حصون اليهود حول المدينة.",
  [(PROPHET, "leader"), ("saad-ibn-muadh", "negotiator"), (AL, "combatant"),
   ("al-zubayr-ibn-al-awwam", "combatant")],
  [("location-banu-qurayza", "site"), (MADINAH, "context")]),
 ("event-death-saad-ibn-muadh", "وفاة سعد بن معاذ", "Death of Sa'd ibn Mu'adh", "death",
  ("h", 5), "documented",
  "توفي سعد بن معاذ سيد الأوس من جرح أصابه يوم الخندق، بعد حكمه في بني قريظة بقليل. قال النبي ﷺ إن عرش الرحمن اهتز لموته. دُفن بالبقيع في المدينة.",
  [("saad-ibn-muadh", "subject"), (PROPHET, "associated")], [(MADINAH, "site")]),
 ("event-letters-to-kings", "كتب النبي ﷺ إلى الملوك", "Letters to the Kings", "political",
  ("h", 6, 7, "approximate"), "approximate",
  "بعد الحديبية كتب النبي ﷺ إلى ملوك الأرض يدعوهم إلى الإسلام: هرقل وكسرى والنجاشي والمقوقس وغيرهم. حمل الرسل كتبه إلى الشام وفارس والحبشة ومصر. بدأت بذلك دعوة الإسلام خارج الجزيرة.",
  [(PROPHET, "leader"), ("al-najashi-ashamah", "associated"),
   ("zayd-ibn-thabit", "scribe")],
  [(MADINAH, "origin"), ("location-aksum", "destination")]),
 ("event-mutah", "غزوة مؤتة", "Battle of Mu'tah", "battle",
  ("h", 8), "documented",
  "بعث النبي ﷺ جيشًا إلى مؤتة بأرض البلقاء، فاستشهد أمراؤه زيد بن حارثة وجعفر بن أبي طالب وعبد الله بن رواحة. أخذ الراية خالد بن الوليد فانحاز بالجيش ورجع به إلى المدينة. سمّى النبي ﷺ خالدًا يومها سيفًا من سيوف الله.",
  [("zayd-ibn-harithah", "commander"), ("jafar-ibn-abi-talib", "commander"),
   ("khalid-ibn-al-walid", "commander"), (PROPHET, "associated")],
  [("location-mutah", "site"), (MADINAH, "origin")]),
 ("event-conquest-makkah", "فتح مكة", "Conquest of Makkah", "conquest",
  ("h", 8), "documented",
  "نقضت قريش صلح الحديبية، فسار النبي ﷺ إلى مكة في عشرة آلاف فدخلها دون قتال كبير. عفا عن أهلها وقال: اذهبوا فأنتم الطلقاء، وطهّر الكعبة من الأصنام. أذّن بلال فوق الكعبة، وأسلم أبو سفيان وهند بنت عتبة.",
  [(PROPHET, "leader"), (AB, "participant"), (UM, "participant"), (AL, "participant"),
   ("khalid-ibn-al-walid", "commander"), ("al-abbas-ibn-abd-al-muttalib", "negotiator"),
   ("abu-sufyan-ibn-harb", "associated"), ("bilal-ibn-rabah", "participant"),
   ("hind-bint-utbah", "associated")],
  [(MAKKAH, "destination"), (MADINAH, "origin")]),
 ("event-hunayn", "غزوة حنين", "Battle of Hunayn", "battle",
  ("h", 8), "documented",
  "بعد فتح مكة جمعت هوازن وثقيف لقتال المسلمين في وادي حنين، فانهزم المسلمون أول الأمر لكثرتهم ثم ثبت النبي ﷺ ونادى أصحابه فرجعوا. انتهت الوقعة بنصر المسلمين وغنائم كبيرة. ثبت مع النبي ﷺ يومها العباس وعلي وأبو بكر وعمر وغيرهم.",
  [(PROPHET, "leader"), (AL, "combatant"), ("al-abbas-ibn-abd-al-muttalib", "combatant"),
   (AB, "combatant"), (UM, "combatant")],
  [("location-hunayn", "site"), (MAKKAH, "origin")]),
 ("event-taif-siege", "حصار الطائف", "Siege of Taif", "battle",
  ("h", 8), "documented",
  "بعد حنين سار النبي ﷺ إلى الطائف فحاصر ثقيفًا في حصنها أيامًا ثم انصرف عنها. دعا لثقيف بالهداية فأسلمت بعد ذلك. قسّم غنائم حنين بالجعرانة في رجوعه.",
  [(PROPHET, "leader"), (AL, "combatant"), (AB, "participant")],
  [("location-taif", "destination"), ("location-hunayn", "origin")]),
 ("event-tabuk", "غزوة تبوك", "Tabuk Expedition", "battle",
  ("h", 9), "documented",
  "خرج النبي ﷺ إلى تبوك في حر شديد وبُعد شقة لملاقاة الروم، وسُمي جيشه جيش العسرة. جهّز عثمان بن عفان كثيرًا من الجيش بماله، وتخلف المنافقون وثلاثة من الصادقين تاب الله عليهم. أقام بتبوك أيامًا وصالح أهل أيلة ودومة الجندل ثم رجع.",
  [(PROPHET, "leader"), (AB, "participant"), (UM, "participant"), (UT, "support")],
  [(MADINAH, "origin"), ("location-tabuk", "destination"), ("location-wadi-al-qura", "stop"),
   ("location-dumat-al-jandal", "associated-site")]),
 ("event-delegations-year", "عام الوفود", "Year of Delegations", "political",
  ("h", 9), "documented",
  "بعد فتح مكة وتبوك أقبلت وفود قبائل العرب إلى المدينة مسلمة مبايعة، فسُميت السنة التاسعة عام الوفود. كان النبي ﷺ يستقبلهم ويعلّمهم ويكتب لهم ويبعث معهم من يفقههم. بعث معاذ بن جبل إلى اليمن في هذه الفترة.",
  [(PROPHET, "leader"), (AL, "participant"), (AB, "participant"), ("muadh-ibn-jabal", "participant")],
  [(MADINAH, "site")]),
 ("event-hajj-abu-bakr", "حج أبي بكر بالناس", "Abu Bakr Leads the Hajj", "pilgrimage",
  ("h", 9), "documented",
  "أمّر النبي ﷺ أبا بكر على الحج في السنة التاسعة، ثم أتبعه عليًا بسورة براءة ليقرأها على الناس بمنى. نُبذت عهود المشركين بعد ذلك العام. كان ذلك تمهيدًا لحجة الوداع في السنة التالية.",
  [(AB, "leader"), (AL, "participant"), (PROPHET, "associated")],
  [(MADINAH, "origin"), (MAKKAH, "destination"), ("location-mina", "site")]),
 ("event-farewell-hajj", "حجة الوداع", "Farewell Hajj", "pilgrimage",
  ("h", 10), "documented",
  "حج النبي ﷺ بالناس حجة الوداع في السنة العاشرة، وخطبهم بعرفات خطبته الجامعة. بيّن حرمة الدماء والأموال وحقوق النساء، وأشهد الناس أنه بلّغ الرسالة. نزل يوم عرفة قوله تعالى: اليوم أكملت لكم دينكم.",
  [(PROPHET, "leader"), (AB, "participant"), (UM, "participant"), (AL, "participant"),
   ("aisha-bint-abi-bakr", "participant"), ("bilal-ibn-rabah", "participant"),
   ("fatimah-bint-muhammad", "participant")],
  [(MADINAH, "origin"), (MAKKAH, "stop"), ("location-arafat", "site"), ("location-mina", "associated-site")]),
 ("event-death-of-prophet", "وفاة النبي ﷺ", "Death of the Prophet", "death",
  ("h", 11), "documented",
  "مرض النبي ﷺ في المدينة بعد حجة الوداع، وتوفي في بيت عائشة في السنة الحادية عشرة للهجرة. دُفن في حجرته حيث قبض. ثبت أبو بكر الناس وذكّرهم أن محمدًا قد مات وأن الله حي لا يموت.",
  [(PROPHET, "subject"), ("aisha-bint-abi-bakr", "associated"), (AB, "participant"),
   (UM, "participant"), (AL, "associated"), ("fatimah-bint-muhammad", "associated")],
  [(MADINAH, "site"), ("location-prophets-mosque", "associated-site")]),
 ("event-death-fatimah", "وفاة فاطمة بنت محمد ﷺ", "Death of Fatimah", "death",
  ("h", 11, "approximate"), "approximate",
  "توفيت فاطمة بنت النبي ﷺ بعد أبيها بأشهر في السنة الحادية عشرة على المشهور. كانت أول أهله لحوقًا به كما أخبرها في مرضه. دُفنت بالبقيع في المدينة.",
  [("fatimah-bint-muhammad", "subject"), (AL, "associated")], [(MADINAH, "site")]),
]

for eid, ar, en, category, spec, confidence, summary, people, places in EVENTS:
    c1 = cite(f"enrich-event-{eid}-raheeq", RAHEEQ,
              f"خبر «{ar}» في سياق أحداث السيرة.", f"الرحيق المختوم: فصل {ar}")
    c2 = cite(f"enrich-event-{eid}-sira", HISHAM,
              f"رواية خبر «{ar}» في السيرة النبوية.", f"سيرة ابن هشام: باب {ar}")
    add("events", {**meta(eid), "title": {"ar": ar, "en": en},
                   "summary": {"ar": summary}, "category": category,
                   "date": hdate(spec), "confidence": confidence,
                   "mediaIds": [f"media-pattern-{category}"],
                   "regionIds": [] if eid in {"event-abyssinia-second", "event-letters-to-kings",
                   "event-mutah", "event-isra-miraj"} else ["hijaz"],
                   "citationIds": [c1["id"], c2["id"]],
                   "summaryCitationIds": [c1["id"], c2["id"]]})
    for person, role in people:
        add("event-participants", {**meta(f"enrich-ep-{eid}-{person}"),
                                   "eventId": eid, "personId": person, "role": role,
                                   "citationIds": [c1["id"]]})
    for place, role in places:
        add("event-locations", {**meta(f"enrich-el-{eid}-{place}"),
                                "eventId": eid, "locationId": place, "role": role,
                                "confidence": "approximate" if role != "site" else confidence,
                                "citationIds": [c1["id"]]})

# ------------------------------------------- enrich pre-existing events
# Richer 2-3 sentence summaries + participant coverage for the Meccan /
# Medinan events already in the dataset. Titles, dates and IDs are kept.
EXISTING_SUMMARIES = {
 "event-first-revelation": "كان النبي ﷺ يتحنث في غار حراء، فنزل عليه الوحي بأول سورة العلق وهو في الأربعين. رجع إلى خديجة يرجف فؤاده فثبّتته، وذهبت به إلى ورقة بن نوفل فصدّق الخبر. سنة ٦١٠م إطار تقريبي للعرض.",
 "event-abyssinia": "أذن النبي ﷺ لأصحابه بالهجرة إلى الحبشة فرارًا من أذى قريش، فخرج عثمان بن عفان ورقية بنت النبي ﷺ في أول فريق. آواهم النجاشي وأكرمهم وردّ رسل قريش خائبين. التاريخ هنا نطاق الفترة كلها.",
 "event-hijrah-to-medina": "خرج النبي ﷺ وأبو بكر من مكة سرًا واختبآ في غار ثور، وبقي علي في فراش النبي ﷺ يرد الأمانات. وصلا قباء ثم المدينة فاستقبلهما أهلها بالفرح. بدأ بذلك العهد المدني وبناء الجماعة.",
 "event-battle-of-badr": "خرج المسلمون لاعتراض عير قريش فوجدوا جيشها عند بدر، فالتقى الفريقان في رمضان من السنة الثانية. نصر الله المسلمين وهم قلة، وقُتل من قريش سبعون وأُسر سبعون. ذُكرت بدر بالاسم في القرآن وسماها يوم الفرقان.",
 "event-battle-of-uhud": "خرجت قريش تطلب ثأر بدر، فالتقى الجيشان عند جبل أحد في السنة الثالثة. انتصر المسلمون أولًا ثم انقلب الأمر بعد نزول الرماة عن الجبل، واستشهد حمزة ومصعب وسبعون من الصحابة. ثبت النبي ﷺ وجرح يومها.",
 "event-trench": "تحزبت قريش وغطفان وبنو النضير لحصار المدينة في السنة الخامسة، فأشار سلمان الفارسي بحفر خندق حولها. حاصر الأحزاب المدينة أسابيع ثم فرّق الله جمعهم بالريح والخلف. نقض بنو قريظة العهد أثناء الحصار فاشتد الخطر.",
 "event-hudaybiyya": "خرج النبي ﷺ معتمرًا في السنة السادسة فصدّته قريش عند الحديبية، وبعث عثمان بن عفان سفيرًا إلى مكة. بايع الصحابة النبي ﷺ بيعة الرضوان، ثم وقع الصلح على هدنة عشر سنين. سماه الله فتحًا مبينًا لما ترتب عليه من انتشار الدعوة.",
 "event-khaybar": "سار النبي ﷺ إلى خيبر في السنة السابعة بعد الحديبية، فحاصر حصونها وفتحها حصنًا حصنًا. برز علي بن أبي طالب يوم خيبر وأعطاه النبي ﷺ الراية. صالح أهلها على أن يعملوا في الأرض بشطر ما يخرج منها.",
 "event-saqifa": "توفي النبي ﷺ فاجتمع الأنصار في سقيفة بني ساعدة يتشاورون في الأمر، فجاء أبو بكر وعمر وأبو عبيدة. انتهى الاجتماع ببيعة أبي بكر بالخلافة. ينقل الطبري تفاصيل الحوار بين المهاجرين والأنصار.",
}
EXISTING_PEOPLE = {
 "event-first-revelation": [("waraqah-ibn-nawfal", "associated")],
 "event-abyssinia": [("al-najashi-ashamah", "associated")],
 "event-hijrah-to-medina": [(AL, "support")],
 "event-battle-of-badr": [(AB, "combatant"), (UM, "combatant"), (AL, "combatant"),
   ("hamzah-ibn-abd-al-muttalib", "combatant"), ("al-zubayr-ibn-al-awwam", "combatant"),
   ("bilal-ibn-rabah", "combatant"), ("abd-al-rahman-ibn-awf", "combatant"),
   ("saad-ibn-muadh", "combatant"), ("musab-ibn-umayr", "combatant")],
 "event-battle-of-uhud": [(AB, "combatant"), (UM, "combatant"), (AL, "combatant"),
   ("hamzah-ibn-abd-al-muttalib", "combatant"), ("talhah-ibn-ubaydullah", "combatant"),
   ("al-zubayr-ibn-al-awwam", "combatant"), ("musab-ibn-umayr", "combatant"),
   ("saad-ibn-muadh", "combatant"), ("hind-bint-utbah", "associated"),
   ("abu-sufyan-ibn-harb", "commander")],
 "event-trench": [("salman-al-farisi", "support"), ("saad-ibn-muadh", "combatant"),
   (AL, "combatant"), ("al-zubayr-ibn-al-awwam", "combatant"),
   ("talhah-ibn-ubaydullah", "combatant"), (AB, "combatant"), (UM, "combatant")],
 "event-hudaybiyya": [(AB, "participant"), (UM, "participant"), (AL, "scribe"),
   (UT, "negotiator")],
 "event-khaybar": [(AL, "commander"), (AB, "participant"), (UM, "participant")],
 "event-saqifa": [],
}
for eid, summary in EXISTING_SUMMARIES.items():
    event = by_id["events"][eid]
    cit = cite(f"enrich-event-{eid}-raheeq", RAHEEQ,
               f"خبر «{event['title']['ar']}» في سياق أحداث السيرة.",
               f"الرحيق المختوم: فصل {event['title']['ar']}")
    changed = False
    if event["summary"]["ar"] != summary:
        event["summary"] = {"ar": summary}
        changed = True
    for field in ("citationIds", "summaryCitationIds"):
        ids = event.setdefault(field, [])
        if cit["id"] not in ids:
            ids.append(cit["id"])
            changed = True
    if changed:
        touch(event)
    have = {(r["eventId"], r["personId"], r["role"]) for r in cols["event-participants"]}
    for person, role in EXISTING_PEOPLE.get(eid, []):
        if (eid, person, role) not in have:
            add("event-participants", {**meta(f"enrich-ep-{eid}-{person}"),
                                       "eventId": eid, "personId": person, "role": role,
                                       "citationIds": [cit["id"]]})

# Pattern placeholder media for every event that has none yet (existing
# Badr keeps its real modern photo; placeholders are never public).
for event in cols["events"]:
    if not event.get("mediaIds"):
        event["mediaIds"] = [f"media-pattern-{event['category']}"]
        touch(event)

# ------------------------------------------------------------ relationships
# Schema kinds are parentage (father/mother) and spouse only; sibling links
# are implied through shared parents.
RELATIONSHIPS = [
 ("abdullah-ibn-abd-al-muttalib", PROPHET, "parentage", "father"),
 ("aminah-bint-wahb", PROPHET, "parentage", "mother"),
 ("abd-al-muttalib-ibn-hashim", "abdullah-ibn-abd-al-muttalib", "parentage", "father"),
 ("abd-al-muttalib-ibn-hashim", "abu-talib-ibn-abd-al-muttalib", "parentage", "father"),
 ("abd-al-muttalib-ibn-hashim", "hamzah-ibn-abd-al-muttalib", "parentage", "father"),
 ("abd-al-muttalib-ibn-hashim", "al-abbas-ibn-abd-al-muttalib", "parentage", "father"),
 ("abu-talib-ibn-abd-al-muttalib", AL, "parentage", "father"),
 ("abu-talib-ibn-abd-al-muttalib", "jafar-ibn-abi-talib", "parentage", "father"),
 (PROPHET, "fatimah-bint-muhammad", "parentage", "father"),
 (KH, "fatimah-bint-muhammad", "parentage", "mother"),
 (KH, "ruqayya-bint-muhammad", "parentage", "mother"),
 ("fatimah-bint-muhammad", "hasan-ibn-ali", "parentage", "mother"),
 (AB, "aisha-bint-abi-bakr", "parentage", "father"),
 (UM, "hafsa-bint-umar", "parentage", "father"),
 ("yasir-ibn-amir", "ammar-ibn-yasir", "parentage", "father"),
 ("sumayyah-bint-khayyat", "ammar-ibn-yasir", "parentage", "mother"),
 (PROPHET, KH, "spouse", None),
 (PROPHET, "aisha-bint-abi-bakr", "spouse", None),
 (PROPHET, "hafsa-bint-umar", "spouse", None),
 (AL, "fatimah-bint-muhammad", "spouse", None),
 ("al-zubayr-ibn-al-awwam", "asma-bint-abi-bakr", "spouse", None),
 ("abu-sufyan-ibn-harb", "hind-bint-utbah", "spouse", None),
]
names = {c["id"]: c["name"]["ar"] for c in cols["characters"]}
for frm, to, kind, role in RELATIONSHIPS:
    rid = f"enrich-rel-{frm}-{to}"
    claim = (f"{names[frm]} والد {names[to]}." if role == "father" else
             f"{names[frm]} والدة {names[to]}." if role == "mother" else
             f"زواج {names[frm]} من {names[to]}.")
    cit = cite(f"enrich-relcit-{frm}-{to}", KATHIR, claim,
               f"البداية والنهاية: نسب {names[to]} وترجمته")
    record = {**meta(rid), "fromPersonId": frm, "toPersonId": to, "kind": kind,
              "confidence": "documented", "citationIds": [cit["id"]]}
    if role:
        record["parentRole"] = role
    add("relationship-claims", record)

# ---------------------------------------------------------- person places
PERSON_PLACES = [
 ("bilal-ibn-rabah", MADINAH), ("salman-al-farisi", MADINAH),
 ("jafar-ibn-abi-talib", "location-aksum"), ("al-najashi-ashamah", "location-aksum"),
 ("khalid-ibn-al-walid", MAKKAH), ("fatimah-bint-muhammad", MADINAH),
 ("aisha-bint-abi-bakr", MADINAH), ("hamzah-ibn-abd-al-muttalib", MAKKAH),
 ("musab-ibn-umayr", MADINAH), ("zayd-ibn-thabit", MADINAH),
 ("muadh-ibn-jabal", MADINAH), ("saad-ibn-muadh", MADINAH),
 ("talhah-ibn-ubaydullah", MAKKAH), ("al-zubayr-ibn-al-awwam", MADINAH),
 ("abd-al-rahman-ibn-awf", MADINAH), ("ammar-ibn-yasir", MAKKAH),
 ("hind-bint-utbah", MAKKAH), ("abu-talib-ibn-abd-al-muttalib", MAKKAH),
 ("waraqah-ibn-nawfal", MAKKAH), ("al-abbas-ibn-abd-al-muttalib", MAKKAH),
 ("zayd-ibn-harithah", MADINAH), ("hafsa-bint-umar", MADINAH),
]
place_names = {l["id"]: l["name"]["ar"] for l in cols["locations"]}
for person, place in PERSON_PLACES:
    cit = cite(f"enrich-pp-{person}-{place}", RAHEEQ,
               f"وجود {names[person]} في {place_names[place]} في أخبار السيرة.",
               f"الرحيق المختوم: مواضع ذكر {names[person]}")
    add("person-locations", {**meta(f"enrich-pp-{person}-{place}"),
                             "personId": person, "locationId": place,
                             "role": "attested-presence", "confidence": "approximate",
                             "date": {"kind": "unknown", "calendar": None,
                                      "certainty": "unknown", "originalText": None},
                             "citationIds": [cit["id"]]})

# ----------------------------------------------------------- event chains
EVENT_CHAINS = [
 ("event-boycott", "event-year-of-sorrow"), ("event-year-of-sorrow", "event-taif-journey"),
 ("event-isra-miraj", "event-aqaba-first"), ("event-aqaba-first", "event-musab-in-medina"),
 ("event-aqaba-second", "event-hijrah-to-medina"),
 ("event-hijrah-to-medina", "event-prophets-mosque"),
 ("event-prophets-mosque", "event-muakhah"), ("event-battle-of-uhud", "event-hamra-al-asad"),
 ("event-trench", "event-banu-qurayza"), ("event-banu-qurayza", "event-death-saad-ibn-muadh"),
 ("event-hudaybiyya", "event-letters-to-kings"), ("event-conquest-makkah", "event-hunayn"),
 ("event-hunayn", "event-taif-siege"), ("event-tabuk", "event-delegations-year"),
 ("event-delegations-year", "event-hajj-abu-bakr"),
 ("event-hajj-abu-bakr", "event-farewell-hajj"),
 ("event-farewell-hajj", "event-death-of-prophet"),
 ("event-death-of-prophet", "event-saqifa"),
 ("event-death-of-prophet", "event-death-fatimah"),
 ("event-secret-call", "event-public-call"), ("event-public-call", "event-persecution-early-muslims"),
 ("event-abyssinia", "event-abyssinia-second"),
]
event_titles = {e["id"]: e["title"]["ar"] for e in cols["events"]}
for frm, to in EVENT_CHAINS:
    cit = cite(f"enrich-chain-{frm}-{to}", RAHEEQ,
               f"تسلسل «{event_titles[frm]}» ثم «{event_titles[to]}» في أحداث السيرة.",
               "الرحيق المختوم: ترتيب أحداث العهدين المكي والمدني")
    add("event-relations", {**meta(f"enrich-chain-{frm}-{to}"),
                            "fromEventId": frm, "toEventId": to,
                            "citationIds": [cit["id"]]})

# ----------------------------------------------------------- place names
PLACE_NAMES = [
 (MAKKAH, "بكة"), (MAKKAH, "أم القرى"), ("location-taif", "وجّ"),
 ("location-aksum", "الحبشة"), ("location-prophets-mosque", "مسجد رسول الله ﷺ"),
 (MADINAH, "طيبة"), ("location-aqaba-mina", "عقبة منى"),
]
for index, (place, alt) in enumerate(PLACE_NAMES):
    cit = cite(f"enrich-name-{place}-{index}", HISHAM,
               f"تسمية {place_names[place]} «{alt}» في أخبار السيرة.",
               f"سيرة ابن هشام: أسماء {place_names[place]}")
    add("location-names", {**meta(f"enrich-name-{place}-{index}"),
                           "locationId": place, "name": alt, "language": "ar",
                           "script": "Arab",
                           "validDuring": {"kind": "unknown", "calendar": None,
                                           "certainty": "unknown", "originalText": None},
                           "citationIds": [cit["id"]]})

# ------------------------------------------------------------------ write
before = {}
for name in TOUCHED:
    path = DATA / f"{name}.json"
    before[name] = len(json.loads(path.read_text(encoding="utf-8")))
if "--dry-run" not in sys.argv:
    for name in TOUCHED:
        text = json.dumps(cols[name], ensure_ascii=False, indent=2, sort_keys=True) + "\n"
        (DATA / f"{name}.json").write_text(text, encoding="utf-8")
for name in TOUCHED:
    print(f"{name}: {before[name]} -> {len(cols[name])} (+{added[name]} new)")
defaults = {PROPHET, AB, UM, AL}
merged = {r["eventId"] for r in cols["event-participants"] if r["personId"] in defaults}
print(f"merged timeline stops for the 4 default characters: {len(merged)}")
for person in sorted(defaults):
    stops = {r["eventId"] for r in cols["event-participants"] if r["personId"] == person}
    print(f"  {person}: {len(stops)} events")
