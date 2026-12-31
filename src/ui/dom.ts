import { api } from '../shared/store.js';
import { LEVELS, LEVEL_INFO, type EngineStatus, type ProtectionLevel, type Theme } from '../shared/types.js';
import { icon, type IconName } from './icons.js';

export const $ = <T extends HTMLElement = HTMLElement>(selector: string): T => {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Missing UI element: ${selector}`);
  return node;
};
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
export function paintIcons(): void {
  document.querySelectorAll<HTMLElement>('[data-icon]').forEach(node => node.prepend(icon(node.dataset.icon as IconName)));
}
export function applyTheme(theme: Theme): void {
  if (theme === 'system') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}
let timer = 0;
export function toast(message: string): void {
  const node = $('#toast');
  node.textContent = message;
  node.classList.add('visible');
  window.clearTimeout(timer);
  timer = window.setTimeout(() => node.classList.remove('visible'), 2400);
}
export function renderLevels(container: HTMLElement, selected: ProtectionLevel, choose: (level: ProtectionLevel) => void, detailed = false): void {
  if (!container.childElementCount) {
    LEVELS.forEach((level, index) => {
      const button = el('button', 'level');
      button.type = 'button';
      button.dataset.level = level;
      const bars = el('span', 'bars');
      bars.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 4; i++) bars.append(el('i', i <= index ? 'lit' : ''));
      button.append(bars, el('b', '', level), el('small', '', LEVEL_INFO[level].name));
      if (detailed) {
        const list = el('ul');
        list.append(...LEVEL_INFO[level].features.map(f => el('li', '', f)));
        button.append(list);
      }
      button.addEventListener('click', () => choose(level));
      container.append(button);
    });
  }
  container.querySelectorAll<HTMLButtonElement>('.level').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.level === selected)));
}
export async function engineStatus(): Promise<EngineStatus | undefined> {
  return (await api.storage.local.get('status')).status as EngineStatus | undefined;
}
export const canCount = (): boolean => Boolean(api.declarativeNetRequest.onRuleMatchedDebug);
export async function needsSiteAccess(): Promise<boolean> {
  return api.permissions ? !(await api.permissions.contains({ origins: ['<all_urls>'] })) : false;
}
