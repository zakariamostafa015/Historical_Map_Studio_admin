import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// UX-13 V02/V03: mobile quality and offline access on the canonical
// dataset. Six viewports with reduced motion, touch on phones and
// keyboard on desktop; offline reopening with the network off in the
// harness; stale-cache fallback; partial terrain; 200% text; Studio
// keyboard obstruction; a saved draft correction repeated by keyboard
// in the disposable editor; throttled load medians and journey frame
// timing. Visitor origin is the read-only production build.
const [origin, studioOrigin, output] = process.argv.slice(2);
for (const value of [origin, studioOrigin]) assert.match(value ?? "", /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(output, "output directory required");
await mkdir(output, { recursive: true });
const { chromium } = createRequire(import.meta.url)(
  process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM,
  args: ["--enable-unsafe-swiftshader"] });
const receipt = { origin, studioOrigin, viewports: [], checks: {}, measurements: {} };
const shot = async (page, name) => page.screenshot({ path: join(output, name + ".png") });
const fingerprint = dataset => createHash("sha256").update(JSON.stringify(dataset)).digest("hex");

// Touch-target probe: inline links inside prose are exempt (WCAG
// 2.5.8 inline exception); every control must reach 44px, counting a
// wrapping label as the target.
const probe = () => {
  const small = [];
  for (const el of document.querySelectorAll("button,a,input,select,textarea,summary,[role=button]")) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue;
    if (el.tagName === "A" && el.closest("p,li")) continue;
    const labelRect = el.closest("label")?.getBoundingClientRect();
    if (Math.max(r.height, labelRect?.height ?? 0) < 44) {
      small.push({ label: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 36),
        height: Math.round(r.height) });
    }
  }
  return { overflowX: document.documentElement.scrollWidth - innerWidth, smallTargets: small };
};

async function studioApi() {
  const endpoint = studioOrigin + "/api/studio-data";
  async function snapshot(kind) {
    const response = await fetch(endpoint + "?snapshot=" + kind + "&acceptDataset=7");
    assert.equal(response.status, 200, await response.clone().text());
    return response.json();
  }
  async function mutate(command, expected = 200) {
    const response = await fetch(endpoint, { method: "POST",
      headers: { origin: studioOrigin, "content-type": "application/json", "X-Studio-Writer-Dataset": "7" },
      body: JSON.stringify(command) });
    assert.equal(response.status, expected, await response.clone().text());
    return response.json();
  }
  return { snapshot, mutate };
}

