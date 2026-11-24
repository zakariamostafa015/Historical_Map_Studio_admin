import type { PlaceCandidate } from "./search";

const geoNames = { id: "geonames", name: "GeoNames", license: "CC BY 4.0", url: "https://www.geonames.org/export/" };
const wikidata = { id: "wikidata", name: "Wikidata", license: "CC0 1.0", url: "https://www.wikidata.org/wiki/Wikidata:Licensing" };
const cityPoint = "نقطة مرجعية للمدينة الحديثة؛ دقة الموضع غير محددة في المصدر.";

export const offlineCatalog = [
  {
    id: "geonames-104515", name: { ar: "مكة", en: "Mecca" }, category: "city", position: [39.82563, 21.42664],
    aliases: [{ language: "ar", name: "مكة المكرمة" }, { language: "en", name: "Makkah" }],
    uncertainty: cityPoint, source: geoNames, recordUrl: "https://www.geonames.org/104515/makkah.html",
  },
  {
    id: "geonames-109223", name: { ar: "المدينة المنورة", en: "Medina" }, category: "city", position: [39.61417, 24.46861],
    aliases: [{ language: "ar", name: "المدينة" }, { language: "en", name: "Madinah" }, { language: "en", name: "Al-Madinah al-Munawwarah" }],
    uncertainty: cityPoint, source: geoNames, recordUrl: "https://www.geonames.org/109223/madinah.html",
  },
  {
    id: "geonames-410112", name: { ar: "جبل ثور", en: "Mount Thawr" }, category: "mountain", position: [39.85190, 21.36949],
    aliases: [{ language: "en", name: "Jabal Thawr" }], source: geoNames,
    uncertainty: "نقطة مرجعية للجبل كما يسجلها المصدر. للغار نقطة مستقلة.", recordUrl: "https://www.geonames.org/410112/jabal-thawr.html",
  },
  {
    id: "wikidata-q6025084", name: { ar: "غار ثور", en: "Cave of Thawr" }, category: "cave", position: [39.850039, 21.376819],
    aliases: [{ language: "en", name: "Ghar Thawr" }, { language: "en", name: "Thawr Cave" }, { language: "en", name: "Cave of Thor" }],
    uncertainty: "إحداثيات مرجعية تقريبية للغار. تختلف عن نقطة مدخل الغار في OpenStreetMap بنحو 40 مترًا.",
    source: wikidata, recordUrl: "https://www.wikidata.org/wiki/Q6025084",
    supportingUrl: "https://www.discovermakkah.sa/en/places-worth-visiting/stories-from-the-heart-of-mecca/mount-and-cave-thawr",
  },
  {
    id: "wikidata-q276569", name: { ar: "مسجد قباء", en: "Quba Mosque" }, category: "mosque", position: [39.617222, 24.439167],
    aliases: [{ language: "ar", name: "قباء" }, { language: "en", name: "Quba" }, { language: "en", name: "Masjid Quba" }],
    uncertainty: "نقطة تقريبية للمسجد القائم اليوم. دقة الإحداثيات غير موثقة في المرجع.",
    source: wikidata, recordUrl: "https://www.wikidata.org/wiki/Q276569",
    supportingUrl: "https://awqaf.gov.sa/en/endowment-models/quba-mosque",
  },
] satisfies PlaceCandidate[];
