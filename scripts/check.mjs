import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export function appScript() {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const blocks = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
  if (blocks.length !== 1) throw new Error('Expected one self-contained application script.');
  return blocks[0][1];
}

new vm.Script(appScript(), { filename: 'index.html' });
const manifest = JSON.parse(readFileSync(new URL('../sets.json', import.meta.url), 'utf8'));
if (manifest.schema !== 1 || !Array.isArray(manifest.sets) || !manifest.sets.length) {
  throw new Error('Invalid set manifest.');
}
console.log('Application syntax and set manifest checked.');
