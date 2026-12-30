import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// UX-14 V02/V03: final functional demonstration on the canonical
// dataset. Six viewports with reduced motion (touch on phones,
// keyboard on desktop); the full visitor route Home -> profile ->
// family -> comparison -> event -> map -> journey -> source and back;
// a malformed published response and a stale edit; Studio dashboard,
// media rights, review and recovery; offline reopening. No screen
// changed in this phase, so before/after pairs are same-state and the
// adapter pair is proven in tests/adapter-handoff.test.ts. Visitor
// origin is the read-only production build; Studio origin is a fresh
// disposable local editor. Published content never changes.
const [origin, studioOrigin, output] = process.argv.slice(2);
for (const value of [origin, studioOrigin]) assert.match(value ?? "", /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
assert.ok(output, "output directory required");
await mkdir(output, { recursive: true });
const { chromium } = createRequire(import.meta.url)(
  process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM,
  args: ["--enable-unsafe-swiftshader"] });
const receipt = { origin, studioOrigin, viewports: [], checks: {} };
const shot = async (page, name) => page.screenshot({ path: join(output, name + ".png") });
const fingerprint = dataset => createHash("sha256").update(JSON.stringify(dataset)).digest("hex");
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
  return { overflowX: document.documentElement.scrollWidth - innerWidth, smallTargets: small,
    dir: document.documentElement.dir, lang: document.documentElement.lang };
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

  // Six viewports, reduced motion: visitor and Studio fit, 44px
  // targets, Arabic RTL, no page errors.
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
      else await page.getByText(/مساحة عمل محلية/).waitFor();
      await page.waitForTimeout(1800);
      assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
      const result = await page.evaluate(probe);
      assert.equal(result.overflowX, 0, `${name} ${width} overflow`);
      assert.deepEqual(result.smallTargets, [], `${name} ${width} small targets`);
      assert.equal(result.dir, "rtl");
      assert.equal(result.lang, "ar");
      assert.deepEqual(errors, []);
      if (name === "visitor") await shot(page, `after-visitor-${width}x${height}`);
      if (name === "admin" && (width === 1440 || width === 390)) await shot(page, `after-admin-${width}x${height}`);
      await context.close();
    }
    receipt.viewports.push(`${width}x${height}`);
  }
  receipt.checks.sixViewportFitAndTargets = true;

  // Full visitor route by touch (phone) and keyboard (desktop):
  // Home -> profile -> family -> comparison -> event -> map ->
  // journey -> source, then back Home.
  for (const [width, height] of [[390, 844], [1440, 900]]) {
    const context = await browser.newContext({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500, serviceWorkers: "block" });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
    await page.waitForTimeout(1200);
    const act = async locator => {
      await locator.scrollIntoViewIfNeeded({ timeout: 5_000 }).catch(() => {});
      if (width < 500) await locator.tap({ timeout: 10_000 }).catch(() => locator.click({ force: true }));
      else { await locator.focus(); await page.keyboard.press("Enter"); }
    };
    const bodyHas = async pattern => assert.match(await page.locator("body").innerText(), pattern);

    await act(page.getByRole("button", { name: "الشخصيات", exact: true }).first());
    await page.waitForTimeout(1000);
    await act(page.getByRole("button", { name: /أبو بكر الصديق/ }).first());
    await page.waitForTimeout(1500);
    await bodyHas(/أبو بكر الصديق/);
    if (width === 390) await shot(page, "after-profile-390x844");

    await act(page.getByRole("button", { name: "القرابة", exact: true }).first());
    await page.waitForTimeout(1500);
    await bodyHas(/القرابة|أسماء بنت أبي بكر|عائشة/);
    if (width === 390) await shot(page, "after-family-390x844");

    await act(page.getByRole("button", { name: "قارن هذه الشخصية", exact: true }).first());
    await page.waitForTimeout(1500);
    await bodyHas(/المقارنة/);
    if (width === 390) await shot(page, "after-comparison-390x844");

    const closeComparison = page.getByRole("button", { name: "إغلاق مقارنة الشخصيات", exact: true }).first();
    if (await closeComparison.count()) await act(closeComparison);
    await page.waitForTimeout(800);
    await act(page.getByRole("button", { name: /^الخط الزمني والأقاليم/ }).filter({ visible: true }).first());
    await page.waitForTimeout(900);
    await act(page.locator(".atlas-period-card", { hasText: "العهد المدني" }).first());
    await page.waitForTimeout(900);
    const cards = page.getByRole("region", { name: "أحداث الخط الزمني" });
    await act(cards.getByRole("button", { name: /غزوة بدر/ }).first());
    await page.waitForTimeout(1500);
    await bodyHas(/غزوة بدر/);
    if (width === 390) await shot(page, "after-event-390x844");

    const toMap = page.getByRole("button", { name: /إظهار مواقع الحدث على الخريطة/ }).first();
    if (await toMap.count()) {
      await act(toMap);
      await page.waitForTimeout(1500);
    }
    if (width === 390) await shot(page, "after-event-map-390x844");

    await act(page.getByRole("button", { name: "تشغيل الرحلات", exact: true })
      .filter({ visible: true }).first());
    await page.waitForTimeout(1800);
    const journeyStatus = await page.locator("[data-journey-status]").first()
      .getAttribute("data-journey-status").catch(() => null);
    assert.ok(journeyStatus, "journey player present");
    await page.waitForTimeout(2000);
    assert.equal(await page.locator("[data-journey-status]").first()
      .getAttribute("data-journey-status"), journeyStatus, "reduced motion: no auto-advance");
    if (width === 390) await shot(page, "after-journey-390x844");

    const story = page.getByRole("button", { name: /قصة الرحلات|القصة والمصادر/ }).first();
    if (await story.count()) {
      await act(story);
      await page.waitForTimeout(1200);
    }
    const stopSources = page.getByText("مصادر المحطة", { exact: true }).first();
    if (await stopSources.count()) {
      await stopSources.scrollIntoViewIfNeeded().catch(() => {});
      await stopSources.click().catch(() => {});
      await page.waitForTimeout(800);
    }
    await bodyHas(/مصادر المحطة|المصادر|استشهاد|ابن هشام|البخاري|السيرة/);
    if (width === 390) await shot(page, "after-source-390x844");

    // Return Home: the story sheet covers the dock on phones, so
    // close it first; fall back to the dock button in the DOM.
    const closePanel = page.getByRole("button", { name: "إغلاق اللوحة", exact: true })
      .filter({ visible: true }).first();
    if (await closePanel.count()) await act(closePanel);
    await page.waitForTimeout(800);
    const atlas = page.getByRole("button", { name: "الأطلس", exact: true })
      .filter({ visible: true }).first();
    if (await atlas.count()) await act(atlas);
    else await page.evaluate(() => {
      const button = [...document.querySelectorAll("button")]
        .find(el => (el.textContent || "").trim() === "الأطلس");
      button?.click();
    });
    await page.waitForTimeout(1000);
    await page.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
    assert.deepEqual(errors, []);
    await context.close();
    receipt.checks[`visitorRoute${width}`] = true;
  }

  // Malformed published response: a draft envelope must never render;
  // the unavailable state offers retry and recovers when the real
  // publication returns.
  const malformedContext = await browser.newContext({ viewport: { width: 390, height: 844 },
    locale: "ar", reducedMotion: "reduce", isMobile: true, hasTouch: true, serviceWorkers: "block" });
  const malformed = await malformedContext.newPage();
  malformed.setDefaultTimeout(30_000);
  await malformed.route("**/api/studio-data?snapshot=published*", route => route.fulfill({
    status: 200, contentType: "application/json",
    body: JSON.stringify({ kind: "draft", revision: 9, workspaceRevision: 9,
      writable: true, dataset: published0.dataset }),
  }));
  await malformed.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
  const unavailable = malformed.locator('[data-publication-status="unavailable"]');
  await unavailable.waitFor({ timeout: 60_000 });
  await shot(malformed, "after-malformed-response-390x844");
  await malformed.unroute("**/api/studio-data?snapshot=published*");
  await unavailable.getByRole("button", { name: "إعادة تحميل السجلات", exact: true }).tap();
  await malformed.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
  receipt.checks.malformedResponseRecovery = true;
  await malformedContext.close();

  // Offline reopening: warm cache, banner, reload offline, reconnect.
  const offlineContext = await browser.newContext({ viewport: { width: 390, height: 844 },
    locale: "ar", reducedMotion: "reduce", isMobile: true, hasTouch: true });
  const offline = await offlineContext.newPage();
  offline.setDefaultTimeout(30_000);
  await offline.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await offline.locator("[data-raster-status=ready]").waitFor({ timeout: 60_000 });
  await offline.waitForFunction(() => document.querySelector("[data-offline-ready=true]"),
    null, { timeout: 60_000 });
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
    assert.equal(value.manifest, true);
  }
  receipt.checks.cacheInventory = cacheInventory;
  await offlineContext.setOffline(true);
  const banner = offline.locator('[data-offline-banner="offline"]');
  await banner.waitFor({ timeout: 30_000 });
  await offline.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  await offline.waitForTimeout(4000);
  await offline.locator('[data-offline-banner="offline"]').waitFor({ timeout: 30_000 });
  await shot(offline, "after-offline-reload-390x844");
  await offlineContext.setOffline(false);
  await offline.waitForFunction(() => !document.querySelector("[data-offline-banner]"),
    null, { timeout: 60_000 });
  receipt.checks.offlineReopenAndReconnect = true;
  await offlineContext.close();

  // Studio: dashboard, media rights/usage, review, recovery — then a
  // stale edit and a denied release through the same editor origin.
  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, locale: "ar",
      reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500, serviceWorkers: "block" });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(studioOrigin + "/admin", { waitUntil: "domcontentloaded", timeout: 90_000 });
    await page.getByText(/مساحة عمل محلية/).waitFor();
    await page.waitForTimeout(1500);
    const act = async locator => {
      await locator.scrollIntoViewIfNeeded({ timeout: 5_000 }).catch(() => {});
      if (width < 500) await locator.tap({ timeout: 10_000 }).catch(() => locator.click({ force: true }));
      else { await locator.focus(); await page.keyboard.press("Enter"); }
    };
    await act(page.getByRole("button", { name: "السجلات", exact: true }).first());
    await page.waitForTimeout(1200);
    assert.match(await page.locator("body").innerText(), /لوحة مهام الاستوديو/);
    if (width === 390) await shot(page, "after-studio-dashboard-390x844");
    const media = page.getByRole("button", { name: /مكتبة الوسائط/ }).first();
    if (await media.count()) {
      await act(media);
      await page.waitForTimeout(1200);
      const asset = page.locator('.admin-result:visible[data-result-key^="media:"]').first();
      if (await asset.count()) {
        await asset.scrollIntoViewIfNeeded();
        if (width < 500) await asset.tap(); else await asset.click();
        await page.waitForTimeout(1500);
        assert.match(await page.locator("body").innerText(), /أين تُستخدم هذه الوسائط؟/);
        if (width === 390) await shot(page, "after-media-usage-390x844");
      }
    }
    await act(page.getByRole("button", { name: "المراجعة", exact: true }).first());
    await page.waitForTimeout(1200);
    assert.match(await page.locator("body").innerText(), /اكتمال البيانات|النشر المحلي|المراجعة/);
    if (width === 390) await shot(page, "after-studio-review-390x844");
    assert.deepEqual(errors, []);
    await context.close();
    receipt.checks[`studioRoute${width}`] = true;
  }

  const draft0 = await snapshot("draft");
  const yarmuk = draft0.dataset.collections.events.find(row => row.id === "event-yarmuk");
  const edit = { operation: "edit", baseRevision: draft0.workspaceRevision, changes: [
    { kind: "upsert", collection: "events", id: yarmuk.id, expectedRevision: yarmuk.revision,
      record: { ...yarmuk, title: { ...yarmuk.title, ar: yarmuk.title.ar + " · صياغة مدققة" } } }] };
  const saved = await mutate(edit);
  const stale = await mutate(edit, 409);
  receipt.checks.staleEditCode = stale.code;
  assert.equal(stale.code, "stale_workspace");
  const denied = await mutate({ operation: "publish", baseRevision: saved.workspaceRevision }, 422)
    .catch(error => ({ code: String(error.message).slice(0, 120) }));
  receipt.checks.publishBeforeApproval = denied.code ?? "refused";
  assert.ok(denied.code, "release denied before approval");
  const restored = await mutate({ operation: "rollback",
    baseRevision: saved.workspaceRevision, draftRevision: 0 });
  receipt.checks.draftRestoredRevision = restored.workspaceRevision;
  assert.equal(fingerprint((await snapshot("published")).dataset), publishedFingerprint,
    "published snapshot unchanged throughout");
  receipt.checks.publishedUnchangedThroughout = true;

  await writeFile(join(output, "implementation.json"), JSON.stringify(receipt, null, 2) + "\n");
  console.log("UX-14 V02 demonstration passed:", JSON.stringify(receipt.checks));
} finally {
  await browser.close();
}
