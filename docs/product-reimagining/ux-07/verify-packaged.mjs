import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const [origin, output] = process.argv.slice(2);
assert.match(origin ?? "", /^http:\/\/127\.0\.0\.1:\d+$/u);
assert.ok(output);
const { chromium } = createRequire(import.meta.url)(resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const path = "/#compare=prophet-muhammad,abu-bakr-al-siddiq";
const revisionUrl = origin + "/api/studio-data?snapshot=published&acceptDataset=7";
const panel = page => page.locator(".character-comparison:visible");
const event = page => panel(page).locator('[data-comparison-event="event-hijrah-to-medina"]');
await mkdir(output, { recursive: true });

try {
  const data = await (await fetch(revisionUrl)).json();
  assert.equal(data.dataset.schemaVersion, 7);
  assert.equal(data.writable, false);
  assert.equal((await fetch(origin + "/api/studio-data?snapshot=draft")).status, 403);
  const recovery = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar", serviceWorkers: "block",
    reducedMotion: "reduce", hasTouch: true });
  const recovering = await recovery.newPage();
  await recovering.route(revisionUrl, route => route.fulfill({ status: 503, body: "{}" }));
  await recovering.goto(origin + path, { waitUntil: "domcontentloaded" });
  await recovering.getByRole("alert").filter({ hasText: "تعذّر تحميل السجلات التاريخية." }).waitFor();
  await recovering.unroute(revisionUrl);
  await recovering.getByRole("button", { name: "إعادة تحميل السجلات", exact: true }).tap();
  await event(recovering).waitFor();
  await recovering.goto(origin + "/", { waitUntil: "domcontentloaded" });
  await recovering.getByRole("navigation", { name: "التنقل الرئيسي" }).getByRole("link", { name: "المقارنة", exact: true }).tap();
  await panel(recovering).getByText("اختر شخصيتين متاحتين على الأقل لعرض المقارنة.", { exact: true }).waitFor();
  for (const kind of ["character", "family"]) {
    const id = "abu-bakr-al-siddiq";
    await recovering.goto(`${origin}/#${kind}=${id}`, { waitUntil: "domcontentloaded" });
    const compare = recovering.getByRole("button", { name: "قارن هذه الشخصية", exact: true });
    await compare.tap();
    await recovering.getByRole("button", { name: "رجوع إلى السجل السابق", exact: true }).tap();
    await compare.waitFor();
    await recovering.waitForFunction(() => document.activeElement?.hasAttribute("data-comparison-opener"));
  }
  await recovery.close();

  const offline = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar",
    hasTouch: true, reducedMotion: "reduce" });
  const warm = await offline.newPage();
  await warm.goto(origin + path, { waitUntil: "domcontentloaded" });
  await event(warm).waitFor();
  await warm.getByRole("button", { name: "إغلاق مقارنة الشخصيات", exact: true }).tap();
  await warm.getByRole("button", { name: "إعدادات الخريطة", exact: true }).tap();
  await warm.locator("[data-offline-ready=true]").waitFor({ timeout: 45_000 });
  await offline.setOffline(true);
  const coldTab = await offline.newPage();
  assert.ok((await coldTab.goto(origin + path, { waitUntil: "domcontentloaded" }))?.ok());
  await event(coldTab).waitFor();
  await panel(coldTab).getByText(/عرض دون اتصال/).waitFor();
  await coldTab.screenshot({ path: resolve(output, "implemented-packaged-offline-390x844.png"), animations: "disabled" });
  await offline.close();
  await writeFile(resolve(output, "packaged.json"), JSON.stringify({ browser: browser.version(), node: process.version,
    schema: data.dataset.schemaVersion, revision: data.revision, writable: data.writable,
    snapshotRetry: true, navigation: ["header", "profile", "family"], warmOfflineReopen: true }, null, 2) + "\n");
} finally {
  await browser.close();
}
