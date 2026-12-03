import assert from "node:assert/strict";
import { openEditorSection, approveInAdmin } from "./editorial-qa.mjs";
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/browser/node_modules/playwright"));
const local = new URL(process.argv[2] || "http://127.0.0.1:3393").origin;
const production = new URL(process.argv[3] || "http://127.0.0.1:3394").origin;
const output = process.argv[4] || ".tools/phase-04-browser";
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const historicalLabel = "الخريطة التاريخية";
const localLabel = "خريطة التضاريس الإقليمية";
const competingLabel = "تعديل من نافذة أخرى";
const competingEnglish = "Concurrent English label";
const publishedEnglish = "Regional Terrain Map";
const mapId = "natural-earth-ii";
const problems = [];
const frameworkWarnings = new Set();

const button = (page, name) => page.getByRole("button", { name, exact: true });
const arabicName = page => page.getByRole("textbox", { name: "الاسم بالعربية", exact: true });
const picker = page => page.locator("#admin-browser");
const inspector = page => page.locator("#admin-inspector");

function monitor(page) {
  page.setDefaultTimeout(45_000);
  page.on("pageerror", error => problems.push(error.message));
  page.on("console", message => {
    if (message.type() === "warning" && /global-error\.css.*was preloaded using link preload but not used/.test(message.text())) {
      frameworkWarnings.add("Next.js development preloaded its unused global error stylesheet.");
      return;
    }
    if (!["error", "warning"].includes(message.type())) return;
    if (/\/api\/studio-data$/.test(message.location().url) && /status of (503|409)\b/.test(message.text())) return;
    problems.push(`${message.location().url} ${message.text()}`);
  });
}

async function injectRootClass(page) {
  await page.addInitScript(() => {
    function addClass() {
      const root = document.documentElement;
      if (!root?.className) return false;
      root.classList.add("mdl-js");
      return true;
    }
    if (addClass()) return;
    const observer = new MutationObserver(() => {
      if (addClass()) observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  });
}

async function verifyReady(page, origin) {
  await page.getByRole("heading", { level: 1, name: "مساحة الإدارة" }).waitFor();
  assert.equal(new URL(page.url()).origin, origin);
  assert.equal(new URL(page.url()).pathname, "/admin");
  await page.waitForFunction(() => document.title === "مساحة الإدارة | استوديو الخرائط التاريخية");
  await page.locator('[data-raster-status="ready"]').waitFor();
  assert.equal(await page.locator("canvas").count(), 1);
  assert.equal(await page.locator("nextjs-dialog").count(), 0);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), page.viewportSize().width);
}

async function ensurePicker(page) {
  if (!await picker(page).isVisible()) await button(page, "السجلات").click();
  await picker(page).getByRole("searchbox").waitFor();
}

async function chooseMap(page) {
  await ensurePicker(page);
  await picker(page).getByLabel("المجموعة").selectOption("maps");
  await picker(page).getByRole("searchbox").fill(mapId);
  await picker(page).locator('[data-result-key="maps:' + mapId + '"]').click();
  await arabicName(page).waitFor();
}

async function snapshot(context, origin, kind) {
  const response = await context.request.get(`${origin}/api/studio-data?snapshot=${kind}`);
  assert.equal(response.status(), 200);
  return response.json();
}

function mapRecord(dataset) {
  const map = dataset.collections.maps.find(record => record.id === mapId);
  assert.ok(map);
  return map;
}

function protectedMapFields(record) {
  const copy = { ...record };
  delete copy.label;
  delete copy.revision;
  delete copy.updatedAt;
  return copy;
}

async function waitText(page, text) {
  await page.getByText(text, { exact: true }).first().waitFor();
}

async function respondToDialog(page, type, accept, action) {
  const dialog = page.waitForEvent("dialog");
  const interaction = action();
  const prompt = await dialog;
  assert.equal(prompt.type(), type);
  if (accept) await prompt.accept();
  else await prompt.dismiss();
  await interaction;
}

