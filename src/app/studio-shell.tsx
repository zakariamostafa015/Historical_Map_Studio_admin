import { Compass } from "lucide-react";
import type { ReactNode } from "react";

export function StudioShell({ current, children }: {
  current: "map" | "admin";
  children: ReactNode;
}) {
  return (
    <>
      <a className="skip-link" href="#workspace">انتقل إلى المحتوى</a>
      <header className={current === "admin" ? "masthead masthead-admin" : "masthead"}>
        <span className="wordmark"><Compass aria-hidden="true" />استوديو الخرائط التاريخية</span>
        <nav aria-label="التنقل الرئيسي">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- Document navigation lets the browser guard a dirty editor. */}
          <a href="/" aria-current={current === "map" ? "page" : undefined}>الخريطة</a>
          <a href="/admin" aria-current={current === "admin" ? "page" : undefined}>الإدارة</a>
        </nav>
      </header>
      <main id="workspace" tabIndex={-1}>{children}</main>
    </>
  );
}
