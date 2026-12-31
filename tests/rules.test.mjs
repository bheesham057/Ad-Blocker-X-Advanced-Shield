import test from 'node:test';
import assert from 'node:assert/strict';
import { domainsForLevel, makeRules, normalizeDomain, parseCustomRule, categoryForRule, RULE_ID } from '../build/js/shared/rules.js';
import { DEFAULT_SETTINGS, LEVELS } from '../build/js/shared/types.js';
import { sanitizeSettings } from '../build/js/shared/store.js';

const make = (patch = {}) => makeRules({ ...DEFAULT_SETTINGS, ...patch });
const full = { allowlist: ['trusted.example', 'trusted.example'], blocklist: ['bad.example'], customRules: ['||x-ads.example^', '@@||ok.example^', '||x-ads.example^'], blockThirdPartyCookies: true };

test('every level has a distinct, broader configuration', () => {
  assert.deepEqual(LEVELS.map(l => domainsForLevel(l).length), [8, 25, 36, 40]);
  assert.equal(new Set(LEVELS.map(level => JSON.stringify(make({ level })))).size, 4);
});
test('rule IDs are unique, positive integers in every combination', () => {
  for (const level of LEVELS) for (const patch of [{}, full]) {
    const ids = make({ level, ...patch }).map(r => r.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(ids.every(id => Number.isInteger(id) && id > 0));
  }
});
test('allowlist, blocklist, custom rules and privacy headers', () => {
  const rules = make(full);
  assert.ok(rules.some(r => r.action.type === 'allowAllRequests' && r.condition.requestDomains.includes('trusted.example')));
  assert.ok(rules.some(r => r.id === RULE_ID.blocklist && r.condition.requestDomains.includes('bad.example')));
  assert.equal(rules.filter(r => r.id >= RULE_ID.customStart).length, 2);
  assert.ok(rules.some(r => r.id === RULE_ID.gpc) && rules.some(r => r.id === RULE_ID.cookieRequest));
  assert.ok(!makeRules(DEFAULT_SETTINGS, { safari: true }).some(r => r.id === RULE_ID.gpc));
});
test('ADVANCED applies cookie removal and beacon blocking by itself', () => {
  const ids = make({ level: 'ADVANCED' }).map(r => r.id);
  assert.ok(ids.includes(RULE_ID.cookieRequest) && ids.includes(RULE_ID.beacons));
});
test('off means no rules', () => assert.deepEqual(make({ ...full, enabled: false }), []));
test('input validation', () => {
  assert.equal(normalizeDomain('https://Ads.Example.com/path'), 'ads.example.com');
  assert.equal(normalizeDomain('*.example.com'), 'example.com');
  for (const bad of ['javascript:alert(1)', 'localhost', 'example..com', 'a b.com', '']) assert.equal(normalizeDomain(bad), '');
  for (const bad of ['*', '||*', 'http://', 'a', 'example.com##.ad', '||x.com^$third-party', 'бад.example']) assert.equal(parseCustomRule(bad), null, bad);
});
test('only real blocks are counted', () => {
  assert.equal(categoryForRule(RULE_ID.gpc, new Set()), null);
  assert.equal(categoryForRule(RULE_ID.ads, new Set()), 'ads');
  assert.equal(categoryForRule(100, new Set([100])), 'custom');
  assert.equal(categoryForRule(101, new Set([100])), null);
});
test('corrupted storage is repaired', () => {
  const s = sanitizeSettings({ level: 'nope', enabled: 'yes', allowlist: 'x', blocklist: [1, 'a.com'] });
  assert.deepEqual([s.level, s.enabled, s.allowlist, s.blocklist], ['FREE', true, [], ['a.com']]);
});
