export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="admin-field">{label}
      <input type="color" value={value.slice(0, 7)} onChange={event => onChange(event.target.value)} />
    </label>
  );
}

export function NumberField({ label, value, min, max, step, invalid, onChange }: {
  label: string; value: number; min?: number; max?: number; step: number | "any"; invalid?: boolean;
  onChange: (value: number) => void;
}) {
  return (
    <label className="admin-field">{label}
      <input type="number" dir="ltr" value={Number.isFinite(value) ? value : ""}
        min={min} max={max} step={step} aria-invalid={!!invalid}
        onChange={event => onChange(event.target.valueAsNumber)} />
    </label>
  );
}
