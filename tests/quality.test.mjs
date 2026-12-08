import assert from 'node:assert/strict';
import test from 'node:test';
import { createApp } from './harness.mjs';

const plain=value=>JSON.parse(JSON.stringify(value));
const card={id:'BD12-001',name:'Documented card',game:'alysion',pack:12,level:3,type:'Digimon',source:'https://example.com/digital-card',checked:'2026-12-08',effectLanguage:'en',effectsChecked:true,effect:null,inheritedEffect:null,securityEffect:null};

test('quality separates a reviewed no-effect card from unverified prose and physical data',()=>{
 const app=createApp();
 const quality=c=>plain(app.run('cardQuality('+JSON.stringify(c)+',"2026-12-08")'));
 assert.deepEqual(quality(card),{digital:true,effects:true,effectText:false,digitalPack:true,imageDocumented:false,stale:false,engine:false});
 assert.equal(quality({...card,game:'tcg',effect:'A physical effect'}).effects,false);
 assert.equal(quality({...card,effectsChecked:false,effect:'Unreviewed effect'}).effects,false);
 assert.equal(quality({...card,checked:'2026-12-09'}).digital,false);
 assert.equal(quality({...card,inheritedEffect:undefined}).effects,false);
 assert.equal(quality({...card,effect:'Text from digital source'}).effectText,true);
});

test('quality tracks dated source freshness and distinguishes documented image origin',()=>{
 const app=createApp(),quality=c=>plain(app.run('cardQuality('+JSON.stringify(c)+',"2026-12-08")'));
 assert.equal(quality({...card,checked:'2026-11-08'}).stale,false);
 assert.equal(quality({...card,checked:'2026-11-07'}).stale,true);
 assert.equal(quality({...card,checked:'2026-02-31'}).stale,true);
 const image={...card,image:'https://example.com/card.webp'};
 assert.equal(quality(image).imageDocumented,false);
 const documented={...image,imageSource:'https://example.com/digital-images',imageGame:'alysion',imageChecked:'2026-12-08'};
 assert.equal(quality(documented).imageDocumented,true);
 assert.equal(quality({...documented,imageGame:'tcg'}).imageDocumented,false);
 assert.equal(quality({...documented,imageChecked:'2026-12-09'}).imageDocumented,false);
});

test('quality report retains empty future sets and unknown membership without claiming catalog completeness',()=>{
 const app=createApp();
 app.run('S.cards='+JSON.stringify([card,{id:'ZZ1-001',name:'Unresolved',pack:null}])+";S.sets=[12];S.starters=false;S.setDirectory.push({id:12,name:'Future',status:'unknown',source:'https://example.com',checked:''})");
 const report=plain(app.run('catalogQuality("2026-12-08")'));
 assert.equal(report.overall.known,2);
 assert.equal(report.overall.digital,1);
 assert.equal(report.overall.engine,0);
 assert.equal(report.selected.known,1);
 assert.equal(report.sets.find(s=>s.id===null).known,1);
 assert.equal(report.sets.find(s=>s.id===1).known,0);
 assert.equal(report.complete,false);
 assert.equal(report.totalDigitalCatalog,null);
 assert.equal('decks' in report,false);
});

test('quality filters combine with the existing set filters instead of replacing them',()=>{
 const app=createApp(),checked=new Date().toISOString().slice(0,10);
 app.run('S.cards='+JSON.stringify([{...card,checked},{...card,id:'BD12-002',checked,effectsChecked:false},{id:'ZZ1-001',name:'Unresolved',pack:null}])+";onlyPool=false;qualityFilter='effects-missing';packFilter='12'");
 assert.deepEqual(plain(app.run('filteredCards().map(c=>c.id)')),['BD12-002']);
 app.run("packFilter='unknown'");
 assert.deepEqual(plain(app.run('filteredCards().map(c=>c.id)')),['ZZ1-001']);
});

test('digital imports preserve a newer local source and reject a mixed or future batch atomically',()=>{
 const app=createApp();
 app.run('importDigitalCards('+JSON.stringify([card])+')');
 const before=JSON.stringify(app.state());
 const old={...card,name:'Older response',checked:'2026-12-01'};
 assert.deepEqual(plain(app.run('importDigitalCards('+JSON.stringify([old])+')')),{updated:0,skipped:1});
 assert.equal(JSON.stringify(app.state()),before);
 for(const bad of [{...card,id:'BD12-002',game:'tcg'},{...card,id:'BD12-002',checked:'2999-01-01'}]){
  assert.throws(()=>app.run('importDigitalCards('+JSON.stringify([{...card,name:'Must not apply'},bad])+')'));
  assert.equal(JSON.stringify(app.state()),before);
 }
});

test('API adapter distinguishes absent effect channels and rejects invalid source dates',()=>{
 const app=createApp(),today=new Date().toISOString().slice(0,10);
 const data={id:'BD12-001',game:'alysion',name:'Test',set:'BD12',level:3,type:'Digimon',url:'https://example.com/card',effect:null,inheritedEffect:null,securityEffect:null};
 const normalize=value=>plain(app.run('normalizeCardNexus('+JSON.stringify(value)+',"BD12-001",'+JSON.stringify(today)+')'));
 assert.equal(normalize({data}).effectsChecked,true);
 assert.equal(normalize({data:{...data,securityEffect:undefined}}).effectsChecked,false);
 assert.equal(normalize({data}).game,'alysion');
 for(const updated of ['bad-date','2026-02-31','2999-01-01'])assert.throws(()=>normalize({data,updated}));
});
