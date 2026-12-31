import { api, readSettings, readStats } from '../shared/store.js';
import { atLeast, categoryForRule, makeRules, normalizeDomain, RULE_ID } from '../shared/rules.js';
import { DEFAULT_SETTINGS, DEFAULT_STATS } from '../shared/types.js';
const SAFARI_BUILD = "firefox" === 'safari';
const log = (what, error) => console.error(`[Ad Blacker] ${what}`, error);
// Every update runs through this chain. Overlapping updates caused the "does not have a unique ID" error.
let queue = Promise.resolve();
function scheduleApply() {
    queue = queue.then(apply).catch(error => log('Could not apply protection', error));
    return queue;
}
function assertUniqueIds(rules) {
    const ids = new Set(rules.map(rule => rule.id));
    if (ids.size !== rules.length || rules.some(rule => !Number.isInteger(rule.id) || rule.id < 1))
        throw new Error('Invalid or duplicate rule ID');
}
async function replaceRules(rules) {
    assertUniqueIds(rules);
    const existing = await api.declarativeNetRequest.getDynamicRules();
    // Also remove the IDs being added, so leftovers from an older version can never collide.
    const removeRuleIds = [...new Set([...existing, ...rules].map(rule => rule.id))];
    await api.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules: rules });
}
async function syncContentScripts(settings) {
    if (!api.scripting)
        return 'Popup and page filtering are not supported in this browser.';
    const registered = await api.scripting.getRegisteredContentScripts();
    if (registered.length)
        await api.scripting.unregisterContentScripts({ ids: registered.map(s => s.id) });
    if (!settings.enabled)
        return '';
    const excludeMatches = settings.allowlist.map(normalizeDomain).filter(Boolean).map(domain => `*://*.${domain}/*`);
    const base = { matches: ['http://*/*', 'https://*/*'], runAt: 'document_start', allFrames: true, ...(excludeMatches.length ? { excludeMatches } : {}) };
    const problems = [];
    const register = async (script, label) => {
        try {
            await api.scripting?.registerContentScripts([script]);
        }
        catch (error) {
            log(`Could not register ${label}`, error);
            problems.push(`${label} is unavailable in this browser.`);
        }
    };
    if (settings.blockPopups) {
        const mode = atLeast(settings.level, 'ADVANCED') ? 'strict' : atLeast(settings.level, 'MID') ? 'limited' : '';
        await register({ ...base, id: 'popup-guard', world: 'MAIN', js: [...(mode ? [`content/mode-${mode}.js`] : []), 'content/guard.js'] }, 'Popup protection');
    }
    if (settings.hideAdElements && atLeast(settings.level, 'FREE')) {
        await register({ ...base, id: 'cosmetic', css: ['content/cosmetic.css'] }, 'Ad element hiding');
    }
    return problems.join(' ');
}
async function updateBadge(settings) {
    const counting = settings.enabled && settings.showBadge;
    await api.declarativeNetRequest.setExtensionActionOptions?.({ displayActionCountAsBadgeText: counting });
    await api.action?.setBadgeBackgroundColor({ color: '#B7791F' });
    if (!counting)
        await api.action?.setBadgeText({ text: settings.enabled ? '' : 'OFF' });
}
async function apply() {
    const settings = await readSettings();
    const status = { ok: true, message: '', ruleCount: 0, updatedAt: Date.now() };
    let rules = makeRules(settings, { safari: SAFARI_BUILD });
    try {
        await replaceRules(rules);
    }
    catch (error) {
        log('Rule update rejected', error);
        status.ok = false;
        // A rejected update leaves the old rules in place. Retry without the optional parts most likely to be refused.
        rules = makeRules({ ...settings, customRules: [] }, { safari: SAFARI_BUILD }).filter(rule => rule.id !== RULE_ID.params);
        await replaceRules(rules);
        status.message = 'Your custom rules or link cleaning were refused by the browser. Other protection is active.';
    }
    status.ruleCount = rules.length;
    const problem = await syncContentScripts(settings);
    if (problem)
        status.message = `${status.message} ${problem}`.trim();
    await updateBadge(settings).catch(error => log('Badge update failed', error));
    await api.storage.local.set({ status });
}
async function initialize() {
    const values = await api.storage.local.get(['settings', 'stats']);
    if (!values.settings)
        await api.storage.local.set({ settings: DEFAULT_SETTINGS });
    if (!values.stats)
        await api.storage.local.set({ stats: DEFAULT_STATS });
    await scheduleApply();
}
// Statistics: only real block matches reported by the browser are counted.
let pending = [];
let statsQueue = Promise.resolve();
async function flushStats() {
    const batch = pending;
    pending = [];
    if (!batch.length)
        return;
    const [settings, stats, rules] = await Promise.all([readSettings(), readStats(), api.declarativeNetRequest.getDynamicRules()]);
    const customBlocks = new Set(rules.filter(r => r.id >= RULE_ID.customStart && r.action.type === 'block').map(r => r.id));
    for (const item of batch) {
        const category = categoryForRule(item.ruleId, customBlocks);
        if (!category)
            continue; // header changes and exceptions are not blocks
        stats.blockedRequests += 1;
        stats.lastBlockedAt = item.time;
        stats.byCategory[category] = (stats.byCategory[category] ?? 0) + 1;
        if (settings.logActivity && item.domain)
            stats.recent = [{ time: item.time, domain: item.domain, category }, ...stats.recent].slice(0, 30);
    }
    await api.storage.local.set({ stats });
}
api.declarativeNetRequest.onRuleMatchedDebug?.addListener(({ rule, request }) => {
    void (async () => {
        if (request.tabId >= 0 && (await api.tabs.get(request.tabId).catch(() => undefined))?.incognito)
            return;
        let domain = '';
        try {
            domain = new URL(request.url).hostname;
        }
        catch { /* keep empty */ }
        pending.push({ ruleId: rule.ruleId, time: Date.now(), domain });
        statsQueue = statsQueue.then(flushStats).catch(error => log('Could not save statistics', error));
    })();
});
api.runtime.onInstalled.addListener(() => { void scheduleApply(); });
api.runtime.onStartup.addListener(() => { void scheduleApply(); });
api.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.settings)
        void scheduleApply();
});
void initialize().catch(error => log('Initialization failed', error));
