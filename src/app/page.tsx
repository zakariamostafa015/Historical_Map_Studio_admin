import { Visitor } from "@/redesign/visitor";
import { visitorData } from "@/redesign/dto";
import "maplibre-gl/dist/maplibre-gl.css";

export default function MapPage() {
  return (
    <>
      <a className="skip-link" href="#workspace">انتقل إلى المحتوى</a>
      <main id="workspace" tabIndex={-1}>
        <h1 className="family-sr-only">خريطة العهدين المكي والمدني</h1>
        <Visitor data={visitorData()} />
      </main>
    </>
  );
}
