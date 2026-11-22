import Link from "next/link";
import { Compass } from "lucide-react";
import type { ReactNode } from "react";

export function StudioShell({ current, children }: {
  current: "map" | "admin";
  children: ReactNode;
}) {
  return (
    <>
      <a className="skip-link" href="#workspace">انتقل إلى المحتوى</a>
      <header className="masthead">
        <span className="wordmark"><Compass aria-hidden="true" />استوديو الخرائط التاريخية</span>
        <nav aria-label="التنقل الرئيسي">
          <Link prefetch={false} href="/" aria-current={current === "map" ? "page" : undefined}>الخريطة</Link>
          <Link prefetch={false} href="/admin" aria-current={current === "admin" ? "page" : undefined}>الإدارة</Link>
        </nav>
      </header>
      <main id="workspace" tabIndex={-1}>{children}</main>
    </>
  );
}
