"use client";

import StudioError from "./error";
import "./globals.css";

export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body><StudioError retry={retry} /></body>
    </html>
  );
}
