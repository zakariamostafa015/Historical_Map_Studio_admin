import { useState, type FormEvent } from "react";
import { atlasCameraProblem, atlasDisplaySchema, type AtlasDisplay } from "../domain/atlas-display";
import { EditorSection, EditorSections, revealInvalidField } from "./editor-section";
import { readDecimal } from "./location-draft";

function fieldsFrom(value?: AtlasDisplay) {
  return { ar: value?.title.ar ?? "", en: value?.title.en ?? "",
    lon: value ? String(value.initialCamera.center[0]) : "", lat: value ? String(value.initialCamera.center[1]) : "",
    zoom: value ? String(value.initialCamera.zoom) : "", bounds: value?.initialCamera.bounds?.join(", ") ?? "" };
}

export function AtlasDisplayFields({ value, disabled, onChange, onDirty }: {
  value?: AtlasDisplay;
  disabled: boolean;
  onChange: (value?: AtlasDisplay) => void;
  onDirty: (dirty: boolean) => void;
}) {
  const [edit, setEdit] = useState<{ base?: AtlasDisplay; fields: ReturnType<typeof fieldsFrom> }>();
  const [error, setError] = useState("");
  const fields = edit?.fields ?? fieldsFrom(value);

  function field(key: keyof typeof fields) {
    return { name: key, value: fields[key], onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
      const text = event.target.value;
      setEdit(previous => ({ base: previous ? previous.base : value, fields: { ...fields, [key]: text } }));
      setError("");
      onDirty(true);
    } };
  }

  function apply(next?: AtlasDisplay) {
    setEdit(undefined);
    setError("");
    onDirty(false);
    onChange(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (edit && JSON.stringify(edit.base) !== JSON.stringify(value)) {
      setError("تغيّرت إعدادات الأطلس منذ فتح النموذج. ما زالت مدخلاتك محفوظة هنا.");
      return;
    }
    const parsed = atlasDisplaySchema.safeParse({
      title: { ar: fields.ar.trim(), en: fields.en.trim() },
      initialCamera: {
        center: [readDecimal(fields.lon), readDecimal(fields.lat)],
        zoom: readDecimal(fields.zoom),
        bounds: fields.bounds.trim() ? fields.bounds.split(",").map(readDecimal) : undefined,
      },
    });
    if (!parsed.success || atlasCameraProblem(parsed.data.initialCamera)) {
      setError("تحقّق من العنوانين والإحداثيات والحدود ومستوى التكبير من ٢ إلى ١٧.");
      return;
    }
    apply(parsed.data);
  }

  function discardInput() {
    if (!window.confirm("هل تريد تجاهل تعديلات عرض الأطلس؟")) return;
    setEdit(undefined);
    setError("");
    onDirty(false);
  }

  return <form className="admin-stack" onInvalidCapture={revealInvalidField} onSubmit={submit}>
    <fieldset className="admin-stack" disabled={disabled}>
      <legend>عرض الأطلس</legend>
      <EditorSections>
      <EditorSection title="عنوان الأطلس" fields="title" initial
        missing={[fields.ar.trim() ? "" : "العنوان بالعربية", fields.en.trim() ? "" : "العنوان بالإنجليزية"]}>
      <label className="admin-field">عنوان الأطلس بالعربية<input {...field("ar")} dir="rtl" required /></label>
      <label className="admin-field">عنوان الأطلس بالإنجليزية<input {...field("en")} dir="ltr" required /></label>
      </EditorSection>
      <EditorSection title="مركز العرض والتكبير" fields="center zoom" optional="العرض الإقليمي الافتراضي">
      <div className="admin-style-fields">
        <label className="admin-field">خط طول المركز<input {...field("lon")} dir="ltr" inputMode="decimal" required /></label>
        <label className="admin-field">خط عرض المركز<input {...field("lat")} dir="ltr" inputMode="decimal" required /></label>
        <label className="admin-field">مستوى التكبير<input {...field("zoom")} dir="ltr" inputMode="decimal" required /></label>
      </div>
      </EditorSection>
      <EditorSection title="حدود العرض المتقدمة" fields="bounds" optional="حدود مخصصة">
      <label className="admin-field">حدود العرض (غرب، جنوب، شرق، شمال)
        <input {...field("bounds")} dir="ltr" placeholder="38.3, 21.1, 40.5, 24.9" />
      </label>
      </EditorSection>
      </EditorSections>
      {error && <p role="alert" className="admin-field-error">{error}</p>}
      <div className="admin-actions">
        <button type="submit" className="admin-button admin-primary">إضافة عرض الأطلس إلى التغييرات</button>
        {edit && <button type="button" className="admin-button" onClick={discardInput}>تجاهل تعديلات عرض الأطلس</button>}
        {value && !edit && <button type="button" className="admin-button" onClick={() => apply()}>استخدام العرض الإقليمي</button>}
      </div>
    </fieldset>
  </form>;
}
