"use client";

import { X } from "lucide-react";
import { useDeferredValue, useMemo, useRef, type MouseEvent, type ReactNode, type Ref } from "react";
import { buildDiscoveryIndex, discoveryKinds, discoveryPeriods, discoveryQueryLimit, initialDiscoverySearch, searchDiscovery,
  type DiscoveryIndex, type DiscoveryResult, type DiscoverySearchState, type DiscoverySource } from "../domain/discovery";
import type { HistoricalYear } from "../domain/historical-year";
import { historicalDateText } from "../domain/history-presentation";

const labels = { character: "شخصية", event: "حدث", place: "موقع", region: "إقليم", period: "فترة", journey: "رحلة", family: "قرابة" };
const pageSize = initialDiscoverySearch.limit;

export function DiscoverySearch({ source, search, onSearch, year, onChoose, canChoose, evidence, input, preparedIndex,
  label = "البحث في السجلات التاريخية", placeholder }: {
  source: DiscoverySource; search: DiscoverySearchState; onSearch: (value: DiscoverySearchState) => void;
  year?: HistoricalYear; label?: string; placeholder?: string; input?: Ref<HTMLInputElement>; preparedIndex?: DiscoveryIndex;
  onChoose: (result: DiscoveryResult, event: MouseEvent<HTMLButtonElement>) => void;
  canChoose?: (result: DiscoveryResult) => boolean;
  evidence?: (result: DiscoveryResult) => ReactNode;
}) {
  const { query, currentOnly, limit, kind, period } = search;
  const term = useDeferredValue(query);
  const hasSearch = !!term.trim() || !!kind || !!period;
  const busy = query !== term;
  const { dataset, revision, scope } = source;
  const index = useMemo(() => hasSearch ? preparedIndex ?? buildDiscoveryIndex({ dataset, revision, scope }) : undefined,
    [dataset, revision, scope, hasSearch, preparedIndex]);
  const results = useMemo(() => index ? searchDiscovery(index, term, { year, currentOnly, kind, period }) : [],
    [index, term, year, currentOnly, kind, period]);
  const searchRoot = useRef<HTMLDivElement>(null);
  return <div className="studio-discovery" ref={searchRoot} onKeyDown={event => {
    if (busy || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.nativeEvent.isComposing) return;
    const field = searchRoot.current?.querySelector<HTMLInputElement>("input[type=search]");
    const buttons = Array.from(searchRoot.current?.querySelectorAll<HTMLButtonElement>(".studio-discovery-entry") ?? []);
    if (!field || !buttons.length) return;
    const current = buttons.indexOf(event.target as HTMLButtonElement);
    if (event.target !== field && current < 0) return;
    if (event.target === field && event.key === "Enter") {
      event.preventDefault();
      buttons[0].click();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (event.target === field) buttons[event.key === "ArrowDown" ? 0 : buttons.length - 1].focus();
      else (buttons[current + (event.key === "ArrowDown" ? 1 : -1)] ?? field).focus();
    }
  }}>
    <div className="studio-discovery-query">
      <label>{label}
        <input type="search" dir="auto" placeholder={placeholder} value={query} maxLength={discoveryQueryLimit}
          data-discovery-focus="search" ref={input}
          onChange={event => onSearch({ ...search, query: event.target.value, limit: pageSize })} />
      </label>
      {placeholder && query && <button type="button" className="map-action studio-button-icon" aria-label="مسح البحث"
        onClick={() => {
          onSearch({ ...search, query: "", limit: pageSize });
          searchRoot.current?.querySelector<HTMLInputElement>("input[type=search]")?.focus();
        }}><X aria-hidden="true" /></button>}
    </div>
    <div className="studio-discovery-filters">
      <label>نوع السجل
        <select value={kind ?? ""} data-discovery-focus="kind" onChange={event => onSearch({ ...search, limit: pageSize,
          kind: discoveryKinds.find(value => value === event.target.value) })}>
          <option value="">جميع الأنواع</option>
          {discoveryKinds.map(value => <option key={value} value={value}>{labels[value]}</option>)}
        </select>
      </label>
      <label>الحقبة التاريخية
        <select value={period ?? ""} data-discovery-focus="period" onChange={event => onSearch({ ...search, limit: pageSize,
          period: discoveryPeriods.find(value => value.id === event.target.value)?.id })}>
          <option value="">جميع الحقب</option>
          {discoveryPeriods.map(value => <option key={value.id} value={value.id}>{value.label}</option>)}
        </select>
      </label>
    </div>
    {period && <p className="map-location-alt">يعتمد الترشيح على السنوات المعروفة. قد تتداخل سنوات الانتقال.</p>}
    {!!year && <label className="studio-discovery-year">
      <input type="checkbox" checked={currentOnly} onChange={event => onSearch({ ...search, currentOnly: event.target.checked, limit: pageSize })} /> السنة الحالية فقط
    </label>}
    {(!!query.trim() || !!kind || !!period) && <div aria-busy={busy}>
      <p role="status">{busy ? "جارٍ تحديث النتائج…" : results.length ? `النتائج: ${results.length}` : "لا توجد سجلات مطابقة."}</p>
      {!busy && !results.length && (kind || period) && <button className="studio-button" type="button"
        onClick={() => onSearch({ ...initialDiscoverySearch, query, currentOnly })}>إزالة عوامل التصفية</button>}
      {!busy && results.length > 0 && <ul className="studio-discovery-results">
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
      {!busy && results.length > limit && <button className="studio-button" type="button" onClick={() => onSearch({ ...search, limit: limit + pageSize })}>عرض نتائج إضافية</button>}
    </div>}
  </div>;
}
