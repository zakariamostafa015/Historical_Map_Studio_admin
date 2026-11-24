import { useEffect, useRef, useState } from "react";
import { formatCoordinates } from "../map/map-config";
import { placeSearch } from "../services/places/client";
import { placeCategories, type PlaceCandidate } from "../services/places/search";

export function LocationReferenceSearch({ candidate, onPreview, onConfirm }: {
  candidate?: PlaceCandidate;
  onPreview: (candidate: PlaceCandidate) => void;
  onConfirm: (candidate: PlaceCandidate) => void;
}) {
  const [query, setQuery] = useState("");
  const [language, setLanguage] = useState<"ar" | "en" | "">("");
  const [category, setCategory] = useState("");
  const [results, setResults] = useState<PlaceCandidate[]>([]);
  const [status, setStatus] = useState<"idle" | "searching" | "ready" | "failed">("idle");
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  function resetSearch() {
    request.current?.abort();
    setResults([]);
    setStatus("idle");
  }

  async function search() {
    if (!query.trim()) return;
    request.current?.abort();
    const next = new AbortController();
    request.current = next;
    setStatus("searching");
    setResults([]);
    try {
      const matches = await placeSearch.search({ name: query, language: language || undefined, category: category || undefined }, next.signal);
      if (next.signal.aborted) return;
      setResults(matches);
      setStatus("ready");
    } catch {
      if (!next.signal.aborted) setStatus("failed");
    }
  }

  return (
    <details className="admin-change" open={candidate ? true : undefined}>
      <summary>البحث عن مرجع حديث</summary>
      <div className="admin-stack" role="search" aria-label="البحث في دليل الأماكن">
        <label className="admin-field">اسم المكان أو الاسم البديل
          <input type="search" dir="auto" maxLength={160} value={query} onChange={event => { setQuery(event.target.value); resetSearch(); }}
            onKeyDown={event => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) { event.preventDefault(); void search(); }
            }} />
        </label>
        <div className="admin-style-fields">
          <label className="admin-field">لغة الاسم
            <select value={language} onChange={event => { setLanguage(event.target.value as typeof language); resetSearch(); }}>
              <option value="">كل اللغات</option><option value="ar">العربية</option><option value="en">الإنجليزية</option>
            </select>
          </label>
          <label className="admin-field">فئة البحث
            <select value={category} onChange={event => { setCategory(event.target.value); resetSearch(); }}>
              <option value="">كل الفئات</option>
              {Object.entries(placeCategories).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        </div>
        <button type="button" className="admin-button" onClick={() => void search()} disabled={!query.trim() || status === "searching"}>
          بحث في الدليل المحلي
        </button>
        <p className="admin-note">دليل محلي محدود بمكة والمدينة ومعالم مختارة، ويعرض حتى 25 نتيجة. المصادر
          {" "}<a className="admin-text-link" href="https://www.geonames.org/export/" target="_blank" rel="noreferrer">GeoNames</a>
          {" و"}<a className="admin-text-link" href="https://www.wikidata.org/wiki/Wikidata:Licensing" target="_blank" rel="noreferrer">Wikidata</a>.
        </p>
        {status === "searching" && <p role="status">جارٍ البحث…</p>}
        {status === "failed" && <p role="alert">تعذّر فتح الدليل. أعد البحث أو أدخل الإحداثيات يدويًا.</p>}
        {status === "ready" && !results.length && <p role="status">لا توجد نتيجة مطابقة. جرّب اسمًا آخر أو أدخل الإحداثيات يدويًا.</p>}
        {results.length > 0 && (
          <ul className="admin-results" aria-label="نتائج دليل الأماكن">
            {results.map(result => <li key={result.id}><button type="button" className="admin-result" onClick={() => onPreview(result)}
              aria-pressed={candidate?.id === result.id}>
              <span>{result.name.ar}</span><small dir="auto">{result.name.en} · {result.source.name}</small>
            </button></li>)}
          </ul>
        )}
        {candidate && (
          <section className="admin-stack admin-detail-group" aria-label="معاينة المرجع الحديث">
            <h3>{candidate.name.ar}</h3>
            <p><bdi dir="ltr">{formatCoordinates(candidate.position)}</bdi> · WGS 84</p>
            <p>{candidate.uncertainty}</p>
            <a className="admin-text-link" href={candidate.recordUrl} target="_blank" rel="noreferrer">
              فتح سجل المرجع · {candidate.source.name} · {candidate.source.license}
            </a>
            {candidate.supportingUrl && <a className="admin-text-link" href={candidate.supportingUrl} target="_blank" rel="noreferrer">مصدر تعريف المعلم</a>}
            <button type="button" className="admin-button admin-primary" onClick={() => onConfirm(candidate)}>اعتماد كنقطة مرجعية حديثة</button>
          </section>
        )}
      </div>
    </details>
  );
}
