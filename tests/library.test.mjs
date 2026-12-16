import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname,resolve,basename} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createApp} from './harness.mjs';
import {fixture} from './library-fixture.mjs';
import {refreshDecks} from '../scripts/refresh-decks.mjs';

const plain=value=>JSON.parse(JSON.stringify(value));
function normalized(value=fixture){const app=createApp();app.run('publishedLibrary=normalizeDeckLibrary('+JSON.stringify(value)+',"2026-12-16")');return app;}

test('reviewed public library validates without turning source ranks into results or assuming a pool',()=>{
 const snapshot=JSON.parse(readFileSync(new URL('../deck-library.json',import.meta.url),'utf8')),app=createApp(),before=JSON.stringify(app.state());
 app.run('publishedLibrary=validateLibrarySnapshot('+JSON.stringify(snapshot)+')');
 assert.equal(app.run('publishedLibrary.decks.length'),snapshot.response.data.total);
 assert.ok(app.run('publishedLibrary.decks.some(d=>d.complete)'));
 assert.ok(app.run('publishedLibrary.decks.some(d=>!d.complete)'));
 assert.equal(app.run('publishedLibrary.decks.filter(d=>d.format!=="unknown").length'),0);
 assert.equal(app.run('publishedLibrary.decks.some(d=>Object.hasOwn(d,"wins"))'),false);
 assert.equal(app.run('publishedLibrary.decks.some(d=>d.pool!==null)'),false);
 assert.equal(JSON.stringify(app.state()),before);
});

test('numeric card aliases normalize before duplicate detection without changing input lists',()=>{
 const app=normalized(),raw=JSON.stringify(fixture);
 assert.equal(app.run("libraryCardID('BD01-01')"),'BD1-001');
 assert.equal(app.run("libraryCardID('ST01-03')"),'ST1-03');
 const bad=structuredClone(fixture);bad.data.decks[0].cards.push({...bad.data.decks[0].cards[0],id:'BT04-003'});
 assert.throws(()=>normalized(bad),/Duplicate card ID/);
 assert.equal(JSON.stringify(fixture),raw);
});

test('license, attribution, source identity, counts and dates are checked before accepting a batch',()=>{
 for(const change of [p=>p.data.game='tcg',p=>p.data.total++,p=>p.license.name='Unknown',p=>p.attribution.url='javascript:alert(1)',p=>p.data.updated='2099-01-01',p=>p.data.decks[0].published='2026-02-31',p=>p.data.decks[0].source_url='javascript:alert(1)',p=>p.data.decks[0].url='https://example.com/deck',p=>p.data.decks[0].cards[0].n=-1,p=>p.data.decks[0].cards[0].id='BT4-003<img>',p=>p.data.decks[1].id='player-a']){
  const value=structuredClone(fixture);change(value);assert.throws(()=>normalized(value));
 }
});

test('a numerically full observed list remains unconfirmed and rank text alone is not certification',()=>{
 const app=normalized();
 assert.equal(app.run('publishedLibrary.decks[1].complete'),false);
 assert.equal(app.run('publishedLibrary.decks[1].master'),false);
 assert.equal(app.run('publishedLibrary.decks[0].master'),true);
 for(const seal of ['none','review']){const value=structuredClone(fixture);value.data.decks[0].seal=seal;assert.equal(normalized(value).run('publishedLibrary.decks[0].master'),false);}
 const bad=structuredClone(fixture);bad.data.decks[0].main=49;assert.equal(normalized(bad).run('publishedLibrary.decks[0].complete'),false);
});

test('list filters separate completeness, ranks, actual format evidence and local pool coverage',()=>{
 const app=normalized();assert.equal(app.run('libraryFiltered().length'),2);
 app.run("libraryRank='master'");assert.equal(app.run('libraryFiltered().length'),1);
 app.run("libraryRank='all';libraryFormat='BO3'");assert.equal(app.run('libraryFiltered().length'),0);
 app.run("libraryFormat='unknown';libraryQuery='Another Player'");assert.equal(app.run('libraryFiltered()[0].id'),'player-b');
 app.run("libraryQuery='';libraryPartial=true");assert.equal(app.run('libraryFiltered().length'),3);
 assert.equal(app.run('libraryCompatibility(publishedLibrary.decks[0]).status'),'compatible');
 app.run('S.sets=[1]');assert.equal(app.run('libraryCompatibility(publishedLibrary.decks[0]).status'),'outside');
 app.run("S.cards=S.cards.filter(c=>c.id!=='BT4-003');S.sets=[1,2,3,4]");assert.equal(app.run('libraryCompatibility(publishedLibrary.decks[0]).status'),'unknown');
});