async function verifyLocalEditing() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "ar" });
  const page = await context.newPage();
  monitor(page);
  try {
    const baseline = await snapshot(context, local, "published");
    await injectRootClass(page);
    await page.goto(local);
    await page.getByRole("link", { name: "الإدارة", exact: true }).click();
    await verifyReady(page, local);
    assert.ok(await page.locator("html.mdl-js").count());
    await button(page, "الخريطة").click();
    const ratio = await page.locator(".map-viewport").evaluate(element => {
      const { top } = document.querySelector("main").getBoundingClientRect();
      const map = element.getBoundingClientRect();
      return map.width * (Math.min(map.bottom, innerHeight) - map.top) / (innerWidth * (innerHeight - top));
    });
    assert.ok(ratio >= .75, `Default map area was ${Math.round(ratio * 100)}%`);
    assert.ok(await page.locator(".map-credit").evaluate(element => element.getBoundingClientRect().bottom <= innerHeight));
    await page.screenshot({ path: join(output, "desktop-map.png") });

    await button(page, "تحديد المركز ونسخه").click();
    await page.locator(".selected-point").waitFor();
    const camera = await page.locator(".map-viewport").evaluate(element => [
      element.dataset.center, element.dataset.zoom, element.dataset.bearing,
    ]);
    await chooseMap(page);
    assert.deepEqual(await page.locator(".map-viewport").evaluate(element => [
      element.dataset.center, element.dataset.zoom, element.dataset.bearing,
    ]), camera);
    await page.locator(".selected-point").waitFor();
    await button(page, "تراجع عن تحديد النقطة").press("Enter");
    await page.locator(".selected-point").waitFor({ state: "detached" });
    await button(page, "إعادة تحديد النقطة").press("Enter");
    await page.locator(".selected-point").waitFor();

    assert.equal(await arabicName(page).inputValue(), mapRecord(baseline.dataset).label.ar);
    assert.ok(await inspector(page).getByLabel("المصدر المرتبط").isVisible());
    await button(page, "المفضلة").click();
    await ensurePicker(page);
    await picker(page).getByText("عوامل التصفية", { exact: true }).click();
    await picker(page).getByLabel("عرض السجلات").selectOption("favorites");
    assert.equal(await picker(page).locator(".admin-result").count(), 1);
    await picker(page).locator(".admin-result").click();
    await arabicName(page).fill("  ");
    await waitText(page, "أدخل اسمًا بالعربية.");
    assert.ok(await button(page, "حفظ المسودة").isDisabled());
    await arabicName(page).fill(localLabel);
    await waitText(page, "تعديلات غير محفوظة");
    await page.screenshot({ path: join(output, "desktop-editor.png") });
    await respondToDialog(page, "beforeunload", false, () => page.evaluate(() => history.back()));
    assert.equal(new URL(page.url()).pathname, "/admin");
    assert.equal(await arabicName(page).inputValue(), localLabel);

    await button(page, "مراجعة التغييرات").click();
    await inspector(page).getByText(localLabel, { exact: true }).waitFor();
    await respondToDialog(page, "confirm", false, () => button(page, "تجاهل التعديلات").click());
    assert.ok(await button(page, "حفظ المسودة").isEnabled());
    await page.route("**/api/studio-data", route => route.fulfill({ status: 503, json: { code: "test_failure" } }), { times: 1 });
    await button(page, "حفظ المسودة").click();
    await page.getByRole("alert").getByText(/تعذّرت العملية/).waitFor();
    assert.ok(await button(page, "حفظ المسودة").isEnabled());
    assert.equal((await snapshot(context, local, "draft")).workspaceRevision, baseline.workspaceRevision);

    const competitor = await context.newPage();
    monitor(competitor);
    await competitor.goto(`${local}/admin`);
    await verifyReady(competitor, local);
    await chooseMap(competitor);
    await arabicName(competitor).fill(competingLabel);
    await competitor.getByRole("textbox", { name: "الاسم بالإنجليزية" }).fill(competingEnglish);
    await button(competitor, "حفظ المسودة").click();
    await waitText(competitor, "حُفظت المسودة محليًا.");
    await competitor.close();

    await button(page, "حفظ المسودة").click();
    await page.getByRole("alert").getByText(/تغيّرت مساحة العمل/).waitFor();
    await button(page, "تحميل أحدث نسخة").click();
    await inspector(page).getByText(competingLabel, { exact: true }).waitFor();
    await inspector(page).getByText(localLabel, { exact: true }).first().waitFor();
    await page.screenshot({ path: join(output, "desktop-conflict.png") });
    await button(page, "إعادة تطبيق تعديلاتي").click();
    await button(page, "حفظ المسودة").click();
    await waitText(page, "حُفظت المسودة محليًا.");
    assert.deepEqual(mapRecord((await snapshot(context, local, "draft")).dataset).label, {
      ar: localLabel, en: competingEnglish,
    });
    assert.equal(mapRecord((await snapshot(context, local, "published")).dataset).label.ar, mapRecord(baseline.dataset).label.ar);

    await page.reload();
    await verifyReady(page, local);
    await chooseMap(page);
    assert.equal(await arabicName(page).inputValue(), localLabel);
    const englishName = page.getByRole("textbox", { name: "الاسم بالإنجليزية" });
    assert.equal(await englishName.inputValue(), competingEnglish);
    await englishName.fill("  ");
    assert.ok(await button(page, "حفظ المسودة").isDisabled());
    await englishName.fill(publishedEnglish);
    await button(page, "حفظ المسودة").click();
    await waitText(page, "حُفظت المسودة محليًا.");
    assert.equal(await button(page, "المفضلة").getAttribute("aria-pressed"), "true");
    await ensurePicker(page);
    await picker(page).getByText("عوامل التصفية", { exact: true }).click();
    await picker(page).getByLabel("عرض السجلات").selectOption("recent");
    assert.equal(await picker(page).locator(".admin-result").count(), 1);
    await picker(page).getByRole("checkbox", { name: "المسودات فقط" }).check();
    assert.equal(await picker(page).locator(".admin-result").count(), 1);
    await button(page, "الخريطة").click();
    await button(page, "المعاينة").click();
    await inspector(page).getByRole("radio", { name: "النسخة المنشورة" }).check();
    await button(page, mapRecord(baseline.dataset).label.ar).waitFor();
    await inspector(page).getByRole("radio", { name: "نسخة العمل" }).check();
    await button(page, localLabel).waitFor();

    await button(page, "المراجعة").click();
    await button(page, "التغييرات").click();
    await approveInAdmin(page);
    await respondToDialog(page, "confirm", true, () => button(page, "نشر المسودة").click());
    await waitText(page, "نُشرت المسودة محليًا.");
    const published = await snapshot(context, local, "published");
    assert.deepEqual(mapRecord(published.dataset).label, { ar: localLabel, en: publishedEnglish });
    assert.deepEqual(protectedMapFields(mapRecord(published.dataset)), protectedMapFields(mapRecord(baseline.dataset)));
    const beforeOther = { ...baseline.dataset.collections, maps: baseline.dataset.collections.maps.filter(map => map.id !== mapId) };
    const afterOther = { ...published.dataset.collections, maps: published.dataset.collections.maps.filter(map => map.id !== mapId) };
    assert.deepEqual(afterOther, beforeOther);
    await page.getByRole("link", { name: "الخريطة", exact: true }).click();
    await button(page, "إعدادات الخريطة").click();
    await button(page, localLabel).waitFor();
    assert.equal(await button(page, localLabel).getAttribute("title"), publishedEnglish);

    await page.goto(`${local}/admin`);
    await verifyReady(page, local);
    await chooseMap(page);
    await arabicName(page).fill("تعديل سيتم تجاهله");
    await button(page, "مراجعة التغييرات").click();
    await respondToDialog(page, "confirm", true, () => button(page, "تجاهل التعديلات").click());
    await waitText(page, "أُهملت التعديلات غير المحفوظة.");
    assert.ok(await button(page, "حفظ المسودة").isDisabled());
    assert.equal(mapRecord((await snapshot(context, local, "draft")).dataset).label.ar, localLabel);
    console.log(`Local edit, failed save, stale revision, publish, and browser Back passed. Default map area ${Math.round(ratio * 100)}%.`);
  } finally {
    await context.close();
  }
}

