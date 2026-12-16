import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { catalogSource, normalizeCatalog, canonicalID } from './catalog-source.mjs';
import { robotsAllow } from './refresh-cards.mjs';
import { createApp } from '../tests/harness.mjs';

const root = new URL('../', import.meta.url);
export async function refreshCatalog({ request = fetch, destination = new URL('card-snapshot.json', root), reportURL = new URL('reports/catalog-refresh.json', root), checked = new Date().toISOString().slice(0,10) } = {}) {
  const report = { checked, provider: catalogSource.provider, requests: [], status: 'failed' };
  await mkdir(new URL('./', reportURL), { recursive: true });
  async function get(url, json = false) {
    const response = await request(url, { headers: { 'User-Agent': 'AlysionMetaLab/0.9 (https://github.com/Taube189/Alysion-Meta-Lab)', Accept: json ? 'application/json' : 'text/plain, text/html' }, signal: AbortSignal.timeout(20000), redirect: 'error' });
    if (!response.ok) throw Error('Catalog source HTTP ' + response.status);
    const text = await response.text();
    if (text.length > 8000000) throw Error('Catalog response too large');
    report.requests.push({ url, sha256: createHash('sha256').update(text).digest('hex') });
    return json ? JSON.parse(text) : text;
  }
  try {
    const robots = await get(catalogSource.robots);
    for (const url of [catalogSource.index, catalogSource.tips]) if (!robotsAllow(robots, new URL(url).pathname)) throw Error('Catalog source policy blocks resource');
    const index = await get(catalogSource.index), tips = await get(catalogSource.tips, true);
    const snapshot = normalizeCatalog(index, tips, checked);
    let previous;
    try { previous = JSON.parse(await readFile(destination, 'utf8')); } catch(error) { if (error.code !== 'ENOENT') throw error; }
    if (previous?.checked > checked) throw Error('A newer catalog snapshot is already present');
    if (previous?.coverage?.releasedIDs?.some(id => !snapshot.coverage.releasedIDs.includes(canonicalID(id)))) throw Error('Released cards disappeared; review the source change before replacing the catalog');
    const app = createApp();
    app.run('validateCardSnapshot(' + JSON.stringify(snapshot) + ')');
    const pending = new URL(destination.href + '.pending');
    await writeFile(pending, JSON.stringify(snapshot) + '\n');
    await rename(pending, destination);
    Object.assign(report, { status: 'validated', indexed: snapshot.cards.length, released: snapshot.coverage.releasedIDs.length, unreleased: snapshot.coverage.unreleased });
    return report;
  } catch(error) { report.error = error.message; throw error; }
  finally { await writeFile(reportURL, JSON.stringify(report, null, 2) + '\n'); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await refreshCatalog()));
}