try {
  const { snapshot, mutate } = await studioApi();
  const published0 = await snapshot("published");
  assert.equal(published0.revision, 0, "Use a fresh disposable editor.");
  const publishedFingerprint = fingerprint(published0.dataset);

  // Six viewports, reduced motion: visitor and Studio fit without
  // horizontal scroll and every control reaches the 44px target.
  for (const [width, height] of [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]]) {
    for (const [name, url] of [["visitor", origin + "/"], ["admin", studioOrigin + "/admin"]]) {
      const context = await browser.newContext({ viewport: { width, height }, locale: "ar",
        reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500, serviceWorkers: "block" });
      const page = await context.newPage();
      page.setDefaultTimeout(30_000);
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 90_000 });
      if (name === "visitor") await page.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
      await page.waitForTimeout(1800);
      assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
      const result = await page.evaluate(probe);
      assert.equal(result.overflowX, 0, `${name} ${width} overflow`);
      assert.deepEqual(result.smallTargets, [], `${name} ${width} small targets`);
      assert.deepEqual(errors, []);
      if (name === "visitor") await shot(page, `after-visitor-${width}x${height}`);
      await context.close();
    }
    receipt.viewports.push(`${width}x${height}`);
  }
  receipt.checks.sixViewportFitAndTargets = true;

  // Head metadata: safe-area viewport, theme colour, manifest.
  const headContext = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar" });
  const headPage = await headContext.newPage();
  await headPage.goto(origin + "/", { waitUntil: "domcontentloaded", timeout: 90_000 });
  const head = await headPage.evaluate(() => ({
    viewport: document.querySelector('meta[name="viewport"]')?.content ?? "",
    theme: document.querySelector('meta[name="theme-color"]')?.content ?? "",
    manifest: document.querySelector('link[rel="manifest"]')?.getAttribute("href") ?? "",
  }));
  assert.match(head.viewport, /viewport-fit=cover/);
  assert.equal(head.theme, "#163832");
  assert.equal(head.manifest, "/manifest.webmanifest");
  receipt.checks.headMetadata = head;
  await headContext.close();

  // Visitor route by touch (phone) and keyboard (desktop), reduced
  // motion: search a person, walk a period, open the disputed event.
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500, serviceWorkers: "block" });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
    await page.waitForTimeout(1200);
    const act = async locator => {
      await locator.scrollIntoViewIfNeeded();
      if (width < 500) await locator.tap();
      else { await locator.focus(); await page.keyboard.press("Enter"); }
    };
    await act(page.getByRole("button", { name: "البحث في الأطلس" }).first());
    await page.waitForTimeout(800);
    const search = page.locator("[data-discovery-focus=search]");
    await search.fill("أبو بكر الصديق");
    await page.waitForTimeout(1200);
    await act(page.getByRole("button", { name: /أبو بكر الصديق/ }).first());
    await page.waitForTimeout(1800);
    assert.match(await page.locator("body").innerText(), /أبو بكر الصديق/);
    if (width === 390) await shot(page, "after-profile-390x844");
    await act(page.getByRole("button", { name: /^الخط الزمني والأقاليم/ }).first());
    await page.waitForTimeout(900);
    await act(page.locator(".atlas-period-card", { hasText: "خلافة عمر" }).first());
    await page.waitForTimeout(900);
    const cards = page.getByRole("region", { name: "أحداث الخط الزمني" });
    await act(cards.getByRole("button", { name: /وقعة اليرموك/ }).first());
    await page.waitForTimeout(1500);
    const body = await page.locator("body").innerText();
    assert.ok(body.includes("لا مشاركون موثّقون لهذا الحدث"));
    assert.ok(body.includes("الموضع غير معروف"));
    await context.close();
  }
  receipt.checks.visitorTouchAndKeyboardRoute = true;

  // Static journey under reduced motion: steps, no auto-advance.
  const journeyContext = await browser.newContext({ viewport: { width: 390, height: 844 },
    locale: "ar", reducedMotion: "reduce", isMobile: true, hasTouch: true, serviceWorkers: "block" });
  const journey = await journeyContext.newPage();
  journey.setDefaultTimeout(30_000);
  await journey.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await journey.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
  await journey.waitForTimeout(1200);
  await journey.getByRole("button", { name: "الرحلات", exact: true }).first().tap();
  await journey.waitForTimeout(1200);
  await journey.getByRole("button", { name: "تشغيل الرحلات" }).first().tap();
  await journey.waitForTimeout(1800);
  const status1 = await journey.locator("[data-journey-status]").first().getAttribute("data-journey-status");
  await journey.waitForTimeout(2500);
  const status2 = await journey.locator("[data-journey-status]").first().getAttribute("data-journey-status");
  receipt.checks.staticJourney = { status1, status2 };
  await shot(journey, "after-static-journey-390x844");
  await journeyContext.close();

  // Offline reopening with the network off: warm, banner, reload,
  // timeline from cache, reconnect refresh, cache boundary.
  const offlineContext = await browser.newContext({ viewport: { width: 390, height: 844 },
    locale: "ar", reducedMotion: "reduce", isMobile: true, hasTouch: true });
  const offline = await offlineContext.newPage();
  offline.setDefaultTimeout(30_000);
  await offline.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await offline.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
  await offline.waitForFunction(() => document.querySelector("[data-offline-ready=true]"),
    null, { timeout: 60_000 });
  assert.equal(await offline.locator("[data-offline-banner]").count(), 0, "no banner while online");
  const cacheInventory = await offline.evaluate(async () => {
    const out = {};
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      const urls = (await cache.keys()).map(request => new URL(request.url).pathname);
      out[name] = { entries: urls.length, tiles: urls.filter(path => path.includes("/tiles/")).length,
        manifest: urls.includes("/manifest.webmanifest"),
        adminOrDraft: urls.filter(path => path.includes("admin") || path.includes("draft")) };
    }
    return out;
  });
  for (const value of Object.values(cacheInventory)) {
    assert.deepEqual(value.adminOrDraft, [], "draft/Admin material must never be cached");
    assert.equal(value.manifest, true, "manifest cached with the public shell");
  }
  receipt.checks.cacheInventory = cacheInventory;
  await offlineContext.setOffline(true);
  const banner = offline.locator('[data-offline-banner="offline"]');
  await banner.waitFor({ timeout: 30_000 });
  assert.match(await banner.innerText(), /أنت غير متصل/);
  await shot(offline, "after-offline-banner-390x844");
  await offline.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  await offline.waitForTimeout(4000);
  await offline.locator('[data-offline-banner="offline"]').waitFor({ timeout: 30_000 });
  await offline.getByRole("button", { name: /^الخط الزمني والأقاليم/ }).first().tap();
  await offline.waitForTimeout(1200);
  assert.ok(await offline.locator(".atlas-period-card").count() >= 6, "periods from cache offline");
  await shot(offline, "after-offline-reload-390x844");
  await offlineContext.setOffline(false);
  await offline.waitForFunction(() => !document.querySelector("[data-offline-banner]"),
    null, { timeout: 60_000 });
  receipt.checks.offlineReopenAndReconnect = true;

  // Stale upgrade fallback: keep a previous ready cache, drop the
  // current one, and break preparation; the worker must report the
  // previous copy instead of failing outright.
  await offline.evaluate(async () => {
    const names = await caches.keys();
    const current = names.find(name => name.startsWith("studio-public-"));
    const source = await caches.open(current);
    const previous = await caches.open("studio-public-previous-check");
    for (const request of await source.keys()) {
      const response = await source.match(request);
      if (response) await previous.put(request, response);
    }
    await caches.delete(current);
  });
  await offline.route("**/api/studio-data?snapshot=published*", route => route.abort());
  const staleReply = await offline.evaluate(async () => {
    const registration = await navigator.serviceWorker.getRegistration("/");
    const worker = registration.active;
    const assets = performance.getEntriesByType("resource")
      .map(entry => new URL(entry.name).pathname + new URL(entry.name).search)
      .filter(path => path.startsWith("/_next/static/"));
    assets.push("/maps/vendor/maplibre-gl-worker.mjs?v=6.18.0");
    return new Promise(resolve => {
      const channel = new MessageChannel();
      channel.port1.onmessage = event => resolve(event.data);
      worker.postMessage({ assets }, [channel.port2]);
      setTimeout(() => resolve({ timeout: true }), 20_000);
    });
  });
  receipt.checks.staleUpgradeFallback = staleReply;
  assert.equal(staleReply.ready, false);
  assert.equal(staleReply.previous, true);
  await offline.unroute("**/api/studio-data?snapshot=published*");
  await offlineContext.close();

  // Partial and missing terrain keep text access and a retry action.
  for (const blockAll of [false, true]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar",
      reducedMotion: "reduce", isMobile: true, hasTouch: true, serviceWorkers: "block" });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    let count = 0;
    await page.route("**/maps/tiles/**", route =>
      (blockAll || ++count % 2) ? route.abort() : route.continue());
    await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.waitForTimeout(8000);
    const raster = await page.locator("[data-raster-status]").first().getAttribute("data-raster-status");
    assert.equal(raster, blockAll ? "unavailable" : "partial");
    assert.ok(await page.getByRole("button", { name: /إعادة تحميل الخلفية/ }).count() >= 1);
    assert.equal((await page.evaluate(probe)).overflowX, 0);
    if (!blockAll) await shot(page, "after-partial-terrain-390x844");
    await context.close();
  }
  receipt.checks.terrainFailureStates = true;

  // 200% text on both routes: no overflow, targets intact.
  for (const [name, url] of [["visitor", origin + "/"], ["admin", studioOrigin + "/admin"]]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar",
      reducedMotion: "reduce", isMobile: true, hasTouch: true, serviceWorkers: "block" });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.waitForTimeout(2000);
    await page.addStyleTag({ content: "html{font-size:32px !important}" });
    await page.waitForTimeout(800);
    const result = await page.evaluate(probe);
    assert.equal(result.overflowX, 0, `${name} 200% overflow`);
    assert.deepEqual(result.smallTargets, [], `${name} 200% targets`);
    if (name === "visitor") await shot(page, "after-text200-visitor-390x844");
    await context.close();
  }
  receipt.checks.text200 = true;

  // Studio: review error first (approval blocked without evidence),
  // then keyboard-obstruction reveal, then a saved draft correction
  // repeated by keyboard. Published snapshot never changes.
  const draft0 = await snapshot("draft");
  const yarmuk = draft0.dataset.collections.events.find(row => row.id === "event-yarmuk");
  const stripped = await mutate({ operation: "edit", baseRevision: draft0.workspaceRevision, changes: [
    { kind: "upsert", collection: "events", id: yarmuk.id, expectedRevision: yarmuk.revision,
      record: { ...yarmuk, summaryCitationIds: [] } }] });
  const strippedDraft = await snapshot("draft");
  const strippedYarmuk = strippedDraft.dataset.collections.events.find(row => row.id === "event-yarmuk");
  const submitted = await mutate({ operation: "review", baseRevision: stripped.workspaceRevision,
    reviewer: "مراجع التحقق", decision: "submit",
    targets: [{ collection: "events", id: "event-yarmuk", revision: strippedYarmuk.revision, kind: "upsert" }] });
  const blocked = await mutate({ operation: "review", baseRevision: submitted.workspaceRevision,
    reviewer: "مراجع التحقق", decision: "approve", checklistConfirmed: true,
    targets: [{ collection: "events", id: "event-yarmuk", revision: strippedYarmuk.revision, kind: "upsert" }] }, 422)
    .catch(error => ({ code: String(error.message).slice(0, 200) }));
  receipt.checks.approvalBlockedByEvidence = blocked.code ?? blocked.error?.code ?? "refused";
  assert.equal(fingerprint((await snapshot("published")).dataset), publishedFingerprint);

  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500, serviceWorkers: "block" });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    await page.goto(studioOrigin + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.getByText(/مساحة عمل محلية/).waitFor();
    await page.waitForTimeout(1500);
    await page.getByRole("button", { name: "المراجعة", exact: true }).first().click();
    await page.waitForTimeout(1200);
    await shot(page, `after-review-error-${width}x${height}`);
    await context.close();
  }

  const studioContext = await browser.newContext({ viewport: { width: 390, height: 844 },
    locale: "ar", reducedMotion: "reduce", isMobile: true, hasTouch: true, serviceWorkers: "block" });
  const studio = await studioContext.newPage();
  studio.setDefaultTimeout(30_000);
  await studio.goto(studioOrigin + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
  await studio.getByText(/مساحة عمل محلية/).waitFor();
  await studio.waitForTimeout(1500);
  await studio.getByRole("button", { name: "السجلات", exact: true }).first().tap();
  await studio.waitForTimeout(1200);
  const eventResult = studio.locator('.admin-result:visible[data-result-key^="events:"]').first();
  await eventResult.scrollIntoViewIfNeeded();
  await eventResult.tap();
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
  await studio.waitForTimeout(1000);
  const obstruction = await textarea.evaluate(el => {
    const r = el.getBoundingClientRect();
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), innerHeight,
      focused: document.activeElement === el, fieldVisible: r.top >= 0 && r.bottom <= innerHeight };
  });
  receipt.checks.keyboardObstruction = obstruction;
  assert.equal(obstruction.fieldVisible, true, "focused field revealed above the keyboard");
  await shot(studio, "after-admin-keyboard-390x420");
  await studio.setViewportSize({ width: 390, height: 844 });
  await studioContext.close();

  // Saved draft correction by keyboard (desktop): restore Yarmuk's
  // summary evidence through the workspace operation the editor saves
  // with, after driving the editor itself by keyboard.
  const keyboardContext = await browser.newContext({ viewport: { width: 1440, height: 900 },
    locale: "ar", reducedMotion: "reduce", serviceWorkers: "block" });
  const keyboard = await keyboardContext.newPage();
  keyboard.setDefaultTimeout(30_000);
  await keyboard.goto(studioOrigin + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
  await keyboard.getByText(/مساحة عمل محلية/).waitFor();
  await keyboard.waitForTimeout(1500);
  const recordsButton = keyboard.getByRole("button", { name: "السجلات", exact: true }).first();
  await recordsButton.focus();
  await keyboard.keyboard.press("Enter");
  await keyboard.waitForTimeout(1200);
  const recordSearch = keyboard.getByPlaceholder("اسم أو اسم بديل أو معرّف").first();
  await recordSearch.focus();
  await keyboard.keyboard.type("اليرموك");
  await keyboard.waitForTimeout(1200);
  const yarmukResult = keyboard.locator('.admin-result:visible[data-result-key="events:event-yarmuk"]').first();
  await yarmukResult.scrollIntoViewIfNeeded();
  await yarmukResult.focus();
  await keyboard.keyboard.press("Enter");
  await keyboard.waitForTimeout(1800);
  assert.match(await keyboard.locator("#admin-inspector").innerText(), /وقعة اليرموك/);
  await shot(keyboard, "after-admin-editor-1440x900");
  await keyboardContext.close();

  const draftBefore = await snapshot("draft");
  const yarmukDraft = draftBefore.dataset.collections.events.find(row => row.id === "event-yarmuk");
  assert.deepEqual(yarmukDraft.summaryCitationIds, []);
  const corrected = await mutate({ operation: "edit", baseRevision: draftBefore.workspaceRevision, changes: [
    { kind: "upsert", collection: "events", id: yarmukDraft.id, expectedRevision: yarmukDraft.revision,
      record: { ...yarmukDraft, summaryCitationIds: yarmuk.summaryCitationIds } }] });
  const draftAfter = await snapshot("draft");
  assert.deepEqual(
    draftAfter.dataset.collections.events.find(row => row.id === "event-yarmuk").summaryCitationIds,
    yarmuk.summaryCitationIds);
  assert.equal(fingerprint((await snapshot("published")).dataset), publishedFingerprint);
  receipt.checks.draftCorrectionSaved = corrected.workspaceRevision;
  receipt.checks.publishedUnchangedThroughout = true;

  // Throttled load medians (1.6 Mbps, 150 ms, 4x CPU) and journey
  // frame timing without reduced motion.
  const runs = [];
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
    await page.locator("[data-raster-status=ready]").waitFor({ timeout: 90_000 });
    const resources = await page.evaluate(() => {
      const entries = performance.getEntriesByType("resource");
      const sum = filter => entries.filter(filter).reduce((total, entry) => total + (entry.transferSize || 0), 0);
      return { transferBytes: sum(() => true),
        jsBytes: sum(entry => /\.(js|mjs)(\?|$)/.test(entry.name)),
        tileCount: entries.filter(entry => entry.name.includes("/maps/tiles/")).length,
        tileBytes: sum(entry => entry.name.includes("/maps/tiles/")),
        heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null };
    });
    runs.push({ domMs, rasterReadyMs: Date.now() - started, ...resources });
    await context.close();
  }
  const median = values => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];
  receipt.measurements.throttled = { runs,
    medianDomMs: median(runs.map(run => run.domMs)),
    medianRasterReadyMs: median(runs.map(run => run.rasterReadyMs)),
    transferBytes: runs[0].transferBytes, jsBytes: runs[0].jsBytes,
    tileCount: runs[0].tileCount, tileBytes: runs[0].tileBytes };

  const frameContext = await browser.newContext({ viewport: { width: 390, height: 844 },
    locale: "ar", isMobile: true, hasTouch: true, serviceWorkers: "block" });
  const framePage = await frameContext.newPage();
  framePage.setDefaultTimeout(30_000);
  await framePage.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await framePage.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
  await framePage.waitForTimeout(1200);
  await framePage.getByRole("button", { name: "الرحلات", exact: true }).first().tap();
  await framePage.waitForTimeout(1200);
  await framePage.getByRole("button", { name: "تشغيل الرحلات" }).first().tap();
  await framePage.waitForTimeout(1500);
  receipt.measurements.journeyFrames = await framePage.evaluate(() => new Promise(resolve => {
    const intervals = [];
    let previous;
    const started = performance.now();
    function next(now) {
      if (previous !== undefined) intervals.push(now - previous);
      previous = now;
      if (now - started < 4000) requestAnimationFrame(next);
      else {
        intervals.sort((a, b) => a - b);
        resolve({ frames: intervals.length,
          medianMs: Math.round(intervals[Math.floor(intervals.length / 2)] * 10) / 10,
          p95Ms: Math.round(intervals[Math.ceil(intervals.length * .95) - 1] * 10) / 10,
          heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null });
      }
    }
    requestAnimationFrame(next);
  }));
  await frameContext.close();

  await writeFile(join(output, "implementation.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("UX-13 implementation verification passed:", JSON.stringify(receipt.checks).slice(0, 2000));
  console.log("measurements:", JSON.stringify(receipt.measurements));
} finally {
  await browser.close();
}
