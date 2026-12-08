import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from './harness.mjs';

const plain=value=>JSON.parse(JSON.stringify(value));
import { fixture } from './tournament-fixture.mjs';

const run=(app,fn,value)=>app.run(fn+'('+JSON.stringify(value)+')');
const validate=(app,value=fixture)=>plain(run(app,'validateTournament',value));
const importEvent=(app,value=fixture)=>run(app,'importTournamentsValue',{schema:1,events:[value]});

test('LDCC pairings match every published player record and preserve ties without inventing a cut',()=>{
 const app=createApp(),event=plain(app.run('TOURNAMENT_SEED'));
 assert.equal(event.players.length,23);
 assert.equal(event.pairings.length,44);
 for(const player of event.players){
  const rows=event.pairings.filter(p=>p.p1===player.id||p.p2===player.id);
  assert.equal(rows.filter(p=>(p.result==='p1'?p.p1:p.p2)===player.id).length,player.wins,player.name+' wins');
  assert.equal(rows.filter(p=>(p.result==='p1'?p.p1:p.p2)!==player.id).length,player.losses,player.name+' losses');
 }
 const stats=plain(run(app,'tournamentStats',event));
 assert.equal(stats.rows.reduce((n,r)=>n+r.placed,0),8);
 assert.equal(stats.rows.find(r=>r.archetype===null).n,1);
 assert.equal(stats.conversionReady,false);
 assert.ok(stats.rows.every(r=>r.conversion===null));
 assert.deepEqual({counted:stats.pairings.counted,unresolved:stats.pairings.unresolved,mirrors:stats.pairings.mirrors},{counted:40,unresolved:4,mirrors:2});
 assert.equal(stats.pairings.rows.reduce((n,r)=>n+r.n,0),38);
});

test('confirmed conversion uses the full field, never only top decks or a tied rank',()=>{
 const app=createApp(),stats=value=>plain(run(app,'tournamentStats',validate(app,value)));
 assert.ok(stats(fixture).rows.every(r=>r.n===2&&r.cut===1&&r.conversion===0.5));
 const incomplete={...fixture,fieldComplete:false,players:fixture.players.slice(0,2),pairings:fixture.pairings.slice(0,1)};
 assert.ok(stats(incomplete).rows.every(r=>r.conversion===null&&r.share===0.25&&r.shareLowerBound));
 const unknown=structuredClone(fixture);unknown.players[3].archetype=null;
 assert.equal(stats(unknown).conversionReady,false);
 const unclear=structuredClone(fixture);unclear.cutComplete=false;
 assert.equal(stats(unclear).conversionReady,false);
 const rankOnly={...fixture,cutStatus:'unknown',cutSize:null,cutComplete:false,players:fixture.players.map(p=>({...p,qualified:null}))};
 assert.equal(stats(rankOnly).conversionReady,false);
});

test('pairing statistics count a BO3 match once and separate phases, mirrors, draws, byes and unplayed rows',()=>{
 const app=createApp(),event=validate(app),stats=plain(run(app,'tournamentStats',event));
 assert.equal(event.unit,'match');
 assert.deepEqual({reported:stats.pairings.reported,counted:stats.pairings.counted,byes:stats.pairings.byes,unplayed:stats.pairings.unplayed,mirrors:stats.pairings.mirrors},{reported:7,counted:5,byes:1,unplayed:1,mirrors:1});
 const swiss=stats.pairings.rows.find(r=>r.phase==='swiss');
 assert.deepEqual(swiss,{phase:'swiss',a:'Alpha',b:'Beta',n:3,winsA:1,winsB:0,draws:1,doubleLosses:1});
 const playoff=stats.pairings.rows.find(r=>r.phase==='playoff');
 assert.equal(playoff.winsB,1);assert.equal(playoff.n,1);
 const unknown=validate(app,{...fixture,unit:'unknown'});
 const unresolved=plain(run(app,'tournamentStats',unknown));
 assert.equal(unresolved.pairings.rows.length,0);
 assert.equal(unresolved.pairings.unresolved,5);
});

test('contradictory cuts, unknown players, duplicate rounds, self-pairings and future dates reject the whole batch',()=>{
 const app=createApp(),before=JSON.stringify(app.state());
 const invalid=[
  {...fixture,totalEntrants:5},
  {...fixture,asOf:'2999-01-01'},
  {...fixture,cutSize:3},
  {...fixture,cutStatus:'unknown'},
  {...fixture,players:[fixture.players[0],fixture.players[0],...fixture.players.slice(2)]},
  {...fixture,pairings:[{...fixture.pairings[0],p2:'missing'}]},
  {...fixture,pairings:[{...fixture.pairings[0],p2:'a'}]},
  {...fixture,pairings:[fixture.pairings[0],{...fixture.pairings[0],p2:'c'}]},
  {...fixture,pairings:[{...fixture.pairings[0],result:'bye'}]},
  {...fixture,source:'javascript:alert(1)'},
 ];
 for(const bad of invalid){
  assert.throws(()=>run(app,'importTournamentsValue',{schema:1,events:[{...fixture,id:'valid-fixture'},bad]}));
  assert.equal(JSON.stringify(app.state()),before);
 }
});

