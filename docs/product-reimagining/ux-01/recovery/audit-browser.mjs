import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const tool = process.env.STUDIO_PLAYWRIGHT || resolve('.tools/phase-01-browser/node_modules/playwright');
const { chromium } = require(tool);
const output = new URL('../../../evidence/product-reimagining/UX-01/recovery-audit/', import.meta.url);
const origins = { legacy:'http://localhost:3000', studio:'http://127.0.0.1:35691', v1:'http://127.0.0.1:4179' };
const widths = [[1440,900],[390,844],[320,640]];
const results = [];
const images = [];
const browser = await chromium.launch({
  executablePath: process.env.STUDIO_CHROMIUM || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  args:['--enable-unsafe-swiftshader'],
});
await mkdir(output,{recursive:true});
const button = (p,name) => p.getByRole('button',{name,exact:typeof name==='string'}).filter({visible:true}).first();
const visible = loc => loc.waitFor({state:'visible',timeout:9000});
const attr = (loc,name) => loc.getAttribute(name);
async function activate(loc,mobile) {
  await visible(loc);
  if(mobile) await loc.tap(); else await loc.click();
}
async function capture(page,file){
  await page.evaluate(()=>document.fonts.ready);
  await page.screenshot({ path:fileURLToPath(new URL(file,output)),animations:'disabled',timeout:9000 });
  images.push(file);
}
async function mapMetrics(page){
  return page.locator('canvas.maplibregl-canvas').first().evaluate(el=>{
    const r=el.getBoundingClientRect();
    return {viewport:[innerWidth,innerHeight],canvas:[r.width,r.height].map(Math.round),
      visibleHeight:Math.round(Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top)))};
  });
}

