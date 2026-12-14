"use client";

import { useDeferredValue, useMemo, type MouseEvent, type ReactNode, type Ref } from "react";
import { buildDiscoveryIndex, discoveryQueryLimit, initialDiscoverySearch, searchDiscovery,
  type DiscoveryIndex, type DiscoveryResult, type DiscoverySearchState, type DiscoverySource } from "../domain/discovery";
import type { HistoricalYear } from "../domain/historical-year";
import { historicalDateText } from "../domain/history-presentation";

const labels = { character: "شخصية", event: "حدث", place: "موقع", region: "إقليم", period: "فترة", journey: "رحلة", family: "قرابة" };
const pageSize = initialDiscoverySearch.limit;

export function DiscoverySearch({ source, search, onSearch, year, onChoose, canChoose, evidence, input, preparedIndex,
  label = "البحث في السجلات التاريخية" }: {
  source: DiscoverySource; search: DiscoverySearchState; onSearch: (value: DiscoverySearchState) => void;
  year?: HistoricalYear; label?: string; input?: Ref<HTMLInputElement>; preparedIndex?: DiscoveryIndex;
  onChoose: (result: DiscoveryResult, event: MouseEvent<HTMLButtonElement>) => void;
  canChoose?: (result: DiscoveryResult) => boolean;
  evidence?: (result: DiscoveryResult) => ReactNode;
}) {
  const { query, currentOnly, limit } = search;
  const term = useDeferredValue(query);
  const hasTerm = !!term.trim();
  const { dataset, revision, scope } = source;
  const index = useMemo(() => hasTerm ? preparedIndex ?? buildDiscoveryIndex({ dataset, revision, scope }) : undefined,
    [dataset, revision, scope, hasTerm, preparedIndex]);
  const results = useMemo(() => index ? searchDiscovery(index, term, { year, currentOnly }) : [], [index, term, year, currentOnly]);
  return <div className="studio-discovery">
    <label>{label}
      <input type="search" dir="auto" value={query} maxLength={discoveryQueryLimit} data-discovery-focus="search" ref={input}
        onChange={event => onSearch({ ...search, query: event.target.value, limit: pageSize })} />
    </label>
    {!!year && <label className="studio-discovery-year">
      <input type="checkbox" checked={currentOnly} onChange={event => onSearch({ ...search, currentOnly: event.target.checked, limit: pageSize })} /> السنة الحالية فقط
    </label>}
    {!!query.trim() && <div aria-busy={query !== term}>
      <p role="status">{results.length ? `النتائج: ${results.length}` : "لا توجد سجلات مطابقة."}</p>
      {results.length > 0 && <ul className="studio-discovery-results">
        {results.slice(0, limit).map(result => {
          const { key, target, label: name, dates, timing } = result;
          const known = dates.filter(date => date.kind !== "unknown");
          const content = <><strong><bdi>{name.ar || name.en}</bdi></strong>
            <span>{labels[target.kind]}{result.detail && <> · <bdi>{result.detail}</bdi></>}
              {result.disambiguate && <> · <bdi>{target.claim ?? target.id}</bdi></>}
            </span>
            {(result.matched || name.en && name.en !== name.ar) && <small><bdi>{result.matched ?? name.en}</bdi></small>}
            {known.length > 0 ? <small><bdi>{known.map(date => historicalDateText(date)).join(" · ")}</bdi></small>
              : <small>التاريخ غير معروف</small>}
            {timing === "outside" && <small>خارج السنة الحالية</small>}
            {timing === "estimated" && <small>مطابقة تقريبية في التقويم الآخر</small>}
            {result.unlocated && <small>الموضع التاريخي غير معروف</small>}</>;
          return <li key={key}>
            {canChoose && !canChoose(result) ? <div className="studio-discovery-entry">{content}<small>السجل غير متاح للتحرير في نسخة العمل.</small></div> :
              <button type="button" className="studio-discovery-entry studio-button" data-discovery-focus={key}
                onClick={event => onChoose(result, event)}>{content}</button>}
            {evidence?.(result)}
          </li>;
        })}
      </ul>}
      {results.length > limit && <button className="studio-button" type="button" onClick={() => onSearch({ ...search, limit: limit + pageSize })}>عرض نتائج إضافية</button>}
    </div>}
  </div>;
}
