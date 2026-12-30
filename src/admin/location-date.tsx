import { useId, useState } from "react";
import type { DatePoint, HistoricalDate } from "../domain/data-values";
import { eventTimeIssueText, historicalDateIssue } from "../domain/event-time";
import { validHistoricalYear } from "../domain/historical-year";
import { readDecimal, unknownDate } from "./location-draft";
import { useEditorLinks } from "./editor-view";

function DatePointFields({ label, field, draftKey, value, onChange }: {
  label: string; field: string; draftKey: string; value: DatePoint; onChange: (next: DatePoint) => void;
}) {
  const stored = useEditorLinks()?.dateInputs;
  const [inputs, setInputs] = useState(() => ({
    year: stored?.get(draftKey + "/year"),
    month: stored?.get(draftKey + "/month"),
    day: stored?.get(draftKey + "/day"),
  }));
  function text(part: keyof typeof inputs, number: number) {
    const input = inputs[part];
    return input?.number === number ? input.raw : String(number || "");
  }
  function change(part: keyof typeof inputs, raw: string) {
    const number = readDecimal(raw) ?? 0;
    const input = { number, raw };
    setInputs(previous => ({ ...previous, [part]: input }));
    stored?.set(draftKey + "/" + part, input);
    onChange({ ...value, [part]: number });
  }
  const yearText = text("year", value.year);
  const errors = useId();
  const badYear = yearText.length > 0 && !validHistoricalYear(value.year);
  const badMonth = "month" in value && !!text("month", value.month) && (!Number.isInteger(value.month) || value.month < 1 || value.month > 12);
  const badDay = "day" in value && !!text("day", value.day) && (!Number.isInteger(value.day) || value.day < 1 || value.day > 31);
  return (
    <fieldset className="admin-stack" data-studio-field={field}>
      <legend>{label}</legend>
      <div className="admin-style-fields">
        <label className="admin-field">الدقة
          <select value={value.precision} onChange={event => {
            const precision = event.target.value;
            const year = value.year;
            const month = "month" in value ? value.month : inputs.month?.number ?? 0;
            if (precision === "year") onChange({ precision, year });
            if (precision === "month") onChange({ precision, year, month });
            if (precision === "day") onChange({ precision, year, month, day: "day" in value ? value.day : inputs.day?.number ?? 0 });
          }}><option value="year">سنة</option><option value="month">شهر</option><option value="day">يوم</option></select>
        </label>
        <div className="admin-field">
          <label htmlFor={errors + "-year-input"}>السنة</label>
          <input id={errors + "-year-input"} dir="ltr" inputMode="text" value={yearText} data-studio-field="year" aria-invalid={badYear}
            aria-describedby={badYear ? errors + "-year" : undefined} onChange={event => change("year", event.target.value)} />
          {badYear && <small id={errors + "-year"} className="admin-field-error">أدخل سنة صحيحة غير صفرية.</small>}
        </div>
        {"month" in value && <div className="admin-field">
          <label htmlFor={errors + "-month-input"}>الشهر</label>
          <input id={errors + "-month-input"} dir="ltr" inputMode="numeric" value={text("month", value.month)} data-studio-field="month" aria-invalid={badMonth}
            aria-describedby={badMonth ? errors + "-month" : undefined}
            onChange={event => change("month", event.target.value)} />
          {badMonth && <small id={errors + "-month"} className="admin-field-error">أدخل شهرًا بين ١ و١٢.</small>}
        </div>}
        {"day" in value && <div className="admin-field">
          <label htmlFor={errors + "-day-input"}>اليوم</label>
          <input id={errors + "-day-input"} dir="ltr" inputMode="numeric" value={text("day", value.day)} data-studio-field="day" aria-invalid={badDay}
            aria-describedby={badDay ? errors + "-day" : undefined}
            onChange={event => change("day", event.target.value)} />
          {badDay && <small id={errors + "-day"} className="admin-field-error">أدخل يومًا بين ١ و٣١.</small>}
        </div>}
      </div>
    </fieldset>
  );
}

