/* global studioRelease */
const prefix = "studio-public-";
const cacheName = prefix + studioRelease.build;
const readyPath = "/.studio-offline-ready";
const snapshotPath = "/api/studio-data?snapshot=published&acceptDataset=7";
const tiles = new Set(studioRelease.tiles);
let preparing;

function localPath(input) {
  const url = new URL(input, self.location.origin);
  return url.origin === self.location.origin ? url.pathname + url.search : "";
}

function publicAsset(path) {
  return /^\/icon\.svg(?:\?[\w.-]+)?$/.test(path) || /^\/_next\/static\/[\w./~-]+\.(?:js|css|woff2)(?:\?dpl=[\w-]+)?$/.test(path) ||
    /^\/maps\/vendor\/maplibre-gl-worker\.mjs\?v=[\d.]+$/.test(path);
}

async function getReadyCache(name) {
  if (!await caches.has(name)) return;
  const cache = await caches.open(name);
  return await cache.match(readyPath) ? cache : undefined;
}

async function cached(path, allowPrevious = true) {
  const current = await getReadyCache(cacheName);
  const match = await current?.match(path);
  if (match || !allowPrevious) return match;
  const names = (await caches.keys()).filter(name => name.startsWith(prefix) && name !== cacheName).reverse();
  for (const name of names) {
    const cache = await getReadyCache(name);
    const match = await cache?.match(path);
    if (match) return match;
  }
}

async function save(cache, path, { optional = false, observedAssets } = {}) {
  const response = await fetch(path, { credentials: "same-origin", redirect: "error",
    cache: path === "/" || path === snapshotPath ? "no-cache" : "default" });
  if (!response.ok) {
    if (optional) return false;
    throw new Error("Required public resource unavailable");
  }
  if (path === snapshotPath && (response.headers.get("X-Studio-Public-Snapshot") !== "1" ||
      response.headers.has("X-Studio-Dataset-Projection"))) {
    throw new Error("A production snapshot was expected");
  }
  if (path === "/") {
    const bytes = await response.clone().arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
    if (hex !== studioRelease.shell) throw new Error("The public page changed during preparation");
    const html = new TextDecoder().decode(bytes);
    const declared = [...html.matchAll(/(?:src|href)="([^"]+)"/g)]
      .map(match => localPath(match[1].replaceAll("&amp;", "&"))).filter(publicAsset);
    if (declared.some(asset => !observedAssets.has(asset))) throw new Error("Reload to prepare the new public page");
  }
  await cache.put(path, response);
  return true;
}

async function terrainCount(cache) {
  return (await cache.keys()).filter(request => tiles.has(localPath(request.url))).length;
}

async function prepare(paths) {
  // Each input is a resource observed by the public document. The list excludes
  // page/API routes and other origins, and terrain is limited to the release manifest.
  const assets = [...new Set(paths.filter(path => typeof path === "string" && publicAsset(path)))];
  const viewedTiles = [...new Set(paths.filter(path => typeof path === "string" && tiles.has(path)))];
  const cache = await caches.open(cacheName);
  if (!await cache.match(readyPath)) {
    if (!assets.some(path => path.startsWith("/_next/static/")) || !assets.some(path => path.startsWith("/maps/vendor/"))) {
      throw new Error("The public page has not finished loading");
    }
    await Promise.all([save(cache, "/", { observedAssets: new Set(assets) }), save(cache, snapshotPath),
      ...assets.map(path => save(cache, path))]);
    await cache.put(readyPath, new Response(studioRelease.build));
  }
  await Promise.allSettled(viewedTiles.map(async path => {
    if (!await cache.match(path)) await save(cache, path, { optional: true });
  }));

  const older = (await caches.keys()).filter(name => name.startsWith(prefix) && name !== cacheName).reverse();
  let keptPrevious = false;
  for (const name of older) {
    if (!keptPrevious && await getReadyCache(name)) keptPrevious = true;
    else await caches.delete(name);
  }
  return { ready: true, terrain: await terrainCount(cache) };
}

self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("message", event => {
  const reply = event.ports[0];
  const assets = event.data?.assets;
  if (!reply || !event.source || localPath(event.source.url) !== "/" || !Array.isArray(assets) || assets.length > 250) return;
  preparing ??= prepare(assets).finally(() => { preparing = undefined; });
  event.waitUntil(preparing.then(async result => {
    await self.skipWaiting();
    reply.postMessage(result);
  }, async () => {
    const previous = await cached("/");
    reply.postMessage({ ready: false, previous: !!previous });
  }));
});

async function networkFirst(request, path) {
  async function fallback() {
    const value = await cached(path);
    if (!value || path !== snapshotPath) return value;
    const headers = new Headers(value.headers);
    headers.set("X-Studio-Offline-Snapshot", "1");
    return new Response(value.body, { status: value.status, headers });
  }
  try {
    const response = await fetch(request);
    if (response.status < 500) return response;
    return await fallback() ?? response;
  } catch {
    return await fallback() ?? Response.error();
  }
}

async function fromPublicMap(event, path) {
  const client = event.clientId && await self.clients.get(event.clientId);
  if (!client || localPath(client.url) !== "/") return fetch(event.request);
  if (path === snapshotPath) return networkFirst(event.request, path);
  const saved = await cached(path);
  if (saved) return saved;
  const response = await fetch(event.request);
  if (tiles.has(path) && response.ok && !response.redirected && response.headers.get("content-type")?.startsWith("image/webp")) {
    const cache = await caches.open(cacheName);
    await cache.put(path, response.clone()).catch(() => {});
  }
  return response;
}

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const path = localPath(event.request.url);
  if (path === "/" && event.request.mode === "navigate") event.respondWith(networkFirst(event.request, path));
  else if (path === snapshotPath || publicAsset(path) || tiles.has(path)) event.respondWith(fromPublicMap(event, path));
});
