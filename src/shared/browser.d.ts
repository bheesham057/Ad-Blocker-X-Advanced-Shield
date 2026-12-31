interface DnrHeader { header: string; operation: 'remove' | 'set'; value?: string; }
interface DnrRule {
  id: number; priority: number;
  action: {
    type: 'block' | 'allow' | 'allowAllRequests' | 'modifyHeaders' | 'redirect';
    requestHeaders?: DnrHeader[]; responseHeaders?: DnrHeader[];
    redirect?: { transform: { queryTransform: { removeParams: string[] } } };
  };
  condition: { urlFilter?: string; regexFilter?: string; requestDomains?: string[]; initiatorDomains?: string[]; resourceTypes?: string[]; domainType?: 'firstParty' | 'thirdParty' };
}
interface ContentScript { id: string; matches: string[]; excludeMatches?: string[]; js?: string[]; css?: string[]; runAt?: 'document_start'; allFrames?: boolean; world?: 'MAIN' | 'ISOLATED'; }
interface BrowserTab { id?: number; url?: string; incognito?: boolean; }
interface BrowserApi {
  runtime: { getURL(path: string): string; getManifest(): { version: string }; openOptionsPage(): Promise<void>; onInstalled: { addListener(cb: () => void): void }; onStartup: { addListener(cb: () => void): void } };
  storage: {
    local: { get(keys?: string | string[] | null): Promise<Record<string, unknown>>; set(items: Record<string, unknown>): Promise<void> };
    onChanged: { addListener(cb: (changes: Record<string, { newValue?: unknown }>, area: string) => void): void };
  };
  declarativeNetRequest: {
    updateDynamicRules(options: { removeRuleIds: number[]; addRules: DnrRule[] }): Promise<void>;
    getDynamicRules(): Promise<DnrRule[]>;
    setExtensionActionOptions?(options: { displayActionCountAsBadgeText: boolean }): Promise<void>;
    onRuleMatchedDebug?: { addListener(cb: (info: { rule: { ruleId: number; rulesetId?: string }; request: { url: string; tabId: number } }) => void): void };
  };
  scripting?: {
    getRegisteredContentScripts(): Promise<ContentScript[]>;
    registerContentScripts(scripts: ContentScript[]): Promise<void>;
    unregisterContentScripts(filter?: { ids: string[] }): Promise<void>;
  };
  permissions?: { contains(p: { origins: string[] }): Promise<boolean>; request(p: { origins: string[] }): Promise<boolean> };
  tabs: { query(query: Record<string, unknown>): Promise<BrowserTab[]>; get(id: number): Promise<BrowserTab>; reload(id?: number): Promise<void> };
  action?: { setBadgeText(details: { text: string }): Promise<void>; setBadgeBackgroundColor(details: { color: string }): Promise<void> };
}
declare const chrome: BrowserApi;
declare const browser: BrowserApi;
declare const __BUILD_TARGET__: string;