export function LocationDateFields({ value, onChange, label, optional, field = "date", draftKey = label }: {
  value?: HistoricalDate; onChange: (value: HistoricalDate | undefined) => void; label: string; optional?: boolean; field?: string; draftKey?: string;
}) {
  const emptyPoint = { precision: "year", year: 0 } as const;
  const kind = value?.kind ?? (optional ? "unset" : "unknown");
  const current = value ?? unknownDate;
  const calendar = current.calendar ?? "hijri";
  const certainty = current.kind === "unknown" ? "unknown" : current.certainty;
  const common = { calendar, originalText: current.originalText, certainty };
  return (
    <fieldset className="admin-stack" data-studio-field={field}>
      <legend>{label}</legend>
      <p className="admin-note">سجّل ما ورد في المصدر بالدقة المتاحة. اختر غير معروف إذا تعذّر تأريخه.</p>
      <div className="admin-style-fields">
        <label className="admin-field">نوع الفترة
          <select value={kind} onChange={event => {
            switch (event.target.value) {
              case "unset": onChange(undefined); break;
              case "point": onChange({ ...common, kind: "point", date: current.kind === "range" ? current.start : emptyPoint }); break;
              case "range": onChange({ ...common, kind: "range", start: current.kind === "point" ? current.date : emptyPoint, end: emptyPoint }); break;
              default: onChange({ ...unknownDate, calendar: current.calendar, originalText: current.originalText });
            }
          }}>
            {optional && <option value="unset">غير محددة</option>}
            <option value="unknown">غير معروفة</option><option value="point">تاريخ واحد</option><option value="range">نطاق زمني</option>
          </select>
        </label>
        {value && <label className="admin-field">التقويم
          <select data-studio-field="calendar" value={value.calendar ?? ""} onChange={event => {
            const next = event.target.value as "hijri" | "gregorian" | "";
            if (value.kind === "unknown") onChange({ ...value, calendar: next || null });
            else if (next) onChange({ ...value, calendar: next, estimatedOverlap: undefined });
          }}>
            {value.kind === "unknown" && <option value="">غير معروف</option>}
            <option value="hijri">هجري</option><option value="gregorian">ميلادي</option>
          </select>
        </label>}
      </div>
      {value?.kind === "point" && <DatePointFields label="التاريخ" field="date" draftKey={draftKey + "/point"} value={value.date}
        onChange={date => onChange({ ...value, date, estimatedOverlap: undefined })} />}
      {value?.kind === "range" && <>
        <p className="admin-note">يشمل النطاق بدايته ونهايته. يمكنك اختيار دقة مختلفة لكل طرف.</p>
        {historicalDateIssue(value) === "reversed-range" &&
          <p role="alert" className="admin-field-error" data-event-date-issue="reversed-range">{eventTimeIssueText["reversed-range"]}</p>}
        <DatePointFields label="بداية الفترة" field="start" draftKey={draftKey + "/start"} value={value.start} onChange={start => onChange({ ...value, start, estimatedOverlap: undefined })} />
        <DatePointFields label="نهاية الفترة" field="end" draftKey={draftKey + "/end"} value={value.end} onChange={end => onChange({ ...value, end, estimatedOverlap: undefined })} />
      </>}
      {value && <label className="admin-field">نص التاريخ في المصدر
        <input data-studio-field="originalText" dir="auto" value={value.originalText ?? ""} onChange={event => onChange({ ...value, originalText: event.target.value || null })} />
      </label>}
      {value && value.kind !== "unknown" && <label className="admin-field">يقين التاريخ
        <select data-studio-field="certainty" value={value.certainty} onChange={event => onChange({ ...value, certainty: event.target.value as typeof certainty })}>
          <option value="unknown">غير معروف</option><option value="stated">مذكور في المصدر</option>
          <option value="approximate">تقريبي</option><option value="disputed">مختلف عليه</option>
        </select>
      </label>}
    </fieldset>
  );
}
