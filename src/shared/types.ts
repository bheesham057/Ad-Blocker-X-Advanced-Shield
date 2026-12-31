export type ProtectionLevel = 'ON' | 'FREE' | 'MID' | 'ADVANCED';
export type Theme = 'system' | 'light' | 'dark';
export type Category = 'ads' | 'trackers' | 'redirects' | 'popups' | 'fingerprinting' | 'custom';
export interface Settings {
  enabled: boolean;
  level: ProtectionLevel;
  theme: Theme;
  blockThirdPartyCookies: boolean;
  sendGpc: boolean;
  blockPopups: boolean;
  hideAdElements: boolean;
  logActivity: boolean;
  showBadge: boolean;
  allowlist: string[];
  blocklist: string[];
  customRules: string[];
}
export interface Activity { time: number; domain: string; category: Category; }
export interface Stats {
  blockedRequests: number;
  lastBlockedAt: number | null;
  byCategory: Partial<Record<Category, number>>;
  recent: Activity[];
}
export interface EngineStatus { ok: boolean; message: string; ruleCount: number; updatedAt: number; }
export const DEFAULT_SETTINGS: Settings = {
  enabled: true, level: 'FREE', theme: 'system', blockThirdPartyCookies: false, sendGpc: true,
  blockPopups: true, hideAdElements: true, logActivity: true, showBadge: true,
  allowlist: [], blocklist: [], customRules: []
};
export const DEFAULT_STATS: Stats = { blockedRequests: 0, lastBlockedAt: null, byCategory: {}, recent: [] };
export const LEVELS: readonly ProtectionLevel[] = ['ON', 'FREE', 'MID', 'ADVANCED'];
export const LEVEL_INFO: Record<ProtectionLevel, { name: string; summary: string; features: string[] }> = {
  ON: { name: 'Basic', summary: 'Blocks major ad networks and unprompted popups.', features: ['Major ad networks', 'Popups opened without a click'] },
  FREE: { name: 'Standard', summary: 'Adds tracker blocking and hides leftover ad boxes.', features: ['Everything in Basic', 'More ad networks', 'Common analytics trackers', 'Hides empty ad slots'] },
  MID: { name: 'Enhanced', summary: 'Adds redirect gateways and cleans tracking from links.', features: ['Everything in Standard', 'Link shorteners and popunder networks', 'Removes tracking tags from web addresses', 'One popup per click'] },
  ADVANCED: { name: 'Maximum', summary: 'Strictest filtering. Some sign-ins and embeds may break.', features: ['Everything in Enhanced', 'Fingerprinting service domains', 'Third-party cookies removed', 'Third-party tracking beacons blocked', 'Popups to other sites blocked'] }
};
export const CATEGORY_LABELS: Record<Category, string> = {
  ads: 'Ads', trackers: 'Trackers', redirects: 'Redirects', popups: 'Popunders', fingerprinting: 'Fingerprinting', custom: 'Your rules'
};
