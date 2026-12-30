"use client";

import { useEffect, useState } from "react";
import { loadMapLibre } from "../map/studio-map";
import { loadComparisonPanel, loadDiscoverySearch, loadFamilyPanel, loadHistoryPanels, loadJourneyStory, loadLocationList,
  loadLocationPanels, loadRegionList, loadRegionPanels, loadRouteDirectory } from "./load-public-panels";

type OfflineState = { ready: true; terrain: number } | { ready: false; previous?: boolean };
const workerPath = "/maps/vendor/studio-offline-worker.js";

function allowInstall(worker: ServiceWorker) {
  if (worker.state !== "installing") return Promise.resolve();
  return new Promise<void>(resolve => {
    function changed() {
      if (worker.state === "installing") return;
      worker.removeEventListener("statechange", changed);
      resolve();
    }
    worker.addEventListener("statechange", changed);
  });
}

async function prepareOfflineMap(signal: AbortSignal): Promise<OfflineState> {
  if (!window.isSecureContext || !navigator.serviceWorker || !("caches" in window)) return { ready: false };
  const registration = await navigator.serviceWorker.register(workerPath, { scope: "/", updateViaCache: "none" });
  if (navigator.onLine && registration.active && !registration.installing) {
    await registration.update().catch(() => {});
  }
  const next = registration.installing;
  if (next) await allowInstall(next);
  const worker = registration.waiting ?? registration.active ?? (await navigator.serviceWorker.ready).active;
  if (!worker) return { ready: false };

  const [mapLibre] = await Promise.all([loadMapLibre(), loadHistoryPanels(), loadFamilyPanel(), loadComparisonPanel(), loadJourneyStory(),
    loadLocationList(), loadLocationPanels(), loadRegionList(), loadRegionPanels(), loadRouteDirectory(), loadDiscoverySearch(), document.fonts.ready]);
  signal.throwIfAborted();
  const paths = new Set(performance.getEntriesByType("resource").map(resource => {
    const url = new URL(resource.name, location.href);
    return url.origin === location.origin ? url.pathname + url.search : "";
  }).filter(path => path.startsWith("/_next/static/") || path.startsWith("/maps/tiles/natural-earth-ii/")));
  for (const element of document.querySelectorAll<HTMLLinkElement | HTMLScriptElement>("link[href],script[src]")) {
    const url = new URL(element instanceof HTMLScriptElement ? element.src : element.href, location.href);
    if (url.origin === location.origin && (url.pathname.startsWith("/_next/static/") ||
        url.pathname === "/icon.svg" || url.pathname === "/manifest.webmanifest")) {
      paths.add(url.pathname + url.search);
    }
  }
  paths.add(`/maps/vendor/maplibre-gl-worker.mjs?v=${mapLibre.getVersion()}`);

  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timeout = window.setTimeout(abort, 30_000);
    function cleanup() {
      window.clearTimeout(timeout);
      signal.removeEventListener("abort", abort);
      channel.port1.close();
    }
    function abort() {
      cleanup();
      reject(new Error("Offline preparation interrupted"));
    }
    signal.addEventListener("abort", abort, { once: true });
    channel.port1.onmessage = event => { cleanup(); resolve(event.data as OfflineState); };
    try { worker.postMessage({ assets: [...paths] }, [channel.port2]); }
    catch (error) { cleanup(); reject(error); }
  });
}

export function OfflineMapStatus() {
  const [state, setState] = useState<OfflineState>();
  const [offline, setOffline] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    const request = new AbortController();
    function prepare() {
      setOffline(!navigator.onLine);
      void prepareOfflineMap(request.signal).then(result => {
        if (!request.signal.aborted) setState(result);
      }, () => {
        if (!request.signal.aborted) setState(previous => previous?.ready ? previous : { ready: false });
      });
    }
    function disconnected() { setOffline(true); }
    const cancel = "requestIdleCallback" in window
      ? (() => { const idle = requestIdleCallback(prepare, { timeout: 2500 }); return () => cancelIdleCallback(idle); })()
      : (() => { const timer = setTimeout(prepare, 800); return () => clearTimeout(timer); })();
    window.addEventListener("online", prepare);
    window.addEventListener("offline", disconnected);
    return () => {
      request.abort();
      cancel();
      window.removeEventListener("online", prepare);
      window.removeEventListener("offline", disconnected);
    };
  }, [attempt]);

  if (process.env.NODE_ENV !== "production" || (!state && !offline)) return null;
  return <div className="map-offline-status" data-offline-ready={state?.ready ? "true" : "false"}>
    <p role="status">{offline ? "أنت غير متصل. تُعرض البيانات المحفوظة والتضاريس المتاحة."
      : state?.ready ? (state.terrain ? "الخريطة جاهزة للفتح دون اتصال." : "السجلات جاهزة دون اتصال. لم تُحفظ تضاريس بعد.")
        : state?.previous ? "النسخة السابقة متاحة دون اتصال. تعذّر تجهيز التحديث."
          : "تعذّر تجهيز الخريطة للاستخدام دون اتصال."}</p>
    {!offline && state && !state.ready && <button type="button" className="map-action"
      onClick={() => { setState(undefined); setAttempt(value => value + 1); }}>إعادة تجهيز الخريطة</button>}
  </div>;
}
