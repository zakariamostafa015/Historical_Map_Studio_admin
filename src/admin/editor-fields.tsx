import { useId, useState } from "react";
import { localized, type DatePoint, type HistoricalDate } from "../domain/data-values";
import type { StudioRecord } from "../domain/studio-data";
import { datePrecision, datePrecisions } from "./admin-entities";

export function labelErrors(label: StudioRecord<"maps">["label"]) {
  const result = localized.safeParse(label);
  const fields = new Set(result.success ? [] : result.error.issues.map(issue => issue.path[0]));
  return {
    ar: fields.has("ar") ? "أدخل اسمًا بالعربية." : undefined,
    en: fields.has("en") ? "أدخل اسمًا بالإنجليزية أو اترك الحقل فارغًا." : undefined,
  };
}

export function ValidatedText({ label, value, onChange, error, language, required }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  language: "ar" | "en";
  required?: boolean;
}) {
  const id = useId();
  return (
    <div className="admin-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} value={value} onChange={event => onChange(event.target.value)} type="text"
        dir={language === "ar" ? "rtl" : "ltr"} lang={language} required={required}
        aria-invalid={!!error} aria-describedby={error ? `${id}-error` : undefined} />
      {error && <small id={`${id}-error`} className="admin-field-error">{error}</small>}
    </div>
  );
}

export function SourcePicker({ sources, citations }: {
  sources: StudioRecord<"sources">[];
  citations: StudioRecord<"citations">[];
}) {
  const [picked, setPicked] = useState("");
  const selected = sources.find(source => source.id === picked) ?? sources[0];
  if (!selected) return null;
  return (
    <div className="admin-stack admin-detail-group">
      <label className="admin-field">
        المصدر المرتبط
        <select value={selected.id} onChange={event => setPicked(event.target.value)}>
          {sources.map(source => <option key={source.id} value={source.id}>{source.title.ar}</option>)}
        </select>
      </label>
      <p className="admin-note" dir="auto">{selected.rights}</p>
      {selected.url && <a className="admin-text-link" href={selected.url} target="_blank" rel="noreferrer">فتح المصدر</a>}
      <ul className="admin-citations">
        {citations.filter(citation => citation.sourceId === selected.id).map(citation => (
          <li key={citation.id}>
            <p>{citation.claim.ar}</p>
            <small dir="auto">{citation.locator.value}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

function datePointText(point: DatePoint) {
  const parts = [point.year];
  if ("month" in point) parts.push(point.month);
  if ("day" in point) parts.push(point.day);
  return parts.join("/");
}

export function DateDetails({ date }: { date: HistoricalDate }) {
  return (
    <>
      <dt>دقة التاريخ</dt><dd>{datePrecisions[datePrecision(date)]}</dd>
      {date.calendar && <><dt>تقويم المصدر</dt><dd>{date.calendar === "hijri" ? "هجري" : "ميلادي"}</dd></>}
      {date.kind === "point" && <><dt>تاريخ المصدر</dt><dd><bdi>{datePointText(date.date)}</bdi></dd></>}
      {date.kind === "range" && (
        <><dt>النطاق</dt><dd><bdi>{datePointText(date.start)}</bdi> إلى <bdi>{datePointText(date.end)}</bdi></dd></>
      )}
      {date.originalText && <><dt>النص الأصلي</dt><dd dir="auto">{date.originalText}</dd></>}
    </>
  );
}

export function TextStyleSample() {
  const sizeId = useId();
  const opacityId = useId();
  const [size, setSize] = useState(24);
  const [weight, setWeight] = useState(600);
  const [color, setColor] = useState("#15392f");
  const [opacity, setOpacity] = useState(100);
  return (
    <div className="admin-stack">
      <h3>معاينة تنسيق النص</h3>
      <p className="admin-specimen" style={{ color, fontSize: size, fontWeight: weight, opacity: opacity / 100 }}>
        استوديو الخرائط التاريخية
      </p>
      <div className="admin-field">
        <label htmlFor={sizeId}>الحجم <span aria-hidden="true">{size}</span></label>
        <input id={sizeId} type="range" min={12} max={36} value={size} aria-valuetext={`${size} بكسل`}
          onChange={event => setSize(event.target.valueAsNumber)} />
      </div>
      <label className="admin-field">
        وزن الخط
        <select value={weight} onChange={event => setWeight(Number(event.target.value))}>
          <option value={400}>عادي</option><option value={600}>عريض</option>
        </select>
      </label>
      <label className="admin-field">
        اللون
        <input type="color" value={color} onChange={event => setColor(event.target.value)} />
      </label>
      <div className="admin-field">
        <label htmlFor={opacityId}>العتامة <span aria-hidden="true">{opacity}%</span></label>
        <input id={opacityId} type="range" min={10} max={100} value={opacity} aria-valuetext={`${opacity}%`}
          onChange={event => setOpacity(event.target.valueAsNumber)} />
      </div>
      <p className="admin-note">تظهر التعديلات في هذه العينة فقط.</p>
    </div>
  );
}