test('source imports make an editable copy while preserving saved decks and a recovery backup',()=>{
 const app=normalized(),saved={name:'Preserved',cards:{'BT4-048':4}};app.run('S.decks=['+JSON.stringify(saved)+'];save()');const before=app.values.get('alysion-lab-v1');
 app.run("openLibraryDeck('player-a')");assert.equal(app.state().deck.sourceListId,'player-a');
 assert.equal(app.state().deck.format,'unknown');assert.deepEqual(app.state().decks,[saved]);
 assert.equal(app.values.get('alysion-lab-v1-backup'),before);
 app.run("S.deck.cards['BT4-048']=1");assert.equal(app.run("publishedLibrary.decks[0].cards['BT4-048']"),2);
 assert.throws(()=>app.run("openLibraryDeck('observed')"),/incomplete/);
});

test('published code resolution requires origin and date and refuses conflicting fingerprints',()=>{
 const app=normalized();assert.equal(app.run("resolveLibraryCode('101234567').id"),'player-a');assert.equal(app.run("resolveLibraryCode('999999999')"),null);
 app.run("publishedLibrary.decks[2].code='101234567'");assert.throws(()=>app.run("resolveLibraryCode('101234567')"),/conflicting/);
 const value=structuredClone(fixture);value.data.decks[0].deck_code_origin='guessed';assert.equal(normalized(value).run('publishedLibrary.decks[0].code'),null);
});

test('exact variant comparison reports copy deltas, reverses correctly and preserves provenance',()=>{
 const app=normalized();const a=plain(app.run('libraryVariantReport(publishedLibrary.decks[0],publishedLibrary.decks[2])')),b=plain(app.run('libraryVariantReport(publishedLibrary.decks[2],publishedLibrary.decks[0])'));
 assert.equal(a.overlap,52);assert.equal(a.differences.length,2);assert.equal(a.differences.find(r=>r.id==='BT4-048').delta,2);
 for(const row of a.differences)assert.equal(row.delta,-b.differences.find(r=>r.id===row.id).delta);
 assert.equal(a.a.format,'unknown');assert.equal(a.license.name,'CC BY 4.0');assert.equal(a.scope,'list-comparison-only');
 assert.deepEqual(plain(app.run('libraryVariantReport(publishedLibrary.decks[0],publishedLibrary.decks[0]).differences')),[]);
});

test('library HTML escapes source text and does not execute provider markup',()=>{
 const value=structuredClone(fixture);value.data.decks[0].title='<img src=x onerror=alert(1)>';const app=normalized(value);
 const html=app.run('libraryResultsHTML()');assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img src=x'));
 assert.match(app.run('dashboard()'),/Dashboard/);
});

test('source deck previews preserve every quantity in a read-only builder grid without changing personal decks',()=>{
 const app=normalized(),before=JSON.stringify(app.state()),source=app.run('JSON.stringify(publishedLibrary)');
 const html=app.run('libraryDetailHTML(publishedLibrary.decks[0])');
 const egg=html.slice(html.indexOf('id="sourceEggSection"'),html.indexOf('id="sourceMainSection"'));
 const main=html.slice(html.indexOf('id="sourceMainSection"'));
 assert.match(egg,/data-card-id="BT4-003" data-count="4"/);
 assert.equal((egg.match(/class="card"/g)||[]).length,1);
 assert.ok(!main.includes('data-card-id="BT4-003"'));
 assert.equal((html.match(/class="card"/g)||[]).length,fixture.data.decks[0].cards.length);
 const total=part=>[...part.matchAll(/data-count="(\d+)"/g)].reduce((sum,m)=>sum+Number(m[1]),0);
 assert.equal(total(egg),4);assert.equal(total(main),50);
 assert.match(main,/Level 3/);assert.match(main,/Level 6/);
 assert.ok(!html.includes('data-add='));assert.ok(!html.includes('class="counter"'));
 assert.ok(html.includes('data-readonly="true"'));
 assert.equal(JSON.stringify(app.state()),before);assert.equal(app.run('JSON.stringify(publishedLibrary)'),source);
 app.run("librarySelected='player-a';detail('BT4-048',true)");
 assert.ok(!app.node('#modal').innerHTML.includes('data-add='));
 app.run("detail('BT4-048')");
 assert.ok(app.node('#modal').innerHTML.includes('data-add='));
 assert.equal(JSON.stringify(app.state()),before);
});

