import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from './harness.mjs';

const plain=value=>JSON.parse(JSON.stringify(value));
const config={runs:5000,draws:5,seed:42,goal:'rookie',mulligan:'none'};
const baseline=createApp().state().deck;
const variant=structuredClone(baseline);variant.name='Fewer rookies';variant.cards['ST3-04']--;variant.cards['BT1-087']++;
const prepare=(app,decks=[baseline,variant],settings=config)=>app.run('prepareDrawExperiment('+JSON.stringify(decks)+','+JSON.stringify(settings)+')');
const finish=job=>{let step;do{step=job.next()}while(!step.done);return plain(step.value)};
const simulate=(app,decks=[baseline,variant],settings=config)=>finish(app.run('drawExperiment(prepareDrawExperiment('+JSON.stringify(decks)+','+JSON.stringify(settings)+'))'));
const near=(a,b,tolerance=1e-12)=>assert.ok(Math.abs(a-b)<tolerance,`${a} differs from ${b}`);

test('exact draw probabilities agree with independent complement and inclusion-exclusion formulas',()=>{
 const app=createApp();
 const choose=(n,k)=>{let nFact=1,kFact=1;for(let i=0;i<k;i++){nFact*=n-i;kFact*=i+1}return nFact/kFact};
 const denominator=choose(50,5);
 near(app.run('exactDrawGoal([14],[1],5)'),1-choose(36,5)/denominator);
 near(app.run('exactDrawGoal([10,12],[1,1],5)'),1-(choose(40,5)+choose(38,5)-choose(28,5))/denominator);
 let p=0;const counts=[10,12,8];
 for(let mask=0;mask<8;mask++){let missing=0,bits=0;for(let j=0;j<3;j++)if(mask&(1<<j)){missing+=counts[j];bits++}p+=(bits%2?-1:1)*choose(50-missing,5)/denominator}
 near(app.run('exactDrawGoal([10,12,8],[1,1,1],5)'),p);
 near(app.run('exactDrawGoal([4,3],[2,1],3)'),choose(4,2)*3/choose(50,3));
 assert.equal(app.run('exactDrawGoal([0],[1],5)'),0);
 assert.equal(app.run('exactDrawGoal([50],[1],5)'),1);
});

test('repeated seeds reproduce all counts and pairings without modifying decks or metadata',()=>{
 const app=createApp(),before=JSON.stringify(app.state());
 const first=simulate(app),second=simulate(app);
 assert.deepEqual(first.candidates,second.candidates);
 assert.deepEqual(first.config,second.config);
 assert.equal(JSON.stringify(app.state()),before);
 assert.equal(first.scope,'draw-only');
 assert.equal(first.candidates[0].fingerprint,app.run('fingerprint(baseDeck)'));
 assert.ok(first.candidates[0].metadata.every(c=>c.id&&c.count&&'source' in c));
});

test('identical lists have identical paired outcomes and candidate reordering preserves each marginal result',()=>{
 const app=createApp(),same=simulate(app,[baseline,{...baseline,name:'Same cards'}]);
 assert.equal(same.candidates[0].hits,same.candidates[1].hits);
 assert.deepEqual(same.candidates[1].versusBaseline,{delta:0,exactDelta:0,candidateOnly:0,baselineOnly:0,disagreements:0});
 const first=simulate(app),reverse=simulate(app,[variant,baseline]);
 assert.equal(first.candidates[0].hits,reverse.candidates[1].hits);
 assert.equal(first.candidates[1].hits,reverse.candidates[0].hits);
 near(first.candidates[1].versusBaseline.delta,-reverse.candidates[1].versusBaseline.delta);
});

test('empirical outcomes agree with exact probabilities and the redraw model improves its chosen target',()=>{
 const app=createApp(),noRedraw=simulate(app),redraw=simulate(app,[baseline,variant],{...config,mulligan:'goal'});
 for(const [i,row] of noRedraw.candidates.entries()){
  assert.ok(Math.abs(row.estimate-row.exact)<0.025);
  near(redraw.candidates[i].exact,1-(1-row.exact)**2);
  assert.ok(redraw.candidates[i].hits>=row.hits);
  assert.ok(redraw.candidates[i].redraws>0);
 }
});