async function verifyProduction(width, height) {
  const touch = width < 500;
  const context = await browser.newContext({
    viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: "reduce", acceptDownloads: true, locale: "ar",
  });
  let locationCalls = 0;
  const writes = [];
  const workers = [];
  let resolveProposal;
  let proposalsWithoutFile = 0;
  try {
    await context.exposeBinding("reportStudioProposal", (_source, proposal) => resolveProposal?.(proposal));
    await context.addInitScript(() => {
      document.addEventListener("click", event => {
        const link = event.target instanceof HTMLAnchorElement ? event.target : null;
        if (!link?.download || !link.href.startsWith("blob:")) return;
        void fetch(link.href).then(response => response.text()).then(text =>
          window.reportStudioProposal({ filename: link.download, text }));
      }, true);
    });
    await context.exposeFunction("recordLocationCall", () => { locationCalls += 1; });
    await context.addInitScript(() => {
      for (const name of ["getCurrentPosition", "watchPosition"]) {
        navigator.geolocation[name] = () => { void window.recordLocationCall(); };
      }
    });
    const page = await context.newPage();
    monitor(page);
    const cdp = await context.newCDPSession(page);
    const { targetInfo } = await cdp.send("Target.getTargetInfo");
    await cdp.send("Browser.setPermission", {
      origin: production, browserContextId: targetInfo.browserContextId,
      permission: { name: "geolocation" }, setting: "denied",
    });
    page.on("worker", worker => workers.push(worker.url()));
    page.on("request", request => {
      if (request.method() !== "GET" && request.url().includes("/api/studio-data")) writes.push(request.url());
    });
    await injectRootClass(page);
    await page.goto(`${production}/admin`);
    await verifyReady(page, production);
    assert.ok(await page.locator("html.mdl-js").count());
    await waitText(page, "معاينة مع إمكانية تنزيل المقترحات");
    assert.equal(await page.evaluate(async () => (await navigator.permissions.query({ name: "geolocation" })).state), "denied");
    assert.ok(workers.some(url => new URL(url).pathname === "/maps/vendor/maplibre-gl-worker.mjs"));
    const credit = page.getByRole("link", { name: "Made with Natural Earth" });
    await credit.waitFor();
    assert.ok(await credit.evaluate(element => element.getBoundingClientRect().bottom <= innerHeight));
    await page.screenshot({ path: join(output, `workspace-${width}.png`) });
    if (touch) await button(page, "السجلات").tap();
    else await button(page, "السجلات").press("Enter");
    await picker(page).getByLabel("المجموعة").selectOption("locations");
    if ((await snapshot(context, production, "published")).dataset.collections.locations.length === 0) {
      await picker(page).getByText("لا توجد سجلات في هذه المجموعة.").waitFor();
    } else {
      const search = picker(page).getByRole("searchbox");
      await search.fill("سجل تحقق غير موجود 9341");
      await picker(page).getByText("لا توجد سجلات مطابقة.").waitFor();
      await search.clear();
    }
    assert.equal(await picker(page).locator("optgroup option").count(), 21);
    if (touch) {
      await page.keyboard.press("Escape");
      await picker(page).waitFor({ state: "hidden" });
      await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "الخريطة");
    } else {
      await button(page, "الخريطة").click();
      await button(page, "الأنماط").click();
      await button(inspector(page), "أنماط التسميات").click();
      await button(inspector(page), "إنشاء نمط").click();
      await openEditorSection(inspector(page), "خط التسميات وظهورها");
      const size = inspector(page).getByRole("slider", { name: "حجم التسميات" });
      const before = await size.inputValue();
      await size.press("ArrowRight");
      assert.notEqual(await size.inputValue(), before);
    }
    await chooseMap(page);
    await arabicName(page).click();
    await arabicName(page).fill("اسم مقترح من المتصفح");
    assert.equal(await arabicName(page).getAttribute("aria-invalid"), "false");
    assert.ok(await button(inspector(page), "حفظ المسودة").isDisabled());
    await inspector(page).getByText("وضع المعاينة. حفظ المسودة متاح في محرر الاستوديو المحلي.").waitFor();
    await page.screenshot({ path: join(output, `proposal-${width}.png`) });
    async function checkProposal(control) {
      const emitted = new Promise(resolve => { resolveProposal = resolve; });
      const [download] = await Promise.all([page.waitForEvent("download"), control.click()]);
      const proposal = await Promise.race([emitted, new Promise((_, reject) => {
        setTimeout(() => reject(new Error("Proposal Blob was not readable")), 8_000).unref();
      })]);
      resolveProposal = undefined;
      assert.equal(download.suggestedFilename(), proposal.filename);
      const failure = await download.failure();
      if (failure === "canceled") proposalsWithoutFile += 1;
      else {
        assert.equal(failure, null);
        assert.equal(await readFile(await download.path(), "utf8"), proposal.text);
      }
      return proposal;
    }
    const directProposal = await checkProposal(button(inspector(page), "تنزيل JSON"));

    await button(inspector(page), "مراجعة التغييرات").click();
    assert.ok(await button(inspector(page), "حفظ المسودة").isDisabled());

    await button(page, "التصدير والاستيراد").click();
    const exported = await checkProposal(button(page, "تنزيل JSON"));
    assert.equal(exported.filename, "historical-map-studio-v1.json");
    assert.deepEqual(exported, directProposal);
    const proposed = JSON.parse(exported.text);
    const current = await snapshot(context, production, "published");
    assert.equal(mapRecord(proposed).label.ar, "اسم مقترح من المتصفح");
    assert.equal(mapRecord(current.dataset).label.ar, historicalLabel);
    assert.deepEqual(protectedMapFields(mapRecord(proposed)), protectedMapFields(mapRecord(current.dataset)));
    assert.equal((await context.request.get(production + "/api/studio-data?snapshot=draft")).status(), 403);
    assert.deepEqual(writes, []);
    assert.equal(locationCalls, 0);
    assert.equal(await page.evaluate(() => document.getAnimations().filter(animation => animation.playState === "running").length), 0);
    console.log(`Production ${width} × ${height}: collection feedback, proposal contents, denied geolocation, and reduced motion passed.`);
    if (proposalsWithoutFile) console.log(`Chromium cancelled ${proposalsWithoutFile} file writes after emitting readable proposal Blobs.`);
  } finally {
    await context.close();
  }
}

try {
  await mkdir(output, { recursive: true });
  console.log("Chromium", browser.version());
  if (!process.argv.includes("--production-only")) await verifyLocalEditing();
  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 640]]) {
    await verifyProduction(width, height);
  }
  assert.deepEqual(problems, []);
  for (const warning of frameworkWarnings) console.log(warning);
} finally {
  await browser.close();
}
