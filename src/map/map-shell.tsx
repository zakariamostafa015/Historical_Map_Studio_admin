import { PublicMapWorkspace } from "./public-map-workspace";

export function MapShell() {
  return (
    <section className="map-sheet" aria-labelledby="map-title">
      <h1 id="map-title">معاينة الخريطة</h1>
      <PublicMapWorkspace />
    </section>
  );
}
