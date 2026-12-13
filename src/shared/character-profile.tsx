import { Fragment, useId, useRef, useState, type ReactNode } from "react";
import type { BiographyBlock, BiographyLine } from "../domain/biography";
import type { CharacterProjection } from "../domain/character-profile";
import { confidenceNames, historicalDateText } from "../domain/history-presentation";
import { safeWebLink } from "../domain/narrative";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { HistoricalEvidence } from "./historical-evidence";

function BiographyBlockView({ block, dataset }: { block: BiographyBlock; dataset: StudioDataset }) {
  const [open, setOpen] = useState<{ marker: string; ids: string[] }>();
  const opener = useRef<HTMLButtonElement>(null);
  const evidenceId = useId();
  function close() {
    setOpen(undefined);
    opener.current?.focus();
  }
  function line(runs: BiographyLine, row = 0) {
    return runs.map((run, index) => {
      const marker = `${row}-${index}`;
      if (run.kind === "citation") return <Fragment key={marker}>{" "}<button type="button" className="biography-citation"
        aria-expanded={open?.marker === marker} aria-controls={open?.marker === marker ? evidenceId : undefined}
        aria-label={`استشهاد عند المقطع ${index + 1} من السطر ${row + 1}`}
        onClick={event => {
          if (open?.marker === marker) { close(); return; }
          opener.current = event.currentTarget;
          setOpen({ marker, ids: run.citationIds });
        }}>المصدر</button></Fragment>;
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
  return <div className="biography-block">{content}{open && <section id={evidenceId} className="biography-evidence"
    aria-label="دليل السيرة" tabIndex={-1} ref={element => element?.focus()} onKeyDown={event => {
      if (event.key === "Escape") { event.preventDefault(); close(); }
    }}>
    <HistoricalEvidence ids={open.ids} dataset={dataset} exact />
    <button type="button" className="map-action" onClick={close}>إغلاق الدليل</button>
  </section>}</div>;
}

export function BiographyDocument({ blocks, dataset, language }: {
  blocks: BiographyBlock[]; dataset: StudioDataset; language: "ar" | "en";
}) {
  return <div className="biography-document" lang={language} dir={language === "ar" ? "rtl" : "ltr"}>
    {blocks.map(block => <BiographyBlockView key={block.id} block={block} dataset={dataset} />)}
  </div>;
}

export function ProfileEvidence({ label, ids, dataset }: { label: string; ids?: string[]; dataset: StudioDataset }) {
  return !!ids?.length && <details className="map-history-claims"><summary>{label}</summary>
    <HistoricalEvidence ids={ids} dataset={dataset} exact />
  </details>;
}

type ProfileNavigation = (collection: "events" | "locations" | "routes", id: string) => void;
type ProfileRecord = StudioRecord<"characters">;

export function ProfileBiography({ person, dataset }: { person: ProfileRecord; dataset: StudioDataset }) {
  const document = person.profile?.biography;
  const link = safeWebLink(person.biographyUrl);
  return <section className="character-profile-section"><h3>السيرة</h3>
    {document || person.biography || link ? <>
      {document?.ar ? <BiographyDocument blocks={document.ar} dataset={dataset} language="ar" />
        : person.biography && <p dir="auto">{person.biography.ar}</p>}
      {document?.en ? <BiographyDocument blocks={document.en} dataset={dataset} language="en" />
        : person.biography?.en && <p lang="en" dir="ltr">{person.biography.en}</p>}
      {link && <a href={link} rel="noreferrer" target="_blank">فتح السيرة المرجعية</a>}
      <ProfileEvidence label="استشهادات نبذة السيرة والرابط" ids={person.biographyCitationIds} dataset={dataset} />
    </> : <p>لا توجد سيرة منشورة لهذه الشخصية.</p>}
  </section>;
}

export function CharacterProfileView({ profile, dataset, onNavigate, onFamily }: {
  profile: CharacterProjection; dataset: StudioDataset; onNavigate?: ProfileNavigation; onFamily?: () => void;
}) {
  const { person, events, stays, journeys } = profile;
  function recordLink(collection: Parameters<ProfileNavigation>[0], id: string, label: ReactNode) {
    return onNavigate ? <button type="button" className="map-action" onClick={() => onNavigate(collection, id)}>{label}</button> : label;
  }
  return <div className="character-profile">
    {!!person.aliases.length && <ul aria-label="الأسماء البديلة" className="character-profile-aliases">
      {person.aliases.map((name, index) => <li key={index}><bdi>{name.ar}</bdi>{name.en && <> · <bdi lang="en">{name.en}</bdi></>}</li>)}
    </ul>}
    <ProfileEvidence label="استشهادات هوية الشخصية" ids={person.citationIds} dataset={dataset} />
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
    <ProfileBiography person={person} dataset={dataset} />
    {!!events.length && <section className="character-profile-section"><h3>الأحداث المرتبطة</h3><ul className="map-history-list">
      {events.map(({ event, roles }) => <li key={event.id}>
        {recordLink("events", event.id, <bdi>{event.title.ar}</bdi>)} · <bdi>{historicalDateText(event.date)}</bdi>
        <ul className="map-history-list">{roles.map(role => <li key={role.id}><bdi>{role.role}</bdi>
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
    <section className="character-profile-section"><h3>القرابة</h3>
      {onFamily ? <button type="button" className="map-action" data-family-opener="" onClick={onFamily}>فتح شجرة القرابة</button>
        : <p>لا توجد روابط قرابة موثّقة في سجل الشخصية.</p>}
    </section>
  </div>;
}
