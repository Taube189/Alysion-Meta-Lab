import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { normalizeCatalog, canonicalID, plainText } from '../scripts/catalog-source.mjs';
import { refreshCatalog } from '../scripts/refresh-catalog.mjs';
import { index, tips } from './catalog-fixture.mjs';
import { createApp } from './harness.mjs';

const checked = '2026-12-16';
const fixture = () => normalizeCatalog(index, structuredClone(tips), checked);
const plain = x => JSON.parse(JSON.stringify(x));
const actual = JSON.parse(await readFile(new URL('../card-snapshot.json', import.meta.url), 'utf8'));

test('full reference snapshot contains every declared released ID once, without promoting paper starters', () => {
  const app = createApp();
  const valid = plain(app.run('validateCardSnapshot(' + JSON.stringify(actual) + ')'));
  assert.equal(valid.cards.length, valid.coverage.totalIndexed);
  assert.ok(valid.coverage.releasedIDs.length >= 631);
  assert.equal(valid.cards.filter(c => c.availability === 'unreleased').length, valid.coverage.unreleased);
  assert.equal(valid.cards.filter(c => c.availability === 'released' && !c.image).length, 0);
  assert.ok(valid.cards.filter(c => c.availability === 'released' && c.imageGame === 'tcg').length > 0);
  assert.equal(valid.cards.filter(c => c.availability === 'unreleased' && c.pack === 0).length, 0);
  assert.equal(valid.complete, false); // Reference completeness is not an independently verified live-client total.
});

test('source parsing preserves name brackets, decodes entities and separates security from attack keywords', () => {
  const value = fixture(), get = id => value.cards.find(c => c.id === id);
  assert.equal(get('BT1-106').name, 'Symphony No. 1 <Polyphony>');
  assert.match(get('BD1-006').effect, /^Security A\. \+1/);
  assert.equal(get('BD1-006').securityEffect, null);
  assert.equal(get('ST1-16').effect, "Main Delete 1 of your opponent's Digimon.");
  assert.equal(get('ST1-16').securityEffect, "Activate this card's Main effect.");
  assert.ok(get('BD1-001').inheritedEffect.includes("Digimon's"));
  assert.equal(get('BD1-001').effect, null);
  assert.deepEqual(get('BD1-006').digivolveRequirements, [{ cost: 3, color: 'Red', level: 5 }]);
  assert.equal(get('SD1-1').providerId, 'SD1-01');
  assert.equal(get('BT5-086').availability, 'unreleased');
  assert.equal(get('N-04').image, undefined);
  assert.equal(plainText('<script>alert(1)</script><p>A &amp; B<br>Next</p>'), 'A & B\nNext');
});

test('source drift, missing details, unsafe paths and ambiguous availability reject the entire catalog', () => {
  for (const [html, data] of [
    [index, { ...tips, 'BD1-006': undefined }],
    [index.replace('All 7 cards', 'All 8 cards'), tips],
    [index.replace('data-availability="In the game"', 'data-availability="Unknown"'), tips],
    [index.replace('/game/BD1-006.webp', 'https://other.invalid/image.webp'), tips],
    [index.replace('data-level="6"', 'data-level="5"'), tips],
    [index + index, tips],
  ]) assert.throws(() => normalizeCatalog(html, data, checked));
});

test('catalog loading is atomic, backs up the exact old workspace and leaves saved decks and plans intact', () => {
  const app = createApp(), before = app.values.get('alysion-lab-v1');
  const saved = app.state().deck;
  app.run('applyCardSnapshot(' + JSON.stringify(actual) + ')');
  assert.deepEqual(app.state().deck, saved);
  assert.equal(app.values.get('alysion-lab-v1-backup'), before);
  const quality = plain(app.run('catalogQuality()'));
  assert.equal(quality.reference.total, actual.coverage.releasedIDs.length);
  assert.equal(quality.reference.present, actual.coverage.releasedIDs.length);
  assert.equal(quality.reference.complete, true);
  assert.equal(quality.totalDigitalCatalog, null);
  const backup = app.values.get('alysion-lab-v1-backup');
  assert.equal(app.run('applyCardSnapshot(' + JSON.stringify(actual) + ').updated'), 0);
  assert.equal(app.values.get('alysion-lab-v1-backup'), backup);
  const bad = structuredClone(actual); bad.cards[bad.cards.length - 1].image = 'javascript:alert(1)';
  const state = JSON.stringify(app.state());
  assert.throws(() => app.run('applyCardSnapshot(' + JSON.stringify(bad) + ')'));
  assert.equal(JSON.stringify(app.state()), state);
  const reloaded = createApp({ stored: app.values.get('alysion-lab-v1') });
  assert.deepEqual(reloaded.state().catalogCoverage, app.state().catalogCoverage);
  assert.deepEqual(reloaded.state().deck, saved);
});

test('catalog quota failures leave both memory and the primary workspace unchanged', () => {
  const raw = createApp().values.get('alysion-lab-v1');
  const app = createApp({ stored: raw });
  const state = JSON.stringify(app.state());
  app.run("localStorage.setItem=()=>{throw Error('Quota exceeded')}");
  assert.throws(() => app.run('applyCardSnapshot(' + JSON.stringify(actual) + ')'), /Quota/);
  assert.equal(JSON.stringify(app.state()), state);
  assert.equal(app.values.get('alysion-lab-v1'), raw);
});

