# Year-by-year seera dataset. Each YEARS entry = one phase/commit.
R, H, K = "source-raheeq", "source-ibn-hisham", "source-ibn-kathir"
EM, CO, BL, PU, PK, GR, OR, NV = "#0e7a5f", "#e85d4a", "#147d9e", "#7a4fa3", "#c2457a", "#2e7d32", "#b3541e", "#38618c"
MECCA = ("place-mecca", "مكة المكرمة", "city", [39.8262, 21.4225], "مدينة قريش وموضع الكعبة، مسرح أحداث الفترة المكية.")
KAABA = ("place-kaaba", "الكعبة المشرفة", "landmark", [39.8262, 21.4225], "بيت الله الحرام بمكة.")
YATHRIB = ("place-yathrib", "يثرب (المدينة المنورة)", "city", [39.611, 24.467], "مدينة الأوس والخزرج، صارت دار الهجرة.")
PROPHET = ("prophet-muhammad", "النبي محمد ﷺ", "محمد بن عبد الله بن عبد المطلب الهاشمي القرشي، رسول الله ﷺ وخاتم النبيين.", EM)

YEARS = [
{"label": "570", "characters": [
  PROPHET,
  ("abdullah-ibn-abd-al-muttalib", "عبد الله بن عبد المطلب", "والد النبي ﷺ، مات بيثرب وهو حمل في بطن أمه على المشهور.", BL),
  ("amina-bint-wahb", "آمنة بنت وهب", "والدة النبي ﷺ، من بني زهرة من قريش.", PK),
  ("abd-al-muttalib", "عبد المطلب بن هاشم", "جد النبي ﷺ وكافله، سيد قريش وصاحب السقاية.", NV),
  ("abraha", "أبرهة الحبشي", "والي اليمن من قبل الحبشة، صاحب حادثة الفيل.", OR),
  ("thuwayba", "ثويبة", "مولاة أبي لهب، أول من أرضع النبي ﷺ أيامًا.", PU),
  ("halima-al-sadiyya", "حليمة السعدية", "مرضعة النبي ﷺ في بادية بني سعد.", GR),
  ("al-harith-ibn-abd-al-uzza", "الحارث بن عبد العزى", "زوج حليمة السعدية، أبو النبي ﷺ من الرضاعة.", NV),
 ], "places": [
  MECCA, KAABA, YATHRIB,
  ("place-muhassir", "وادي مُحَسِّر", "landmark", [39.899, 21.397], "وادٍ قرب مزدلفة يرتبط بهلاك أصحاب الفيل."),
  ("place-bani-sad", "بادية بني سعد", "region", [40.45, 21.10], "بادية بني سعد قرب الطائف، نشأ فيها النبي ﷺ رضيعًا. الموضع تقريبي."),
 ], "relations": [
  ("abdullah-ibn-abd-al-muttalib", "prophet-muhammad", "parentage", "father"),
  ("amina-bint-wahb", "prophet-muhammad", "parentage", "mother"),
  ("abd-al-muttalib", "abdullah-ibn-abd-al-muttalib", "parentage", "father"),
  ("abdullah-ibn-abd-al-muttalib", "amina-bint-wahb", "spouse"),
  ("al-harith-ibn-abd-al-uzza", "halima-al-sadiyya", "spouse"),
 ], "events": [
  {"id": "event-elephant", "title": "حادثة الفيل", "year": 570, "category": "religious",
   "summary": "سار أبرهة من اليمن بجيش فيه فيل قاصدًا هدم الكعبة، فلم تستطع قريش مواجهته، فأهلك الله جيشه كما في سورة الفيل، وصار العام معروفًا بعام الفيل.",
   "detail": "بنى أبرهة كنيسة بصنعاء ليصرف إليها حج العرب، فلما لم يقبلوا سار إلى مكة. خرج عبد المطلب إليه يطلب إبله وقال: أنا رب الإبل وللبيت رب يحميه. فلما تقدم الجيش حبس الله الفيل وأرسل عليهم طيرًا أبابيل ترميهم بحجارة من سجيل فجعلهم كعصف مأكول.",
   "participants": ["abraha", "abd-al-muttalib"],
   "places": [("place-mecca", "destination"), ("place-muhassir", "site")],
   "verses": [("سورة الفيل: 1-5", "أَلَمْ تَرَ كَيْفَ فَعَلَ رَبُّكَ بِأَصْحَابِ الْفِيلِ ۝ أَلَمْ يَجْعَلْ كَيْدَهُمْ فِي تَضْلِيلٍ ۝ وَأَرْسَلَ عَلَيْهِمْ طَيْرًا أَبَابِيلَ ۝ تَرْمِيهِمْ بِحِجَارَةٍ مِنْ سِجِّيلٍ ۝ فَجَعَلَهُمْ كَعَصْفٍ مَأْكُولٍ")],
   "sources": [(R, "حادثة الفيل"), (H, "قصة أصحاب الفيل"), (K, "قصة أصحاب الفيل")],
   "source_texts": [(R, "حادثة الفيل", "يروي الرحيق المختوم مسير أبرهة لهدم الكعبة وحبس الفيل وهلاك الجيش بالطير الأبابيل، ويجعلها إرهاصًا لمولد النبي ﷺ في عامها."),
                    (H, "قصة أصحاب الفيل", "يورد ابن هشام خبر أبرهة وكنيسة القليس ومسيره إلى مكة وحوار عبد المطلب معه وهلاك الجيش.")]},
  {"id": "event-abdullah-death", "title": "وفاة عبد الله بن عبد المطلب", "year": 570, "category": "death",
   "summary": "خرج عبد الله في تجارة إلى الشام، وفي عودته مرض ومات بيثرب عند أخوال أبيه من بني عدي بن النجار، فوُلد النبي ﷺ يتيم الأب على القول الأشهر.",
   "participants": ["abdullah-ibn-abd-al-muttalib", "amina-bint-wahb"],
   "places": [("place-yathrib", "site")],
   "verses": [("سورة الضحى: 6", "أَلَمْ يَجِدْكَ يَتِيمًا فَآوَى")],
   "sources": [(R, "نسب النبي ﷺ وأسرته"), (H, "تزويج عبد الله آمنة ووفاته"), (K, "وفاة عبد الله ومولد النبي ﷺ")]},
  {"id": "event-birth", "title": "مولد النبي محمد ﷺ", "year": 570, "category": "birth",
   "summary": "وُلد محمد بن عبد الله ﷺ يتيم الأب في عام الفيل بمكة، وسمّاه جده عبد المطلب محمدًا. أمه آمنة من بني زهرة وأبوه عبد الله من بني هاشم.",
   "detail": "وُلد ﷺ يوم الاثنين في ربيع الأول على المشهور، واختلف في اليوم فقيل التاسع وقيل الثاني عشر. حمله جده عبد المطلب ودخل به الكعبة وسمّاه محمدًا.",
   "participants": ["prophet-muhammad", "amina-bint-wahb", "abd-al-muttalib"],
   "places": [("place-mecca", "site")],
   "hadith": [("صحيح مسلم، صوم الاثنين", "ذاك يوم وُلدت فيه، ويوم بُعثت أو أُنزل عليّ فيه")],
   "sources": [(R, "المولد"), (H, "مولد رسول الله ﷺ"), (K, "باب ذكر مولد رسول الله ﷺ")],
   "source_texts": [(R, "المولد وأربعون عامًا قبل النبوة", "يذكر الرحيق مولده ﷺ في عام الفيل يتيم الأب وتسمية جده له محمدًا."),
                    (H, "مولد رسول الله ﷺ", "يورد ابن هشام خبر مولده ﷺ وحمل عبد المطلب له إلى الكعبة وتسميته محمدًا.")]},
  {"id": "event-nursing", "title": "الرضاعة عند ثويبة ثم حليمة السعدية", "year": 570, "category": "personal",
   "summary": "أرضعته ثويبة أيامًا، ثم أخذته حليمة السعدية إلى بادية بني سعد على عادة أشراف مكة، فبقي عندها نحو سنتين ثم طلبت إبقاءه لما رأت من بركته.",
   "participants": ["prophet-muhammad", "thuwayba", "halima-al-sadiyya", "al-harith-ibn-abd-al-uzza", "amina-bint-wahb"],
   "places": [("place-bani-sad", "destination"), ("place-mecca", "origin")],
   "sources": [(R, "في بني سعد"), (H, "رضاعة رسول الله ﷺ وحديث حليمة"), (K, "رضاعه ونشأته في بني سعد")]},
 ]},
]

