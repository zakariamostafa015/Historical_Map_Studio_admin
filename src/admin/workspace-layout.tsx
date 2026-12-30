"use client";

import { ChevronsLeftRight, Minus, Plus, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type FocusEvent, type ReactNode, type RefObject } from "react";

const compactLayout = "(max-width: 959px)";
const getCompact = () => window.matchMedia(compactLayout).matches;
const getDesktop = () => false;

function subscribeCompact(update: () => void) {
  const media = window.matchMedia(compactLayout);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

export function useCompactAdmin() {
  return useSyncExternalStore(subscribeCompact, getCompact, getDesktop);
}


function revealPanelFocus(event: FocusEvent<HTMLDivElement>) {
  const { currentTarget: body, target } = event;
  if (!(target instanceof HTMLElement) || target.closest(".admin-primary-actions") ||
      target.matches("[data-biography-selected]") || "restoringEditor" in body.dataset) return;

  const stickyActions = body.querySelector<HTMLElement>(".admin-primary-actions");
  if (!stickyActions) return;

  requestAnimationFrame(() => {
    if (document.activeElement !== target || !stickyActions.isConnected) return;
    const field = target.getBoundingClientRect();
    const panel = body.getBoundingClientRect();
    const actions = stickyActions.getBoundingClientRect();
    const focusSpace = 5;
    const fieldContext = target.matches("input, select, textarea") ? 64 : focusSpace;
    const actionsAtTop = stickyActions.classList.contains("admin-primary-actions-top");
    const top = actionsAtTop ? Math.max(panel.top, actions.bottom) : panel.top;
    const bottom = actionsAtTop ? panel.bottom : Math.min(panel.bottom, actions.top);

    if (field.height > bottom - top - 2 * focusSpace) {
      if (field.top < top + focusSpace || field.top > bottom - focusSpace) body.scrollBy(0, field.top - top - focusSpace);
    } else if (field.top < top + focusSpace) {
      body.scrollBy(0, field.top - top - focusSpace);
    } else if (field.bottom > bottom - fieldContext) {
      body.scrollBy(0, field.bottom - bottom + fieldContext);
    }
  });
}

export type AdminPane = "browser" | "inspector";
export type PaneSize = { value: number; min: number; max: number; step: number; change: (value: number) => void };

export function useAdminPanelSize(layout: RefObject<HTMLDivElement | null>) {
  const [measure, setMeasure] = useState({ width: 0, rem: 16 });
  const [preferred, setPreferred] = useState({ browser: 20, inspector: 34 });

  useEffect(() => {
    const element = layout.current;
    if (!element) return;
    const resize = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
      setMeasure(previous => previous.width === width && previous.rem === rem ? previous : { width, rem });
    });
    resize.observe(element);
    return () => resize.disconnect();
  }, [layout]);

  const { width, rem } = measure;
  const mapMin = 24;
  const browserMin = 18;
  const inspectorMin = 26;
  const divider = 1.5;
  const capacity = width ? width / rem : 84;
  const wide = width / rem >= browserMin + inspectorMin + mapMin + 2 * divider && width > 0;
  function sizes(browser: boolean, inspector: boolean): Record<AdminPane, PaneSize> {
    const split = browser && inspector;
    const space = capacity - mapMin - divider * (split ? 2 : 1);
    const browserMax = Math.max(browserMin, Math.min(28, space - (split ? inspectorMin : 0)));
    const browserWidth = Math.min(browserMax, preferred.browser);
    const inspectorMax = Math.max(inspectorMin, Math.min(44, space - (split ? browserWidth : 0)));
    const inspectorWidth = Math.min(inspectorMax, preferred.inspector);
    const bounds = { browser: [browserMin, split ? Math.min(browserMax, space - inspectorWidth) : browserMax, browserWidth],
      inspector: [inspectorMin, inspectorMax, inspectorWidth] };
    function pane(id: AdminPane): PaneSize {
      const [min, max, value] = bounds[id];
      return { min: min * rem, max: max * rem, value: value * rem, step: rem,
        change: next => setPreferred(previous => ({ ...previous, [id]: Math.min(max, Math.max(min, next / rem)) })) };
    }
    return { browser: pane("browser"), inspector: pane("inspector") };
  }
  return { wide, sizes, cramped: width > 0 && capacity < inspectorMin + mapMin + divider };
}

export function PaneDivider({ title, controls, size }: { title: string; controls: string; size: PaneSize }) {
  const drag = useRef<{ x: number; width: number; direction: number } | null>(null);
  return <div className="admin-divider" role="separator" tabIndex={0}
    aria-label={"عرض " + title} aria-controls={controls} aria-orientation="vertical"
    aria-valuemin={Math.round(size.min)} aria-valuemax={Math.round(size.max)}
    aria-valuenow={Math.round(size.value)} aria-valuetext={Math.round(size.value) + " بكسل"}
    onKeyDown={event => {
      const direction = getComputedStyle(event.currentTarget).direction === "rtl" ? -1 : 1;
      const next = { ArrowLeft: size.value - direction * size.step, ArrowRight: size.value + direction * size.step,
        Home: size.min, End: size.max }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      size.change(next);
    }}
    onPointerDown={event => {
      if (event.button !== 0) return;
      const element = event.currentTarget;
      drag.current = { x: event.clientX, width: size.value, direction: getComputedStyle(element).direction === "rtl" ? -1 : 1 };
      element.setPointerCapture(event.pointerId);
    }}
    onPointerMove={event => {
      const active = drag.current;
      if (active) size.change(active.width + (event.clientX - active.x) * active.direction);
    }}
    onLostPointerCapture={() => { drag.current = null; }}>
    <ChevronsLeftRight aria-hidden="true" />
  </div>;
}

export function WorkspacePanel({ id, title, visible, onClose, children, size }: {
  id: "admin-browser" | "admin-inspector";
  title: string;
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  size?: PaneSize;
}) {
  const titleId = id + "-title";
  return <aside id={id} className={"admin-panel " + id} hidden={!visible} aria-labelledby={titleId}>
    <header className="admin-panel-header">
      <h2 id={titleId} tabIndex={-1}>{title}</h2>
      <div className="admin-panel-actions">
        {size && size.max > size.min && <>
          <button type="button" className="admin-icon-button" aria-label={"تضييق " + title} disabled={size.value <= size.min}
            onClick={() => size.change(size.value - size.step)}><Minus aria-hidden="true" /></button>
          <button type="button" className="admin-icon-button" aria-label={"توسيع " + title} disabled={size.value >= size.max}
            onClick={() => size.change(size.value + size.step)}><Plus aria-hidden="true" /></button>
        </>}
        <button type="button" className="admin-icon-button" onClick={onClose} aria-label={"إغلاق " + title}>
          <X aria-hidden="true" />
        </button>
      </div>
    </header>
    <div className="admin-panel-body" onFocus={revealPanelFocus}>{children}</div>
  </aside>;
}
