import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createApp } from './harness.mjs';
import { robotsAllow } from '../scripts/refresh-cards.mjs';

const plain=value=>JSON.parse(JSON.stringify(value));
const legacyApp=createApp();
const legacy=legacyApp.state();
const testDeck={name:'My preserved deck',cards:{'BT4-048':3,'ST3-04':4},code:'original'};
const backup=JSON.stringify({...legacy,deck:testDeck,decks:[testDeck],sets:[2,8],poolMode:'custom'});

test('legacy decks and custom pool survive startup with an exact upgrade backup',()=>{
 const app=createApp({stored:backup});
 assert.equal(app.run('storageLocked'),false);
 assert.deepEqual(app.state().decks,[testDeck]);
 assert.deepEqual(app.state().deck,testDeck);
 assert.deepEqual(app.state().sets,[2,8]);
 assert.equal(app.values.get('alysion-lab-v1-before-v0.7'),backup);
});
test('malformed storage remains intact and reports recovery instead of overwriting it',()=>{
 for(const raw of ['{broken',JSON.stringify({decks:[]})]){
  const app=createApp({stored:raw});
  assert.equal(app.run('storageLocked'),true);
  assert.equal(app.values.get('alysion-lab-v1'),raw);
  assert.match(app.node('#view').innerHTML,/Originaldaten/);
 }
});
test('quota failure while making an upgrade backup keeps original storage',()=>{
 const app=createApp({stored:backup,storageFailure:true});
 assert.equal(app.run('storageLocked'),true);
 assert.equal(app.values.get('alysion-lab-v1'),backup);
});
test('legacy custom evidence labels survive without being promoted to confirmed formats',()=>{
 const state=structuredClone(legacy);
 state.records.push({name:'Older personal import',kind:'eigene Matches',source:'https://example.com/log',pool:'1,2',wins:1,matches:2});
 const app=createApp({stored:JSON.stringify(state)});
 assert.equal(app.run('storageLocked'),false);
 const row=app.state().records.find(r=>r.name==='Older personal import');
 assert.equal(row.kind,'eigene Matches');
 assert.equal(row.format,'unknown');
 assert.equal(row.unit,'unknown');
});
test('invalid restore does not replace state; valid restore backs up primary storage',()=>{
 const app=createApp({stored:backup}),before=JSON.stringify(app.state());
 assert.throws(()=>app.run('restoreWorkspace({decks:[]})'));
 assert.equal(JSON.stringify(app.state()),before);
 const replacement={...legacy,deck:{name:'Recovered',cards:{}},decks:[]};
 const primaryBefore=app.values.get('alysion-lab-v1');
 app.run('restoreWorkspace('+JSON.stringify(replacement)+');save()');
 assert.equal(app.values.get('alysion-lab-v1-backup'),primaryBefore);
 assert.equal(JSON.parse(app.values.get('alysion-lab-v1')).deck.name,'Recovered');
});
test('seed metadata never overwrites imported digital effects or pack assignments',()=>{
 const state=structuredClone(legacy);
 state.cards.find(c=>c.id==='BT4-048').effect='Verified imported wording';
 state.cards.find(c=>c.id==='BT4-048').pack=9;
 const app=createApp({stored:JSON.stringify(state)});
 const card=app.state().cards.find(c=>c.id==='BT4-048');
 assert.equal(card.effect,'Verified imported wording');
 assert.equal(card.pack,9);
 assert.equal(app.state().cards.find(c=>c.id==='BD1-005').level,null);
});
test('format and unit use explicit evidence even when a URL already has BO1 records',()=>{
 const app=createApp();
 assert.equal(app.run("formatOf({source:eventSource,format:'BO3'})"),'BO3');
 assert.equal(app.run("formatOf({source:eventSource})"),'unknown');
 assert.equal(app.run("unitOf({source:eventSource,format:'BO1'})"),'unknown');
 app.run("importMatchesValue([{name:'BO3 game sample',source:eventSource,pool:'1,2,3,4',kind:'Turnier',format:'BO3',unit:'game',wins:3,matches:5,draws:1,asOf:'2026-12-01'}])");
 assert.ok(app.state().records.some(r=>r.format==='BO3'&&r.unit==='game'&&r.draws===1));
 assert.equal(app.run("eligibleRecord(S.records.find(r=>r.name==='BO3 game sample'),'BO1')"),false);
});
test('record imports validate fully before changing state or caller inputs',()=>{
 const app=createApp(),before=JSON.stringify(app.state().records);
 const input=[{name:'Valid',source:'https://example.com/event',pool:'4,1',kind:'Turnier',wins:2,matches:3,format:'BO1',unit:'match'}, {name:'Invalid',source:'javascript:alert(1)',pool:'1',kind:'Turnier',wins:1,matches:1}];
 const raw=JSON.stringify(input);
 assert.throws(()=>app.run('importMatchesValue('+raw+')'));
 assert.equal(JSON.stringify(app.state().records),before);
 assert.equal(JSON.stringify(input),raw);
 assert.throws(()=>app.run("validateRecord({name:'x',source:'https://example.com',pool:'1',kind:'Turnier',wins:2,matches:3,draws:2})"));
 assert.throws(()=>app.run("validateRecord({name:'x',source:'https://example.com',pool:'1',kind:'Turnier',wins:2,matches:3,asOf:'2026-02-31'})"));
});
test('records with distinct format, unit, date or evidence type never deduplicate together',()=>{
 const app=createApp();
 app.run(`const r={name:'Same list',source:'https://example.com/result',pool:'1,2',kind:'Turnier',wins:1,matches:2,format:'BO1',unit:'match',asOf:'2026-12-01'};
 const variants=[r,{...r,format:'BO3'},{...r,unit:'game'},{...r,asOf:'2026-12-02'},{...r,kind:'Externe Simulation'}];
 globalThis.testMerged=mergeRecords([],variants);`);
 assert.equal(app.run('testMerged.length'),5);
});
test('card imports are atomic, clear stale results and permit documented future pack IDs',()=>{
 const app=createApp(),before=JSON.stringify(app.state().cards);
 assert.throws(()=>app.run("importCardsValue([{id:'BD12-001',name:'Card A',pack:12},{id:'invalid',name:'Card B'}])"));
 assert.equal(JSON.stringify(app.state().cards),before);
 app.run("simResult={stale:true};modelResult='stale';importCardsValue([{id:'BD12-001',name:'Test Card',pack:12,level:2,type:'Digi-Egg',source:'https://example.com/future'}])");
 assert.ok(app.state().setDirectory.some(s=>s.id===12&&s.status==='unknown'));
 assert.equal(app.run('simResult'),null);
 assert.equal(app.run('modelResult'),null);
});
test('current preset follows releases while custom selection remains unchanged',()=>{
 const app=createApp();
 app.run("applyManifest({schema:1,sets:[{id:12,name:'Documented Test',status:'released',source:'https://example.com/set',checked:'2026-12-08'}]})");
 assert.ok(app.state().sets.includes(12));
 app.run("S.poolMode='custom';S.sets=[2,12];applyManifest({schema:1,sets:[{id:15,name:'Next Test',status:'released',source:'https://example.com/set',checked:'2026-12-08'}]})");
 assert.deepEqual(app.state().sets,[2,12]);
 assert.ok(app.run('oldCatalog()').includes('BD15'));
});
test('stale manifests cannot rename a newer set or downgrade a released one',()=>{
 const app=createApp();
 const source='https://example.com/set';
 const newer={id:9,name:'New',status:'announced',source,checked:'2026-12-08'};
 assert.equal(app.run('mergeSets('+JSON.stringify([newer])+','+JSON.stringify([{...newer,name:'Old',checked:'2026-12-01'}])+')[0].name'),'New');
 assert.equal(app.run('mergeSets('+JSON.stringify([{...newer,status:'released'}])+','+JSON.stringify([newer])+')[0].status'),'released');
 assert.throws(()=>app.run("applyManifest({schema:1,sets:[{id:1,name:'Bad',status:'released',source:'https://user:pass@example.com'}]})"));
});
test('independent catalog filters preserve the main-deck and egg separation',()=>{
 const app=createApp();
 assert.equal(app.run('info().main'),50);
 assert.equal(app.run('info().eggs'),4);
 assert.ok(!app.run('deckContents()').includes('id="catalog"'));
 app.run("onlyPool=false;typeFilter='egg';levelFilter='2';packFilter='4';color='Yellow'");
 const cards=plain(app.run('filteredCards()'));
 assert.ok(cards.length>0&&cards.every(c=>c.level===2&&c.pack===4));
 app.run("S.deck={name:'Empty',cards:{}}");
 assert.equal(app.run("canAdd(get('BT4-003'))"),true);
 app.run("S.deck.cards['BT4-003']=4");
 assert.equal(app.run("canAdd(get('BT4-003'))"),false);
 app.run("S.deck.cards['BT4-003']=5");
 assert.equal(app.run("canAdd(get('BT3-003'))"),false);
});
test('deck imports and builder links normalize counts and preserve known list fingerprints',()=>{
 const app=createApp();
 const cards=plain(app.run("readList('4x ST3-4 Patamon\\n2 BT4-048\\nBT4-048 x 1')"));
 assert.deepEqual(cards,{'ST3-04':4,'BT4-048':3});
 app.run("loadDeck(referenceDecks[2])");
 assert.equal(app.run('exactSample()'),true);
 app.run("S.deck.cards['BT4-048']--;changeDeck()");
 assert.equal(app.run('exactSample()'),false);
 assert.equal(app.run('modelResult'),null);
 assert.throws(()=>app.run("validateDeck({name:'Bad',cards:{'ST3-4':99,'ST3-04':1}})"));
});
test('seeded probability resampling is deterministic and refuses unsupported lists',()=>{
 const app=createApp();
 const a=plain(app.run('sampleModel([1,0],[["Known",24],["Excluded",0]],1000,42)'));
 const b=plain(app.run('sampleModel([1,0],[["Known",24],["Excluded",0]],1000,42)'));
 assert.deepEqual(a,b);
 assert.equal(a.wins,1000);
 assert.deepEqual(a.by[1],[0,0]);
 assert.throws(()=>app.run('sampleModel([0],[["No weight",12]],1000,42)'));
 assert.throws(()=>app.run('runModel()'));
 app.run("loadDeck(referenceDecks[2]);S.format='BO3'");
 assert.throws(()=>app.run('runModel()'));
});
test('known tournament preserves the complete 23-player field and separate unknown archetype',()=>{
 const app=createApp();
 const rows=plain(app.run('eventStats()'));
 assert.equal(rows.reduce((sum,row)=>sum+row.n,0),23);
 assert.equal(rows.reduce((sum,row)=>sum+row.top,0),8);
 assert.equal(rows.find(row=>row.a==='Unbekannt').n,1);
});
test('embedded fallback exactly matches the committed set manifest',()=>{
 const app=createApp();
 const manifest=JSON.parse(readFileSync(new URL('../sets.json',import.meta.url),'utf8'));
 assert.deepEqual(plain(app.run('SET_SEED')),manifest);
});
test('malformed text lines cannot silently import a partial deck',()=>{
 const app=createApp({stored:backup}),before=JSON.stringify(app.state().deck);
 assert.throws(()=>app.run("readList('4 ST3-04\\nmisspelled card row')"));
 assert.throws(()=>app.run("readList('50 ST3-04\\n50 ST3-04')"));
 assert.equal(JSON.stringify(app.state().deck),before);
});
test('digital source aliases preserve old deck IDs and separate effect channels',()=>{
 const app=createApp();
 const snapshot=JSON.parse(readFileSync(new URL('../card-snapshot.json',import.meta.url),'utf8'));
 const egg=snapshot.cards.find(card=>card.id==='BD1-001');
 assert.equal(egg.id,'BD1-001');
 assert.match(egg.providerId,/^BD0?1-0*1$/);
 assert.ok(egg.inheritedEffect);
 assert.equal(egg.effect,null);
 app.run('importCardsValue('+JSON.stringify(snapshot.cards)+')');
 assert.equal(app.run("get('BD1-001').level"),2);
 assert.equal(app.run("get('BT4-048').sourceProvider"),snapshot.provider);
 assert.equal(app.run("validateCard({id:'ZZ1-001',name:'Unknown',pack:'',level:''}).pack"),null);
 assert.throws(()=>app.run("normalizeCardNexus({data:{game:'tcg',id:'BT4-048',url:'https://example.com/card'}},'BT4-048','2026-12-08')"));
 assert.throws(()=>app.run("normalizeCardNexus({data:{game:'alysion',id:'BT4-049',url:'https://example.com/card'}},'BT4-048','2026-12-08')"));
});
test('source access follows explicit API allow rules and disallows blocked paths',()=>{
 const robots='User-Agent: *\nAllow: /\nDisallow: /api/\nAllow: /api/v1/\nUser-agent: AlysionMetaLab\nDisallow: /private/';
 assert.equal(robotsAllow(robots,'/api/v1/cards'),true);
 assert.equal(robotsAllow(robots,'/private/records'),false);
 const generic='User-agent: *\nDisallow: /api/\nAllow: /api/v1/';
 assert.equal(robotsAllow(generic,'/api/v1/cards'),true);
 assert.equal(robotsAllow(generic,'/api/internal'),false);
});

