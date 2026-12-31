import { api, readSettings, readStats, updateSettings } from '../shared/store.js';
import { MAX_CUSTOM, MAX_LIST, parseCustomRule, siteDomain } from '../shared/rules.js';
import { DEVELOPER_CREDIT, LINKEDIN_URL } from '../shared/config.js';
import { CATEGORY_LABELS, DEFAULT_SETTINGS, DEFAULT_STATS, LEVEL_INFO, type Category, type Settings } from '../shared/types.js';
import { $, applyTheme, canCount, el, engineStatus, paintIcons, renderLevels, toast } from '../ui/dom.js';
import { icon } from '../ui/icons.js';

const SWITCHES = ['enabled','blockPopups','hideAdElements','blockThirdPartyCookies','sendGpc','logActivity','showBadge'] as const;
let rulesDirty = false;

function route(): void {
  const id = document.getElementById(location.hash.slice(1))?.matches('main>section') ? location.hash.slice(1) : 'dashboard';
  document.querySelectorAll('main>section').forEach(s => s.classList.toggle('active', s.id === id));
  document.querySelectorAll('nav a').forEach(a => a.getAttribute('href') === `#${id}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
function renderList(settings: Settings, key: 'allowlist' | 'blocklist'): void {
  const area = $(`#${key}`);
  area.replaceChildren(...settings[key].map(domain => {
    const row = el('div', 'row');
    const remove = el('button', '', 'Remove');
    remove.addEventListener('click', () => void updateSettings(s => ({ [key]: s[key].filter(d => d !== domain) })).then(() => toast(`Removed ${domain}`)));
    row.append(el('span', '', domain), remove);
    return row;
  }));
  if (!settings[key].length) area.append(el('p', 'muted', 'No sites yet. Add one above.'));
}
async function render(): Promise<void> {
  const [settings, stats, status] = await Promise.all([readSettings(), readStats(), engineStatus()]);
  applyTheme(settings.theme);
  for (const key of SWITCHES) $<HTMLInputElement>(`#${key}`).checked = settings[key];
  if (settings.level === 'ADVANCED') $<HTMLInputElement>('#blockThirdPartyCookies').checked = true;
  $<HTMLInputElement>('#blockThirdPartyCookies').disabled = settings.level === 'ADVANCED';
  $<HTMLSelectElement>('#theme').value = settings.theme;
  renderLevels($('#levels'), settings.level, level => void updateSettings(() => ({ level })).then(() => toast(`${LEVEL_INFO[level].name} protection selected`)), true);
  const counting = canCount();
  const show = (n: number) => counting ? n.toLocaleString() : '—';
  $('#total').textContent = show(stats.blockedRequests);
  $('#ads').textContent = show(stats.byCategory.ads ?? 0);
  $('#trackers').textContent = show(stats.byCategory.trackers ?? 0);
  $('#level-name').textContent = LEVEL_INFO[settings.level].name;
  $('#protection-state').textContent = settings.enabled ? 'Protection on' : 'Protection off';
  $('#count-help').textContent = counting
    ? 'Counts are requests your browser reported as blocked by a rule. Browsers only report this for extensions loaded unpacked (developer mode).'
    : 'This browser does not let extensions count blocked requests, so no numbers are shown. Blocking still works.';
  $('#breakdown').replaceChildren(...(Object.keys(CATEGORY_LABELS) as Category[]).map(category => {
    const value = stats.byCategory[category] ?? 0;
    const row = el('div', 'bar');
    const meter = el('i');
    meter.style.setProperty('--share', `${stats.blockedRequests ? (100 * value) / stats.blockedRequests : 0}%`);
    row.append(el('span', '', CATEGORY_LABELS[category]), meter, el('span', '', show(value)));
    return row;
  }));
  $('#recent').replaceChildren(...stats.recent.slice(0, 10).map(item => {
    const row = el('div', 'row');
    const name = el('span', '', item.domain);
    name.append(el('small', '', CATEGORY_LABELS[item.category] ?? ''));
    row.append(name, el('small', '', new Date(item.time).toLocaleTimeString()));
    return row;
  }));
  if (!stats.recent.length) $('#recent').append(el('p', 'muted', !settings.logActivity ? 'Activity is turned off in Privacy.' : counting ? 'Nothing blocked yet. Browse a few pages, then check back.' : 'Not available in this browser.'));
  renderList(settings, 'allowlist');
  renderList(settings, 'blocklist');
  if (!rulesDirty) $<HTMLTextAreaElement>('#custom').value = settings.customRules.join('\n');
  $('#problem').hidden = !status?.message;
  $('#problem').textContent = status?.message ?? '';
}

for (const key of SWITCHES) $(`#${key}`).addEventListener('change', event => {
  const value = (event.target as HTMLInputElement).checked;
  void updateSettings(() => ({ [key]: value })).then(() => toast('Saved'));
});
$('#theme').addEventListener('change', event => void updateSettings(() => ({ theme: (event.target as HTMLSelectElement).value as Settings['theme'] })));
document.querySelectorAll<HTMLFormElement>('form[data-list]').forEach(form => form.addEventListener('submit', async event => {
  event.preventDefault();
  const key = form.dataset.list as 'allowlist' | 'blocklist';
  const field = form.querySelector('input') as HTMLInputElement;
  const domain = siteDomain(field.value);
  if (!domain) { toast('Enter a website address such as example.com'); return; }
  if ((await readSettings())[key].length >= MAX_LIST) { toast(`This list is full (${MAX_LIST} sites)`); return; }
  await updateSettings(s => ({ [key]: [...new Set([...s[key], domain])] }));
  field.value = '';
  toast(`${key === 'allowlist' ? 'Trusted' : 'Blocked'} ${domain}`);
}));
$('#custom').addEventListener('input', () => { rulesDirty = true; });
$('#save-rules').addEventListener('click', async () => {
  const lines = $<HTMLTextAreaElement>('#custom').value.split('\n').map(l => l.trim()).filter(Boolean);
  const bad = lines.filter(l => !l.startsWith('!') && !parseCustomRule(l));
  if (bad.length || lines.length > MAX_CUSTOM) {
    $('#rule-errors').textContent = bad.length ? `Not saved. Fix or remove: ${bad.slice(0, 3).join('  ')}` : `Not saved. The limit is ${MAX_CUSTOM} lines.`;
    return;
  }
  rulesDirty = false;
  $('#rule-errors').textContent = '';
  await updateSettings(() => ({ customRules: lines }));
  toast('Rules saved');
});
const RESETS = {
  stats: { title: 'Clear statistics?', button: 'Clear statistics', run: () => api.storage.local.set({ stats: DEFAULT_STATS }) },
  lists: { title: 'Clear all lists and rules?', button: 'Clear lists', run: () => updateSettings(() => ({ allowlist: [], blocklist: [], customRules: [] })) },
  all: { title: 'Reset everything?', button: 'Reset everything', run: () => api.storage.local.set({ settings: DEFAULT_SETTINGS, stats: DEFAULT_STATS }) }
};
let chosen: keyof typeof RESETS = 'stats';
const dialog = $<HTMLDialogElement>('#confirm');
document.querySelectorAll<HTMLButtonElement>('[data-reset]').forEach(button => button.addEventListener('click', () => {
  chosen = button.dataset.reset as keyof typeof RESETS;
  $('#confirm-title').textContent = RESETS[chosen].title;
  $('#confirm-yes').textContent = RESETS[chosen].button;
  dialog.returnValue = '';
  dialog.showModal();
}));
dialog.addEventListener('close', () => {
  if (dialog.returnValue !== 'yes') return;
  rulesDirty = false;
  void Promise.resolve(RESETS[chosen].run()).then(() => toast('Done'));
});

function renderAbout(): void {
  $('#version').textContent = `Version ${api.runtime.getManifest().version}`;
  $('#credit').textContent = DEVELOPER_CREDIT;
  const valid = /^https:\/\/([a-z]+\.)?linkedin\.com\/in\/[^\s]+$/i.test(LINKEDIN_URL);
  const link = el(valid ? 'a' : 'button', '', valid ? 'Developer on LinkedIn' : 'LinkedIn link not set yet');
  link.prepend(icon('link'));
  if (link instanceof HTMLAnchorElement) { link.href = LINKEDIN_URL; link.target = '_blank'; link.rel = 'noopener noreferrer'; }
  else link.disabled = true;
  $('#linkedin').replaceChildren(link);
}
window.addEventListener('hashchange', route);
api.storage.onChanged.addListener((_c, area) => { if (area === 'local') void render(); });
paintIcons();
renderAbout();
route();
void render().catch(error => { console.error(error); toast('Could not load settings. Reload this tab.'); });