test('custom groups normalize aliases, stay disjoint and honor copy thresholds',()=>{
 const app=createApp(),settings={...config,goal:'custom',draws:3,groups:[{ids:['ST3-4','ST3-04'],min:2},{ids:['BT4-048'],min:1}]};
 const input=plain(prepare(app,[baseline,variant],settings));
 assert.deepEqual(input.config.groups[0].ids,['ST3-04']);
 assert.deepEqual(input.candidates[0].counts,[baseline.cards['ST3-04'],baseline.cards['BT4-048']]);
 const groupA=input.candidates[0].counts[0],groupB=input.candidates[0].counts[1];
 near(input.candidates[0].exact,(groupA*(groupA-1)/2)*groupB/(50*49*48/6));
 assert.throws(()=>prepare(app,[baseline,variant],{...settings,groups:[{ids:['ST3-04'],min:1},{ids:['ST3-4'],min:1}]}));
 assert.throws(()=>prepare(app,[baseline,variant],{...settings,groups:[{ids:['BT4-003'],min:1},{ids:['BT4-048'],min:1}]}));
 assert.throws(()=>prepare(app,[baseline,variant],{...settings,groups:[{ids:['ZZ999-001'],min:1},{ids:['BT4-048'],min:1}]}));
 assert.throws(()=>prepare(app,[baseline,variant],{...settings,groups:[{ids:['ST3-04'],min:3},{ids:['BT4-048'],min:1}]}));
});

test('a known target absent from both decks stays at zero even after redraws',()=>{
 const app=createApp(),settings={...config,goal:'custom',mulligan:'goal',groups:[{ids:['BT4-115'],min:1},{ids:['BT4-048'],min:1}]};
 const report=simulate(app,[baseline,variant],settings);
 for(const row of report.candidates){assert.equal(row.hits,0);assert.equal(row.exact,0);assert.equal(row.redraws,config.runs)}
});

test('Digi-Eggs stay outside the 50-card sampling population',()=>{
 const app=createApp(),noEggs=structuredClone(baseline);delete noEggs.cards['BT4-003'];
 const report=simulate(app,[baseline,noEggs]);
 assert.equal(report.candidates[0].hits,report.candidates[1].hits);
 assert.equal(report.candidates[0].eggs,4);
 assert.equal(report.candidates[1].eggs,0);
 assert.equal(plain(prepare(app)).candidates[0].main.length,50);
});

test('invalid deck structure, unknown metadata and out-of-pool cards block the experiment',()=>{
 const app=createApp();
 for(const mutate of [d=>d.cards['ST3-04']--,d=>d.cards['ST3-04']++,d=>d.cards['BT3-003']=3,d=>{d.cards['ST3-04']--;d.cards['ZZ999-001']=1}]){
  const deck=structuredClone(baseline);mutate(deck);
  assert.throws(()=>prepare(app,[deck,variant]));
 }
 app.run("S.cards.find(c=>c.id==='ST3-04').level=null");
 assert.throws(()=>prepare(app));
 const other=createApp();other.run('S.sets=[1]');assert.throws(()=>prepare(other));
 const physical=createApp();physical.run("S.cards.find(c=>c.id==='ST3-04').game='tcg'");assert.throws(()=>prepare(physical));
});

test('invalid trial settings are rejected before sampling',()=>{
 const app=createApp();
 for(const bad of [{seed:-1},{seed:2**32},{seed:1.5},{runs:0},{runs:50001},{draws:0},{draws:51},{mulligan:'unknown'},{goal:'win-rate'}])assert.throws(()=>prepare(app,[baseline,variant],{...config,...bad}));
 assert.throws(()=>prepare(app,[baseline]));
 assert.throws(()=>prepare(app,Array(5).fill(baseline)));
});

test('Wilson intervals remain bounded and retain nonzero sampling uncertainty at the edges',()=>{
 const app=createApp(),zero=plain(app.run('drawWilson(0,1000)')),all=plain(app.run('drawWilson(1000,1000)'));
 near(zero.low,0);near(zero.high,3.841458820694124/(1000+3.841458820694124));
 near(all.high,1);near(all.low,1-zero.high);
 const half=plain(app.run('drawWilson(500,1000)'));near(half.low,1-half.high);
 assert.ok(half.low<0.5&&half.high>0.5);
});

test('generator yields bounded progress and can stop without mutating the workspace',()=>{
 const app=createApp(),before=JSON.stringify(app.state()),job=app.run('drawExperiment(prepareDrawExperiment('+JSON.stringify([baseline,variant])+','+JSON.stringify({...config,runs:1000})+'))');
 assert.deepEqual(plain(job.next()),{done:false,value:{completed:500,total:1000}});
 job.return();assert.equal(job.next().done,true);
 assert.equal(JSON.stringify(app.state()),before);
});

test('results become unavailable after changes to decks, metadata, pool or target',()=>{
 for(const change of ["S.deck.cards['ST3-04']--;S.deck.cards['BT1-087']++","S.cards.find(c=>c.id==='ST3-04').level=4","S.sets=[1]","drawDraft.goal='curve'"]){
  const app=createApp();
  app.run("drawDraft.runs='1000';drawSignature=JSON.stringify(drawInput());let job=drawExperiment(drawInput()),step;do{step=job.next()}while(!step.done);drawResult=step.value");
  assert.ok(app.run('currentDrawReport()'));
  app.run(change);
  assert.equal(app.run('currentDrawReport()'),null);
 }
});
