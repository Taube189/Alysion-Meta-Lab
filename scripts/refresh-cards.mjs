import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { createApp } from '../tests/harness.mjs';

const root = new URL('../', import.meta.url);
const userAgent = 'AlysionMetaLab/0.7 (https://github.com/Taube189/Alysion-Meta-Lab)';
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

export function robotsAllow(text, pathname) {
  const groups = [];
  let group = null;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.split('#')[0].trim();
    const match = /^(user-agent|allow|disallow)\s*:\s*(.*)$/i.exec(line);
    if (!match) continue;
    const [, directive, value] = match;
    if (directive.toLowerCase() === 'user-agent') {
      if (!group || group.rules.length) { group = { agents: [], rules: [] }; groups.push(group); }
      group.agents.push(value.toLowerCase());
    } else if (group && value) group.rules.push({ allow: directive.toLowerCase() === 'allow', path: value });
  }
  const named = groups.filter(group => group.agents.some(agent => agent !== '*' && 'alysionmetalab'.includes(agent)));
  const applicable = named.length ? named : groups.filter(group => group.agents.includes('*'));
  const rules = applicable.flatMap(group => group.rules).filter(rule => {
    const expression = rule.path.split('*').map(part => part.replace(/[.+?^{}()|[\]\\]/g, '\\$&')).join('.*');
    return new RegExp('^' + expression).test(pathname);
  }).sort((a,b) => b.path.length - a.path.length || Number(b.allow) - Number(a.allow));
  return rules[0]?.allow ?? true;
}

async function get(url, json = false) {
  const response = await fetch(url, {
    headers: { 'User-Agent': userAgent, Accept: json ? 'application/json' : 'text/plain' },
    signal: AbortSignal.timeout(15000),
    redirect: 'error',
  });
  if (!response.ok) throw new Error('HTTP ' + response.status + ' from ' + url);
  const text = await response.text();
  if (text.length > 2000000) throw new Error('Unexpectedly large source response');
  return json ? JSON.parse(text) : text;
}

export async function refresh(limit = 8) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error('Limit must be between 1 and 100.');
  const checked = new Date().toISOString().slice(0,10);
  const reports = new URL('reports/',root);
  await mkdir(reports,{recursive:true});
  const snapshotUrl = new URL('card-snapshot.json', root);
  let previous = { schema:1,provider:'Card Nexus',checked,cards:[] };
  try { previous = JSON.parse(await readFile(snapshotUrl,'utf8')); }
  catch(error) { if (error.code !== 'ENOENT') throw error; }
  if (previous.schema === 2) throw new Error('Use scripts/refresh-catalog.mjs for the complete reference snapshot. The legacy rotating refresh cannot replace schema 2.');
  const app = createApp();
  const cards = new Map(previous.cards.map(card=>[card.id,card]));
  const report = { checked, provider:'Card Nexus', docs:'https://cardnexus.app/developers', terms:'https://digimoncard.io/api-documentation', requested:[], status:'failed' };
  try {
    const robots = await get('https://cardnexus.app/robots.txt');
    if (!robotsAllow(robots,'/api/v1/cards/BT4-048?game=alysion')) throw new Error('Robots policy blocks the API path.');
    report.robotsSha256 = createHash('sha256').update(robots).digest('hex');
    const known = app.state().cards.slice().sort((a,b)=>
      (cards.get(a.id)?.checked||'').localeCompare(cards.get(b.id)?.checked||'') ||
      Number(b.id==='BT4-048')-Number(a.id==='BT4-048') || a.id.localeCompare(b.id)
    ).slice(0,limit);
    for (const [index,card] of known.entries()) {
      if (index) await wait(3200); // At most 19 requests/minute, below the documented free limit.
      const url='https://cardnexus.app/api/v1/cards/'+encodeURIComponent(card.id)+'?game=alysion';
      const response=await get(url,true);
      if (response.updated && String(response.updated).slice(0,10)>checked) throw new Error('Future-dated source response requires review.');
      app.run('globalThis.normalized=normalizeCardNexus('+JSON.stringify(response)+','+JSON.stringify(card.id)+','+JSON.stringify(checked)+')');
      const normalized=JSON.parse(app.run('JSON.stringify(normalized)'));
      cards.set(card.id,normalized);
      report.requested.push({id:card.id,url,sha256:createHash('sha256').update(JSON.stringify(response)).digest('hex')});
    }
    const snapshot={schema:1,provider:'Card Nexus',checked,complete:false,knownCards:app.state().cards.length,cards:[...cards.values()].sort((a,b)=>a.id.localeCompare(b.id))};
    report.status='validated';
    report.cards=snapshot.cards.length;
    report.complete=false;
    const temporary=new URL('card-snapshot.json.pending',root);
    await writeFile(temporary,JSON.stringify(snapshot,null,2)+'\n');
    await rename(temporary,snapshotUrl);
  } catch(error) {
    report.error=error.message;
    throw error;
  } finally {
    await writeFile(new URL('card-refresh.json',reports),JSON.stringify(report,null,2)+'\n');
  }
  console.log('Validated '+report.requested.length+' digital cards. Snapshot remains a partial catalog.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argument=process.argv.indexOf('--limit');
  await refresh(argument<0?8:Number(process.argv[argument+1]));
}