YEARS += [
{"label": "574", "events": [
  {"id": "event-chest-opening", "title": "شق الصدر في بني سعد", "year": 574, "category": "religious",
   "summary": "تروي السيرة أن ملكين شقّا صدره ﷺ وهو يلعب مع الغلمان واستخرجا علقة وغسلا قلبه، فخافت حليمة عليه فردّته إلى أمه بمكة. عمره حينها نحو أربع سنوات على المشهور.",
   "participants": ["prophet-muhammad", "halima-al-sadiyya"],
   "places": [("place-bani-sad", "site"), ("place-mecca", "destination")],
   "verses": [("سورة الشرح: 1", "أَلَمْ نَشْرَحْ لَكَ صَدْرَكَ")],
   "sources": [(R, "شق الصدر"), (H, "حديث حليمة وشق الصدر"), (K, "شق صدره في صغره")]},
]},
{"label": "576", "characters": [
  ("umm-ayman", "أم أيمن بركة الحبشية", "حاضنة النبي ﷺ، عادت به من الأبواء بعد وفاة أمه.", PU),
 ], "places": [
  ("place-abwa", "الأبواء", "settlement", [39.09, 23.11], "منزل على طريق مكة والمدينة، ماتت فيه آمنة أم النبي ﷺ."),
 ], "events": [
  {"id": "event-amina-death", "title": "رحلة يثرب ووفاة آمنة بالأبواء", "year": 576, "category": "death",
   "summary": "خرجت آمنة بابنها ﷺ إلى يثرب لزيارة أخوال جده من بني عدي بن النجار، وفي عودتها ماتت بالأبواء، فعاد به إلى مكة مع أم أيمن وكفله جده عبد المطلب. عمره نحو ست سنوات.",
   "participants": ["prophet-muhammad", "amina-bint-wahb", "umm-ayman", "abd-al-muttalib"],
   "places": [("place-yathrib", "origin"), ("place-abwa", "site"), ("place-mecca", "destination")],
   "verses": [("سورة الضحى: 6", "أَلَمْ يَجِدْكَ يَتِيمًا فَآوَى")],
   "sources": [(R, "إلى أمه الحنون، إلى جده العطوف"), (H, "وفاة آمنة وكفالة عبد المطلب"), (K, "وفاة آمنة وكفالة جده")]},
]},
{"label": "578", "characters": [
  ("abu-talib", "أبو طالب بن عبد المطلب", "عم النبي ﷺ الشقيق لأبيه وكافله وحاميه بعد جده.", NV),
 ], "relations": [("abd-al-muttalib", "abu-talib", "parentage", "father")], "events": [
  {"id": "event-abd-al-muttalib-death", "title": "وفاة عبد المطلب وكفالة أبي طالب", "year": 578, "category": "death",
   "summary": "مات عبد المطلب بعد أن أوصى أبا طالب بكفالة حفيده ﷺ، فضمّه أبو طالب إلى أولاده وقدّمه عليهم وظل يحميه ويدافع عنه عقودًا. عمره نحو ثماني سنوات.",
   "participants": ["prophet-muhammad", "abd-al-muttalib", "abu-talib"],
   "places": [("place-mecca", "site")],
   "sources": [(R, "إلى عمه الشفيق"), (H, "وفاة عبد المطلب وكفالة أبي طالب"), (K, "وفاة عبد المطلب وكفالة أبي طالب")]},
]},
{"label": "582", "characters": [
  ("bahira", "بحيرا الراهب", "راهب بصرى في قصة رحلة الشام الأولى.", GR),
 ], "places": [
  ("place-busra", "بُصرى الشام", "city", [36.481, 32.511], "مدينة في حوران بالشام، لقي فيها بحيرا الراهب النبي ﷺ صغيرًا."),
 ], "events": [
  {"id": "event-bahira", "title": "رحلة الشام الأولى ولقاء بحيرا الراهب", "year": 582, "category": "migration",
   "summary": "خرج أبو طالب في تجارة إلى الشام واصطحب ابن أخيه ﷺ حتى بلغوا بصرى، فعرفه الراهب بحيرا بعلامات النبوة ونصح عمه أن يرده إلى مكة خوفًا عليه ففعل. عمره نحو اثنتي عشرة سنة.",
   "participants": ["prophet-muhammad", "abu-talib", "bahira"],
   "places": [("place-mecca", "origin"), ("place-busra", "destination")],
   "sources": [(R, "بحيرا الراهب"), (H, "خروج أبي طالب إلى الشام وقصة بحيرا"), (K, "سفره مع عمه إلى الشام وقصة بحيرا")]},
]},
{"label": "590", "characters": [
  ("abdullah-ibn-judan", "عبد الله بن جدعان التيمي", "سيد من قريش عُقد حلف الفضول في داره.", NV),
 ], "places": [
  ("place-ukaz", "سوق عكاظ", "landmark", [40.22, 21.47], "سوق موسمي شمال الطائف، من مواضع حرب الفجار. الموضع تقريبي."),
  ("place-taif", "الطائف", "city", [40.415, 21.270], "مدينة ثقيف الجبلية شرق مكة."),
 ], "events": [
  {"id": "event-fijar", "title": "حرب الفجار", "year": 590, "category": "battle",
   "summary": "نشبت الحرب بين قريش وكنانة وقيس عيلان بعد قتل في شهر حرام فسميت الفجار. حضرها النبي ﷺ مع أعمامه وكان ينبل عليهم، ولم يثبت أنه قاتل بنفسه. تاريخها وعمره فيها مختلف فيه.",
   "participants": ["prophet-muhammad", "abu-talib"],
   "places": [("place-ukaz", "site")],
   "sources": [(R, "حرب الفجار"), (H, "حرب الفجار"), (K, "حرب الفجار وحضوره إياها")]},
  {"id": "event-fudul", "title": "حلف الفضول", "year": 590, "category": "treaty",
   "summary": "تعاقدت بطون من قريش في دار عبد الله بن جدعان على ألا يجدوا بمكة مظلومًا إلا قاموا معه حتى يردوا حقه. شهده النبي ﷺ قبل البعثة وأثنى عليه بعدها.",
   "participants": ["prophet-muhammad", "abdullah-ibn-judan"],
   "places": [("place-mecca", "site")],
   "hadith": [("مسند أحمد", "لقد شهدت في دار عبد الله بن جدعان حلفًا ما أحب أن لي به حمر النعم، ولو أُدعى به في الإسلام لأجبت")],
   "sources": [(R, "حلف الفضول"), (H, "حلف الفضول"), (K, "حلف الفضول")]},
]},
{"label": "595", "characters": [
  ("khadija-bint-khuwaylid", "خديجة بنت خويلد", "أم المؤمنين، أول زوجات النبي ﷺ وأول من آمن به، من بني أسد بن عبد العزى.", PK),
  ("maysara", "ميسرة", "غلام خديجة الذي صحب النبي ﷺ في تجارتها إلى الشام.", NV),
  ("waraqa-ibn-nawfal", "ورقة بن نوفل", "ابن عم خديجة، كان على دين النصرانية وقرأ الكتب.", GR),
 ], "relations": [("prophet-muhammad", "khadija-bint-khuwaylid", "spouse")], "events": [
  {"id": "event-shepherd-trade", "title": "رعي الغنم والتجارة ولقب الأمين", "year": 595, "category": "personal",
   "summary": "رعى ﷺ الغنم لأهل مكة في شبابه ثم عمل بالتجارة، وعُرف بالصدق والأمانة حتى لقّبه قومه الأمين، ولم يشهد مجالس لهو الجاهلية ولا عبد الأصنام.",
   "participants": ["prophet-muhammad"],
   "places": [("place-mecca", "site")],
   "hadith": [("صحيح البخاري", "ما بعث الله نبيًا إلا رعى الغنم")],
   "sources": [(R, "السيرة الإجمالية قبل النبوة"), (H, "نشأته وشبابه وتجارته"), (K, "نشأته وعصمته واشتغاله بالتجارة")]},
  {"id": "event-khadija-trade", "title": "الخروج في تجارة خديجة إلى الشام", "year": 595, "category": "migration",
   "summary": "عرضت خديجة على النبي ﷺ أن يخرج بمالها إلى الشام لما بلغها من صدقه وأمانته، فخرج مع غلامها ميسرة وعاد بربح كبير وأخبرها ميسرة بما رأى من أخلاقه وبركته.",
   "participants": ["prophet-muhammad", "khadija-bint-khuwaylid", "maysara"],
   "places": [("place-mecca", "origin"), ("place-busra", "destination")],
   "sources": [(R, "زواجه بخديجة"), (H, "تزويج رسول الله خديجة"), (K, "خروجه بمال خديجة وتزويجه إياها")]},
  {"id": "event-khadija-marriage", "title": "الزواج من خديجة بنت خويلد", "year": 595, "category": "marriage",
   "summary": "تزوج النبي ﷺ خديجة وهو ابن خمس وعشرين على المشهور، ولم يتزوج عليها حتى ماتت، وكل أولاده منها إلا إبراهيم.",
   "participants": ["prophet-muhammad", "khadija-bint-khuwaylid", "waraqa-ibn-nawfal", "abu-talib"],
   "places": [("place-mecca", "site")],
   "sources": [(R, "زواجه بخديجة"), (H, "تزويج رسول الله خديجة"), (K, "تزويجه خديجة")]},
]},
]

