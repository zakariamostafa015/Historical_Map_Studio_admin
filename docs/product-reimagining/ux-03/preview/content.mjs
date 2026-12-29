// Read-only visual proposal content. The IDs below are local to the prototype.
export const periods = [
  { id: "meccan", name: "العهد المكي", short: "مكة", anchor: "hira" },
  { id: "medinan", name: "العهد المدني", short: "المدينة", anchor: "hijra" },
  { id: "abu-bakr", name: "خلافة أبي بكر", short: "أبو بكر", anchor: "saqifa" },
  { id: "umar", name: "خلافة عمر", short: "عمر", anchor: "sargh" },
  { id: "uthman", name: "خلافة عثمان", short: "عثمان", anchor: "mushaf" },
  { id: "ali", name: "خلافة علي", short: "علي", anchor: "kufa" },
];

const bukhari = (number, book, summary, url = "https://sunnah.com/bukhari:" + number) => ({
  name: "صحيح البخاري", locator: book + " · " + number, summary, url,
});
const hiraSource = bukhari("3", "كتاب بدء الوحي", "تروي عائشة بدء الوحي في حراء وعودة النبي ﷺ إلى خديجة.");
const hiraDate = {
  name: "John Tolan · Faces of Muhammad",
  locator: "Princeton University Press, 2019 · المقدمة، ص ٦",
  summary: "يضع تولان بداية الوحي في حراء نحو سنة ٦١٠م.",
  url: "https://assets.press.princeton.edu/chapters/i13520.pdf#page=6",
};
const hijraSource = bukhari("3905", "كتاب مناقب الأنصار", "تذكر الرواية أبا بكر وغار ثور والوصول إلى المدينة.");
const hijraDate = {
  name: "Chase F. Robinson · The rise of Islam, 600–705",
  locator: "Cambridge University Press, 2010 · الفصل الخامس، الفقرة الأولى",
  summary: "يؤرخ لهجرة النبي ﷺ من مكة إلى يثرب بعام ٦٢٢م.",
  url: "https://www.cambridge.org/core/books/abs/new-cambridge-history-of-islam/rise-of-islam-600705/597D4B95CB90B058D31415DF6CC272FB",
};
const saqifa = bukhari("3667–3668", "كتاب فضائل أصحاب النبي", "تذكر الرواية الاجتماع في سقيفة بني ساعدة وبيعة عمر لأبي بكر.", "https://sunnah.com/bukhari/62/19");
const sargh = bukhari("5729", "كتاب الطب", "يروي ابن عباس مشاورة عمر في سرغ بعد وصول خبر الوباء في الشام.");
const mushaf = bukhari("4987", "كتاب فضائل القرآن", "يروي أنس طلب عثمان الصحف من حفصة وتكليف زيد ومن معه بنسخها.");
const kufa = {
  name: "Meir Litvak · Kufa",
  locator: "Encyclopaedia Iranica, 2017 · الفقرة بعد ذكر صفّين",
  summary: "يذكر المقال مقتل علي بن أبي طالب في الكوفة سنة ٤٠هـ / ٦٦١م.",
  url: "https://www.iranicaonline.org/articles/kufa/",
};

