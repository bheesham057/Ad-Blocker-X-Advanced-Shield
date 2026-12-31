import { spawnSync } from 'node:child_process';
import { cp, rm, readFile, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const targets = ['chrome', 'edge', 'brave', 'firefox', 'safari'];
const arg = process.argv[2] ?? 'all';
if (arg === 'clean') {
  await rm(path.join(root, 'dist'), { recursive: true, force: true });
  await rm(path.join(root, 'build'), { recursive: true, force: true });
  process.exit(0);
}
const selected = arg === 'all' ? targets : [arg];
if (selected.some(t => !targets.includes(t))) throw new Error(`Unknown target: ${arg}`);
await rm(path.join(root, 'build'), { recursive: true, force: true });
const compile = spawnSync('tsc', ['-p', path.join(root, 'tsconfig.json')], { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' });
if (compile.status !== 0) process.exit(compile.status ?? 1);

const { version } = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'));
const icons = Object.fromEntries([16, 32, 48, 128].map(s => [s, `icons/icon-${s}.png`]));

function manifestFor(target) {
  const manifest = {
    manifest_version: 3,
    name: 'Ad Blacker x Advanced Shield',
    version,
    description: 'Ad, tracker and privacy protection with four levels, trusted sites and your own blocking rules.',
    icons,
    permissions: ['storage', 'declarativeNetRequest', 'declarativeNetRequestFeedback', 'scripting'],
    host_permissions: ['<all_urls>'],
    action: { default_title: 'Ad Blacker x Advanced Shield', default_popup: 'popup/popup.html', default_icon: icons },
    options_ui: { page: 'options/options.html', open_in_tab: true },
    background: { service_worker: 'background/service-worker.js', type: 'module' }
  };
  if (target === 'firefox') {
    manifest.background = { scripts: ['background/service-worker.js'], type: 'module' };
    manifest.permissions = manifest.permissions.filter(p => p !== 'declarativeNetRequestFeedback');
    manifest.browser_specific_settings = { gecko: { id: 'ad-blacker-advanced-shield@pahechancoding.local', strict_min_version: '128.0', data_collection_permissions: { required: ['none'] } } };
  }
  if (target === 'safari') manifest.permissions = manifest.permissions.filter(p => p !== 'declarativeNetRequestFeedback');
  return manifest;
}

for (const target of selected) {
  const dir = path.join(root, 'dist', target);
  await rm(dir, { recursive: true, force: true });
  await cp(path.join(root, 'build/js'), dir, { recursive: true });
  for (const file of ['popup/popup.html', 'popup/popup.css', 'options/options.html', 'options/options.css', 'ui/theme.css', 'content/cosmetic.css']) {
    await cp(path.join(root, 'src', file), path.join(dir, file));
  }
  await cp(path.join(root, 'assets/icons'), path.join(dir, 'icons'), { recursive: true });
  await cp(path.join(root, 'assets/LUCIDE-LICENSE.txt'), path.join(dir, 'LUCIDE-LICENSE.txt'));
  const worker = path.join(dir, 'background/service-worker.js');
  await writeFile(worker, (await readFile(worker, 'utf8')).replaceAll('__BUILD_TARGET__', JSON.stringify(target)));
  const manifest = manifestFor(target);
  await writeFile(path.join(dir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  const required = [manifest.action.default_popup, manifest.options_ui.page, manifest.background.service_worker, ...(manifest.background.scripts ?? []), ...Object.values(icons), 'content/guard.js', 'content/mode-limited.js', 'content/mode-strict.js', 'content/cosmetic.css'];
  for (const relative of required.filter(Boolean)) await access(path.join(dir, relative));
}
console.log(`Built and path-validated: ${selected.join(', ')}`);
