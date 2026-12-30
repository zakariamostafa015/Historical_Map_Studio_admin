import { useId, useRef, useState } from "react";
import type { BiographyBlock, BiographyInline, BiographyLine, CharacterProfileFields } from "../domain/biography";
import { biographyLines } from "../domain/biography";
import type { BiographyPassage } from "../shared/character-profile";
import { HistoricalEvidence } from "../shared/historical-evidence";
import { safeWebLink } from "../domain/narrative";
import type { StudioDataset } from "../domain/studio-data";
import { unknownDate } from "./location-draft";
import { ClaimChoices, SourceDate } from "./workbench-fields";

const blockNames = { paragraph: "فقرة", heading: "عنوان", list: "قائمة", quote: "اقتباس" };
const blankText = (): BiographyLine => [{ kind: "text", text: "" }];
type Text = Extract<BiographyInline, { kind: "text" }>;

function newBlock(kind: BiographyBlock["kind"]): BiographyBlock {
  const id = `bio-${crypto.randomUUID()}`;
  switch (kind) {
    case "paragraph": return { id, kind, content: blankText() };
    case "heading": return { id, kind, level: 1, content: blankText() };
    case "list": return { id, kind, ordered: false, items: [blankText()] };
    case "quote": return { id, kind, paragraphs: [blankText()] };
  }
}

function TextRun({ run, language, label, update, replace }: {
  run: Text; language: "ar" | "en"; label: string;
  update: (value: Text) => void; replace: (runs: BiographyLine) => void;
}) {
  const input = useRef<HTMLTextAreaElement>(null);
  const [link, setLink] = useState<{ value: string; start: number; end: number }>();
  const fieldId = useId();
  function format(field: "bold" | "italic") {
    const start = input.current?.selectionStart ?? 0;
    const end = input.current?.selectionEnd ?? 0;
    const marked = { ...run, [field]: run[field] ? undefined : true as const };
    if (start === end) { update(marked); return; }
    replace([
      ...(start ? [{ ...run, text: run.text.slice(0, start) }] : []),
      { ...marked, text: run.text.slice(start, end) },
      ...(end < run.text.length ? [{ ...run, text: run.text.slice(end) }] : []),
    ]);
  }
  function insertCitation() {
    const end = input.current?.selectionEnd ?? run.text.length;
    replace([
      ...(end ? [{ ...run, text: run.text.slice(0, end) }] : []),
      { kind: "citation", citationIds: [] },
      ...(end < run.text.length ? [{ ...run, text: run.text.slice(end) }] : []),
    ]);
  }
  function applyLink() {
    if (!link || !safeWebLink(link.value)) return;
    const { start, end, value } = link;
    if (start === end) update({ ...run, href: value });
    else replace([
      ...(start ? [{ ...run, text: run.text.slice(0, start) }] : []),
      { ...run, text: run.text.slice(start, end), href: value },
      ...(end < run.text.length ? [{ ...run, text: run.text.slice(end) }] : []),
    ]);
    setLink(undefined);
  }
  const invalidLink = !!link?.value && !safeWebLink(link.value);
  return <div className="admin-biography-run">
    <label className="admin-field">{label}
      <textarea dir={language === "ar" ? "rtl" : "ltr"} lang={language} ref={input} rows={2} value={run.text}
        onChange={event => update({ ...run, text: event.target.value })} />
    </label>
    <div className="admin-actions" role="group" aria-label={`تنسيق ${label}`}>
      <button type="button" className="admin-button" aria-pressed={!!run.bold} onClick={() => format("bold")}>عريض</button>
      <button type="button" className="admin-button" aria-pressed={!!run.italic} onClick={() => format("italic")}>مائل</button>
      <button type="button" className="admin-button" aria-expanded={!!link} onClick={() => {
        setLink(link ? undefined : { value: run.href ?? "", start: input.current?.selectionStart ?? 0, end: input.current?.selectionEnd ?? 0 });
      }}>{run.href ? "تحرير الرابط" : "رابط"}</button>
      <button type="button" className="admin-button" onClick={insertCitation}>إدراج استشهاد عند المؤشر</button>
    </div>
    {run.href && !link && <bdi dir="ltr" className="admin-note biography-document">{run.href}</bdi>}
    {link && <div className="admin-stack">
      <label className="admin-field">عنوان الرابط
        <input type="text" inputMode="url" dir="ltr" aria-invalid={invalidLink || undefined} aria-describedby={invalidLink ? fieldId : undefined}
          value={link.value} onChange={event => setLink({ ...link, value: event.target.value })} />
        {invalidLink && <small id={fieldId} className="admin-field-error">استخدم رابط HTTP أو HTTPS صالحًا.</small>}
      </label>
      <div className="admin-actions">
        <button type="button" className="admin-button" disabled={!safeWebLink(link.value)} onClick={applyLink}>تطبيق الرابط</button>
        <button type="button" className="admin-button" onClick={() => setLink(undefined)}>إلغاء</button>
        {run.href && <button type="button" className="admin-button" onClick={() => {
          update({ ...run, href: undefined });
          setLink(undefined);
        }}>إزالة الرابط</button>}
      </div>
    </div>}
  </div>;
}

