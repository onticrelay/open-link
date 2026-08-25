import { spawnSync } from 'node:child_process';

const projects = ['chromium-desktop', 'webkit-desktop', 'chromium-mobile', 'webkit-mobile'];
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const extraArgs = process.argv.slice(2);

for (const project of projects) {
  const result = spawnSync(npx, ['playwright', 'test', `--project=${project}`, ...extraArgs], {
    cwd: process.cwd(),
    env: process.env,
    stdio: 'inherit',
  });

  if (result.error) throw result.error;
  if (result.signal) {
    console.error(`E2E project ${project} ended with signal ${result.signal}.`);
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}
