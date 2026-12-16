import assert from 'node:assert/strict';
import test from 'node:test';
import {createApp} from './harness.mjs';

const plain=value=>JSON.parse(JSON.stringify(value));
function prepare(){const app=createApp();app.run("planDraft={title:'Yellow into purple',opponent:'Purple',format:'BO1',english:'Preserve resources.',german:'Ressourcen erhalten.',references:'https://example.com/original-ruling',status:'idea'};saveMatchPlan()");return app;}
function log(app,values={}){app.run('Object.assign(matchDraft,'+JSON.stringify({date:'2026-12-15',opponent:'Purple',format:'BO1',result:'win',position:'play',context:'practice',notes:'Observed personal match',planId:'',...values})+');logPersonalMatch()');}

test('practice migration preserves the exact earlier workspace and legacy saved decks',()=>{
 const baseline=createApp().state();delete baseline.personalMatches;delete baseline.matchPlans;
 const raw=JSON.stringify(baseline),app=createApp({stored:raw});
 assert.equal(app.values.get('alysion-lab-v1-before-practice-v1'),raw);
 assert.deepEqual(app.state().decks,baseline.decks);assert.deepEqual(app.state().personalMatches,[]);assert.equal(app.run('storageLocked'),false);
});
test('plans keep separate language versions, original references and frozen deck versions',()=>{
 const app=prepare(),plan=app.state().matchPlans[0];
 assert.equal(plan.german,'Ressourcen erhalten.');assert.equal(plan.english,'Preserve resources.');assert.equal(plan.references[0],'https://example.com/original-ruling');
 app.run("S.deck.cards['BT4-048']=1;S.sets=[1]");
 assert.equal(app.state().matchPlans[0].deck.cards['BT4-048'],plan.deck.cards['BT4-048']);assert.deepEqual(app.state().matchPlans[0].sets,[1,2,3,4]);
});
test('plan revisions retain the prior tested text and its match links',()=>{
 const app=prepare(),id=app.state().matchPlans[0].id;log(app,{planId:id});
 app.run('openPlanEditor('+JSON.stringify(id)+');planDraft.english="Revised plan";saveMatchPlan()');
 const plans=app.state().matchPlans;assert.equal(plans.length,2);assert.equal(plans[0].archived,true);assert.equal(plans[0].english,'Preserve resources.');assert.equal(plans[1].revisionOf,id);assert.equal(plans[1].english,'Revised plan');assert.equal(app.state().personalMatches[0].planId,id);
});
test('BO1 and BO3 journal rows remain separate, while draws stay in the denominator',()=>{
 const app=prepare();log(app);log(app,{result:'draw'});log(app,{format:'BO3',result:'loss'});
 const rows=plain(app.run('personalMatchRows()')),stats=plain(app.run('personalMatchStats(personalMatchRows())'));
 assert.equal(rows.length,2);assert.equal(stats.length,1);assert.equal(stats[0].wins,1);assert.equal(stats[0].draws,1);assert.equal(stats[0].n,2);assert.equal(stats[0].winShare,0.5);
 app.run("practiceFormat='BO3'");assert.equal(app.run('personalMatchRows().length'),1);assert.equal(app.run('personalMatchRows()[0].unit'),'match');
});
test('exact fingerprints, starter choices, opponent names and play contexts do not merge',()=>{
 const app=prepare();log(app);log(app,{context:'ranked'});app.run("S.deck.cards['BT4-048']=1");log(app);app.run("practiceDeck='all'");assert.equal(app.run('personalMatchStats(personalMatchRows()).length'),3);
 app.run('S.starters=false');assert.equal(app.run('personalMatchRows().length'),0);
});
test('a linked plan requires the exact recorded deck, opponent, format and pool',()=>{
 const app=prepare(),id=app.state().matchPlans[0].id,before=JSON.stringify(app.state());
 assert.throws(()=>log(app,{planId:id,format:'BO3'}),/Linked plan/);assert.equal(JSON.stringify(app.state()),before);
 assert.throws(()=>log(app,{planId:id,opponent:'Blue'}),/Linked plan/);assert.equal(JSON.stringify(app.state()),before);
 app.run("S.deck.cards['BT4-048']=1");assert.throws(()=>log(app,{planId:id}),/Linked plan/);
});
test('archived matches can be restored and stay out of active statistics',()=>{
 const app=prepare();log(app);const id=app.state().personalMatches[0].id;
 app.run('archivePractice('+JSON.stringify(id)+',"match")');assert.equal(app.run('personalMatchRows().length'),0);
 app.run('practiceArchived=true');assert.equal(app.run('personalMatchRows().length'),1);
 app.run('archivePractice('+JSON.stringify(id)+',"match");practiceArchived=false');assert.equal(app.run('personalMatchRows().length'),1);
});
test('invalid personal imports are atomic and game-level rows cannot become BO3 match results',()=>{
 const app=prepare();log(app);const value={schema:1,game:'alysion',matches:app.state().personalMatches,plans:app.state().matchPlans},before=JSON.stringify(app.state());
 for(const change of [p=>p.matches[0].unit='game',p=>p.matches[0].evidence='official',p=>p.matches[0].date='2099-01-01',p=>p.matches[0].fingerprint='wrong',p=>p.matches[0].format='mixed',p=>p.plans[0].references=['javascript:alert(1)'],p=>p.matches[0].game='tcg',p=>p.plans.push(p.plans[0])]){
  const bad=structuredClone(value);change(bad);assert.throws(()=>app.run('importPractice('+JSON.stringify(bad)+')'));assert.equal(JSON.stringify(app.state()),before);
 }
});
test('journal backup round-trips with plan links, and conflicting IDs preserve prior records',()=>{
 const app=prepare();log(app,{planId:app.state().matchPlans[0].id});const value={schema:1,game:'alysion',matches:app.state().personalMatches,plans:app.state().matchPlans},other=createApp();other.run('importPractice('+JSON.stringify(value)+')');
 assert.deepEqual(other.state().personalMatches,value.matches);assert.deepEqual(other.state().matchPlans,value.plans);
 assert.equal(other.run('importPractice('+JSON.stringify(value)+')'),2);assert.equal(other.state().personalMatches.length,1);
 value.matches[0].notes='Conflicting edit';const before=JSON.stringify(other.state());assert.throws(()=>other.run('importPractice('+JSON.stringify(value)+')'),/Conflicting/);assert.equal(JSON.stringify(other.state()),before);
});
test('a storage quota failure cannot report success or change in-memory personal records',()=>{
 const app=prepare(),before=JSON.stringify(app.state());app.run('localStorage.setItem=()=>{throw Error("quota")};planDraft.english="Another plan";planDraft.title="New idea"');assert.throws(()=>app.run('saveMatchPlan()'),/quota/);assert.equal(JSON.stringify(app.state()),before);
});
test('personal notes are escaped and journal storage remains outside public result records',()=>{
 const app=prepare(),before=JSON.stringify(app.state().records);log(app,{notes:'<script>window.pwned=1</script>'});
 const html=app.run('practiceMatchesHTML()');assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>window.pwned'));assert.equal(JSON.stringify(app.state().records),before);
});
