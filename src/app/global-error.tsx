"use client";

import StudioError from "./error";
import "./globals.css";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <body><StudioError reset={reset} /></body>
    </html>
  );
}
