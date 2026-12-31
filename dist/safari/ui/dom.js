import { api } from '../shared/store.js';
import { LEVELS, LEVEL_INFO } from '../shared/types.js';
import { icon } from './icons.js';
export const $ = (selector) => {
    const node = document.querySelector(selector);
    if (!node)
        throw new Error(`Missing UI element: ${selector}`);
    return node;
};
export function el(tag, className = '', text = '') {
    const node = document.createElement(tag);
    if (className)
        node.className = className;
    if (text)
        node.textContent = text;
    return node;
}
export function paintIcons() {
    document.querySelectorAll('[data-icon]').forEach(node => node.prepend(icon(node.dataset.icon)));
}
export function applyTheme(theme) {
    if (theme === 'system')
        delete document.documentElement.dataset.theme;
    else
        document.documentElement.dataset.theme = theme;
}
let timer = 0;
export function toast(message) {
    const node = $('#toast');
    node.textContent = message;
    node.classList.add('visible');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => node.classList.remove('visible'), 2400);
}
export function renderLevels(container, selected, choose, detailed = false) {
    if (!container.childElementCount) {
        LEVELS.forEach((level, index) => {
            const button = el('button', 'level');
            button.type = 'button';
            button.dataset.level = level;
            const bars = el('span', 'bars');
            bars.setAttribute('aria-hidden', 'true');
            for (let i = 0; i < 4; i++)
                bars.append(el('i', i <= index ? 'lit' : ''));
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
    container.querySelectorAll('.level').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.level === selected)));
}
export async function engineStatus() {
    return (await api.storage.local.get('status')).status;
}
export const canCount = () => Boolean(api.declarativeNetRequest.onRuleMatchedDebug);
export async function needsSiteAccess() {
    return api.permissions ? !(await api.permissions.contains({ origins: ['<all_urls>'] })) : false;
}