YEARS += [
{"label": "600", "characters": [
  ("al-qasim-ibn-muhammad", "القاسم بن محمد", "ابن النبي ﷺ الأكبر من خديجة، به كان يكنى أبا القاسم، مات صغيرًا.", GR),
  ("zaynab-bint-muhammad", "زينب بنت محمد ﷺ", "كبرى بنات النبي ﷺ من خديجة.", PK),
  ("ruqayya-bint-muhammad", "رقية بنت محمد ﷺ", "ابنة النبي ﷺ من خديجة، زوج عثمان بن عفان.", PK),
  ("umm-kulthum-bint-muhammad", "أم كلثوم بنت محمد ﷺ", "ابنة النبي ﷺ من خديجة، زوج عثمان بعد رقية.", PK),
  ("fatima-bint-muhammad", "فاطمة بنت محمد ﷺ", "ابنة النبي ﷺ من خديجة، زوج علي بن أبي طالب وأم الحسن والحسين.", PK),
  ("zayd-ibn-haritha", "زيد بن حارثة", "مولى النبي ﷺ وحبّه، من أوائل المسلمين وقادة السرايا.", BL),
  ("ali-ibn-abi-talib", "علي بن أبي طالب", "ابن عم النبي ﷺ وصهره، كفله في بيته صغيرًا ومن أوائل المسلمين.", NV),
  ("jafar-ibn-abi-talib", "جعفر بن أبي طالب", "ابن عم النبي ﷺ، أمير مهاجرة الحبشة وشهيد مؤتة.", GR),
  ("al-abbas-ibn-abd-al-muttalib", "العباس بن عبد المطلب", "عم النبي ﷺ، كفل جعفرًا في صغره.", NV),
 ], "relations": [
  ("prophet-muhammad", "al-qasim-ibn-muhammad", "parentage", "father"),
  ("khadija-bint-khuwaylid", "al-qasim-ibn-muhammad", "parentage", "mother"),
  ("prophet-muhammad", "zaynab-bint-muhammad", "parentage", "father"),
  ("khadija-bint-khuwaylid", "zaynab-bint-muhammad", "parentage", "mother"),
  ("prophet-muhammad", "ruqayya-bint-muhammad", "parentage", "father"),
  ("khadija-bint-khuwaylid", "ruqayya-bint-muhammad", "parentage", "mother"),
  ("prophet-muhammad", "umm-kulthum-bint-muhammad", "parentage", "father"),
  ("khadija-bint-khuwaylid", "umm-kulthum-bint-muhammad", "parentage", "mother"),
  ("prophet-muhammad", "fatima-bint-muhammad", "parentage", "father"),
  ("khadija-bint-khuwaylid", "fatima-bint-muhammad", "parentage", "mother"),
  ("abu-talib", "ali-ibn-abi-talib", "parentage", "father"),
  ("abu-talib", "jafar-ibn-abi-talib", "parentage", "father"),
  ("abd-al-muttalib", "al-abbas-ibn-abd-al-muttalib", "parentage", "father"),
 ], "events": [
  {"id": "event-children-khadija", "title": "أولاد النبي ﷺ من خديجة", "year": 600, "category": "birth",
   "summary": "وُلد له ﷺ من خديجة القاسم وبه كان يكنى، ثم زينب ورقية وأم كلثوم وفاطمة، ومات القاسم صغيرًا. سنوات مولدهم وترتيب بعضهم مختلف فيها فلا تثبت سنة دقيقة لكل واحد.",
   "participants": ["prophet-muhammad", "khadija-bint-khuwaylid", "al-qasim-ibn-muhammad", "zaynab-bint-muhammad", "ruqayya-bint-muhammad", "umm-kulthum-bint-muhammad", "fatima-bint-muhammad"],
   "places": [("place-mecca", "site")],
   "sources": [(R, "زواجه بخديجة"), (H, "أولاد رسول الله من خديجة"), (K, "أولاده من خديجة")]},
  {"id": "event-zayd-adoption", "title": "قدوم زيد بن حارثة وتبنّيه قبل البعثة", "year": 600, "category": "personal",
   "summary": "وهبت خديجة زيدًا للنبي ﷺ فأعتقه وتبنّاه على عادة العرب قبل الإسلام، وحين جاء أبوه يطلبه خيّره النبي ﷺ فاختار البقاء معه.",
   "participants": ["prophet-muhammad", "khadija-bint-khuwaylid", "zayd-ibn-haritha"],
   "places": [("place-mecca", "site")],
   "sources": [(R, "السيرة الإجمالية قبل النبوة"), (H, "قصة زيد بن حارثة"), (K, "زيد بن حارثة وتبني النبي له")]},
  {"id": "event-ali-custody", "title": "كفالة علي بن أبي طالب في بيت النبي ﷺ", "year": 605, "category": "personal",
   "summary": "أصابت قريشًا أزمة وكان أبو طالب كثير العيال، فأخذ النبي ﷺ عليًا فضمّه إلى بيته تخفيفًا عن عمه، وأخذ العباس جعفرًا.",
   "participants": ["prophet-muhammad", "ali-ibn-abi-talib", "abu-talib", "al-abbas-ibn-abd-al-muttalib", "jafar-ibn-abi-talib"],
   "places": [("place-mecca", "site")],
   "sources": [(H, "إسلام علي وضمّه إلى بيت النبي"), (K, "كفالة النبي عليًا")]},
]},
{"label": "605", "characters": [
  ("al-walid-ibn-al-mughira", "الوليد بن المغيرة", "من زعماء قريش في الجاهلية وصدر البعثة.", OR),
 ], "events": [
  {"id": "event-kaaba-rebuild", "title": "إعادة بناء الكعبة والتحكيم في الحجر الأسود", "year": 605, "category": "religious",
   "summary": "أعادت قريش بناء الكعبة بعد تصدعها، وتنازعت البطون شرف وضع الحجر الأسود حتى كادوا يقتتلون، ثم رضوا بأول داخل فكان محمدًا ﷺ، فوضع الحجر في ثوب وأمر كل قبيلة أن تأخذ بطرف ثم وضعه بيده.",
   "detail": "رفعوا جدران الكعبة وسقّفوها وأخرجوا الحِجر منها لقلة النفقة الحلال، وهو ما يفسر بناءها الحالي. وكان عمره ﷺ نحو خمس وثلاثين سنة، ورضيته قريش حكمًا لما عرفوا من أمانته ولقبه الأمين.",
   "participants": ["prophet-muhammad", "al-walid-ibn-al-mughira"],
   "places": [("place-kaaba", "site"), ("place-mecca", "site")],
   "sources": [(R, "بناء الكعبة وقضية التحكيم"), (H, "بنيان الكعبة ووضع الحجر الأسود"), (K, "بناء قريش الكعبة وتحكيم النبي")],
   "source_texts": [(R, "بناء الكعبة وقضية التحكيم", "يروي الرحيق تنازع بطون قريش على وضع الحجر ورضاهم بتحكيم النبي ﷺ وحلّه بثوب أخذت كل قبيلة بطرف منه.")]},
]},
{"label": "610-pre", "places": [
  ("place-hira", "غار حراء", "cave", [39.859, 21.457], "غار في جبل النور قرب مكة، كان النبي ﷺ يتحنث فيه وبدأ فيه الوحي."),
 ], "events": [
  {"id": "event-hira-retreat", "title": "حب الخلوة والتحنث في غار حراء", "year": 610, "category": "religious",
   "summary": "حُبّب إليه ﷺ الخلاء قبل البعثة، فكان يخلو بغار حراء الليالي ذوات العدد يتحنث ويتفكر، ثم يرجع إلى خديجة فيتزود لمثلها، وكانت الرؤيا الصالحة تأتيه مثل فلق الصبح.",
   "participants": ["prophet-muhammad", "khadija-bint-khuwaylid"],
   "places": [("place-mecca", "origin"), ("place-hira", "destination")],
   "hadith": [("صحيح البخاري، بدء الوحي", "حُبّب إليه الخلاء، وكان يخلو بغار حراء فيتحنث فيه الليالي ذوات العدد")],
   "sources": [(R, "في غار حراء"), (H, "ابتداء تنزيل القرآن"), (K, "بدء الوحي وتحنثه")]},
]},
]
