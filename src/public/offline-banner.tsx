"use client";

import { useEffect, useState } from "react";

/**
 * Which offline banner the visitor sees outside the settings panel:
 * "offline" while the device has no connection, "stale" when the
 * saved snapshot is on screen but the network is back (offer a
 * refresh), and null when the live publication is showing.
 */
export function offlineBannerKind(online: boolean, savedSnapshot: boolean): "offline" | "stale" | null {
  if (!online) return "offline";
  return savedSnapshot ? "stale" : null;
}

/**
 * Always-visible offline notice. The detailed readiness status lives
 * in the settings panel; this banner is what a phone visitor actually
 * sees when connectivity drops or a saved snapshot is being shown.
 */
export function OfflineBanner({ savedSnapshot, onRefresh }: {
  savedSnapshot: boolean;
  onRefresh: () => void;
}) {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  const kind = offlineBannerKind(online, savedSnapshot);
  if (!kind) return null;
  return <div className="map-offline-banner" data-offline-banner={kind}>
    <p role="status">{kind === "offline"
      ? "أنت غير متصل. تُعرض النسخة المحفوظة والتضاريس المتاحة."
      : "تُعرض النسخة المحفوظة. عاد الاتصال؛ حدّث لعرض أحدث نشر."}</p>
    {kind === "stale" && <button type="button" className="map-action" onClick={onRefresh}>
      تحديث السجلات</button>}
  </div>;
}

