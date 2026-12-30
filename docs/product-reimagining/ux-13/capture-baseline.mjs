import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// UX-13 T01 baseline: real mobile/offline audit of the canonical
// dataset before implementation. Measures horizontal overflow, touch
// targets under 44px, 200% text, throttled load, terrain failure,
// keyboard obstruction in the Studio editor and offline reopening.
const [origin, studioOrigin, output] = process.argv.slice(2);
for (const value of [origin, studioOrigin]) assert.match(value ?? "", /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(output, "output directory required");
await mkdir(output, { recursive: true });
const { chromium } = createRequire(import.meta.url)(
  process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM,
  args: ["--enable-unsafe-swiftshader"] });
const receipt = { origin, studioOrigin, captures: [], observations: {} };
const shot = async (page, name) => {
  await page.screenshot({ path: join(output, name + ".png") });
  receipt.captures.push(name + ".png");
};
const probe = () => {
  const small = [];
  for (const el of document.querySelectorAll("button,a,input,select,textarea,summary,[role=button]")) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue;
    const labelRect = el.closest("label")?.getBoundingClientRect();
    if (Math.max(r.height, labelRect?.height ?? 0) < 44) {
      small.push({ label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 36),
        width: Math.round(r.width), height: Math.round(r.height),
        className: (el.className.baseVal ?? el.className ?? "").toString().slice(0, 60) });
    }
  }
  return { overflowX: document.documentElement.scrollWidth - innerWidth,
    dir: document.documentElement.dir, lang: document.documentElement.lang, smallTargets: small };
};