test('a newer local card survives an older reference without changing selected pool or evidence', () => {
  const app = createApp(), value = fixture();
  app.run('S.cards.push(' + JSON.stringify({ ...value.cards[0], checked, name: 'Newer personal record' }) + ');S.sets=[4];S.poolMode="custom"');
  value.checked = value.coverage.checked = '2026-12-15';
  value.cards.forEach(c => c.checked = '2026-12-15');
  const old = app.state().records;
  const result = plain(app.run('applyCardSnapshot(' + JSON.stringify(value) + ')'));
  assert.equal(result.skipped, 1);
  assert.equal(app.run('get(' + JSON.stringify(value.cards[0].id) + ').name'), 'Newer personal record');
  assert.deepEqual(app.state().sets, [4]);
  assert.deepEqual(app.state().records, old);
});

test('unreleased references remain outside the current pool and effect search combines with filters and paging', () => {
  const app = createApp(); app.run('applyCardSnapshot(' + JSON.stringify(actual) + ')');
  assert.equal(app.run("allowed(get('BT5-086'))"), false);
  app.run("S.sets=[1,2,3,4,5];S.poolMode='custom'");
  assert.equal(app.run("allowed(get('BT5-086'))"), true);
  assert.equal(app.run("allowed(get('ST7-02'))"), false);
  app.run("onlyPool=false;catalogAvailability='unreleased'");
  assert.equal(app.run('filteredCards().length'), actual.coverage.unreleased);
  app.run("catalogAvailability='all';search='Jamming'");
  assert.ok(app.run('filteredCards().length') > 0);
  app.run("search='';catalogPage=0");
  const page = app.run('catalogTiles()');
  assert.equal((page.match(/class="card"/g) || []).length, 60);
  app.run('catalogPage=1');
  assert.notEqual(app.run('catalogTiles()'), page);
});

test('boss covers prefer the defining Digimon over a level-seven tech and allow persistent exact choices', () => {
  const app = createApp(); app.run('applyCardSnapshot(' + JSON.stringify(actual) + ')');
  const before = app.run('fingerprint(S.deck)');
  assert.equal(app.run('deckBoss(S.deck).card.id'), 'BT4-048');
  app.run("setDeckBoss('BT4-091')");
  assert.equal(app.run('deckBoss(S.deck).card.id'), 'BT4-091');
  assert.equal(app.run('fingerprint(S.deck)'), before);
  const stored = app.values.get('alysion-lab-v1'), reload = createApp({ stored });
  assert.equal(reload.state().deck.bossId, 'BT4-091');
  for (const id of ['BT1-087', 'BD1-006', 'not-an-id']) assert.throws(() => app.run('setDeckBoss(' + JSON.stringify(id) + ')'));
  assert.equal(app.values.get('alysion-lab-v1'), stored);
  app.run("setDeckBoss('')");
  assert.equal(app.run('deckBoss(S.deck).card.id'), 'BT4-048');
  assert.equal(app.run("deckBoss({name:'Gaia Force',cards:{'ST1-16':4}}).card"), null);
});

test('source deck aliases resolve to the actual catalog without evading the copy limit', () => {
  const app = createApp(); app.run('applyCardSnapshot(' + JSON.stringify(actual) + ')');
  assert.equal(canonicalID('BD01-01'), 'BD1-001');
  assert.equal(canonicalID('SD01-02'), 'SD1-2');
  assert.equal(app.run("get('SD1-02').id"), 'SD1-2');
  app.run("S.deck={name:'Red Rubeusdramon',cards:{'SD1-02':4,'BD1-006':2}}");
  assert.equal(app.run("canAdd(get('SD1-2'))"), false);
  assert.equal(app.run("deckCardKey('SD1-2')"), 'SD1-02');
  assert.equal(app.run('deckBoss(S.deck).card.id'), 'BD1-006');
});

test('catalog refresh uses three public resources and retains the old file on blocked or shrinking sources', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'alysion-catalog-'));
  const base = resolve(tmpdir()) + sep;
  if (!resolve(dir).startsWith(base)) throw Error('Temporary directory escaped intended root');
  t.after(() => rm(dir, { recursive: true, force: true }));
  const destination = pathToFileURL(join(dir, 'snapshot.json')), reportURL = pathToFileURL(join(dir, 'report.json'));
  const requests = [], request = async url => {
    requests.push(url);
    return { ok: true, text: async () => url.endsWith('robots.txt') ? 'User-agent: *\nAllow: /' : url.endsWith('.json') ? JSON.stringify(tips) : index };
  };
  const report = await refreshCatalog({ request, destination, reportURL, checked });
  assert.equal(report.status, 'validated'); assert.equal(requests.length, 3);
  const original = await readFile(destination, 'utf8');
  await assert.rejects(refreshCatalog({ request: async () => ({ ok: true, text: async () => 'User-agent: *\nDisallow: /' }), destination, reportURL, checked }), /policy/);
  assert.equal(await readFile(destination, 'utf8'), original);
  const larger = JSON.parse(original); larger.coverage.releasedIDs.push('BT1-010'); await writeFile(destination, JSON.stringify(larger));
  const prior = await readFile(destination, 'utf8');
  await assert.rejects(refreshCatalog({ request, destination, reportURL, checked }), /disappeared/);
  assert.equal(await readFile(destination, 'utf8'), prior);
});
