import test from 'node:test';
import assert from 'node:assert/strict';

test('overlapping updates and worker startup never register duplicate IDs; settings persist', async () => {
  const data = {}, listeners = [], errors = [];
  let rules = [{ id: 27, priority: 1, action: { type: 'block' }, condition: {} }]; // left over from an older version
  const tick = () => new Promise(r => setTimeout(r, 2));
  const event = { addListener() {} };
  globalThis.__BUILD_TARGET__ = 'chrome';
  globalThis.chrome = {
    runtime: { onInstalled: event, onStartup: event },
    storage: {
      local: {
        async get(keys) { await tick(); return structuredClone(Object.fromEntries([keys].flat().filter(k => k in data).map(k => [k, data[k]]))); },
        async set(items) { Object.assign(data, structuredClone(items)); const c = Object.fromEntries(Object.keys(items).map(k => [k, {}])); listeners.forEach(l => l(c, 'local')); }
      },
      onChanged: { addListener: l => listeners.push(l) }
    },
    declarativeNetRequest: {
      async getDynamicRules() { await tick(); return [...rules]; },
      async updateDynamicRules({ removeRuleIds, addRules }) {
        await tick();
        const kept = rules.filter(r => !removeRuleIds.includes(r.id));
        for (const rule of addRules) { if (kept.some(r => r.id === rule.id)) throw new Error(`Rule with id ${rule.id} does not have a unique ID.`); kept.push(rule); }
        rules = kept;
      }
    }
  };
  console.error = (...a) => errors.push(a.join(' '));
  await import('../build/js/background/service-worker.js');
  await Promise.all(Array.from({ length: 10 }, (_, i) => chrome.storage.local.set({ settings: { blocklist: [`site${i}.com`] } })));
  await new Promise(r => setTimeout(r, 400));
  assert.deepEqual(errors, []);
  assert.equal(data.status.ok, true);
  assert.deepEqual(rules.find(r => r.id === 6).condition.requestDomains, ['site9.com']);
  assert.ok(!rules.some(r => r.id === 27));
});