function LineEditor({ line, language, dataset, onChange }: {
  line: BiographyLine; language: "ar" | "en"; dataset: StudioDataset; onChange: (line: BiographyLine) => void;
}) {
  const replace = (index: number, runs: BiographyLine) => {
    const next = [...line.slice(0, index), ...runs, ...line.slice(index + 1)];
    onChange(next.length ? next : blankText());
  };
  return <div className="admin-stack">
    {line.map((run, index) => <div className="admin-biography-entry" key={index} data-studio-index={index}>
      {run.kind === "text" ? <TextRun run={run} language={language} label={`النص ${index + 1}`}
        update={value => replace(index, [value])} replace={values => replace(index, values)} />
        : <div data-studio-field="citationIds" className="admin-biography-evidence">
          <ClaimChoices dataset={dataset} label={`استشهاد ${index + 1}`} ids={run.citationIds}
            onChange={citationIds => replace(index, [{ kind: "citation", citationIds }])} />
          {!!run.citationIds.length && <HistoricalEvidence dataset={dataset} ids={run.citationIds} exact />}
        </div>}
      {(line.length > 1 || run.kind === "citation") && <button type="button" className="admin-button"
        onClick={() => replace(index, [])}>إزالة {run.kind === "citation" ? "الاستشهاد" : "المقطع"} {index + 1}</button>}
    </div>)}
    <div className="admin-actions"><button type="button" className="admin-button"
      onClick={() => onChange([...line, ...blankText()])}>إضافة مقطع نصي</button></div>
  </div>;
}

function BlockEditor({ block, language, dataset, update }: {
  block: BiographyBlock; language: "ar" | "en"; dataset: StudioDataset; update: (block: BiographyBlock) => void;
}) {
  if (block.kind === "paragraph" || block.kind === "heading") return <>
    {block.kind === "heading" && <label className="admin-field">مستوى العنوان
      <select value={block.level} onChange={event => update({ ...block, level: event.target.value === "2" ? 2 : 1 })}>
        <option value={1}>عنوان رئيسي داخل السيرة</option><option value={2}>عنوان فرعي</option>
      </select></label>}
    <div data-studio-field="content"><LineEditor line={block.content} language={language} dataset={dataset}
      onChange={content => update({ ...block, content })} /></div>
  </>;
  const lines = block.kind === "list" ? block.items : block.paragraphs;
  const setLines = (rows: BiographyLine[]) => update(block.kind === "list" ? { ...block, items: rows } : { ...block, paragraphs: rows });
  return <>
    {block.kind === "list" && <label className="admin-checkbox"><input type="checkbox" checked={block.ordered}
      onChange={event => update({ ...block, ordered: event.target.checked })} /> قائمة مرقمة</label>}
    <div data-studio-field={block.kind === "list" ? "items" : "paragraphs"} className="admin-stack">
    {lines.map((line, index) => <fieldset key={index} className="admin-stack" data-studio-index={index}>
      <legend>{block.kind === "list" ? "البند" : "فقرة الاقتباس"} {index + 1}</legend>
      <LineEditor line={line} language={language} dataset={dataset}
        onChange={value => setLines(lines.map((row, at) => at === index ? value : row))} />
      {lines.length > 1 && <button type="button" className="admin-button" onClick={() => setLines(lines.filter((_, at) => at !== index))}>
        إزالة {block.kind === "list" ? "البند" : "فقرة الاقتباس"} {index + 1}
      </button>}
    </fieldset>)}</div>
    <button type="button" className="admin-button" onClick={() => setLines([...lines, blankText()])}>
      {block.kind === "list" ? "إضافة بند" : "إضافة فقرة اقتباس"}</button>
  </>;
}

