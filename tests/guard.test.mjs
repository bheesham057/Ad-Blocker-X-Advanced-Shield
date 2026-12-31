import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const code = readFileSync(new URL('../build/js/content/guard.js', import.meta.url), 'utf8');
function page(mode, active = true) {
  const context = { URL, Date, location: { href: 'https://a.example/', origin: 'https://a.example' }, navigator: { userActivation: { isActive: active } } };
  context.window = context;
  context.open = () => 'opened';
  context.__abShieldMode = mode;
  vm.runInNewContext(code, context);
  return url => context.window.open(url);
}
test('popup modes behave differently', () => {
  assert.equal(page('', false)('https://a.example/x'), null);
  const basic = page('');
  assert.deepEqual([basic('https://b.example/'), basic('https://b.example/')], ['opened', 'opened']);
  const limited = page('limited');
  assert.deepEqual([limited('https://b.example/'), limited('https://b.example/')], ['opened', null]);
  assert.equal(page('strict')('https://b.example/'), null);
  assert.equal(page('strict')('/same-site'), 'opened');
});
