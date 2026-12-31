import { api, readSettings, readStats, updateSettings } from '../shared/store.js';
import { matchingEntry, siteDomain } from '../shared/rules.js';
import { LEVEL_INFO } from '../shared/types.js';
import { $, applyTheme, canCount, engineStatus, needsSiteAccess, paintIcons, renderLevels, toast } from '../ui/dom.js';
let host = '';
let tabId;
let shown = '';
async function choose(level) {
    await updateSettings(() => ({ level }));
    toast(`${LEVEL_INFO[level].name} protection selected. Reload the page to apply.`);
}
async function render() {
    const [settings, stats, status] = await Promise.all([readSettings(), readStats(), engineStatus()]);
    applyTheme(settings.theme);
    const entry = host ? matchingEntry(host, settings.allowlist) : undefined;
    $('#enabled').setAttribute('aria-pressed', String(settings.enabled));
    $('#status-title').textContent = settings.enabled ? (entry ? 'Paused on this site' : 'Protection is on') : 'Protection is off';
    $('#status-text').textContent = settings.enabled ? 'Click the shield to turn it off.' : 'Click the shield to turn it on.';
    renderLevels($('#levels'), settings.level, level => void choose(level));
    $('#level-summary').textContent = LEVEL_INFO[settings.level].summary;
    $('#site-host').textContent = host || 'No website here';
    $('#site-state').textContent = !host ? 'Browser pages can’t be filtered' : entry ? 'Trusted: nothing is blocked' : settings.enabled ? 'Protected' : 'Not protected';
    $('#site-toggle').textContent = entry ? 'Protect again' : 'Trust site';
    $('#site-toggle').disabled = !host;
    const count = canCount() ? stats.blockedRequests.toLocaleString() : '—';
    const node = $('#count');
    if (shown && shown !== count) {
        node.classList.remove('tick');
        void node.offsetWidth;
        node.classList.add('tick');
    }
    node.textContent = shown = count;
    $('#count-note').textContent = canCount() ? 'requests blocked in total' : 'This browser doesn’t report counts';
    $('#problem').hidden = !status?.message;
    $('#problem').textContent = status?.message ?? '';
}
$('#enabled').addEventListener('click', async () => {
    const next = await updateSettings(s => ({ enabled: !s.enabled }));
    toast(next.enabled ? 'Protection turned on' : 'Protection turned off');
});
$('#site-toggle').addEventListener('click', async () => {
    let trusted = false;
    await updateSettings(s => {
        const entry = matchingEntry(host, s.allowlist);
        trusted = !entry;
        return { allowlist: entry ? s.allowlist.filter(d => d !== entry) : [...s.allowlist, host] };
    });
    toast(trusted ? 'Site trusted. Reload the page to apply.' : 'Site protected again. Reload to apply.');
});
$('#reload').addEventListener('click', async () => { await api.tabs.reload(tabId); window.close(); });
$('#settings').addEventListener('click', () => void api.runtime.openOptionsPage());
$('#grant').addEventListener('click', async () => { $('#access').hidden = Boolean(await api.permissions?.request({ origins: ['<all_urls>'] })); });
api.storage.onChanged.addListener((_changes, area) => { if (area === 'local')
    void render(); });
async function load() {
    paintIcons();
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    tabId = tab?.id;
    try {
        const url = new URL(tab?.url ?? '');
        if (url.protocol.startsWith('http'))
            host = siteDomain(url.hostname);
    }
    catch {
        host = '';
    }
    await render();
    $('#access').hidden = !(await needsSiteAccess());
    $('#reload').disabled = !host;
    $('#loading').hidden = true;
    $('#app').hidden = false;
}
void load().catch(error => { console.error(error); $('#loading').hidden = true; $('#app').hidden = false; toast('Could not load settings. Close and reopen this window.'); });
