import type { MetadataRoute } from "next";

// Installable identity for the public atlas. The offline worker caches
// this manifest with the public shell; it names no private surface and
// start_url is the public route only.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "استوديو الخرائط التاريخية",
    short_name: "الخرائط التاريخية",
    description: "مستكشف التاريخ الإسلامي: الأشخاص والأماكن والأحداث وشواهدها على الخريطة.",
    lang: "ar",
    dir: "rtl",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7f5ef",
    theme_color: "#163832",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
