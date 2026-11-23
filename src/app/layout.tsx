import type { Metadata } from "next";
import type { ReactNode } from "react";
import localFont from "next/font/local";
import "./globals.css";

const plexArabic = localFont({
  src: [
    { path: "./fonts/IBMPlexSansArabic-Regular.woff2", weight: "400" },
    { path: "./fonts/IBMPlexSansArabic-SemiBold.woff2", weight: "600" },
  ],
  display: "swap",
  variable: "--font-plex-arabic",
});

export const metadata: Metadata = {
  title: { default: "استوديو الخرائط التاريخية", template: "%s | استوديو الخرائط التاريخية" },
  description: "مساحة لإعداد الخرائط التاريخية ومعاينتها.",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // Browser extensions can add attributes to the document before React hydrates.
    <html lang="ar" dir="rtl" className={plexArabic.variable} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
