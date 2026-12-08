import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';
import { createApp } from './harness.mjs';

const root=new URL('../',import.meta.url);
const assets=new Map([['/','index.html'],['/index.html','index.html'],['/sets.json','sets.json'],['/card-snapshot.json','card-snapshot.json']]);
const server=createServer(async(request,response)=>{
 try{
  const path=new URL(request.url,'http://localhost').pathname;
  const file=assets.get(path);
  if(!file){response.writeHead(404);response.end();return;}
  response.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':'application/json');
  response.end(await readFile(new URL(file,root)));
 }catch{response.writeHead(500);response.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const browserName=process.env.BROWSER||'chromium';
const engine={chromium,webkit}[browserName];
if(!engine)throw Error('Choose chromium or webkit');
const browser=await engine.launch({headless:true});
const errors=[];
const checks=[];
await mkdir(new URL('reports/',root),{recursive:true});
try{
 const baseline=createApp().state();
 baseline.deck={name:'Existing phone deck',cards:{'BT4-003':4,'BT4-048':4}};
 baseline.decks=[structuredClone(baseline.deck)];
 baseline.poolMode='custom';
 baseline.sets=[1,4];
 const raw=JSON.stringify(baseline);
 const context=await browser.newContext({viewport:{width:390,height:844},isMobile:browserName==='chromium',hasTouch:true});
 await context.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
 await context.addInitScript(raw=>{
  if(!localStorage.getItem('alysion-lab-v1'))localStorage.setItem('alysion-lab-v1',raw);
 },raw);
 const page=await context.newPage();
 page.on('pageerror',error=>errors.push(error.message));
 const state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('alysion-lab-v1')));
 await page.goto(origin);
 await page.locator('#nav [aria-current="page"]').waitFor();
 assert.equal(await page.evaluate(()=>localStorage.getItem('alysion-lab-v1-before-v0.7')),raw);
 assert.deepEqual((await state()).sets,[1,4]);
 assert.equal((await state()).decks[0].name,'Existing phone deck');
 checks.push('Existing deck, storage backup and custom pool survive startup');
 await page.locator('#nav [data-tab="Decks"]').click();
 await page.locator('#eggSection').waitFor();
 assert.match(await page.locator('#eggSection').innerText(),/4 Karten/);
 assert.equal(await page.locator('#catalog').count(),0);
 await page.locator('[data-deckview="library"][aria-pressed]').click();
 await page.locator('#method').selectOption('text');
 const list='Digi-Eggs\n4 BT4-003\nMain Deck\n4 ST3-04\n3 BT4-048';
 await page.locator('#importValue').fill(list);
 await page.locator('#importDeck').click();
 assert.equal((await state()).deck.cards['ST3-04'],4);
 assert.equal((await state()).deck.cards['BT4-048'],3);
 await page.locator('#saveDeck').click();
 const savedCount=(await state()).decks.length;
 await page.reload();
 assert.equal((await state()).decks.length,savedCount);
 assert.equal((await state()).deck.cards['BT4-048'],3);
 checks.push('Text import, deck separation, save and reload');
 await page.locator('#nav [data-tab="Mehr"]').click();
 await page.locator('[data-screen="catalog"]').click();
 await page.locator('.filterbox summary').click();
 await page.locator('#onlyPool').uncheck();
 await page.locator('#typeFilter').selectOption('egg');
 assert.ok(await page.locator('#catalog .card').count()>0);
 await page.locator('#packFilter').selectOption('4');
 assert.ok(await page.locator('#catalog .card').count()>0);
 const reset=page.locator('#resetFilters');
 await reset.click();
 checks.push('Independent catalog filters and reset');
 await page.locator('#formatButtons [data-format="BO3"]').click();
 await page.locator('#nav [data-tab="Meta"]').click();
 assert.match(await page.locator('#view').innerText(),/Keine belegten Ergebnisse/);
 await page.locator('#formatButtons [data-format="BO1"]').click();
 await page.locator('#quickSets [data-quick="live"]').click();
 await page.locator('#nav [data-tab="Simulator"]').click();
 await page.locator('[data-screen="match"]').click();
 await page.locator('#modelRun').waitFor();
 assert.equal(await page.locator('#modelRun').isDisabled(),true);
 await page.locator('#view [data-refdeck="2"]').click();
 await page.locator('#nav [data-tab="Simulator"]').click();
 await page.locator('[data-screen="match"]').click();
 await page.locator('#modelRuns').selectOption('1000');
 await page.locator('#modelSeed').fill('42');
 await page.locator('#modelRun').click();
 const outcome=await page.locator('#modelResult').innerText();
 await page.locator('#modelRun').click();
 assert.equal(await page.locator('#modelResult').innerText(),outcome);
 assert.match(outcome,/Seed 42/);
 checks.push('BO3 separation, exact-list model gate and seeded probability resampling');
 await page.locator('#nav [data-tab="Mehr"]').click();
 await page.locator('[data-screen="data"]').click();
 await page.locator('#loadCardSnapshot').click();
 await page.waitForFunction(()=>document.querySelector('#dataStatus')?.textContent.includes('digitale Kartendatensätze geladen'));
 const enriched=await state();
 assert.ok(enriched.cards.find(c=>c.id==='BT4-048').sourceProvider);
 assert.ok(enriched.cards.find(c=>c.id==='BT4-048').effect);
 assert.equal(enriched.decks.length,savedCount);
 checks.push('Snapshot import includes sourced effects and preserves saved decks');
 const before=(await state()).deck;
 await page.locator('#dataInput').fill('{"decks":[]}');
 await page.locator('#restore').click();
 assert.deepEqual((await state()).deck,before);
 checks.push('Invalid backup cannot replace deck');
 const downloadPromise=page.waitForEvent('download');
 await page.locator('#backup').click();
 const download=await downloadPromise;
 const exported=JSON.parse(await readFile(await download.path(),'utf8'));
 assert.equal(exported.decks.length,savedCount);
 checks.push('JSON backup through the normal UI');
 for(const width of [320,390,1440]){
  await page.setViewportSize({width,height:900});
  const overflow=await page.evaluate(()=>[...document.querySelectorAll('body *')].map(element=>({tag:element.tagName,id:element.id,class:element.className,right:element.getBoundingClientRect().right,width:element.getBoundingClientRect().width})).filter(element=>element.right>innerWidth+1&&element.width>0));
  if(overflow.length)console.log(JSON.stringify({width,overflow:overflow.slice(0,12)}));
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'Horizontal overflow at '+width);
 }
 checks.push('320/390/1440px layout without horizontal overflow');
 const sizes=await page.locator('#nav button').evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().height));
 assert.ok(sizes.every(size=>size>=44),'Navigation touch targets');
 try{await page.screenshot({path:new URL('reports/'+browserName+'.png',root).pathname.replace(/^\/([A-Z]:)/,'$1'),fullPage:true});}
 catch(error){checks.push('Screenshot unavailable: '+error.message.split('\n')[0]);}
 assert.deepEqual(errors,[]);
 console.log('PASS '+browserName+': '+checks.join('; '));
}finally{
 await writeFile(new URL('reports/browser-'+browserName+'.json',root),JSON.stringify({browser:browserName,externalNetwork:'blocked',storage:'browser localStorage seeded with fixture',checks,errors},null,2));
 await browser.close();
 await new Promise(resolve=>server.close(resolve));
}

