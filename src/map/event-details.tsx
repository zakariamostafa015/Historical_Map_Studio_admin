import { Fragment, type ReactNode } from "react";
import { convertedOverlap } from "../domain/event-time";
import { categoryNames, confidenceNames, historicalDateText, timelineYearText } from "../domain/history-presentation";
import { parseNarrative, type NarrativeBlock } from "../domain/narrative";
import type { StudioDataset, StudioRecord } from "../domain/studio-data";
import { HistoricalEvidence } from "../shared/historical-evidence";
import { MediaDetails } from "../shared/media-details";

type Event = StudioRecord<"events">;

export function Claims({ label, ids, dataset }: { label: string; ids?: string[]; dataset: StudioDataset }) {
  return <details className="map-history-claims">
    <summary>{label} ({ids?.length ?? 0})</summary>
    <HistoricalEvidence ids={ids ?? []} dataset={dataset} />
  </details>;
}

function RichText({ value }: { value: string }) {
  const blocks = parseNarrative(value);
  if (!blocks?.length) return <p dir="auto">{value}</p>;
  const nodes: { type: "heading" | "paragraph" | "list"; blocks: NarrativeBlock[] }[] = [];
  for (const block of blocks) {
    const last = nodes.at(-1);
    if (block.type === "item" && last?.type === "list") last.blocks.push(block);
    else nodes.push({ type: block.type === "item" ? "list" : block.type, blocks: [block] });
  }
  function inline(block: NarrativeBlock) {
    return block.content.map((part, index) => part.href ? <a key={index} href={part.href} rel="noreferrer" target="_blank">{part.text}</a>
      : part.mark === "strong" ? <strong key={index}>{part.text}</strong>
        : part.mark === "emphasis" ? <em key={index}>{part.text}</em> : <Fragment key={index}>{part.text}</Fragment>);
  }
  return <div className="map-history-narrative">{nodes.map((node, index) =>
    node.type === "list" ? <ul key={index}>{node.blocks.map((block, item) => <li dir="auto" key={item}>{inline(block)}</li>)}</ul>
      : node.type === "heading" ? <h4 dir="auto" key={index}>{inline(node.blocks[0])}</h4>
        : <p dir="auto" key={index}>{inline(node.blocks[0])}</p>)}</div>;
}

export function EventDetails({ record, dataset, children }: {
  record: Event; dataset: StudioDataset; children?: ReactNode;
}) {
  const rows = dataset.collections;
  const stopLinks = rows["route-stop-event-links"]?.filter(link => link.eventId === record.id && link.citationIds.length) ?? [];
  const overlap = convertedOverlap(record.date);
  return <>
    <dl>
      <dt>الفئة</dt><dd>{Object.hasOwn(categoryNames, record.category) ? categoryNames[record.category] : record.category}</dd>
      <dt>تاريخ المصدر</dt><dd><bdi>{historicalDateText(record.date)}</bdi></dd>
      {record.date.originalText && <><dt>النص الأصلي</dt><dd dir="auto">{record.date.originalText}</dd></>}
      {overlap && <><dt>التداخل في التقويم الآخر</dt><dd>
        <bdi>{timelineYearText({ calendar: overlap.calendar, year: overlap.first })}</bdi>
        {overlap.last !== overlap.first && <> – <bdi>{timelineYearText({ calendar: overlap.calendar, year: overlap.last })}</bdi></>}
        {" "}(تحويل تقريبي؛ يبقى تاريخ المصدر كما ورد)</dd></>}
      <dt>درجة التوثيق</dt><dd>{confidenceNames[record.confidence]}</dd>
    </dl>
    <Claims label="استشهادات الحدث وتاريخه" ids={record.citationIds} dataset={dataset} />
    <h3>الملخص</h3>
    <p dir="auto">{record.summary.ar}</p>
    {record.summary.en && <p lang="en" dir="ltr">{record.summary.en}</p>}
    <Claims label="استشهادات الملخص" ids={record.summaryCitationIds} dataset={dataset} />
    {record.detail && <section>
      <h3>التفاصيل</h3><p dir="auto">{record.detail.ar}</p>
      {record.detail.en && <p lang="en" dir="ltr">{record.detail.en}</p>}
      <Claims label="استشهادات التفاصيل" ids={record.detailCitationIds} dataset={dataset} />
    </section>}
    {record.narrative?.map(section => <section key={section.id} className="map-history-section">
      {section.heading && <h3 dir="auto">{section.heading.ar}</h3>}
      <RichText value={section.body.ar} />
      {section.body.en && <details><summary lang="en">English</summary><div lang="en" dir="ltr">
        {section.heading?.en && <h3>{section.heading.en}</h3>}<RichText value={section.body.en} />
      </div></details>}
      <Claims label="استشهادات القسم" ids={section.citationIds} dataset={dataset} />
    </section>)}
    {stopLinks.length > 0 && <section>
      <h3>محطات الرحلات الموثّقة</h3>
      <ul className="map-history-list">{stopLinks.map(link => <li key={link.id}>
        <bdi>{rows.locations.find(place => place.id === link.locationId)?.name.ar}</bdi> · <bdi>{rows.routes.find(route => route.id === link.routeId)?.title.ar}</bdi>
        <Claims label="استشهادات ارتباط الحدث بالمحطة" ids={link.citationIds} dataset={dataset} />
      </li>)}</ul>
    </section>}
    {children}
    <MediaDetails ids={record.mediaIds} dataset={dataset} />
  </>;
}
