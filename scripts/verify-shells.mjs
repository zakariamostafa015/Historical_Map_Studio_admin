import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// Keep browser tooling outside the application dependency tree.
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.STUDIO_PLAYWRIGHT || resolve(".tools/browser/node_modules/playwright"));
const origin = new URL(process.argv[2] || "http://127.0.0.1:3000").origin;
const output = process.argv[3] || ".tools/screenshots";
const browser = await chromium.launch({ executablePath: process.env.STUDIO_CHROMIUM });
const problems = [];

async function inspect(page, path, width, label) {
  const admin = path === "/admin";
  const title = admin ? "مساحة الإدارة" : "معاينة الخريطة";
  await page.getByRole("heading", { level: 1, name: title }).waitFor();
  assert.equal(new URL(page.url()).pathname, path);
  const studio = "استوديو الخرائط التاريخية";
  const expectedTitle = admin ? `${title} | ${studio}` : studio;
  await page.waitForFunction(expected => document.title === expected, expectedTitle);
  assert.equal(await page.locator('nav a[aria-current="page"]').getAttribute("href"), path);
  assert.equal(await page.locator("main [role=alert], canvas, nextjs-dialog").count(), 0);
  const state = await page.evaluate(async () => {
    await document.fonts.ready;
    const root = document.documentElement;
    const nav = [...document.querySelectorAll("nav a")];
    return {
      lang: root.lang,
      direction: getComputedStyle(root).direction,
      fits: root.scrollWidth <= innerWidth,
      localFont: [...document.fonts].some(face => face.status === "loaded" && face.family.includes("plexArabic")),
      touchTargets: nav.every(link => link.offsetHeight >= 44 && link.offsetWidth >= 44),
      reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
      animations: document.getAnimations().filter(animation => animation.playState === "running").length,
      touch: navigator.maxTouchPoints > 0,
    };
  });
  assert.deepEqual(state, { lang: "ar", direction: "rtl", fits: true, localFont: true, touchTargets: true,
    reduced: width < 500, animations: 0, touch: width < 500 });
  await page.screenshot({ path: join(output, `${label}-${admin ? "admin" : "map"}.png`) });
}

try {
  await mkdir(output, { recursive: true });
  console.log("Chromium", browser.version());
  for (const [width, height] of [[1440, 900], [390, 844], [320, 640]]) {
    const touch = width < 500;
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch,
      reducedMotion: touch ? "reduce" : "no-preference", locale: "ar" });
    const page = await context.newPage();
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => {
      if (["warning", "error"].includes(message.type())) {
        problems.push(`${message.location().url} ${message.text()}`);
      }
    });
    page.on("request", request => {
      const url = new URL(request.url());
      if (url.origin !== origin || /\.tiff?$|\.pmtiles$|\/maps\/|maplibre.*worker/i.test(url.pathname)) {
        problems.push(`Unexpected request: ${url.href}`);
      }
    });
    page.on("response", response => {
      if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
    });
    page.on("worker", worker => problems.push(`Unexpected worker: ${worker.url()}`));
    assert.equal((await page.goto(origin))?.status(), 200);
    await inspect(page, "/", width, String(width));
    if (touch) {
      await page.getByRole("link", { name: "الإدارة", exact: true }).tap();
    } else {
      await page.keyboard.press("Tab");
      assert.ok(await page.locator(".skip-link:focus-visible").count());
      await page.keyboard.press("Enter");
      assert.equal(await page.locator("main:focus").count(), 1);
      await page.keyboard.press("Shift+Tab");
      assert.equal(await page.locator("nav a:focus").getAttribute("href"), "/admin");
      await page.keyboard.press("Enter");
    }
    await inspect(page, "/admin", width, String(width));
    await page.getByRole("link", { name: "الخريطة", exact: true }).click();
    await page.getByRole("heading", { name: "معاينة الخريطة" }).waitFor();
    console.log(`Passed ${width} × ${height}: map → administration → map`);
    await context.close();
  }
  assert.deepEqual(problems, []);
} finally {
  await browser.close();
}
