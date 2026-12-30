import { Fragment, useEffect, useId, useRef, useState, type ReactNode, type Ref } from "react";
import { biographyLines, profileCitationFields } from "../domain/biography";
import type { BiographyBlock, BiographyLine } from "../domain/biography";
import type { CharacterProjection } from "../domain/character-profile";
import { confidenceNames, historicalDateText, roleLabels } from "../domain/history-presentation";
import { safeWebLink } from "../domain/narrative";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { HistoricalEvidence } from "./historical-evidence";
import { MiniGenealogy } from "./mini-genealogy";
import { MediaDetails } from "./media-details";

export type BiographyPassage = { id: string; language: "ar" | "en" };

function BiographyBlockView({ block, dataset, firstNumber, selected }: {
  block: BiographyBlock; dataset: StudioDataset; firstNumber: number; selected?: boolean;
}) {
  const [open, setOpen] = useState<{ marker: string; ids: string[] }>();
  const opener = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const evidenceId = useId();
  useEffect(() => {
    if (open && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [open]);
  function close() {
    dialog.current?.close();
    setOpen(undefined);
    opener.current?.focus({ preventScroll: true });
  }
  let number = firstNumber;
  function line(runs: BiographyLine, row = 0) {
    return runs.map((run, index) => {
      const marker = `${row}-${index}`;
      if (run.kind === "citation") return <Fragment key={marker}>{" "}<button type="button" className="biography-citation"
        aria-haspopup="dialog"
        aria-expanded={open?.marker === marker} aria-controls={open?.marker === marker ? evidenceId : undefined}
        aria-label={`استشهاد عند المقطع ${index + 1} من السطر ${row + 1}، مصدر ${number.toLocaleString("ar-EG")}`}
        onClick={event => {
          if (open?.marker === marker) { close(); return; }
          opener.current = event.currentTarget;
          setOpen({ marker, ids: run.citationIds });
        }}>مصدر {(number++).toLocaleString("ar-EG")}</button></Fragment>;
      let text: ReactNode = run.text;
      if (run.bold) text = <strong>{text}</strong>;
      if (run.italic) text = <em>{text}</em>;
      const href = safeWebLink(run.href);
      return href ? <a key={marker} href={href} rel="noreferrer" target="_blank">{text}</a> : <Fragment key={marker}>{text}</Fragment>;
    });
  }
  let content: ReactNode;
  if (block.kind === "heading") {
    const Heading = block.level === 1 ? "h4" : "h5";
    content = <Heading>{line(block.content)}</Heading>;
  } else if (block.kind === "paragraph") content = <p>{line(block.content)}</p>;
  else if (block.kind === "quote") content = <blockquote>{block.paragraphs.map((runs, i) => <p key={i}>{line(runs, i)}</p>)}</blockquote>;
  else {
    const List = block.ordered ? "ol" : "ul";
    content = <List>{block.items.map((runs, i) => <li key={i}>{line(runs, i)}</li>)}</List>;
  }
  return <div className="biography-block" data-biography-block={block.id} data-biography-selected={selected || undefined}
    tabIndex={selected ? -1 : undefined}>{content}{open && <dialog id={evidenceId} className="biography-evidence" dir="rtl"
    aria-label="دليل السيرة" ref={dialog} onCancel={event => { event.preventDefault(); close(); }}
    onKeyDown={event => { if (event.key === "Escape") event.stopPropagation(); }}>
    <header><h3>دليل المقطع</h3><button type="button" className="map-action" autoFocus onClick={close}>العودة إلى المقطع</button></header>
    {!open.ids.some(id => dataset.collections.citations.some(citation => citation.id === id)) &&
      <p className="studio-status" data-kind="error">الموضع المحدد غير متاح.</p>}
    <HistoricalEvidence ids={open.ids} dataset={dataset} exact linkToAtlas={false} />
  </dialog>}</div>;
}

export function BiographyDocument({ blocks, dataset, language, selectedId }: {
  blocks: BiographyBlock[]; dataset: StudioDataset; language: "ar" | "en"; selectedId?: string;
}) {
  let number = 1;
  const rendered = [];
  for (const block of blocks) {
    rendered.push(<BiographyBlockView key={block.id} block={block} dataset={dataset} firstNumber={number} selected={selectedId === block.id} />);
    number += biographyLines(block).reduce((count, line) => count + line.content.filter(run => run.kind === "citation").length, 0);
  }
  return <div className="biography-document" lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
    {rendered}
  </div>;
}

export function ProfileEvidence({ label, ids, dataset }: { label: string; ids?: string[]; dataset: StudioDataset }) {
  return !!ids?.length && <details className="map-history-claims"><summary>{label}</summary>
    <HistoricalEvidence ids={ids} dataset={dataset} exact />
  </details>;
}

type ProfileNavigation = (collection: "events" | "locations" | "routes", id: string) => void;
type ProfileRecord = StudioRecord<"characters">;

export function CharacterMedallion({ name }: { name: string }) {
  const letters = name.trim().split(/\s+/u).slice(0, 2).map(word => Array.from(word)[0]).join(" ");
  return <span className="character-medallion" aria-hidden="true">{letters}</span>;
}

export function CharacterIdentity({ person, heading }: { person: ProfileRecord; heading?: Ref<HTMLHeadingElement> }) {
  return <div className="character-identity">
    <CharacterMedallion name={person.name.ar} />
    <div><h2 tabIndex={-1} ref={heading}><bdi>{person.name.ar}</bdi></h2>
      {person.name.en && <bdi lang="en">{person.name.en}</bdi>}
      {!!person.aliases.length && <ul aria-label="الأسماء البديلة" className="character-profile-aliases">
        {person.aliases.map((name, index) => <li key={index}><bdi>{name.ar}</bdi>{name.en && <> · <bdi lang="en">{name.en}</bdi></>}</li>)}
      </ul>}
      {person.profile?.biography && person.biography?.ar && <p dir="auto">{person.biography.ar}</p>}
    </div>
  </div>;
}

export function ProfileBiography({ person, dataset, passage, sectionId }: {
  person: ProfileRecord; dataset: StudioDataset; passage?: BiographyPassage; sectionId?: string;
}) {
  const [chosenLanguage, setChosenLanguage] = useState(passage?.language ?? "ar");
  const document = person.profile?.biography;
  const hasEnglish = !!(document?.en || person.biography?.en);
  const language = chosenLanguage === "en" && hasEnglish ? "en" : "ar";
  const link = safeWebLink(person.biographyUrl);
  return <section className="character-profile-section character-reading" id={sectionId}><header>
    <h3 tabIndex={-1}>السيرة</h3>
    {hasEnglish && <button type="button" className="map-action" aria-pressed={language === "en"} lang={language === "ar" ? "en" : "ar"}
      onClick={() => setChosenLanguage(language === "ar" ? "en" : "ar")}>{language === "ar" ? "English" : "العربية"}</button>}
  </header>
    {document || person.biography || link ? <>
      {(["ar", "en"] as const).map(locale => {
        const blocks = document?.[locale];
        const fallback = person.biography?.[locale];
        if (!blocks && !fallback) return null;
        return <div key={locale} hidden={language !== locale}>{blocks ?
          <BiographyDocument blocks={blocks} dataset={dataset} language={locale} selectedId={passage?.language === locale ? passage.id : undefined} />
          : <p lang={locale} dir={locale === "en" ? "ltr" : "rtl"}>{fallback}</p>}</div>;
      })}
      {passage && !document?.[passage.language]?.some(block => block.id === passage.id) &&
        <p role="status">هذا المقطع غير متاح في النسخة المحددة.</p>}
      {link && <a href={link} rel="noreferrer" target="_blank">فتح السيرة المرجعية</a>}
      <ProfileEvidence label="استشهادات نبذة السيرة والرابط" ids={person.biographyCitationIds} dataset={dataset} />
    </> : <p>لا توجد سيرة منشورة لهذه الشخصية.</p>}
  </section>;
}

export function CharacterProfileView({ profile, dataset, onNavigate, onFamily, passage }: {
  profile: CharacterProjection; dataset: StudioDataset; onNavigate?: ProfileNavigation; onFamily?: () => void; passage?: BiographyPassage;
}) {
  const { person, events, stays, journeys } = profile;
  const sectionId = useId();
  const landmarks = [["biography", "السيرة"], ["milestones", "المحطات"], ["family", "القرابة"], ["sources", "المصادر"]] as const;
  function recordLink(collection: Parameters<ProfileNavigation>[0], id: string, label: ReactNode) {
    return onNavigate ? <button type="button" className="map-action" data-atlas-record-link={`${collection}:${id}`}
      onClick={() => onNavigate(collection, id)}>{label}</button> : label;
  }
  return <div className="character-profile">
    <nav aria-label="أقسام الملف" className="character-profile-jumps">{landmarks.map(([key, label]) =>
      <button key={key} type="button" className="map-action" onClick={event => {
        const section = event.currentTarget.ownerDocument.getElementById(sectionId + key);
        section?.querySelector<HTMLElement>("h3")?.focus();
        section?.scrollIntoView({ block: "nearest" });
      }}>{label}</button>)}</nav>
    <div className="character-profile-reading">
    <ProfileBiography key={passage ? passage.language + passage.id : "profile"} person={person} dataset={dataset} passage={passage}
      sectionId={sectionId + "biography"} />
    <div className="character-profile-context">
    <section className="character-profile-section"><h3>الميلاد والوفاة</h3>
      <dl>{([["birth", "الميلاد"], ["death", "الوفاة"]] as const).map(([field, label]) => {
        const life = person.profile?.[field];
        return <div key={field}><dt>{label}</dt><dd>
          {life ? <bdi>{historicalDateText(life.date)}</bdi> : "لم يُسجّل تاريخ"}
          {life?.date.originalText && <p dir="auto">{life.date.originalText}</p>}
          <ProfileEvidence label={`دليل ${label}`} ids={life?.citationIds} dataset={dataset} />
        </dd></div>;
      })}</dl>
    </section>
    <section className="character-profile-section" id={sectionId + "milestones"}><h3 tabIndex={-1}>المحطات المرتبطة</h3>
    {!events.length && !stays.length && !journeys.length && <p>لا توجد محطات مرتبطة.</p>}
    {!!events.length && <section><h4>الأحداث المرتبطة</h4><ul className="map-history-list">
      {events.map(({ event, roles }) => <li key={event.id}>
        {recordLink("events", event.id, <bdi>{event.title.ar}</bdi>)} · <bdi>{historicalDateText(event.date)}</bdi>
        <ul className="map-history-list">{roles.map(role => <li key={role.id}><bdi>{Object.hasOwn(roleLabels, role.role) ? roleLabels[role.role] : role.role}</bdi>
          <ProfileEvidence label="استشهادات المشاركة" ids={role.citationIds} dataset={dataset} />
        </li>)}</ul>
      </li>)}
    </ul></section>}
    {!!stays.length && <section className="character-profile-section"><h3>ارتباطات الشخصية بالمواقع</h3><ul className="map-history-list">
      {stays.map(({ place, stay }) => <li key={stay.id}>
        {recordLink("locations", place.id, <bdi>{place.name.ar}</bdi>)} · <bdi>{stay.role}</bdi>
        <p><bdi>{historicalDateText(stay.date)}</bdi> · {confidenceNames[stay.confidence]}{!place.geometry && " · الموضع غير معروف"}</p>
        <ProfileEvidence label="استشهادات الارتباط" ids={stay.citationIds} dataset={dataset} />
      </li>)}
    </ul></section>}
    {!!journeys.length && <section className="character-profile-section"><h3>المسارات المرتبطة</h3><ul className="map-history-list">
      {journeys.map(route => <li key={route.id}>
        {recordLink("routes", route.id, <bdi>{route.title.ar}</bdi>)} · <bdi>{historicalDateText(route.date)}</bdi>
        <ProfileEvidence label="استشهادات المسار" ids={route.citationIds} dataset={dataset} />
      </li>)}
    </ul></section>}
    </section>
    <section className="character-profile-section" id={sectionId + "family"}><h3 tabIndex={-1}>القرابة</h3>
      <MiniGenealogy dataset={dataset} personId={person.id} onFamily={onFamily} />
    </section>
    <section className="character-profile-section" id={sectionId + "sources"}><h3 tabIndex={-1}>المصادر والوسائط</h3>
      <ProfileEvidence label="استشهادات هوية الشخصية" ids={person.citationIds} dataset={dataset} />
      <ProfileEvidence label="مصادر السيرة وتواريخ الحياة" ids={[...new Set([
        ...(person.biographyCitationIds ?? []), ...profileCitationFields(person.profile).flatMap(field => field.ids),
      ])]} dataset={dataset} />
      <p>شارة اسمية · لا تُضمّن صورة في الملف.</p>
      <MediaDetails ids={person.mediaIds} dataset={dataset} />
    </section>
    </div>
    </div>
  </div>;
}
