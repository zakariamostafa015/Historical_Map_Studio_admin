import { EditorSection, EditorSections } from "./editor-section";
import { Star } from "lucide-react";
import { useId, useState } from "react";
import {
  defaultLabelStyle, defaultMapStyle, labelDefaults, neutralRaster, rasterPresets,
  type BasemapMode, type LabelStyle, type MapStyle,
} from "../domain/appearance";
import { DraftSaveHelp, ProposalDownloadButton } from "./draft-panel";
import { labelErrors, ValidatedText } from "./editor-fields";
import { ColorField, NumberField } from "./style-fields";
import { SharedLocationStyles } from "./location-style-editor";
import type { AdminDraft } from "./use-admin-draft";

type Preset = keyof typeof rasterPresets;
export type StyleTab = "raster" | "labels" | "locations";
type Range = [min: number, max: number, step: number];
const ratio: Range = [0, 1, 0.01];
const rasterFields: [keyof MapStyle["raster"], string, Range][] = [
  ["brightnessMin", "الحد الأدنى للسطوع", ratio], ["brightnessMax", "الحد الأقصى للسطوع", ratio],
  ["contrast", "التباين", [-1, 1, 0.01]], ["saturation", "التشبّع", [-1, 1, 0.01]],
  ["hueRotate", "تدوير درجة اللون", [-360, 360, 1]], ["opacity", "عتامة الخريطة", ratio],
];
const labelSliders = [
  ["size", "حجم التسميات", [8, 72, 1]], ["opacity", "عتامة التسميات", ratio], ["haloWidth", "عرض الهالة", [0, 8, 0.5]],
] as const satisfies ReadonlyArray<readonly [keyof LabelStyle, string, readonly [number, number, number]]>;

function Slider({ label, value, range: [min, max, step], onChange }: {
  label: string;
  value: number;
  range: readonly [number, number, number];
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="admin-field">
      <label htmlFor={id}>{label} <span aria-hidden="true" dir="ltr">{value}</span></label>
      <input id={id} type="range" min={Math.min(min, value)} max={Math.max(max, value)} step={step}
        value={value} aria-valuetext={String(value)} onChange={event => onChange(event.target.valueAsNumber)} />
    </div>
  );
}

function StyleName({ name, onChange }: { name: MapStyle["name"]; onChange: (name: MapStyle["name"]) => void }) {
  const errors = labelErrors(name);
  return (
    <>
      <ValidatedText label="اسم النمط بالعربية" value={name.ar} error={errors.ar} language="ar" required
        onChange={ar => onChange({ ...name, ar })} />
      <ValidatedText label="اسم النمط بالإنجليزية" value={name.en ?? ""} error={errors.en} language="en"
        onChange={en => onChange(en ? { ar: name.ar, en } : { ar: name.ar })} />
    </>
  );
}

function RasterFields({ style, onChange }: { style: MapStyle; onChange: (style: MapStyle) => void }) {
  const tint = style.overlayTint;
  const raster = style.raster;
  return (
    <>
      <div className="admin-style-fields">
        {rasterFields.map(([key, label, range]) => (
          <Slider key={key} label={label} range={range} value={raster[key]} onChange={value => {
            const next = { ...raster, [key]: value };
            if (key === "brightnessMin") next.brightnessMax = Math.max(value, next.brightnessMax);
            if (key === "brightnessMax") next.brightnessMin = Math.min(value, next.brightnessMin);
            onChange({ ...style, raster: next });
          }} />
        ))}
      </div>
      <label className="admin-checkbox">
        <input type="checkbox" checked={!!tint} onChange={event => onChange({
          ...style, overlayTint: event.target.checked ? { color: "#c6a36a", opacity: 0.2 } : undefined,
        })} /> تلوين الخريطة
      </label>
      <p className="admin-note">يؤثر التلوين في اليابسة والمياه معًا.</p>
      {tint && (
        <div className="admin-style-fields">
          <ColorField label="لون التلوين" value={tint.color}
            onChange={color => onChange({ ...style, overlayTint: { ...tint, color } })} />
          <Slider label="عتامة التلوين" value={tint.opacity} range={ratio}
            onChange={opacity => onChange({ ...style, overlayTint: { ...tint, opacity } })} />
        </div>
      )}
      <button type="button" className="admin-button" onClick={() => onChange({
        ...style, raster: { ...neutralRaster }, overlayTint: undefined,
      })}>إعادة ضبط مظهر الخريطة</button>
    </>
  );
}

