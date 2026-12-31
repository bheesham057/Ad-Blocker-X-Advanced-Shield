import type { Category, ProtectionLevel, Settings } from './types.js';

const CORE_ADS = ['doubleclick.net','googlesyndication.com','googleadservices.com','adnxs.com','adform.net','adsrvr.org','taboola.com','outbrain.com'];
const MORE_ADS = ['criteo.com','pubmatic.com','openx.net','rubiconproject.com'];
const TRACKERS = ['google-analytics.com','analytics.google.com','connect.facebook.net','pixel.facebook.com','scorecardresearch.com','hotjar.com','segment.io','mixpanel.com','amplitude.com','newrelic.com','clarity.ms','bat.bing.com','matomo.cloud'];
const REDIRECTS = ['bit.ly','adf.ly','linkvertise.com','ouo.io','shorte.st','clk.sh','bc.vc'];
const POPUNDERS = ['popads.net','popcash.net','propellerads.com','adsterra.com'];
const FINGERPRINTING = ['fingerprintjs.com','fpjs.io','device-metrics-us.amazon.com','fingerprint.com'];
const TRACKING_PARAMS = ['utm_source','utm_medium','utm_campaign','utm_term','utm_content','utm_id','fbclid','gclid','dclid','msclkid','mc_eid','igshid','yclid'];

/** Fixed rule IDs: one per purpose, so two rules can never share an ID. */
export const RULE_ID = {
  ads: 1, trackers: 2, redirects: 3, popups: 4, fingerprinting: 5, blocklist: 6,
  params: 10, cookieRequest: 11, cookieResponse: 12, gpc: 13, beacons: 14,
  allowFrames: 20, allowInitiator: 21, customStart: 100
} as const;
export const MAX_LIST = 1000;
export const MAX_CUSTOM = 500;

const SUB = ['sub_frame','script','image','xmlhttprequest','media','font','ping','other'];
const ALL = ['main_frame', ...SUB];
const rank: Record<ProtectionLevel, number> = { ON: 0, FREE: 1, MID: 2, ADVANCED: 3 };
export const atLeast = (level: ProtectionLevel, min: ProtectionLevel): boolean => rank[level] >= rank[min];

export function domainsForLevel(level: ProtectionLevel): Array<{ domain: string; category: Category }> {
  const tag = (list: string[], category: Category) => list.map(domain => ({ domain, category }));
  return [
    ...tag(CORE_ADS, 'ads'),
    ...(atLeast(level, 'FREE') ? [...tag(MORE_ADS, 'ads'), ...tag(TRACKERS, 'trackers')] : []),
    ...(atLeast(level, 'MID') ? [...tag(REDIRECTS, 'redirects'), ...tag(POPUNDERS, 'popups')] : []),
    ...(atLeast(level, 'ADVANCED') ? tag(FINGERPRINTING, 'fingerprinting') : [])
  ];
}

export function normalizeDomain(value: string): string {
  let text = value.trim().toLowerCase().replace(/^\*\./, '');
  if (!text || /\s/.test(text)) return '';
  if (!/^[a-z][a-z0-9+.-]*:\/\//.test(text)) {
    if (/^[a-z]+:(?!\d)/.test(text)) return '';
    text = `https://${text}`;
  }
  let host = '';
  try {
    const url = new URL(text);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    host = url.hostname.replace(/\.$/, '');
  } catch { return ''; }
  return /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(host) ? host : '';
}
export const siteDomain = (host: string): string => normalizeDomain(host).replace(/^www\./, '');
export function matchingEntry(host: string, list: string[]): string | undefined {
  return list.find(entry => host === entry || host.endsWith(`.${entry}`));
}

