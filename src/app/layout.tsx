import type { Metadata, Viewport } from "next";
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

// viewportFit "cover" is what makes env(safe-area-inset-*) report real
// insets on notched phones; the dock and Studio footer already pad for
// them. themeColor matches the masthead forest green.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#163832",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    // Browser extensions can add attributes to the document before React hydrates.
    <html lang="ar" dir="rtl" className={plexArabic.variable} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
