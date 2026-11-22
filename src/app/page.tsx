import { MapShell } from "@/map/map-shell";
import { StudioShell } from "./studio-shell";

export default function MapPage() {
  return <StudioShell current="map"><MapShell /></StudioShell>;
}