function LabelFields({ style, issues, onChange }: {
  style: LabelStyle;
  issues: AdminDraft["issues"];
  onChange: (style: LabelStyle) => void;
}) {
  const invalid = (field: string) => issues.some(issue => issue.path[0] === field);
  return (
    <>
      <div className="admin-style-fields">
        <label className="admin-field">لغة التسميات
          <select value={style.language} onChange={event => onChange({ ...style, language: event.target.value === "en" ? "en" : "ar" })}>
            <option value="ar">العربية</option><option value="en" lang="en">English</option>
          </select>
        </label>
        <label className="admin-field admin-style-font">الخط
          <select value={style.fontFamily} onChange={event => onChange({ ...style, fontFamily: event.target.value })}>
            <option value="IBM Plex Sans Arabic">IBM Plex Sans Arabic</option>
            <option value="sans-serif">خط النظام</option><option value="serif">خط النظام المذيّل</option>
            {!["IBM Plex Sans Arabic", "sans-serif", "serif"].includes(style.fontFamily) &&
              <option value={style.fontFamily}>{style.fontFamily}</option>}
          </select>
        </label>
        <NumberField label="وزن الخط" value={style.fontWeight} min={100} max={900} step={100} invalid={invalid("fontWeight")}
          onChange={fontWeight => onChange({ ...style, fontWeight })} />
        <label className="admin-field">المحاذاة
          <select value={style.alignment} onChange={event => onChange({
            ...style, alignment: event.target.value as LabelStyle["alignment"],
          })}>
            <option value="start">البداية</option><option value="center">الوسط</option><option value="end">النهاية</option>
          </select>
        </label>
        <ColorField label="لون النص" value={style.color} onChange={color => onChange({ ...style, color })} />
        <ColorField label="لون الهالة" value={style.haloColor} onChange={haloColor => onChange({ ...style, haloColor })} />
        {labelSliders.map(([field, label, range]) => (
          <Slider key={field} label={label} value={style[field]} range={range}
            onChange={value => onChange({ ...style, [field]: value })} />
        ))}
        <NumberField label="الأولوية" value={style.priority} step={1} invalid={invalid("priority")}
          onChange={priority => onChange({ ...style, priority })} />
        <NumberField label="الحد الأدنى للتكبير" value={style.minZoom} min={0} max={24} step={0.1} invalid={invalid("minZoom")}
          onChange={minZoom => onChange({ ...style, minZoom })} />
        <NumberField label="الحد الأقصى للتكبير" value={style.maxZoom} min={0} max={24} step={0.1} invalid={invalid("maxZoom")}
          onChange={maxZoom => onChange({ ...style, maxZoom })} />
      </div>
      <p className="admin-note">للمقارنة، تعرض المعاينة عينة مرجعية بأولوية 0.</p>
    </>
  );
}

function newRecord(collection: "map-styles" | "label-styles") {
  const token = Array.from(crypto.getRandomValues(new Uint8Array(8)), byte => byte.toString(16).padStart(2, "0")).join("");
  const now = new Date().toISOString();
  return {
    id: `${collection === "map-styles" ? "appearance" : "labels"}-${token}`,
    schemaVersion: 1, createdAt: now, updatedAt: now, revision: 1, editorialStatus: "draft", author: undefined,
  } as const;
}

function duplicateName({ ar, en }: MapStyle["name"]) {
  return en ? { ar: `${ar} — نسخة`, en: `${en} — Copy` } : { ar: `${ar} — نسخة` };
}