export const types = { event: "حدث", person: "شخصية", place: "مكان", journey: "رحلة" };
export const iconsForType = { event: "calendar", person: "user", place: "pin", journey: "route" };
export const records = [
  { id: "hira", type: "event", icon: "mountain", period: "meccan", title: "بدء الوحي في حراء",
    summary: "تروي عائشة أن الوحي بدأ في غار حراء، وأن النبي ﷺ عاد بعد ذلك إلى خديجة.",
    date: "نحو ٦١٠م", place: "غار حراء قرب مكة", marker: "mecca",
    geography: "تُظهر الخريطة مرجع مدينة مكة. موضع الغار غير ممثّل بنقطة في هذه المعاينة.",
    aliases: ["غار حراء", "بداية الوحي", "مكة"], sources: [hiraSource, hiraDate], related: ["khadija", "hira-place", "hijra"] },
  { id: "hijra", type: "journey", icon: "route", period: "medinan", title: "الهجرة إلى المدينة",
    summary: "انتقل النبي ﷺ من مكة إلى المدينة. وتذكر رواية عائشة أبا بكر وغار ثور ضمن خبر الرحلة.",
    date: "٦٢٢م", place: "مكة والمدينة", marker: "medina",
    geography: "تُعرض المواقع المذكورة بخطوات منفصلة. تفاصيل المسار بين المحطات غير متاحة.",
    aliases: ["الهجرة النبوية", "يثرب", "أبو بكر"], sources: [hijraSource, hijraDate], related: ["thawr", "medina", "abu-bakr-person"] },
  { id: "saqifa", type: "event", icon: "users", period: "abu-bakr", title: "اجتماع سقيفة بني ساعدة",
    summary: "تذكر الرواية اجتماع الأنصار في السقيفة، وما دار من نقاش قبل أن يبايع عمرُ أبا بكر.",
    date: "بداية خلافة أبي بكر", place: "سقيفة بني ساعدة", aliases: ["السقيفة", "بيعة أبي بكر", "عمر"],
    sources: [saqifa], related: ["abu-bakr-person", "umar-person"] },
  { id: "sargh", type: "event", icon: "compass", period: "umar", title: "مشاورة عمر في سرغ",
    summary: "بلغ عمرَ في سرغ خبرُ الوباء في الشام فشاور من معه. ونقل عبد الرحمن بن عوف الخبر المتعلّق به.",
    date: "عهد عمر بن الخطاب", place: "سرغ · دون نقطة على الخريطة", aliases: ["الطاعون", "الشام", "عمر بن الخطاب"],
    sources: [sargh], related: ["umar-person"] },
  { id: "mushaf", type: "event", icon: "book", period: "uthman", title: "نسخ المصاحف في عهد عثمان",
    summary: "طلب عثمان الصحف من حفصة، وكلّف زيد بن ثابت ومن معه بنسخها بحسب الرواية.",
    date: "عهد عثمان بن عفان", place: "لم يُحدّد موضع للعرض", aliases: ["المصحف", "جمع القرآن", "حفصة", "زيد بن ثابت", "عثمان"],
    sources: [mushaf], related: ["uthman-person"] },
  { id: "kufa", type: "event", icon: "flag", period: "ali", title: "وفاة علي بن أبي طالب",
    summary: "قُتل علي بن أبي طالب في الكوفة سنة ٤٠هـ / ٦٦١م بحسب المرجع المعروض.",
    date: "٤٠هـ / ٦٦١م", place: "الكوفة", aliases: ["مقتل علي", "علي بن أبي طالب", "العراق"],
    sources: [kufa], related: ["ali-person"] },
  { id: "khadija", type: "person", period: "meccan", title: "خديجة بنت خويلد",
    summary: "تذكر عائشة عودة النبي ﷺ إلى زوجته خديجة بعد لقاء الوحي في حراء.",
    date: "العهد المكي", aliases: ["خديجة", "أم المؤمنين"], sources: [hiraSource], related: ["hira"], family: true },
  { id: "hira-place", type: "place", icon: "mountain", period: "meccan", title: "غار حراء",
    summary: "غار في جبال قرب مكة ارتبط بخبر بدء الوحي.", date: "العهد المكي", marker: "mecca",
    geography: "التركيز على مرجع مكة، دون تحديد موضع الغار.", aliases: ["حراء", "مكة"], sources: [hiraSource, hiraDate], related: ["hira", "khadija"] },
  { id: "thawr", type: "place", icon: "mountain", period: "medinan", title: "غار ثور",
    summary: "تصف رواية الهجرة لجوء النبي ﷺ وأبي بكر إلى غار في جبل ثور.", date: "خبر الهجرة", marker: "thawr",
    geography: "نقطة حديثة مرجعية من الأطلس. لا تحدد مواقع الأشخاص في الماضي.", aliases: ["جبل ثور", "أبو بكر"], sources: [hijraSource], related: ["hijra", "abu-bakr-person"] },
  { id: "medina", type: "place", period: "medinan", title: "المدينة المنورة",
    summary: "يثرب، وجهة الهجرة من مكة في مطلع العهد المدني.", date: "العهد المدني", marker: "medina",
    geography: "النقطة مرجع المدينة الحديثة، ولا تحدد موقع الوصول بدقة.", aliases: ["يثرب", "المدينة"], sources: [hijraDate], related: ["hijra"] },
  { id: "abu-bakr-person", type: "person", period: "abu-bakr", title: "أبو بكر الصديق",
    summary: "يرد اسمه في رواية الهجرة مع النبي ﷺ، وفي رواية اجتماع السقيفة.", date: "الهجرة وخلافة أبي بكر",
    aliases: ["أبي بكر", "ابو بكر", "الصديق"], sources: [hijraSource, saqifa], related: ["hijra", "saqifa"] },
  { id: "umar-person", type: "person", period: "umar", title: "عمر بن الخطاب",
    summary: "تربط السجلات المعروضة عمر بن الخطاب باجتماع السقيفة والمشاورة في سرغ.", date: "خلافة عمر",
    aliases: ["عمر", "عمر ابن الخطاب"], sources: [saqifa, sargh], related: ["saqifa", "sargh"] },
  { id: "uthman-person", type: "person", period: "uthman", title: "عثمان بن عفان",
    summary: "تذكر رواية نسخ المصاحف أمر عثمان بالنسخ وإعادة الصحف إلى حفصة.", date: "خلافة عثمان",
    aliases: ["عثمان", "عثمان ابن عفان"], sources: [mushaf], related: ["mushaf"] },
  { id: "ali-person", type: "person", period: "ali", title: "علي بن أبي طالب",
    summary: "اتخذ علي الكوفة مقرّاً لخلافته بحسب المرجع، وفيها انتهت حياته.", date: "خلافة علي",
    aliases: ["علي", "علي ابن ابي طالب"], sources: [kufa], related: ["kufa"] },
];

export const byId = Object.fromEntries(records.map(record => [record.id, record]));
export const path = ["hira", "khadija", "thawr", "hijra"];
export const stops = ["thawr", "medina"];
export const mapReference = {
  mecca: { id: "location-9fb27e92-5c3d-488d-abcb-07659de04ecc", coords: [39.8262, 21.4225], label: "مكة", target: "hira-place" },
  thawr: { id: "location-thawr-cave", coords: [39.850039, 21.376819], label: "ثور", target: "thawr" },
  medina: { id: "location-8e326210-17cd-4e88-9053-dae50aad6497", coords: [39.6108, 24.4683], label: "المدينة", target: "medina" },
};