async function run(target,width,height,id,path,fn){
  const mobile=width<500;
  const record={target,width,height,id,path,observed:{},blocked:[],errors:[]};
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,locale:'ar',isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  await context.route('**/*',route=>{
    const req=route.request(), url=new URL(req.url());
    if(url.origin===origins[target] && ['GET','HEAD'].includes(req.method())) return route.continue();
    record.blocked.push({origin:url.origin,method:req.method()});
    return route.abort();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(6500);
  page.on('pageerror', error=>record.errors.push(error.message));
  try{
    const response=await page.goto(origins[target]+path,{waitUntil:'domcontentloaded',timeout:15000});
    assert.equal(response?.status(),200);
    const act=loc=>activate(loc,mobile);
    await fn(page,act,record.observed,file=>capture(page,file+'-'+width+'x'+height+'.png'));
    record.result='observed';
  } catch(error) {
    record.result='partial or unverified';
    record.error=error.message.split('\n').slice(0,7).join('\n');
  } finally {
    results.push(record);
    await context.close();
  }
}

async function genealogy(page,act,row,shot){
  const nodes=page.locator('.react-flow__node');
  const edges=page.locator('.react-flow__edge');
  const viewport=page.locator('.react-flow__viewport');
  await visible(nodes.first());
  row.initial=[await nodes.count(),await edges.count()];
  const old=await attr(viewport,'style');
  await act(button(page,'تكبير الشجرة'));
  await page.waitForFunction(value=>document.querySelector('.react-flow__viewport')?.getAttribute('style')!==value,old);
  row.zoomChanged=true;
  await act(button(page,'عرض الشجرة كاملة'));
  const pane=page.getByLabel('مساحة شجرة الأنساب؛ مفاتيح الأسهم للتحريك');
  if(await pane.count()){
    await pane.focus();
    const before=await attr(viewport,'style');
    await pane.press('ArrowLeft');
    row.keyboardPan=await attr(viewport,'style')!==before;
  }
  const surface=page.locator('.react-flow__pane').first();
  await surface.scrollIntoViewIfNeeded();
  const dragStart=await surface.evaluate(el=>{
    const box=el.getBoundingClientRect();
    for(let y=Math.max(22,box.top+22);y<Math.min(innerHeight-38,box.bottom-45);y+=24){
      for(let x=Math.max(22,box.left+22);x<Math.min(innerWidth-80,box.right-80);x+=24){
        if(document.elementFromPoint(x,y)===el) return {x,y};
      }
    }
  });
  if(dragStart){
    const oldPan=await attr(viewport,'style');
    if(page.viewportSize().width<500){
      const cdp=await page.context().newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[dragStart]});
      for(let dx=12;dx<=54;dx+=14)
        await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:dragStart.x+dx,y:dragStart.y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await cdp.detach();
    }else{
      await page.mouse.move(dragStart.x,dragStart.y);
      await page.mouse.down();
      await page.mouse.move(dragStart.x+54,dragStart.y,{steps:5});
      await page.mouse.up();
    }
    row.pointerPan=await attr(viewport,'style')!==oldPan;
  }
  const roots=page.locator('summary').filter({hasText:/^نقاط البداية$/}).first();
  await act(roots);
  const root=page.locator('select[id*="-root-"]').first();
  const value=await root.locator('option').nth(2).getAttribute('value');
  await root.selectOption(value);
  row.root=await root.inputValue();
  await root.selectOption('');
  await visible(nodes.first());
  await act(roots);
  const collapse=page.locator('[data-collapse-person][aria-expanded="true"]').first();
  const branch=await attr(collapse,'data-collapse-person');
  await act(collapse);
  const toggle=page.locator('[data-collapse-person="'+branch+'"]');
  await page.waitForFunction(key=>document.querySelector('[data-collapse-person="'+key+'"]')?.getAttribute('aria-expanded')==='false',branch);
  row.collapse={branch,nodes:await nodes.count()};
  await act(button(page,'توسيع الكل'));
  await visible(nodes.first());
  row.expanded=await nodes.count();
  row.comparison=[];
  const roster=['النبي محمد ﷺ','علي بن أبي طالب','أبو بكر الصديق','عائشة بنت أبي بكر'];
  for(const [i,name] of roster.entries()){
    const picker=page.locator('main').getByRole('button',{name,exact:true}).first();
    await act(picker);
    if(i===0) continue;
    const shared=button(page,'المسارات المشتركة');
    if(await attr(shared,'aria-pressed')!=='true') await act(shared);
    const paths=page.locator('[data-lineage-subject]');
    await visible(paths.first());
    await visible(nodes.first());
    const result={roster:i+1,paths:await paths.count(),nodes:await nodes.count(),edges:await edges.count()};
    if(i===1){
      await act(paths.first().locator('summary').first());
      const citations=paths.first().locator('summary').filter({hasText:'المراجع'}).last();
      if(await citations.count()) await act(citations);
      result.visibleCitationLinks=await paths.first().locator('a:visible').count();
      await shot('legacy-family-shared');
    }
    row.comparison.push(result);
  }
  const full=button(page,'الشجرة الكاملة');
  await act(full);
  await visible(nodes.first());
  row.fullTree={active:await attr(full,'aria-pressed'),nodes:await nodes.count(),edges:await edges.count()};
  await shot('legacy-family-full');
}

