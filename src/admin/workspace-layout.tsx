"use client";

import { X } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";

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
      <div className="admin-panel-body">{children}</div>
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
