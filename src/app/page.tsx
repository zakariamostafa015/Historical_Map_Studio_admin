import { MapShell } from "@/public/map-shell";
import { editorOrigin } from "@/services/studio/editor-origin";
import { StudioShell } from "./studio-shell";
import "maplibre-gl/dist/maplibre-gl.css";
import "@/map/map-workspace.css";

export default function MapPage() {
  const localDemoOrigin = editorOrigin(process.env.NODE_ENV, process.env.STUDIO_LOCAL_EDITOR_PORT);
  const isolatedDemo = !!localDemoOrigin && !!process.env.STUDIO_ATLAS_DEMO_ROOT;
  return <StudioShell current="map"><MapShell localDemoOrigin={localDemoOrigin} isolatedDemo={isolatedDemo} /></StudioShell>;
}
