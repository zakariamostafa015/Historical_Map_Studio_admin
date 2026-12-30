import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { openAdminScope } from "../../../scripts/editorial-qa.mjs";

const [baseline, extended, output] = process.argv.slice(2);
for (const origin of [baseline, extended]) assert.match(origin ?? "", /^http:\/\/127\.0\.0\.1:\d+$/u);
assert.ok(output);
const { chromium } = createRequire(import.meta.url)(resolve(".tools/phase-01-browser/node_modules/playwright"));
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const sizes = [[1440, 900], [768, 1024], [430, 932], [390, 844], [375, 812], [320, 640]];
const hijrah = ["prophet-muhammad", "abu-bakr-al-siddiq", "asma-bint-abi-bakr", "ali-ibn-abi-talib"];
const siege = ["uthman-ibn-affan", "ali-ibn-abi-talib", "hasan-ibn-ali"];
const report = { browser: browser.version(), node: process.version, widths: [], updatedScopes: [] };
const panel = page => page.locator(".character-comparison:visible");
const event = (page, id) => panel(page).locator(`[data-comparison-event="${id}"]`);
const roster = page => panel(page).getByRole("list", { name: "الشخصيات المختارة" });
const routeFor = ids => "/#compare=" + ids.join(",");
await mkdir(output, { recursive: true });

async function contextFor(origin, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, locale: "ar", hasTouch: width < 500,
    reducedMotion: "reduce", serviceWorkers: "block" });
  await context.route("**/*", route => {
    const request = route.request();
    return request.method() === "GET" && new URL(request.url()).origin === origin ? route.continue() : route.abort();
  });
  return context;
}

async function shot(page, label, width, height) {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: resolve(output, `${label}-${width}x${height}.png`), animations: "disabled" });
}

try {
  for (const [width, height] of sizes) {
    const context = await contextFor(baseline, width, height);
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(baseline + routeFor(hijrah.slice(0, 2)));
    await event(page, "event-hijrah-to-medina").waitFor();
    assert.equal(await roster(page).getByRole("listitem").count(), 2);
    if (width === 1440 || width === 390) await shot(page, "baseline-two", width, height);
    for (const id of hijrah.slice(2)) {
      await panel(page).getByLabel("شخصية للإضافة").selectOption(id);
      const add = panel(page).getByRole("button", { name: "إضافة إلى المقارنة" });
      if (width < 500) await add.tap();
      else await add.press("Enter");
    }
    assert.equal(await roster(page).getByRole("listitem").count(), 4);
    assert.ok(await panel(page).getByRole("button", { name: "إضافة إلى المقارنة" }).isDisabled());
    assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    await shot(page, "baseline-four", width, height);
    if (width === 1440 || width === 390) {
      await page.goto(baseline + "/#compare=umar-ibn-al-khattab");
      const search = panel(page).getByRole("searchbox");
      await search.fill("عتيق");
      const picker = panel(page).getByLabel("شخصية للإضافة");
      await picker.selectOption("abu-bakr-al-siddiq");
      await panel(page).getByRole("button", { name: "إضافة إلى المقارنة" }).click();
      const saqifa = event(page, "event-saqifa");
      await saqifa.waitFor();
      assert.ok(await saqifa.getByText("participant", { exact: true }).count() >= 1);
      await saqifa.scrollIntoViewIfNeeded();
      await shot(page, "baseline-saqifa", width, height);
    }
    report.widths.push({ width, height, rosterLimit: 4, errors });
    await context.close();
  }

  for (const [width, height] of [[1440, 900], [390, 844]]) {
    const context = await contextFor(extended, width, height);
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    const snapshot = await (await context.request.get(extended + "/api/studio-data?snapshot=published&acceptDataset=7")).json();
    assert.equal(snapshot.revision, 0);
    for (const id of ["ux07-uthman-siege-ali", "ux07-uthman-siege-hasan"]) {
      assert.ok(snapshot.dataset.collections["event-participants"].some(row => row.id === id && row.editorialStatus === "draft"));
    }
    await page.goto(extended + routeFor(siege));
    const siegeEvent = event(page, "event-uthman-siege");
    const hasan = siegeEvent.locator('[data-comparison-role="ux07-uthman-siege-hasan"]');
    await hasan.getByText("استشهادات الدور", { exact: true }).click();
    await hasan.getByText(/٣٥٣/).first().waitFor();
    await shot(page, "historical-siege", width, height);
    await page.goto(extended + "/admin");
    const records = await openAdminScope(page, "events");
    await records.getByRole("searchbox").fill("event-uthman-siege");
    await records.locator('[data-result-key="events:event-uthman-siege"]').click();
    await page.locator('form[data-studio-record="event-uthman-siege"]').waitFor();
    const control = page.getByText("معاينة مقارنة الشخصيات", { exact: true });
    await control.click();
    for (const scope of ["working", "saved", "published"]) {
      await page.getByLabel("نسخة معاينة المقارنة").selectOption(scope);
      await page.locator(`[data-comparison-preview-mode="${scope}"]`).waitFor();
      const contributor = event(page, "event-uthman-siege").locator('[data-comparison-role="ux07-uthman-siege-ali"]');
      await contributor.waitFor();
      if (scope === "working") {
        await contributor.getByText("استشهادات الدور", { exact: true }).click();
        await contributor.getByRole("button", { name: "فتح السجل المساهم" }).waitFor();
        await contributor.scrollIntoViewIfNeeded();
        await shot(page, "studio-current", width, height);
      }
    }
    report.updatedScopes.push({ width, height, scopes: ["working", "saved", "published"], revision: snapshot.revision });
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(resolve(output, "baseline.json"), JSON.stringify(report, null, 2) + "\n");
}
