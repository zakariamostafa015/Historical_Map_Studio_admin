import { MapShell } from "@/map/map-shell";
import { StudioShell } from "./studio-shell";
import "maplibre-gl/dist/maplibre-gl.css";
import "@/map/map-workspace.css";

export default function MapPage() {
  return <StudioShell current="map"><MapShell /></StudioShell>;
}