test('separately recorded BO3 games retain their game numbers instead of becoming match results',()=>{
 const app=createApp(),event=validate(app,{...fixture,unit:'game',pairings:[{...fixture.pairings[0],gameNumber:1},{...fixture.pairings[0],gameNumber:2,result:'p2'}]});
 const stats=plain(run(app,'tournamentStats',event));
 assert.equal(stats.pairings.counted,2);
 assert.equal(stats.pairings.rows[0].winsA,1);
 assert.equal(stats.pairings.rows[0].winsB,1);
 assert.throws(()=>validate(app,{...event,pairings:[...event.pairings,event.pairings[0]]}));
});

test('matchup selection uses the chosen archetype perspective without reversing draws or double losses',()=>{
 const app=createApp(),event=validate(app);
 const rows=plain(app.run('observedRows('+JSON.stringify(event)+',"Beta")'));
 const swiss=rows.find(r=>r.phase==='swiss');
 assert.deepEqual(swiss,{phase:'swiss',a:'Beta',b:'Alpha',n:3,winsA:0,winsB:1,draws:1,doubleLosses:1});
 assert.equal(rows.find(r=>r.phase==='playoff').winsA,1);
 assert.equal(app.run('observedRows('+JSON.stringify(event)+',"Not present").length'),0);
});

test('archive updates preserve identity, reject altered built-in data and keep newer snapshots',()=>{
 const app=createApp();
 importEvent(app);
 const before=JSON.stringify(app.state().tournaments);
 const old={...fixture,asOf:'2026-12-02',name:'Older fixture'};
 assert.deepEqual(plain(importEvent(app,old)),{updated:0,skipped:1});
 assert.equal(JSON.stringify(app.state().tournaments),before);
 for(const change of [{format:'BO1'},{unit:'game'},{pool:'1'},{game:'tcg'},{date:'2026-12-02'},{source:'https://example.com/other'}]){
  assert.throws(()=>importEvent(app,{...fixture,...change}));
  assert.equal(JSON.stringify(app.state().tournaments),before);
 }
 const seed=plain(app.run('TOURNAMENT_SEED'));
 assert.deepEqual(plain(importEvent(app,seed)),{updated:0,skipped:1});
 assert.throws(()=>importEvent(app,{...seed,name:'Changed source'}));
});

test('BO1/BO3 and physical Japanese archives stay separate from the selected digital pool',()=>{
 const app=createApp();
 importEvent(app);
 importEvent(app,{...fixture,id:'japan-fixture',game:'tcg',region:'JP',pool:'BT1-BT3'});
 app.run("eventGame='alysion'");
 assert.equal(app.run('visibleTournaments().length'),2);
 app.run("S.sets=[1]");
 assert.equal(app.run('visibleTournaments().length'),0);
 app.run("eventGame='tcg';eventRegion='JP'");
 assert.equal(app.run('visibleTournaments().length'),1);
 const event=app.run('visibleTournaments()[0]');
 assert.equal(event.pool,'BT1-BT3');
 assert.equal(event.format,'BO3');
 assert.equal(event.unit,'match');
 app.run("eventRegion='NA'");
 assert.equal(app.run('visibleTournaments().length'),0);
});

test('legacy workspace migration backs up the exact payload and tournament imports survive reload with decks',()=>{
 const initial=createApp().state();delete initial.tournaments;
 const raw=JSON.stringify(initial),app=createApp({stored:raw});
 assert.equal(app.values.get('alysion-lab-v1-before-tournaments-v1'),raw);
 const decks=JSON.stringify(app.state().decks),deck=JSON.stringify(app.state().deck);
 importEvent(app);app.run('save()');
 assert.equal(JSON.stringify(app.state().decks),decks);
 assert.equal(JSON.stringify(app.state().deck),deck);
 const reloaded=createApp({stored:app.values.get('alysion-lab-v1')});
 assert.equal(reloaded.run('storageLocked'),false);
 assert.equal(reloaded.state().tournaments.length,1);
 assert.equal(reloaded.state().tournaments[0].pairings.length,7);
});