async function atlas(page,act,row,shot){
  await visible(page.locator('canvas.maplibregl-canvas'));
  row.canvas=await mapMetrics(page);
  const layer=page.getByRole('checkbox',{name:'الأحداث',exact:true});
  const initial=await layer.isChecked();
  await act(layer);
  row.eventLayerToggles=initial!==await layer.isChecked();
  await act(layer);
  await act(button(page,'تكبير الخريطة'));
  await act(button(page,'إعادة ضبط الخريطة'));
  const year=page.locator('.timeline-year-field input');
  row.year=[await year.inputValue()];
  await act(button(page,'السنة التالية'));
  row.year.push(await year.inputValue());
  await act(button(page,'السنة السابقة'));
  const view=page.locator('select').filter({has:page.locator('option[value="year-snapshot"]')});
  await view.selectOption('year-snapshot');
  row.mode=await view.inputValue();
  await view.selectOption('historical-progress');
  await act(page.locator('summary').filter({hasText:/^المسارات \(/}).first());
  const route=page.locator('[data-route-id]').first();
  row.route=await attr(route,'data-route-id');
  await act(route);
  await act(button(page,'تشغيل الرحلات'));
  const pause=page.locator('.journey-controls').getByRole('button',{name:/إيقاف/}).first();
  await visible(pause);
  await page.locator('.journey-controls select').selectOption('2');
  row.speed=await page.locator('.journey-controls select').inputValue();
  await act(pause);
  await visible(button(page,'تشغيل الرحلات'));
  row.pause=true;
  await act(button(page,'تشغيل الرحلات'));
  await visible(pause);
  row.resumeControl=true;
  await act(pause);
  await act(button(page,'إعادة عرض السنة'));
  await visible(page.locator('.journey-story'));
  row.replayStory=(await page.locator('.journey-story').innerText()).slice(0,310);
  await page.evaluate(()=>scrollTo(0,0));
  await shot('legacy-atlas-journey');
}

async function events(page,act,row,shot){
  const cards=page.locator('.event-directory-card');
  await visible(cards.first());
  row.total=await cards.count();
  await page.locator('#event-search').fill('بدر');
  const category=page.locator('#event-category');
  await category.selectOption({label:'معركة'});
  row.filtered=await cards.count();
  await act(cards.filter({hasText:'غزوة بدر'}).first());
  const map=page.getByRole('link',{name:'عرض على الخريطة',exact:true});
  row.mapLink=await attr(map,'href');
  await act(map);
  await page.waitForURL(/\/map/);
  await visible(page.locator('canvas.maplibregl-canvas'));
  row.target=new URL(page.url()).search;
  await page.goBack();
  await visible(page.locator('#event-search'));
  row.returned=[await page.locator('#event-search').inputValue(),await category.inputValue()];
  row.retained=row.returned[0]==='بدر' && row.returned[1]!=='all';
  await shot('legacy-events-return');
}

async function people(page,act,row,shot){
  const cards=page.locator('.person-directory-card');
  await visible(cards.first());
  row.total=await cards.count();
  await page.locator('#person-search').fill('أم المؤمنين');
  row.titleMatches=await cards.count();
  await page.locator('#person-search').fill('النبي محمد');
  row.href=await attr(cards.first(),'href');
  await act(cards.first());
  await visible(page.getByRole('heading',{name:/النبي محمد/}).first());
  row.controls=(await page.locator('main button,main [role="tab"]').allTextContents()).map(v=>v.trim()).filter(v=>/^(السيرة|الأحداث|الأماكن|المصادر|الوسائط|ذوو صلة|استكشف هذه الشخصية)$/.test(v));
  row.citationLinks=await page.locator('main a[href^="https://"]').count();
  await shot('legacy-profile');
}

async function studioAtlas(page,act,row,shot){
  const canvas=page.locator('canvas.maplibregl-canvas');
  await canvas.waitFor({timeout:24000});
  row.canvas=await mapMetrics(page);
  const stage=page.locator('.map-viewport[data-raster-status]');
  await page.locator('[data-raster-status="ready"]').waitFor({timeout:24000});
  row.terrain='ready';
  const oldZoom=await attr(stage,'data-zoom');
  await act(button(page,/تكبير/));
  await page.waitForFunction(previous=>document.querySelector('.map-viewport')?.dataset.zoom!==previous,oldZoom);
  row.zoom=[oldZoom,await attr(stage,'data-zoom')];
  await act(button(page,'البحث في الأطلس'));
  await page.getByRole('searchbox').first().fill('Hejaz');
  await act(button(page,/الحجاز/));
  const panel=page.locator('[data-history-open]');
  await visible(panel);
  await visible(panel.getByRole('heading',{name:'الحجاز',exact:true}));
  row.details=(await panel.innerText()).slice(0,400);
  row.center=await attr(stage,'data-center');
  await shot('studio-atlas-evidence');
}

async function studioJourney(page,act,row,shot){
  await visible(page.locator('canvas.maplibregl-canvas'));
  await act(button(page,'تشغيل الرحلات'));
  const transport=page.locator('[data-journey-status]');
  await visible(button(page,'إيقاف مؤقت'));
  const seek=transport.locator('input[type="range"]');
  await page.waitForFunction(()=>Number(document.querySelector('.atlas-transport input[type="range"]')?.value)>0);
  await act(button(page,'إيقاف مؤقت'));
  row.paused=await attr(transport,'data-journey-status');
  row.progress=await seek.inputValue();
  await page.waitForTimeout(140);
  row.progressStayedAtPause=(await seek.inputValue())===row.progress;
  await act(button(page,'استئناف'));
  await page.waitForFunction(previous=>Number(document.querySelector('.atlas-transport input[type="range"]')?.value)>Number(previous),row.progress);
  await act(button(page,'إيقاف مؤقت'));
  row.resumedProgress=await seek.inputValue();
  await act(button(page,'قصة الرحلات'));
  await visible(page.locator('[data-story-open]'));
  await visible(page.locator('.map-journey-story'));
  row.story=(await page.locator('[data-story-open]').innerText()).slice(0,450);
  row.activeRoutes=await page.locator('[data-journey-active]').count();
  row.stopContext=await page.locator('[data-journey-stop]').count();
  await shot('studio-journey');
}

async function studioFamily(page,act,row,shot){
  await visible(page.locator('canvas.maplibregl-canvas'));
  const panel=page.locator('.atlas-panel').filter({visible:true}).first();
  await visible(panel);
  await visible(panel.getByText('لا توجد روابط قرابة موثقة في سجل الشخصية.',{exact:true}));
  row.text=(await panel.innerText()).slice(0,1200);
  row.graph=await panel.locator('.react-flow').count();
  await shot('studio-family');
}

async function admin(page,act,row,shot){
  await visible(page.getByText('معاينة مع إمكانية تنزيل المقترحات',{exact:true}));
  const records=button(page,'السجلات');
  if(await records.count()) await act(records);
  await visible(page.getByText('البحث في السجلات',{exact:true}));
  row.names=(await page.locator('main').innerText()).slice(0,1500);
  row.inputs=await page.locator('main input,main select').filter({visible:true}).count();
  await shot('studio-admin');
}

async function studioComparison(page,act,row,shot){
  await visible(page.locator('canvas.maplibregl-canvas'));
  const panel=page.locator('[data-comparison-open]');
  await visible(panel.getByText('2 من 4 شخصيات',{exact:true}));
  row.summary=(await panel.innerText()).slice(0,1400);
  row.connectedGraph=await panel.locator('.react-flow').count();
  await shot('studio-comparison-seed');
}

async function oldProposal(page,act,row){
  await visible(page.locator('#page-title'));
  for(const route of ['atlas','journey','family','compare','events','edit']){
    await page.evaluate(hash=>location.hash=hash,route);
    await page.waitForTimeout(125);
    const main=page.locator('#content');
    row[route]={title:await page.locator('#page-title').innerText(),map:await main.locator('canvas.maplibregl-canvas').count(),
      schematic:await main.locator('.map-plane').count(),graph:await main.locator('.react-flow').count(),
      lists:await main.locator('.family-branch').count(),slots:await main.locator('[id^="compare-person-"]').count(),
      events:await main.locator('.timeline-entry').count()};
  }
}

try{
  for(const [w,h] of widths){
    await Promise.all([
      run('legacy',w,h,'tree-and-roster','/genealogy',genealogy),
      run('legacy',w,h,'map-and-playback','/map',atlas),
      run('legacy',w,h,'events-map-return','/events',events),
      run('studio',w,h,'real-terrain-and-discovery','/',studioAtlas),
      run('studio',w,h,'transport','/',studioJourney),
      run('studio',w,h,'family-seed','/#family=abu-bakr-al-siddiq',studioFamily),
      ...(w===320?[]:[
        run('legacy',w,h,'directory-profile','/persons',people),
        run('studio',w,h,'admin-read-only','/admin',admin),
        run('studio',w,h,'comparison-seed','/#compare=abu-bakr-al-siddiq,asma-bint-abi-bakr',studioComparison),
        run('v1',w,h,'rejected-proposal','/#atlas',oldProposal),
      ]),
    ]);
  }
} finally{
  results.sort((a,b)=>a.target.localeCompare(b.target)||a.id.localeCompare(b.id)||a.width-b.width);
  await writeFile(new URL('browser.json',output),JSON.stringify({ chrome:browser.version(),
    playwright:require(resolve(tool,'package.json')).version,origins,widths,results,images:images.sort() },null,2)+'\n');
  for(const row of results) console.log([row.target,row.width,row.id,row.result,row.error?.split('\n')[0]].filter(Boolean).join(' | '));
  await browser.close();
}
