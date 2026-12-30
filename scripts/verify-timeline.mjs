import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const origin = process.argv[2] ?? "http://127.0.0.1:3000";
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d{4,5}$/);
const seed = process.argv[3] === "--seed";
const output = resolve(".tools/phase-10-browser", seed ? "seed" : "atlas");
await mkdir(output, { recursive: true });
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/phase-01-browser/node_modules/playwright"));
const response = await fetch(origin + "/api/studio-data?snapshot=published");
assert.ok(response.ok);
const snapshot = await response.json();
const { events, routes } = snapshot.dataset.collections;
if (seed) {
  assert.equal(snapshot.revision, 0);
  assert.equal(events.length, 20);
  assert.equal(routes.length, 2);
  assert.equal((await fetch(origin + "/api/studio-data?snapshot=draft")).status, 403);
} else {
  assert.ok(snapshot.revision >= 54);
}

const nameOf = id => events.find(event => event.id === id)?.title.ar ?? assert.fail(`Missing event ${id}`);
const button = (scope, name) => scope.getByRole("button", { name, exact: true });
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const errors = [];
try {
  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 640]]) {
    const page = await browser.newPage({ viewport: { width, height },
      locale: "ar", reducedMotion: "reduce", isMobile: width < 500, hasTouch: width < 500 });
    page.setDefaultTimeout(20_000);
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (["warning", "error"].includes(message.type()) &&
        !/global-error\.css.*preloaded using link preload but not used/.test(message.text())) errors.push(message.text());
    });
    try {
      assert.ok((await page.goto(origin, { waitUntil: "domcontentloaded", timeout: 90_000 }))?.ok());
      assert.match(await page.title(), /\S/);
      assert.equal(await page.locator("html").getAttribute("dir"), "rtl");
      assert.ok(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches));
      const map = page.locator(".map-viewport");
      await page.locator("[data-raster-status=ready]").waitFor();
      const period = page.getByRole("button", { name: /^الخط الزمني والأقاليم/ });
      const openPeriod = () => period.click();
      const openSettings = () => button(page, "إعدادات الخريطة").click();
      const openOptions = () => button(page, "خيارات الرحلات").click();
      const controls = page.locator(".atlas-panel .map-timeline-controls");
      async function toggleRoutes() {
        await openSettings();
        await button(page, "طبقة المسارات").click();
        await openPeriod();
      }
      await openPeriod();
      const input = controls.getByLabel("السنة", { exact: true });
      const apply = button(controls, "تطبيق السنة");
      const select = name => controls.getByRole("combobox", { name, exact: true });
      const mode = select("عرض الخط الزمني");
      const calendar = select("التقويم");
      const cards = page.getByRole("region", { name: "أحداث الخط الزمني" });
      const tray = page.locator(".map-undated-timeline");
      const countRoutes = count => page.locator(`.map-viewport[data-route-count="${count}"]`).waitFor();
      await countRoutes(0);
      await input.fill("٠");
      await apply.click();
      await controls.getByRole("alert").waitFor();
      await input.fill("١");
      await input.press("Enter");
      await cards.waitFor();
      if (seed) {
        await button(cards, nameOf("event-hijrah-to-medina")).waitFor();
        assert.equal(await button(controls, "السنة التالية").isEnabled(), true);
        await toggleRoutes();
        await countRoutes(2);
        await button(controls, "السنة التالية").click();
        await button(cards, nameOf("event-battle-of-badr")).waitFor();
        await countRoutes(2);
        await mode.selectOption("year-snapshot");
        await countRoutes(0);
        await tray.locator("summary").click();
        await button(tray, "الحجاز").click();
        await page.getByRole("heading", { name: "الحجاز" }).waitFor();
        await page.getByText("هذا الإقليم خارج نتائج الفترة الحالية.").waitFor();
        await button(page, "إغلاق تفاصيل الإقليم").click();
        await calendar.selectOption("gregorian");
        await controls.getByText(/السنة المعروضة تقريبية/).waitFor();
        await calendar.selectOption("hijri");
        assert.equal(await input.inputValue(), "2");
        await input.fill("4");
        await apply.click();
        await cards.getByText("لا توجد أحداث مؤرخة تطابق العرض الحالي.").waitFor();
        assert.equal(await button(controls, "السنة التالية").isEnabled(), false);
        await button(controls, "عرض بلا تاريخ").click();
        assert.equal(await input.inputValue(), "");
        assert.equal(await mode.inputValue(), "year-snapshot");
      } else {
        const hijrah = nameOf("event-hijrah-to-medina");
        const badr = nameOf("event-battle-of-badr");
        const uhud = nameOf("event-battle-of-uhud");
        await button(cards, hijrah).waitFor();
        assert.equal(await button(cards, hijrah).count(), 1);
        await toggleRoutes();
        await countRoutes(2);
        await button(controls, "السنة التالية").click();
        await button(cards, badr).waitFor();
        await cards.locator('[data-timeline-time="earlier"]').getByRole("button", { name: hijrah, exact: true }).waitFor();
        await countRoutes(2);
        await page.screenshot({ path: join(output, `progress-${width}.png`), fullPage: true });
        await button(controls, "السنة التالية").click();
        await button(cards, uhud).waitFor();
        await countRoutes(2);
        await mode.selectOption("year-snapshot");
        await countRoutes(0);
        assert.equal(await button(cards, badr).count(), 0);
        assert.equal(await button(cards, hijrah).count(), 0);
        const regionCount = await map.getAttribute("data-region-boundary-count");
        await mode.selectOption("historical-progress");
        assert.equal(await map.getAttribute("data-region-boundary-count"), regionCount);
        await calendar.selectOption("gregorian");
        await controls.getByText(/السنة المعروضة تقريبية/).waitFor();
        await calendar.selectOption("hijri");
        assert.equal(await input.inputValue(), "3");
        await openOptions();
        const people = page.locator(".map-journey-people");
        await people.locator("summary").click();
        const abuBakr = snapshot.dataset.collections.characters.find(person => person.id === "abu-bakr-al-siddiq");
        for (const person of snapshot.dataset.collections.characters.filter(person => person.id !== abuBakr.id)) {
          await people.getByRole("checkbox", { name: person.name.ar, exact: true }).uncheck();
        }
        await countRoutes(1);
        await openPeriod();
        await select("توثيق المسار").selectOption("documented");
        await countRoutes(0);
        await select("توثيق المسار").selectOption("");
        await openOptions();
        await people.locator("summary").click();
        await button(people, "تحديد جميع الشخصيات").click();
        await openPeriod();
        await select("فئة الحدث").selectOption("battle");
        assert.equal(await button(cards, hijrah).count(), 0);
        await button(cards, uhud).click();
        const details = page.getByRole("region", { name: "الأحداث", exact: true });
        await details.getByRole("heading", { name: uhud, exact: true }).waitFor();
        await page.waitForFunction(title => document.activeElement?.textContent.trim() === title, uhud);
        await button(details, "إغلاق الأحداث").click();
        await page.waitForFunction(title => document.activeElement?.textContent.trim() === title, uhud);
        await select("فئة الحدث").selectOption("");
        await input.fill("4");
        await apply.click();
        await mode.selectOption("year-snapshot");
        await cards.getByText("لا توجد أحداث مؤرخة تطابق العرض الحالي.").waitFor();
        await tray.locator("summary").click();
        await tray.getByRole("heading", { name: "أحداث غير مؤرخة" }).waitFor();
        await tray.getByRole("heading", { name: "مسارات غير مؤرخة" }).waitFor();
        await toggleRoutes();
        await countRoutes(0);
        await input.fill("1");
        await apply.click();
        await countRoutes(0);
      }
      assert.equal(await page.locator("nextjs-portal").evaluateAll(nodes => nodes.some(node =>
        node.shadowRoot?.querySelector("[data-nextjs-dialog-overlay], [data-nextjs-error-overlay]"))), false);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Horizontal RTL overflow");
      await page.screenshot({ path: join(output, `timeline-${width}.png`), fullPage: true });
      console.log(`${seed ? "Packaged seed" : "Local atlas"} timeline passed at ${width}px`);
    } finally {
      await page.close();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
