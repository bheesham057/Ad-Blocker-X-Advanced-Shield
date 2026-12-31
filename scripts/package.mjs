import { rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
const run = (cmd, args) => { if (spawnSync(cmd, args, { stdio: 'inherit' }).status !== 0) process.exit(1); };
for (const script of ['typecheck', 'test', 'lint', 'build']) run('npm', ['run', '-s', script]);
const zip = 'Ad-Blacker-x-Advanced-Shield-Final.zip';
await rm(zip, { force: true });
run('zip', ['-qr', zip, '.gitignore', 'src', 'assets', 'scripts', 'tests', 'safari', 'dist', 'package.json', 'tsconfig.json', 'README.md', 'INSTALLATION.md', 'DEVELOPMENT.md', 'ARCHITECTURE.md', 'PRIVACY.md', 'TESTING_REPORT.md', 'BROWSER_COMPATIBILITY.md', 'CHANGELOG.md', '-x', '*__pycache__*']);
run('unzip', ['-tq', zip]);
