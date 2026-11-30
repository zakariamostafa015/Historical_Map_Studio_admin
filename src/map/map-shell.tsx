import { PublicMapWorkspace } from "./public-map-workspace";

export function MapShell() {
  return (
    <section className="map-sheet" aria-labelledby="map-title">
      <PublicMapWorkspace />
    </section>
  );
}
