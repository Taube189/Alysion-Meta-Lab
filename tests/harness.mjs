import vm from 'node:vm';
import { appScript } from '../scripts/check.mjs';

// This harness deliberately mocks the DOM, storage and network.
// Browser behavior is exercised separately in browser.mjs.
export function createApp({ stored, storageFailure = false } = {}) {
  const values = new Map(stored === undefined ? [] : [['alysion-lab-v1', stored]]);
  const nodes = new Map();
  const handlers = new Map();
  const node = selector => {
    if (!nodes.has(selector)) nodes.set(selector, {
      textContent: '', innerHTML: '', value: '', checked: false, hidden: false,
      dataset: {}, open: false, style: {}, disabled: false,
      setAttribute() {}, removeAttribute() {}, scrollIntoView() {},
      querySelector() { return null; }, showModal() { this.open = true; },
      close() { this.open = false; },
    });
    return nodes.get(selector);
  };
  const context = vm.createContext({
    console, URL, URLSearchParams, structuredClone, setTimeout: () => 0,
    setInterval: () => 0,
    document: {
      hidden: false, querySelector: node, querySelectorAll: () => [],
      addEventListener: (type, fn) => handlers.set(type, fn),
    },
    localStorage: {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => {
        if (storageFailure) throw new Error('Storage unavailable');
        values.set(key, value);
      },
    },
    fetch: async () => ({ ok: false, status: 503 }),
    window: { scrollTo() {} }, navigator: {},
  });
  vm.runInContext(appScript(), context, { timeout: 5000 });
  return {
    values, nodes, node, handlers,
    run: code => vm.runInContext(code, context, { timeout: 5000 }),
    state: () => JSON.parse(vm.runInContext('JSON.stringify(S)', context)),
  };
}