function BiographyLanguage({ blocks, dataset, language, onChange, onPreview }: {
  blocks: BiographyBlock[]; dataset: StudioDataset; language: "ar" | "en"; onChange: (blocks: BiographyBlock[]) => void;
  onPreview: (passage: BiographyPassage, opener: HTMLButtonElement) => void;
}) {
  const [kind, setKind] = useState<BiographyBlock["kind"]>("paragraph");
  function move(index: number, offset: number) {
    const next = [...blocks];
    [next[index], next[index + offset]] = [next[index + offset], next[index]];
    onChange(next);
  }
  return <div className="admin-stack" data-studio-field={language}>
    {blocks.map((block, index) => <details className="admin-stack admin-biography-block" key={block.id} data-studio-index={index}
      open={index === 0 || undefined}>
      <summary>{blockNames[block.kind]} {index + 1}</summary>
      <BlockEditor block={block} language={language} dataset={dataset}
        update={value => onChange(blocks.map(row => row.id === block.id ? value : row))} />
      {block.kind !== "heading" && biographyLines(block).some(({ content }) =>
        !content.some(run => run.kind === "citation" && run.citationIds.length > 0)) &&
        <p className="admin-field-error" role="status">أرفق استشهادًا يدعم كل فقرة أو بند في هذا المقطع.</p>}
      <button type="button" className="admin-button" onClick={event =>
        onPreview({ id: block.id, language }, event.currentTarget)}>معاينة هذا المقطع</button>
      <div className="admin-actions" role="group" aria-label={`ترتيب ${blockNames[block.kind]} ${index + 1}`}>
        <button type="button" className="admin-button" disabled={!index} onClick={() => move(index, -1)}>نقل لأعلى</button>
        <button type="button" className="admin-button" disabled={index + 1 >= blocks.length} onClick={() => move(index, 1)}>نقل لأسفل</button>
        <button type="button" className="admin-button" onClick={() => onChange(blocks.filter(row => row.id !== block.id))}>إزالة الكتلة</button>
      </div>
    </details>)}
    <div className="admin-actions">
      <label className="admin-field">نوع الكتلة<select value={kind} onChange={event => setKind(event.target.value as typeof kind)}>
        {Object.entries(blockNames).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>
      <button type="button" className="admin-button" onClick={() => onChange([...blocks, newBlock(kind)])}>إضافة كتلة</button>
    </div>
  </div>;
}

export function BiographyEditor({ profile, dataset, onChange, onPreview }: {
  profile: CharacterProfileFields | undefined; dataset: StudioDataset; onChange: (value?: CharacterProfileFields) => void;
  onPreview: (passage: BiographyPassage, opener: HTMLButtonElement) => void;
}) {
  function update(values: Partial<CharacterProfileFields>) {
    const next = { ...profile, ...values };
    onChange(next.biography || next.birth || next.death ? next : undefined);
  }
  function updateBiography(language: "ar" | "en", blocks: BiographyBlock[]) {
    const previous = profile?.biography;
    const ar = language === "ar" ? blocks : previous?.ar ?? [];
    const en = language === "en" ? blocks : previous?.en;
    update({ biography: ar.length || en?.length ? { ar, en: en?.length ? en : undefined } : undefined });
  }
  return <>
    <fieldset className="admin-stack" data-studio-field="biography"><legend>السيرة المنسّقة</legend>
      <p className="admin-note">حدّد جزءًا من النص لتنسيقه، أو ضع المؤشر وحدّد موضع الاستشهاد. أرفق دليلًا بكل فقرة أو بند قبل المراجعة.</p>
      <details className="admin-change" open><summary>السيرة بالعربية</summary>
        <BiographyLanguage language="ar" dataset={dataset} blocks={profile?.biography?.ar ?? []} onPreview={onPreview}
          onChange={blocks => updateBiography("ar", blocks)} />
      </details>
      <details className="admin-change"><summary>السيرة بالإنجليزية</summary>
        <BiographyLanguage language="en" dataset={dataset} blocks={profile?.biography?.en ?? []} onPreview={onPreview}
          onChange={blocks => updateBiography("en", blocks)} />
      </details>
    </fieldset>
    {(["birth", "death"] as const).map(field => {
      const label = field === "birth" ? "الميلاد" : "الوفاة";
      const current = profile?.[field];
      return <fieldset key={field} className="admin-stack" data-studio-field={field}><legend>{label}</legend>
        {current ? <>
          <SourceDate draftKey={field} label={`تاريخ ${label}`} value={current.date}
            onChange={date => update({ [field]: { ...current, date } })} />
          <ClaimChoices dataset={dataset} label={`دليل ${label}`} ids={current.citationIds} required={current.date.kind !== "unknown"}
            onChange={citationIds => update({ [field]: { ...current, citationIds } })} />
          <button type="button" className="admin-button" onClick={() => update({ [field]: undefined })}>إزالة تاريخ {label}</button>
        </> : <button type="button" className="admin-button" onClick={() => update({ [field]: { date: unknownDate, citationIds: [] } })}>
          إضافة تاريخ {label}</button>}
      </fieldset>;
    })}
  </>;
}
