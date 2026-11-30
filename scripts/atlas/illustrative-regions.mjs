// Hand-drawn local test outlines, in WGS 84 longitude/latitude order.
// The accompanying citations establish geographic context. The vertices are original.
const outlines = {
  "period-prophetic-meccan": {
    ring: [[39.38, 21.08], [39.82, 20.94], [40.28, 21.12], [40.37, 21.46], [40.03, 21.85], [39.54, 21.88], [39.35, 21.54]],
    anchor: [39.96, 21.31], color: "#794080", outline: "#5f2b65", dash: "dotted", opacity: 0.2,
    context: ["evidence-first-revelation-chronology", "evidence-first-revelation"],
    notes: ["رُسم هذا النطاق المحلي يدويًا حول مكة وحراء لاختبار الخريطة. يثبت المصدر مواضع مرتبطة بالفترة، ولا يحدد محيطًا سياسيًا أو حدود المدينة.",
      "A hand-drawn local footprint around Mecca and Hira exercises the map. The sources identify settings for this period. The vertices do not represent a polity or city limit."],
  },
  "period-prophetic-medinan": {
    ring: [[38.78, 23.6], [38.48, 24.17], [39.03, 24.91], [40.12, 25.18], [40.68, 24.5],
      [40.32, 23.41], [40.53, 22.17], [40.18, 21.19], [39.48, 21.18], [39.05, 22.27]],
    anchor: [39.82, 24.65], color: "#236b96", outline: "#184d73", dash: "dashed", opacity: 0.19,
    context: ["evidence-medina-yathrib-name", "evidence-badr-site"],
    notes: ["رُسم هذا النطاق يدويًا لعرض المدينة وقباء وبدر وامتداد نحو مكة. يعرض سياقًا مكانيًا عامًا وتداخلًا للاختبار، ولا يحدد السيطرة في سنة بعينها.",
      "A hand-drawn footprint connects the broad geographic setting of Medina, Quba and Badr and reaches toward Mecca. Its overlap is intentional for testing. The outline does not date local control."],
  },
  "period-rashidun-abu-bakr": {
    ring: [[37.12, 25.38], [38.24, 27.43], [42.32, 28.2], [46.1, 26.84], [48.2, 25.5],
      [50.59, 23.73], [53.21, 22.44], [53.92, 18.75], [50.3, 16.12], [46.11, 15.03],
      [43.38, 15.78], [42, 18.31], [40.47, 20.02], [38.41, 23.01]],
    anchor: [41.5, 23.4], color: "#287856", outline: "#174e37", dash: "dotted", opacity: 0.13,
    context: ["evidence-abu-bakr-arabian-context"],
    notes: ["رُسم نطاق واسع داخل الجزيرة العربية للإشارة إلى السياق الجغرافي لحروب الردة. يختلف التوسع والولاء حسب المكان والزمن، ولم تُنقل الحدود من خريطة تاريخية.",
      "A broad hand-drawn Arabian Peninsula footprint evokes the Ridda wars. Local control and allegiance varied over time. The vertices are original test geometry."],
  },
  "period-rashidun-umar": {
    ring: [[29.25, 29.72], [30.94, 31.62], [33.73, 31.12], [35.14, 33.1], [35.86, 35.71],
      [40.41, 36.67], [44.35, 35.84], [47.4, 35.86], [51.33, 34.69], [54.41, 31.88],
      [53.65, 27.9], [50.68, 27.3], [50.19, 24.09], [52.31, 20.06], [51.6, 17.52],
      [46.9, 15.52], [43.5, 16], [41.9, 19.82], [38.43, 23.06], [36.4, 27.44],
      [33.62, 27.59], [31.63, 24.5], [30.24, 26.07]],
    anchor: [36.95, 31.5], color: "#9b5b21", outline: "#743b13", dash: "dashed", opacity: 0.15,
    context: ["evidence-umar-conquests-context"],
    notes: ["يوسّع نموذج الاختبار نطاقه إلى مصر وبلاد الشام والعراق وغربي إيران استنادًا إلى سياق الفتوحات. يمثّل شكلًا عامًا للفترة الكاملة ولا يضبط تسلسل الفتوحات أو مدى السيطرة.",
      "The test footprint extends into Egypt, the Levant, Iraq and western Iran, using the broad geography of the conquests. It represents a reign-level display, without a chronology of control or surveyed edges."],
  },
  "period-rashidun-uthman": {
    ring: [[24.5, 29.25], [26.73, 31.2], [30.14, 31.63], [33.98, 31.08], [35.35, 33.95],
      [36.27, 36.27], [40.02, 37.29], [44.28, 37.63], [47.27, 38.33], [52.79, 36.99],
      [57.46, 36.77], [60, 34.62], [58.48, 29.16], [55.49, 26.71], [53.38, 26.26],
      [52.4, 23.64], [54.64, 19.91], [51.91, 17.23], [46.13, 14.92], [43.44, 15.57],
      [41.51, 19.82], [38.32, 23.03], [36.46, 27.35], [33.74, 27.65], [31.6, 23.93], [28.58, 25.85]],
    anchor: [50.1, 32.04], color: "#a04249", outline: "#7d2934", dash: "dotted", opacity: 0.14,
    context: ["evidence-uthman-khurasan-context"],
    notes: ["أُضيف امتداد شرقي أعرض في نموذج الاختبار للإشارة إلى سياق خراسان. النطاق مرسوم يدويًا ضمن تغطية الخريطة، ولا يحصي الأقاليم أو يثبت حدودها.",
      "The test geometry uses a wider eastern reach to evoke the Khurasan context. Its hand-drawn extent stays within this map’s coverage and gives no inventory of governed territory."],
  },
  "period-rashidun-ali": {
    ring: [[37.4, 25.11], [39.24, 28.51], [42.44, 32.86], [43.87, 34.85], [47.61, 34.27],
      [49.64, 31.86], [48.47, 28.96], [47.71, 26.06], [48.31, 23.17], [46.45, 19.72],
      [43.39, 18.59], [41.41, 20.16], [39.71, 21.59]],
    anchor: [44.85, 31.6], color: "#385b9c", outline: "#294179", dash: "dashed", opacity: 0.19,
    context: ["evidence-ali-kufa-capital", "evidence-ali-civil-war-context"],
    notes: ["يمتد نموذج الاختبار من الكوفة والعراق باتجاه غربي الجزيرة. يبرز اختلاف النطاق في فترة النزاع على الخلافة، ولا يتتبّع خطوط السيطرة في الحرب الأهلية.",
      "The test footprint emphasizes Kufa and Iraq with a reach into western Arabia. It illustrates a change of focus during a contested reign. It does not trace sides or shifting control in the civil war."],
  },
};

export function addIllustrativeRegions(regions, yathribName) {
  for (const region of regions) {
    const outline = outlines[region.id];
    if (!outline) continue;
    const [ar, en] = outline.notes;
    region.geometry = { type: "Polygon", coordinates: [[...outline.ring, outline.ring[0]]] };
    region.labelAnchor = { type: "Point", coordinates: outline.anchor };
    region.softBorder = true;
    region.regionGroupId = region.id.startsWith("period-prophetic") ? "period-prophetic-meccan" : "period-rashidun-abu-bakr";
    region.illustrativeBoundary = { contextCitationIds: outline.context, explanation: { ar, en } };
    region.appearance = { fill: outline.color, fillOpacity: outline.opacity, border: outline.outline, borderOpacity: 0.92,
      dash: outline.dash, labelColor: outline.outline, labelOpacity: 0.95, labelSize: 17, collision: "avoid" };
  }
  regions.find(region => region.id === "period-prophetic-medinan").alternateNames.push(yathribName);
}
