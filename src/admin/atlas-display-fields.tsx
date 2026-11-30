import { useState, type FormEvent } from "react";
import { atlasCameraProblem, atlasDisplaySchema, type AtlasDisplay } from "../domain/atlas-display";
import { readDecimal } from "./location-draft";

export function AtlasDisplayFields({ value, disabled, onChange }: {
  value?: AtlasDisplay;
  disabled: boolean;
  onChange: (value?: AtlasDisplay) => void;
}) {
  const [error, setError] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const input = (key: string) => String(fields.get(key) ?? "").trim();
    const bounds = input("bounds");
    const parsed = atlasDisplaySchema.safeParse({
      title: { ar: input("ar"), en: input("en") },
      initialCamera: {
        center: [readDecimal(input("lon")), readDecimal(input("lat"))],
        zoom: readDecimal(input("zoom")),
        bounds: bounds ? bounds.split(",").map(readDecimal) : undefined,
      },
    });
    if (!parsed.success || atlasCameraProblem(parsed.data.initialCamera)) {
      setError(true);
      return;
    }
    setError(false);
    onChange(parsed.data);
  }

  return <form className="admin-stack" onSubmit={submit}>
    <fieldset className="admin-stack" disabled={disabled}>
      <legend>عرض الأطلس</legend>
      <label className="admin-field">عنوان الأطلس بالعربية<input name="ar" dir="rtl" defaultValue={value?.title.ar} required /></label>
      <label className="admin-field">عنوان الأطلس بالإنجليزية<input name="en" dir="ltr" defaultValue={value?.title.en} required /></label>
      <div className="admin-style-fields">
        <label className="admin-field">خط طول المركز<input name="lon" dir="ltr" inputMode="decimal" defaultValue={value?.initialCamera.center[0]} required /></label>
        <label className="admin-field">خط عرض المركز<input name="lat" dir="ltr" inputMode="decimal" defaultValue={value?.initialCamera.center[1]} required /></label>
        <label className="admin-field">مستوى التكبير<input name="zoom" dir="ltr" inputMode="decimal" defaultValue={value?.initialCamera.zoom} required /></label>
      </div>
      <label className="admin-field">حدود العرض (غرب، جنوب، شرق، شمال)
        <input name="bounds" dir="ltr" placeholder="38.3, 21.1, 40.5, 24.9" defaultValue={value?.initialCamera.bounds?.join(", ")} />
      </label>
      {error && <p role="alert">تحقّق من العنوانين والإحداثيات والحدود ومستوى التكبير من ٢ إلى ١٧.</p>}
      <div className="admin-actions">
        <button type="submit" className="admin-button admin-primary">إضافة عرض الأطلس إلى التغييرات</button>
        {value && <button type="button" className="admin-button" onClick={() => onChange()}>استخدام العرض الإقليمي</button>}
      </div>
    </fieldset>
  </form>;
}