test('source-only card metadata stays virtual and conflicting types remain visibly unclassified',()=>{
 const app=normalized(),before=JSON.stringify(app.state());
 const source={cardRows:[
  {id:'ZZ9-001',name:'Unresolved source Digimon',n:3,group:'Digimon'},
  {id:'ZZ9-002',name:'Unresolved source Egg',n:2,group:'Digi-Egg'},
  {id:'BT4-048',name:'Conflicting source type',n:1,group:'Digi-Egg'},
 ]};
 app.run('globalThis.previewRows=sourceDeckRows('+JSON.stringify(source)+')');
 assert.equal(app.run('previewRows[0].c.level'),null);
 assert.equal(app.run('previewRows[0].c.name'),'Unresolved source Digimon');
 assert.equal(app.run('previewRows[0].kind'),'digimon');
 assert.equal(app.run('previewRows[1].kind'),'egg');
 assert.equal(app.run('previewRows[2].kind'),'unknown');
 const html=app.run('deckSections(previewRows,true)');
 assert.match(html,/Digimon · level unknown/);assert.match(html,/Unclassified cards/);
 assert.match(html,/Unresolved source Digimon/);
 assert.equal(JSON.stringify(app.state()),before);
});

async function temporaryLibrary(t){
 const path=await mkdtemp(join(tmpdir(),'alysion-deck-refresh-'));
 t.after(async()=>{assert.equal(dirname(resolve(path)),resolve(tmpdir()));assert.ok(basename(path).startsWith('alysion-deck-refresh-'));await rm(path,{recursive:true,force:true});});
 return pathToFileURL(path+'/');
}
test('refresh rejects a blocked policy before calling the deck endpoint and preserves the prior snapshot',async t=>{
 const directory=await temporaryLibrary(t),file=new URL('deck-library.json',directory);await writeFile(file,'original');const calls=[];
 await assert.rejects(refreshDecks({directory,getSource:async url=>{calls.push(url);return 'User-agent: *\nDisallow: /api/\n';}}),/Robots/);
 assert.equal(calls.length,1);assert.equal(await readFile(file,'utf8'),'original');
});
test('refresh validates licensing and rejects an older archive without replacing the existing file',async t=>{
 const directory=await temporaryLibrary(t),file=new URL('deck-library.json',directory);
 const original=JSON.stringify({schema:1,provider:'Card Nexus',checked:'2026-12-16',response:fixture});await writeFile(file,original);
 for(const change of [p=>p.license.name='Unknown',p=>p.data.updated='2026-12-14',p=>p.data.updated=null]){
  const value=structuredClone(fixture);change(value);
  await assert.rejects(refreshDecks({directory,getSource:async url=>url.endsWith('robots.txt')?'User-agent: *\nAllow: /api/v1/':JSON.stringify(value)}));
  assert.equal(await readFile(file,'utf8'),original);
 }
});
test('successful refresh makes two bounded requests and writes an attributable snapshot without unrelated analytics',async t=>{
 const directory=await temporaryLibrary(t),calls=[];
 const report=await refreshDecks({directory,getSource:async url=>{calls.push(url);return url.endsWith('robots.txt')?'User-agent: *\nAllow: /api/v1/':JSON.stringify({...fixture,data:{...fixture.data,tracker:{observed_matches:9999}}});}});
 assert.equal(calls.length,2);assert.equal(report.lists,3);assert.equal(report.structurallyComplete,2);
 const saved=JSON.parse(await readFile(new URL('deck-library.json',directory),'utf8'));assert.equal(saved.response.data.tracker,undefined);assert.equal(saved.response.attribution.text,'Data from Card Nexus');assert.equal(normalized(saved.response).run('publishedLibrary.decks.length'),3);
});