try {
  for (const [width, height] of [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]]) {
    for (const [name, url] of [["visitor", origin + "/"], ["admin", studioOrigin + "/admin"]]) {
      const context = await browser.newContext({ viewport: { width, height }, locale: "ar",
        reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500, serviceWorkers: "block" });
      const page = await context.newPage();
      page.setDefaultTimeout(30_000);
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 90_000 });
      if (name === "visitor") await page.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 }).catch(() => {});
      await page.waitForTimeout(2000);
      receipt.observations[`${name}-${width}x${height}`] = { ...await page.evaluate(probe), errors };
      if (width === 1440 || width === 390) await shot(page, `before-${name}-${width}x${height}`);
      await context.close();
    }
  }

  // Head metadata: viewport-fit, theme colour and manifest decide
  // safe-area insets and installability on phones.
  const headContext = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar" });
  const headPage = await headContext.newPage();
  await headPage.goto(origin + "/", { waitUntil: "domcontentloaded", timeout: 90_000 });
  receipt.observations.head = await headPage.evaluate(() => ({
    viewport: document.querySelector('meta[name="viewport"]')?.content ?? null,
    themeColor: document.querySelector('meta[name="theme-color"]')?.content ?? null,
    manifest: document.querySelector('link[rel="manifest"]')?.getAttribute("href") ?? null,
  }));
  await headContext.close();

  // 200% text at 390px on both routes.
  for (const [name, url] of [["visitor", origin + "/"], ["admin", studioOrigin + "/admin"]]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar",
      reducedMotion: "reduce", isMobile: true, hasTouch: true, serviceWorkers: "block" });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.waitForTimeout(2000);
    await page.addStyleTag({ content: "html{font-size:32px !important}" });
    await page.waitForTimeout(800);
    receipt.observations[`text200-${name}`] = await page.evaluate(probe);
    await context.close();
  }

  // Offline reopening: warm the worker, cut the network, reload.
  const offlineContext = await browser.newContext({ viewport: { width: 390, height: 844 },
    locale: "ar", reducedMotion: "reduce", isMobile: true, hasTouch: true });
  const offlinePage = await offlineContext.newPage();
  offlinePage.setDefaultTimeout(30_000);
  await offlinePage.goto(origin + "/", { waitUntil: "domcontentloaded", timeout: 90_000 });
  await offlinePage.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 }).catch(() => {});
  await offlinePage.waitForFunction(
    () => document.querySelector("[data-offline-ready=true]"), null, { timeout: 60_000 }).catch(() => {});
  receipt.observations.offlineStatusVisibleOnHome = await offlinePage.evaluate(() => {
    const el = document.querySelector(".map-offline-status");
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.top < innerHeight && r.bottom > 0 &&
      getComputedStyle(el).visibility !== "hidden";
  });
  receipt.observations.caches = await offlinePage.evaluate(async () => {
    const out = {};
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      const urls = (await cache.keys()).map(request => new URL(request.url).pathname);
      out[name] = { entries: urls.length, tiles: urls.filter(path => path.includes("/tiles/")).length,
        adminOrDraft: urls.filter(path => path.includes("admin") || path.includes("draft")) };
    }
    return out;
  });
  await offlineContext.setOffline(true);
  await offlinePage.reload({ waitUntil: "domcontentloaded", timeout: 60_000 }).catch(() => {});
  await offlinePage.waitForTimeout(4000);
  receipt.observations.offlineReload = {
    timelineButton: await offlinePage.getByRole("button", { name: /^الخط الزمني والأقاليم/ }).count(),
    banner: await offlinePage.locator("[data-offline-banner]").count(),
    statusText: await offlinePage.locator(".map-offline-status").innerText().catch(() => null),
  };
  await shot(offlinePage, "before-offline-reload-390x844");
  await offlineContext.close();

  // Cold offline first visit (empty cache): the browser error page is
  // the only possible outcome; record it as a known limit.
  const coldContext = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar" });
  const coldPage = await coldContext.newPage();
  await coldContext.setOffline(true);
  receipt.observations.coldOfflineFirstVisit = await coldPage.goto(origin + "/",
    { waitUntil: "domcontentloaded", timeout: 30_000 })
    .then(response => `status ${response?.status()}`)
    .catch(error => error.message.split("\n")[0]);
  await coldContext.close();

  // Throttled load, three runs: 1.6 Mbps, 150 ms latency, 4x CPU.
  receipt.observations.throttled = [];
  for (let run = 0; run < 3; run++) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar",
      isMobile: true, hasTouch: true, serviceWorkers: "block" });
    const page = await context.newPage();
    page.setDefaultTimeout(60_000);
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions",
      { offline: false, latency: 150, downloadThroughput: 200_000, uploadThroughput: 75_000 });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const started = Date.now();
    await page.goto(origin + "/", { waitUntil: "domcontentloaded", timeout: 90_000 });
    const domMs = Date.now() - started;
    await page.locator("[data-raster-status=ready]").waitFor({ timeout: 90_000 }).catch(() => {});
    const resources = await page.evaluate(() => {
      const entries = performance.getEntriesByType("resource");
      const sum = filter => entries.filter(filter).reduce((total, entry) => total + (entry.transferSize || 0), 0);
      return { resources: entries.length, transferBytes: sum(() => true),
        jsBytes: sum(entry => /\.(js|mjs)(\?|$)/.test(entry.name)),
        tileCount: entries.filter(entry => entry.name.includes("/maps/tiles/")).length,
        tileBytes: sum(entry => entry.name.includes("/maps/tiles/")),
        fontBytes: sum(entry => /woff2/.test(entry.name)),
        heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null };
    });
    receipt.observations.throttled.push({ domMs, rasterReadyMs: Date.now() - started, ...resources });
    await context.close();
  }

  // Terrain failure: half and all tiles blocked.
  for (const [name, blockAll] of [["partial", false], ["none", true]]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar",
      reducedMotion: "reduce", isMobile: true, hasTouch: true, serviceWorkers: "block" });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    let count = 0;
    await page.route("**/maps/tiles/**", route =>
      (blockAll || ++count % 2) ? route.abort() : route.continue());
    await page.goto(origin + "/", { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.waitForTimeout(8000);
    receipt.observations[`terrain-${name}`] = {
      rasterStatus: await page.locator("[data-raster-status]").first()
        .getAttribute("data-raster-status").catch(() => null),
      retryVisible: await page.getByRole("button", { name: /إعادة تحميل الخلفية/ }).count(),
    };
    await context.close();
  }

  // Studio keyboard obstruction: focus a long-form textarea, then
  // shrink the viewport the way a software keyboard does.
  const studioContext = await browser.newContext({ viewport: { width: 390, height: 844 },
    locale: "ar", reducedMotion: "reduce", isMobile: true, hasTouch: true, serviceWorkers: "block" });
  const studio = await studioContext.newPage();
  studio.setDefaultTimeout(30_000);
  await studio.goto(studioOrigin + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
  await studio.getByText(/مساحة عمل محلية/).waitFor();
  await studio.waitForTimeout(1500);
  await studio.getByRole("button", { name: "السجلات", exact: true }).first().tap();
  await studio.waitForTimeout(1200);
  const event = studio.locator('.admin-result:visible[data-result-key^="events:"]').first();
  await event.scrollIntoViewIfNeeded();
  await event.tap();
  await studio.waitForTimeout(1800);
  const section = studio.locator("#admin-inspector select").first();
  const options = await section.evaluate(el =>
    [...el.options].filter(option => !option.disabled && option.value).map(option => option.value));
  for (const value of options) {
    await section.selectOption(value);
    await studio.waitForTimeout(700);
    if (await studio.locator("#admin-inspector textarea:visible").count()) break;
  }
  const textarea = studio.locator("#admin-inspector textarea:visible").first();
  await textarea.scrollIntoViewIfNeeded();
  await textarea.tap();
  await studio.waitForTimeout(400);
  await studio.setViewportSize({ width: 390, height: 420 });
  await studio.waitForTimeout(900);
  receipt.observations.keyboardObstruction = await textarea.evaluate(el => {
    const r = el.getBoundingClientRect();
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), innerHeight,
      focused: document.activeElement === el,
      fieldVisible: r.top >= 0 && r.bottom <= innerHeight };
  });
  await shot(studio, "before-admin-keyboard-390x420");
  await studioContext.close();

  await writeFile(join(output, "baseline.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("UX-13 baseline captured:", receipt.captures.join(", "));
  console.log(JSON.stringify(receipt.observations, null, 2).slice(0, 6000));
} finally {
  await browser.close();
}
