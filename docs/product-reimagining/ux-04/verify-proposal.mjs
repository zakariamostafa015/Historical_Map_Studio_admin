import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { openAdminScope } from "../../../scripts/editorial-qa.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(resolve(".tools/phase-01-browser/node_modules/playwright"));
const output = resolve("docs/evidence/product-reimagining/UX-04");
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ executablePath:process.env.STUDIO_CHROMIUM, args: ["--enable-unsafe-swiftshader"] });
const log = { browser: browser.version(), baseline: [], proposal: [], errors: [] };
const screens = [[1440,900],[390,844],[320,640],[375,812],[430,932],[768,1024]];
const proposal = pathToFileURL(resolve("docs/product-reimagining/ux-04/proposal.html")).href;
const base = process.argv[2] ?? "http://127.0.0.1:4195";
assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/);

function check(page, size, surface) {
  return page.evaluate(({ size, surface }) => ({
    size, surface, direction: document.documentElement.dir, overflow: document.documentElement.scrollWidth > innerWidth,
    credit: [...document.querySelectorAll("a")].filter(link => link.textContent.includes("Made with Natural Earth"))
      .some(link => {
        const rect = link.getBoundingClientRect();
        if (!rect.width || rect.y < 0 || rect.bottom > innerHeight) return false;
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        return hit === link || link.contains(hit);
      }),
  }), { size, surface });
}
async function snap(page, filename) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled([...document.images].map(image => image.decode()));
  });
  await page.screenshot({path:resolve(output, filename+".png"),animations:"disabled"});
}
try {
  for (const [width,height] of screens) {
    const size = width+"x"+height;
    const context = await browser.newContext({ viewport:{width,height}, locale:"ar", hasTouch:width<900,
      isMobile:width<900, reducedMotion:"reduce", serviceWorkers:"block" });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    page.on("pageerror", error => log.errors.push({ size, url:page.url(), error:error.message }));
    try {
      await page.goto(base + "/#place=location-badr");
      await page.getByRole("heading",{name:"بدر",exact:true}).first().waitFor();
      await page.locator('.map-viewport[data-raster-status="ready"]').first().waitFor({state:"visible"});
      await snap(page,"before-atlas-"+size);
      log.baseline.push({...await check(page,size,"atlas-place"), canvases:await page.locator("canvas.maplibregl-canvas").count()});
      if (width === 390 || width === 1440) {
        await page.goto(base+"/admin");
        await page.getByRole("navigation",{name:"مساحات الإدارة"}).waitFor();
        const records = await openAdminScope(page,"locations");
        await records.getByRole("button",{name:/^بدر/}).first().click();
        await page.locator("#admin-inspector").getByText("بدر",{exact:true}).first().waitFor();
        await snap(page,"before-admin-"+size);
        log.baseline.push(await check(page,size,"admin-record"));
      }
    } catch (error) {
      log.errors.push({size,surface:"baseline",error:String(error)});
    }
    await page.goto(proposal+"?panel=place");
    await snap(page,"proposed-atlas-"+size);
    const proposalCheck = await check(page,size,"atlas-place");
    assert.equal(proposalCheck.direction,"rtl");
    assert.equal(proposalCheck.overflow,false);
    assert.equal(proposalCheck.credit,true);
    assert.ok(await page.locator(".place-photo img").evaluate(img => img.naturalWidth > 0));
    log.proposal.push(proposalCheck);
    if (width === 390 || width === 1440) {
      await page.getByRole("button",{name:"طي التفاصيل"}).click();
      await snap(page,"proposed-peek-"+size);
      const evidence = page.getByRole("button",{name:"الشواهد",exact:true});
      if (width === 390) await evidence.tap();
      else { await evidence.focus(); await page.keyboard.press("Enter"); }
      assert.ok(await page.getByRole("link",{name:"اقرأ الآية"}).isVisible());
      await snap(page,"proposed-evidence-"+size);
      await page.keyboard.press("Escape");
      await page.getByRole("button",{name:"كل الحقب",exact:true}).click();
      await snap(page,"proposed-period-"+size);
      const beforePeriod = await page.locator(".pin").count();
      await page.getByRole("button",{name:/العهد المكي/}).click();
      assert.ok(await page.locator(".pin").count() < beforePeriod);
      await page.getByRole("button",{name:/كل الحقب.*عرض سجل الأماكن/}).click();
      await page.getByRole("button",{name:/مجموعة المدينة/}).click();
      await page.getByRole("heading",{name:"مواقع متقاربة"}).waitFor();
      await snap(page,"proposed-overlap-"+size);
      await page.getByRole("button",{name:/جبل أُحد.*موضع تقريبي/}).click();
      assert.ok(await page.getByRole("heading",{name:"جبل أُحد"}).isVisible());
      await page.getByRole("button",{name:"طبقات الخريطة",exact:true}).click();
      await snap(page,"proposed-layers-"+size);
      await page.getByRole("button",{name:"اختبار تعذّر الخلفية"}).click();
      await page.getByRole("button",{name:"ابحث عن مكان أو حدث"}).click();
      await page.getByRole("textbox",{name:"اسم المكان أو الاسم البديل"}).fill("حراء");
      const unlocated = page.getByRole("button",{name:/غار حراء.*بلا إحداثيات/});
      assert.ok(await unlocated.isVisible());
      await snap(page,"proposed-fallback-"+size);
      await unlocated.click();
      await page.getByRole("button",{name:"الشواهد",exact:true}).click();
      assert.ok(await page.getByRole("link",{name:"افتح النص في الخزانة"}).isVisible());

      await page.goto(proposal+"?screen=admin");
      await page.getByLabel("الاسم بالعربية").fill("بدر · عمل جارٍ");
      await page.getByRole("button",{name:"تصحيح الموضع على الخريطة"}).click();
      await page.getByLabel("خط الطول",{exact:true}).fill("38.795");
      await page.getByLabel("خط العرض",{exact:true}).fill("23.79");
      await snap(page,"proposed-admin-capture-"+size);
      if (width === 390) assert.equal((await check(page,size,"admin-capture")).credit,true);
      await page.getByRole("button",{name:"إلغاء",exact:true}).click();
      assert.equal(await page.getByLabel("الاسم بالعربية").inputValue(),"بدر · عمل جارٍ");
      assert.ok(await page.locator("#admin-panel bdi").getByText("38.79047, 23.78292").isVisible());
      await page.getByRole("button",{name:"تصحيح الموضع على الخريطة"}).click();
      await page.getByLabel("خط الطول",{exact:true}).fill("38.795");
      await page.getByRole("button",{name:"تطبيق على النموذج"}).click();
      assert.ok(await page.locator("#admin-panel bdi").getByText("38.795, 23.78292").isVisible());
      await page.getByText("الأيقونة والوسائط",{exact:true}).click();
      await snap(page,"proposed-admin-form-"+size);
      await page.getByRole("button",{name:"معاينة على الخريطة"}).click();
      await page.getByLabel("نطاق المعاينة").selectOption("published");
      await snap(page,"proposed-admin-preview-"+size);
      log.proposal.push({size,interaction:"selection, keyboard/touch evidence, period, cluster chooser, search with unavailable terrain, admin apply/cancel, and preview scope"});
      await page.goto(proposal+"?panel=preview");
      await snap(page,"proposed-preview-"+size);
      await page.getByRole("button",{name:"استكشف الخريطة"}).click();
      await page.getByRole("heading",{name:"بدر",exact:true}).waitFor();
    }
    await context.close();
  }
} finally {
  await writeFile(resolve(output, "baseline-and-proposal.json"), JSON.stringify(log,null,2)+"\n");
  await browser.close();
}
assert.deepEqual(log.errors, []);
