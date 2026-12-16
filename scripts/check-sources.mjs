import { mkdir, writeFile } from 'node:fs/promises';
import { robotsAllow } from './refresh-cards.mjs';

await mkdir(new URL('../reports/',import.meta.url),{recursive:true});
const sources=[
 {id:'card-nexus',url:'https://cardnexus.app/robots.txt',path:'/api/v1/cards/BT4-048?game=alysion',docs:'https://cardnexus.app/developers'},
];
const results=[];
for(const source of sources) {
 try {
  const response=await fetch(source.url,{headers:{'User-Agent':'AlysionMetaLab/0.7 (https://github.com/Taube189/Alysion-Meta-Lab)'},signal:AbortSignal.timeout(15000),redirect:'error'});
  if(!response.ok)throw Error('HTTP '+response.status);
  const allowed=robotsAllow(await response.text(),source.path);
  results.push({...source,allowed,status:allowed?'accessible':'blocked'});
 }catch(error){results.push({...source,status:'failed',error:error.message});}
}
await writeFile(new URL('../reports/source-access.json',import.meta.url),JSON.stringify({checked:new Date().toISOString(),results},null,2)+'\n');
if(results.some(source=>source.status!=='accessible'))process.exitCode=1;
console.log(results.map(source=>source.id+': '+source.status).join('\n'));
