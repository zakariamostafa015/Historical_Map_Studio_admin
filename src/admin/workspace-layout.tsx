"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore, type FocusEvent, type ReactNode } from "react";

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
  if (!(target instanceof HTMLElement) || target.closest(".admin-primary-actions")) return;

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

    if (field.top < top + focusSpace) {
      body.scrollBy(0, field.top - top - focusSpace);
    } else if (field.bottom > bottom - fieldContext) {
      body.scrollBy(0, field.bottom - bottom + fieldContext);
    }
  });
}

export function WorkspacePanel({ id, title, compact, onClose, children, focusKey }: {
  id: "admin-browser" | "admin-inspector";
  title: string;
  compact: boolean;
  onClose: () => void;
  children: ReactNode;
  focusKey?: string | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const sheet = dialog.current;
    if (compact && sheet && !sheet.open) sheet.showModal();
    return () => { if (sheet?.open) sheet.close(); };
  }, [compact]);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [compact, title, focusKey]);

  const titleId = `${id}-title`;
  const body = (
    <>
      <header className="admin-panel-header">
        <h2 id={titleId} tabIndex={-1} ref={heading}>{title}</h2>
        <button type="button" className="admin-icon-button" onClick={onClose} aria-label={`إغلاق ${title}`}>
          <X aria-hidden="true" />
        </button>
      </header>
      <div className="admin-panel-body" onFocus={revealPanelFocus}>{children}</div>
    </>
  );

  if (compact) {
    return (
      <dialog id={id} className="admin-panel admin-bottom-sheet" ref={dialog} aria-labelledby={titleId}
        onCancel={event => { event.preventDefault(); onClose(); }}>
        {body}
      </dialog>
    );
  }
  return <aside id={id} className={`admin-panel ${id}`} aria-labelledby={titleId}>{body}</aside>;
}
