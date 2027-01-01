import { JourneyVisitor } from "@/journey/visitor";
import { journeyData } from "@/journey/server-data";
import "maplibre-gl/dist/maplibre-gl.css";

// 2027 journey redesign (owner-approved prototype): the visitor surface is
// now the character event-timeline map. The previous map-shell code is
// retained in src/public + src/map (not deleted) — see docs/journey-2027/.
export default function MapPage() {
  return <JourneyVisitor data={journeyData()} />;
}