/** Supported syntax: `||domain^` or plain text blocks; a leading `@@` makes an exception; `!` is a comment. */
export function parseCustomRule(line: string): { allow: boolean; filter: string } | null {
  let filter = line.trim();
  if (!filter || filter.startsWith('!')) return null;
  const allow = filter.startsWith('@@');
  if (allow) filter = filter.slice(2);
  if (!/^[\x21-\x7e]{4,200}$/.test(filter)) return null;
  // Reject patterns broad enough to block large parts of the web, and unsupported adblock syntax.
  if (filter.startsWith('||*') || !/[a-z0-9]{3}/i.test(filter) || /##|#@#|\$/.test(filter)) return null;
  if (/^(\|?https?:?\/*\|?|www\.?|\.com\/?)$/i.test(filter)) return null;
  return { allow, filter };
}

const clean = (list: string[]) => [...new Set(list.map(normalizeDomain).filter(Boolean))].slice(0, MAX_LIST);

export function makeRules(settings: Settings, options: { safari?: boolean } = {}): DnrRule[] {
  if (!settings.enabled) return [];
  const { level } = settings;
  const rules: DnrRule[] = [];
  const block = (id: number, priority: number, requestDomains: string[], resourceTypes: string[]) => {
    if (requestDomains.length) rules.push({ id, priority, action: { type: 'block' }, condition: { requestDomains, resourceTypes } });
  };
  const byCategory = new Map<Category, string[]>();
  for (const { domain, category } of domainsForLevel(level)) byCategory.set(category, [...(byCategory.get(category) ?? []), domain]);
  for (const [category, domains] of byCategory) {
    block(RULE_ID[category as 'ads'], 1, domains, category === 'redirects' || category === 'popups' ? ALL : SUB);
  }
  block(RULE_ID.blocklist, 2, clean(settings.blocklist), ALL);

  if (atLeast(level, 'MID')) {
    rules.push({ id: RULE_ID.params, priority: 1,
      action: { type: 'redirect', redirect: { transform: { queryTransform: { removeParams: TRACKING_PARAMS } } } },
      condition: { regexFilter: `^https?://.*[?&](${TRACKING_PARAMS.join('|')})=`, resourceTypes: ['main_frame'] } });
  }
  const thirdPartyTypes = ['sub_frame','xmlhttprequest','image','script','ping','media','font','other'];
  if (settings.blockThirdPartyCookies || level === 'ADVANCED') {
    rules.push({ id: RULE_ID.cookieRequest, priority: 3, action: { type: 'modifyHeaders', requestHeaders: [{ header: 'cookie', operation: 'remove' }] }, condition: { domainType: 'thirdParty', resourceTypes: thirdPartyTypes } });
    rules.push({ id: RULE_ID.cookieResponse, priority: 3, action: { type: 'modifyHeaders', responseHeaders: [{ header: 'set-cookie', operation: 'remove' }] }, condition: { domainType: 'thirdParty', resourceTypes: thirdPartyTypes } });
  }
  if (settings.sendGpc && !options.safari) {
    rules.push({ id: RULE_ID.gpc, priority: 3, action: { type: 'modifyHeaders', requestHeaders: [{ header: 'Sec-GPC', operation: 'set', value: '1' }] }, condition: { resourceTypes: ['main_frame','sub_frame','xmlhttprequest'] } });
  }
  if (level === 'ADVANCED') {
    rules.push({ id: RULE_ID.beacons, priority: 1, action: { type: 'block' }, condition: { domainType: 'thirdParty', resourceTypes: ['ping'] } });
  }
  const trusted = clean(settings.allowlist);
  if (trusted.length) {
    rules.push({ id: RULE_ID.allowFrames, priority: 1000, action: { type: 'allowAllRequests' }, condition: { requestDomains: trusted, resourceTypes: ['main_frame','sub_frame'] } });
    rules.push({ id: RULE_ID.allowInitiator, priority: 1000, action: { type: 'allow' }, condition: { initiatorDomains: trusted } });
  }
  let id: number = RULE_ID.customStart;
  const seen = new Set<string>();
  for (const line of settings.customRules) {
    const parsed = parseCustomRule(line);
    if (!parsed || seen.has(line.trim()) || seen.size >= MAX_CUSTOM) continue;
    seen.add(line.trim());
    rules.push({ id: id++, priority: parsed.allow ? 5 : 2, action: { type: parsed.allow ? 'allow' : 'block' }, condition: { urlFilter: parsed.filter, resourceTypes: parsed.allow ? ALL : SUB } });
  }
  return rules;
}

export function categoryForRule(ruleId: number, customBlockIds: ReadonlySet<number>): Category | null {
  if (ruleId === RULE_ID.beacons) return 'trackers';
  if (ruleId === RULE_ID.blocklist || customBlockIds.has(ruleId)) return 'custom';
  const found = (['ads','trackers','redirects','popups','fingerprinting'] as const).find(key => RULE_ID[key] === ruleId);
  return found ?? null;
}
