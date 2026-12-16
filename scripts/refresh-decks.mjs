import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createApp } from '../tests/harness.mjs';
import { robotsAllow } from './refresh-cards.mjs';

const projectRoot=new URL('../',import.meta.url);
const source='https://cardnexus.app/api/v1/alysion/decks';
async function get(url){
 const response=await fetch(url,{headers:{'User-Agent':'AlysionMetaLab/0.8 (https://github.com/Taube189/Alysion-Meta-Lab)'},redirect:'error',signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('HTTP '+response.status+' from '+url);
 const text=await response.text();if(text.length>5000000)throw Error('Source response too large');return text;
}
export async function refreshDecks({getSource=get,directory=projectRoot}={}){
 const root=directory;
 const checked=new Date().toISOString().slice(0,10),report={checked,source,docs:'https://cardnexus.app/developers',status:'failed',requests:0};
 await mkdir(new URL('reports/',root),{recursive:true});
 try{
  const robots=await getSource('https://cardnexus.app/robots.txt');report.requests++;
  if(!robotsAllow(robots,'/api/v1/alysion/decks'))throw Error('Robots policy blocks the deck API');
  report.robotsSha256=createHash('sha256').update(robots).digest('hex');
  const text=await getSource(source);report.requests++;const response=JSON.parse(text);
  const app=createApp();app.run('globalThis.libraryCheck=normalizeDeckLibrary('+JSON.stringify(response)+','+JSON.stringify(checked)+')');
  const normalized=JSON.parse(app.run('JSON.stringify(libraryCheck)'));
  const destination=new URL('deck-library.json',root);
  let old;try{old=JSON.parse(await readFile(destination,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
  if(old){app.run('globalThis.previousLibrary=validateLibrarySnapshot('+JSON.stringify(old)+')');const previous=JSON.parse(app.run('JSON.stringify(previousLibrary)'));if(previous.updated&&(!normalized.updated||previous.updated>normalized.updated))throw Error('Older source library rejected');}
  // Keep the published lists and attribution, without unrelated stream counts or card effects/art.
  const rows=response.data.decks.map(row=>Object.fromEntries(['id','url','title','evidence_type','archetype','colors','player_rank','counts_as_master','counts_as_diamond','author','source_url','deck_code','deck_code_date','deck_code_origin','published','main','eggs','cards','seal','unconfirmed','format','unit','pool','starters'].filter(k=>Object.hasOwn(row,k)).map(k=>[k,k==='cards'?row.cards.map(c=>({id:c.id,name:c.name,n:c.n,group:c.group})):row[k]])));
  const snapshot={schema:1,provider:'Card Nexus',checked,response:{data:{game:'alysion',total:rows.length,updated:response.data.updated,decks:rows},attribution:{required:true,text:response.attribution.text,url:response.attribution.url},license:response.license}};
  app.run('validateLibrarySnapshot('+JSON.stringify(snapshot)+')');
  const pending=new URL('deck-library.json.pending',root);await writeFile(pending,JSON.stringify(snapshot)+'\n');await rename(pending,destination);
  Object.assign(report,{status:'validated',sourceSha256:createHash('sha256').update(text).digest('hex'),lists:normalized.decks.length,structurallyComplete:normalized.decks.filter(d=>d.complete).length,unknownFormats:normalized.decks.filter(d=>d.format==='unknown').length,license:normalized.license});
  console.log('Validated '+report.lists+' published lists; '+report.structurallyComplete+' structurally complete. No win rates inferred.');
 }catch(error){report.error=error.message;throw error}
 finally{await writeFile(new URL('reports/deck-refresh.json',root),JSON.stringify(report,null,2)+'\n')}
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await refreshDecks();