export function StyleEditor({ state, tab, mode, mapStyle, labelStyle, favorite, onFavorite, onTab, onStyle, onMode, onDiff, onMapPreview, onWorking }: {
  state: AdminDraft;
  tab: StyleTab;
  mode: BasemapMode;
  mapStyle?: MapStyle;
  labelStyle?: LabelStyle;
  favorite: boolean;
  onFavorite: () => void;
  onTab: (tab: StyleTab) => void;
  onStyle: (id: string) => void;
  onMode: (mode: BasemapMode) => void;
  onDiff: () => void;
  onMapPreview?: (origin: HTMLButtonElement) => void;
  onWorking: () => void;
}) {
  const [preset, setPreset] = useState<Preset>("neutral");
  const saveHelp = useId();
  const dataset = state.dataset;
  if (!dataset) return <p className="admin-note">{state.isLoading ? "جارٍ تحميل الأنماط…" : "الأنماط غير متاحة."}</p>;
  const collection = tab === "raster" ? "map-styles" : "label-styles";
  const map = dataset.collections.maps.find(map => map.mode === mode);
  const styles = tab === "raster" ? dataset.collections["map-styles"].filter(style => style.mapId === map?.id)
    : dataset.collections["label-styles"];
  const style = tab === "raster" ? mapStyle : labelStyle;
  const activeDefault = tab === "raster" ? defaultMapStyle(dataset, mode) : defaultLabelStyle(dataset);
  const issues = state.issues.filter(issue => issue.collection === collection && issue.recordId === style?.id);
  const validStyle = style && !issues.length;

  function create(copy: boolean) {
    if (tab === "raster" && map) {
      const base: MapStyle = {
        ...newRecord("map-styles"),
        name: rasterPresets[preset].name, mapId: map.id, raster: { ...rasterPresets[preset].raster },
        seaTint: null, region: { fill: "#c6a36a", border: "#775d38", fillOpacity: 0.15, borderOpacity: 0.4, softBorder: true },
        layers: [],
      };
      const next = copy && mapStyle ? { ...mapStyle, ...newRecord("map-styles"), name: duplicateName(mapStyle.name) } : base;
      state.changeRecord("map-styles", next);
      onStyle(next.id);
    }
    if (tab === "labels") {
      const next: LabelStyle = copy && labelStyle
        ? { ...labelStyle, ...newRecord("label-styles"), name: duplicateName(labelStyle.name) }
        : { ...newRecord("label-styles"), ...labelDefaults, name: { ar: "تسميات الخريطة", en: "Map labels" } };
      state.changeRecord("label-styles", next);
      onStyle(next.id);
    }
  }

  return (
    <div className="admin-stack">
      <div className="admin-actions" role="group" aria-label="نوع النمط">
        <button type="button" className="admin-button" aria-pressed={tab === "raster"} onClick={() => onTab("raster")}>مظهر الخريطة</button>
        <button type="button" className="admin-button" aria-pressed={tab === "labels"} onClick={() => onTab("labels")}>أنماط التسميات</button>
        <button type="button" className="admin-button" aria-pressed={tab === "locations"} onClick={() => onTab("locations")}>أنماط المواقع</button>
      </div>
      {onMapPreview && <button type="button" className="admin-button" onClick={event => onMapPreview(event.currentTarget)}>عرض المعاينة على الخريطة</button>}
      {tab === "raster" && (
        <label className="admin-field">خريطة الأساس
          <select value={mode} onChange={event => onMode(event.target.value === "reference" ? "reference" : "historical")}>
            <option value="historical">الخريطة التاريخية</option><option value="reference">الخريطة المرجعية</option>
          </select>
        </label>
      )}
      {tab === "locations" ? <SharedLocationStyles dataset={dataset} disabled={state.busy || !!state.conflict}
        onChange={value => { state.setLocationAppearance(value); onWorking(); }} /> :
      <fieldset className="admin-stack" disabled={state.busy || !!state.conflict}>
        <legend>{tab === "raster" ? "نمط الخريطة" : "نمط التسميات"}</legend>
        {styles.length > 0 && (
          <label className="admin-field">الأنماط المتاحة
            <select value={style?.id ?? ""} onChange={event => onStyle(event.target.value)}>
              {styles.map(item => (
                <option key={item.id} value={item.id}>{item.name.ar.trim() || item.id}{item.id === activeDefault?.id ? " (الافتراضي)" : ""}</option>
              ))}
            </select>
          </label>
        )}
        <div className="admin-actions">
          {tab === "raster" && (
            <label className="admin-field">إعداد جاهز
              <select value={preset} onChange={event => setPreset(event.target.value as Preset)}>
                {Object.entries(rasterPresets).map(([id, item]) => <option key={id} value={id}>{item.name.ar}</option>)}
              </select>
            </label>
          )}
          <button type="button" className="admin-button" disabled={tab === "raster" && !map} onClick={() => create(false)}>إنشاء نمط</button>
          {style && <button type="button" className="admin-button" disabled={!validStyle} onClick={() => create(true)}>تكرار النمط</button>}
          {style && (
            <button type="button" className="admin-icon-button" aria-label="المفضلة" aria-pressed={favorite} onClick={onFavorite}>
              <Star fill={favorite ? "currentColor" : "none"} aria-hidden="true" />
            </button>
          )}
        </div>
        <EditorSections>
        {tab === "raster" && mapStyle && (
          <>
            <EditorSection title="اسم نمط الخريطة" fields="name" initial missing={[mapStyle.name.ar.trim() ? "" : "الاسم بالعربية"]}>
              <StyleName name={mapStyle.name} onChange={name => state.changeRecord("map-styles", { ...mapStyle, name })} />
            </EditorSection>
            <EditorSection title="ألوان التضاريس والتلوين" fields="raster overlayTint">
              <RasterFields style={mapStyle} onChange={next => state.changeRecord("map-styles", next)} />
            </EditorSection>
          </>
        )}
        {tab === "labels" && labelStyle && (
          <>
            <EditorSection title="اسم نمط التسميات" fields="name" initial missing={[labelStyle.name.ar.trim() ? "" : "الاسم بالعربية"]}>
              <StyleName name={labelStyle.name} onChange={name => state.changeRecord("label-styles", { ...labelStyle, name })} />
            </EditorSection>
            <EditorSection title="خط التسميات وظهورها" complete={labelStyle.language === "ar" ? "العربية" : "English"}>
              <LabelFields style={labelStyle} issues={issues} onChange={next => state.changeRecord("label-styles", next)} />
            </EditorSection>
          </>
        )}
        {style && <EditorSection title="الإعدادات المتقدمة" fields="id" optional="المعرّف">
          <p>المعرّف الثابت <bdi dir="ltr">{style.id}</bdi></p>
        </EditorSection>}
        </EditorSections>
        {style && (
          <button type="button" className="admin-button" disabled={!validStyle || activeDefault?.id === style.id}
            onClick={() => state.setAppearanceDefault(collection, style.id, mode)}>
            {activeDefault?.id === style.id ? "النمط الافتراضي" : "تعيين كنمط افتراضي"}
          </button>
        )}
        {issues.some(issue => issue.path[0] !== "name") &&
          <p className="admin-field-error" role="alert">راجع القيم المحدّدة. يجب ألا يقل الحد الأقصى للتكبير عن الحد الأدنى.</p>}
      </fieldset>}
      <div className="admin-actions">
        <button type="button" className={state.writable ? "admin-button admin-primary" : "admin-button"}
          disabled={!state.canSave} aria-describedby={state.writable ? undefined : saveHelp}
          onClick={() => void state.save()}>حفظ المسودة</button>
        {!state.writable && <ProposalDownloadButton state={state} />}
        <button type="button" className="admin-button" onClick={onDiff}>مراجعة التغييرات</button>
      </div>
      {!state.writable && <DraftSaveHelp id={saveHelp} />}
    </div>
  );
}
