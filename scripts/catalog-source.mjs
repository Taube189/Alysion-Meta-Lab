// Alysion GG exposes these same public resources to its card browser.
// This adapter uses the published card membership and image paths, never guessed IDs.
export const catalogSource = {
  provider: 'Alysion GG',
  index: 'https://alysion.gg/cards/',
  tips: 'https://alysion.gg/card-tips.json',
  robots: 'https://alysion.gg/robots.txt',
};

export function plainText(value) {
  if (typeof value !== 'string' || value.length > 20000) throw Error('Invalid source text');
  const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  return value.replace(/<\s*(script|style)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<br\s*\/?\s*>/gi, '\n').replace(/<\/p\s*>/gi, '\n\n').replace(/<\/?(?:p|strong|em|b|i|span|a|div|ul|ol|li)\b[^>]*>/gi, '')
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, entity) => {
      if (!entity.startsWith('#')) return entities[entity.toLowerCase()] ?? whole;
      const code = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
      if (!Number.isInteger(code) || code < 1 || code > 0x10ffff || code >= 0xd800 && code <= 0xdfff) throw Error('Invalid source entity');
      return String.fromCodePoint(code);
    }).replace(/[ \t]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function canonicalID(value) {
  if (typeof value !== 'string' || !/^[A-Z]+\d*-\d+$/i.test(value)) throw Error('Invalid source card ID');
  return value.toUpperCase().replace(/^([A-Z]+)0*(\d+)-0*(\d+)$/, (_, p, set, n) => p + Number(set) + '-' + Number(n))
    .replace(/^((?:BD|BT|ST)\d+-)(\d+)$/, (_, prefix, n) => prefix + n.padStart(prefix.startsWith('ST') ? 2 : 3, '0'));
}

function safeSourceURL(value, prefix) {
  const url = new URL(value, catalogSource.index);
  if (url.origin !== 'https://alysion.gg' || !url.pathname.startsWith(prefix) || url.username || url.password || url.search || url.hash) throw Error('Unexpected source URL');
  return url.href;
}

export function normalizeCatalog(index, tips, checked) {
  if (typeof index !== 'string' || !tips || typeof tips !== 'object' || Array.isArray(tips)) throw Error('Invalid catalog response');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checked) || new Date(checked).toISOString().slice(0, 10) !== checked || checked > new Date().toISOString().slice(0, 10)) throw Error('Invalid catalog date');
  const articles = [...index.matchAll(/<article\b((?:[^>"']|"[^"]*"|'[^']*')*)>([\s\S]*?)<\/article>/g)].filter(m => /\bclass="[^"]*\bcard-cell\b/.test(m[1]));
  const cards = [], seen = new Set();
  for (const [, attributes, body] of articles) {
    const attrs = Object.fromEntries([...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], plainText(m[2])]));
    const providerId = body.match(/\bdata-card-tip="([^"]+)"/)?.[1], tip = tips[providerId];
    const id = canonicalID(providerId);
    if (seen.has(id)) throw Error('Duplicate source card ID');
    seen.add(id);
    if (!tip || typeof tip.name !== 'string' || !tip.name.trim() || !['text', 'inherited', 'stats', 'meta', 'traits'].every(key => typeof tip[key] === 'string')) throw Error('Missing card details: ' + id);
    if (canonicalID(tip.meta.split(' · ')[0]) !== id) throw Error('Mismatched card details: ' + id);
    const name = plainText(tip.name), caption = plainText(body.match(/<strong>([\s\S]*?)<\/strong>/)?.[1] || '');
    if (name !== caption || !['Digimon', 'Digi-Egg', 'Tamer', 'Option'].includes(attrs['data-type'])) throw Error('Conflicting card identity: ' + id);
    const colors = attrs['data-colors']?.split(/[|,]/).map(c => c.trim()) || [];
    if (!/\bdata-pack(?:\s|=|$)/.test(attributes) || !colors.length || !colors.every(c => ['Red','Blue','Yellow','Green','Black','Purple','White'].includes(c)) || attrs['data-rarity'] && !['C','U','R','SR','SEC','P'].includes(attrs['data-rarity']) || !attrs['data-rarity'] && attrs['data-availability'] === 'In the game') throw Error('Missing source metadata: ' + id);
    const availability = { 'In the game': 'released', 'Not yet released': 'unreleased' }[attrs['data-availability']];
    if (!availability) throw Error('Unknown source availability');
    const packLabel = attrs['data-pack'] || '', match = /^BD-0*(\d+)$/.exec(packLabel);
    if (packLabel && !match) throw Error('Unknown digital pack assignment');
    // Unreleased paper starter cards must never enter the live special/starter pool.
    const pack = match ? Number(match[1]) : availability === 'released' ? 0 : null;
    const level = attrs['data-level'] ? Number(attrs['data-level']) : null;
    const statLevel = /^Lv\.(\d)/.exec(tip.stats);
    if (statLevel && Number(statLevel[1]) !== level || ['Digimon', 'Digi-Egg'].includes(attrs['data-type']) && ![2,3,4,5,6,7].includes(level)) throw Error('Conflicting source level');
    const cost = /\bPlay cost (\d+)/.exec(tip.stats), dp = /\b([\d,]+) DP/.exec(tip.stats);
    const requirementText = tip.stats.split('Digivolve ')[1] || '';
    const requirements = [...requirementText.matchAll(/(\d+) from (Red|Blue|Yellow|Green|Black|Purple|White) Lv\.(\d)/g)].map(m => ({ cost: Number(m[1]), color: m[2], level: Number(m[3]) }));
    // Split only an explicit Security heading, never "Security A. +1" or prose.
    const security = /<strong>\s*\[?Security\]?\s*<\/strong>/i.exec(tip.text);
    const effect = plainText(security ? tip.text.slice(0, security.index) : tip.text) || null;
    const securityEffect = security ? plainText(tip.text.slice(security.index + security[0].length)) || null : null;
    const imagePath = body.match(/<img\b[^>]*\bsrc="([^"]+)"/)?.[1];
    if (imagePath && !/^\/(?:game|tcg|images\/reveals)\/[^?#]+\.webp$/.test(imagePath)) throw Error('Unknown image family');
    const sourcePath = body.match(/<a\b[^>]*\bhref="([^"]+)"/)?.[1];
    if (!sourcePath) throw Error('Missing card source');
    cards.push({
      id, providerId, name, game: 'alysion', type: attrs['data-type'], level, pack,
      paperSet: attrs['data-set'], availability, availabilitySource: catalogSource.index,
      color: colors.join('|'), rarity: attrs['data-rarity'] || null,
      dp: dp ? Number(dp[1].replace(/,/g, '')) : null, playCost: cost ? Number(cost[1]) : null,
      effect, inheritedEffect: plainText(tip.inherited) || null, securityEffect,
      effectLanguage: /^Untranslated card$/i.test(name) ? 'unknown' : 'en', effectsChecked: !/^Untranslated card$/i.test(name), effectStatus: /^Untranslated card$/i.test(name) ? 'untranslated-reference' : 'community-digital-reference',
      digivolveRequirements: requirements, digivolveText: requirementText || null,
      traits: plainText(tip.traits).split('|').map(s => s.trim()).filter(Boolean),
      ...(imagePath ? { image: safeSourceURL(imagePath, '/'), imageGame: imagePath.startsWith('/tcg/') ? 'tcg' : 'alysion',
        imageSource: safeSourceURL(sourcePath, '/cards/'), imageChecked: checked } : {}),
      source: safeSourceURL(sourcePath, '/cards/'), sourceProvider: catalogSource.provider,
      sourceTerms: catalogSource.index, attribution: 'Card reference: Alysion GG · card text and art © Bandai / Toei Animation', checked,
    });
  }
  if (!cards.length || cards.length > 5000 || cards.length !== Object.keys(tips).length) throw Error('Incomplete or unexpected source catalog');
  const announced = index.match(/All (\d+) cards/);
  if (announced && Number(announced[1]) !== cards.length) throw Error('Source card count changed while reading');
  cards.sort((a,b) => a.id.localeCompare(b.id));
  const released = cards.filter(c => c.availability === 'released').map(c => c.id);
  return { schema: 2, provider: catalogSource.provider, checked, complete: false,
    coverage: { scope: 'community-reference', clientVersion: index.match(/version (\d+\.\d+\.\d+)/)?.[1] || null, source: catalogSource.index, checked, releasedIDs: released,
      unreleased: cards.length - released.length, totalIndexed: cards.length,
      limitation: 'Complete for this community reference snapshot; not independent confirmation of every card in the live client. Paper thumbnail fallbacks and unreleased cards remain labeled.' }, cards };
}
