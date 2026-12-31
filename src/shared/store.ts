import { DEFAULT_SETTINGS, DEFAULT_STATS, LEVELS, type Settings, type Stats } from './types.js';

export const api: BrowserApi = typeof browser !== 'undefined' ? browser : typeof chrome !== 'undefined' ? chrome : (undefined as unknown as BrowserApi); // undefined only in unit tests

const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];

/** Repairs missing or corrupted stored values so one bad entry cannot break protection. */
export function sanitizeSettings(value: unknown): Settings {
  const raw = (value && typeof value === 'object' ? value : {}) as Partial<Record<keyof Settings, unknown>>;
  const result: Settings = { ...DEFAULT_SETTINGS };
  for (const key of ['enabled','blockThirdPartyCookies','sendGpc','blockPopups','hideAdElements','logActivity','showBadge'] as const) {
    const v = raw[key];
    if (typeof v === 'boolean') result[key] = v;
  }
  if (LEVELS.includes(raw.level as Settings['level'])) result.level = raw.level as Settings['level'];
  if (raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system') result.theme = raw.theme;
  result.allowlist = strings(raw.allowlist);
  result.blocklist = strings(raw.blocklist);
  result.customRules = strings(raw.customRules);
  return result;
}
export function sanitizeStats(value: unknown): Stats {
  const raw = (value && typeof value === 'object' ? value : {}) as Partial<Stats>;
  return {
    ...DEFAULT_STATS,
    blockedRequests: Number.isFinite(raw.blockedRequests) ? Number(raw.blockedRequests) : 0,
    lastBlockedAt: typeof raw.lastBlockedAt === 'number' ? raw.lastBlockedAt : null,
    byCategory: raw.byCategory && typeof raw.byCategory === 'object' ? raw.byCategory : {},
    recent: Array.isArray(raw.recent) ? raw.recent : []
  };
}
export async function readSettings(): Promise<Settings> {
  return sanitizeSettings((await api.storage.local.get('settings')).settings);
}
export async function readStats(): Promise<Stats> {
  return sanitizeStats((await api.storage.local.get('stats')).stats);
}
let writes: Promise<unknown> = Promise.resolve();
/** Always patches the latest stored value, so popup and settings tab do not overwrite each other. */
export function updateSettings(change: (current: Settings) => Partial<Settings>): Promise<Settings> {
  const next = writes.then(async () => {
    const current = await readSettings();
    const settings = { ...current, ...change(current) };
    await api.storage.local.set({ settings });
    return settings;
  });
  writes = next.catch(() => undefined);
  return next;
}
