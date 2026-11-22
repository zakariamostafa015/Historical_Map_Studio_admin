import { Map as MapIcon } from "lucide-react";

export function MapShell() {
  return (
    <section className="sheet map-sheet" aria-labelledby="map-title">
      <div className="empty-state">
        <MapIcon className="state-icon" aria-hidden="true" />
        <h1 id="map-title">معاينة الخريطة</h1>
        <p>ستظهر الخريطة هنا بعد اعتماد طبقة الأساس.</p>
      </div>
    </section>
  );
}
