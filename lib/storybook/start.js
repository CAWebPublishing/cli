import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

function loadEnvFile(filePath, env, shellKeys) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;

    const key = line.slice(0, eqIndex).replace(/^export\s+/, '').trim();
    if (!key || shellKeys.has(key)) continue;

    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }
}

export async function startStorybook(argv = [], { cwd = process.cwd(), env = process.env } = {}) {
  const rootDir = path.resolve(cwd);
  const environment = { ...env };
  const shellKeys = new Set(Object.keys(environment));
  loadEnvFile(path.join(rootDir, '.env'), environment, shellKeys);
  loadEnvFile(path.join(rootDir, '.env.local'), environment, shellKeys);

  const extraArgs = argv.filter((arg) => arg !== '--no-open');
  const hasFlag = (names) =>
    extraArgs.some((arg) => names.some((name) => arg === name || arg.startsWith(`${name}=`)));
  const args = ['dev'];
  if (!hasFlag(['-p', '--port'])) args.push('-p', environment.SB_DEV_PORT || '6006');
  const host = environment.SB_DEV_HOST?.trim();
  if (host && !hasFlag(['-h', '--host'])) args.push('-h', host);
  args.push(...extraArgs);

  let bridge;
  const configFile = path.join(rootDir, 'storybook.config.js');
  if (!hasFlag(['-c', '--config-dir']) && fs.existsSync(configFile)) {
    const { createConfigBridge } = await import('@caweb/storybook/config');
    bridge = createConfigBridge(configFile);
    args.push('--config-dir', bridge.directory);
  }

  const handlers = new Map();
  try {
    const require = createRequire(path.join(rootDir, 'package.json'));
    const manifestPath = require.resolve('storybook/package.json');
    const { bin } = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const entry = typeof bin === 'string' ? bin : bin?.storybook;
    if (typeof entry !== 'string' || !entry) {
      throw new Error('The installed Storybook package does not declare its executable.');
    }

    const child = spawn(process.execPath, [path.resolve(path.dirname(manifestPath), entry), ...args], {
      cwd: rootDir,
      stdio: 'inherit',
      env: { ...environment, CI: 'true', BROWSER: 'none' },
    });
    let interrupted;
    if (bridge) {
      for (const signal of ['SIGINT', 'SIGTERM']) {
        const handler = () => { interrupted = signal; child.kill(signal); };
        handlers.set(signal, handler);
        process.once(signal, handler);
      }
    }
    return await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('exit', (code, signal) => resolve({ code, signal: signal ?? interrupted ?? null }));
    });
  } finally {
    for (const [signal, handler] of handlers) process.removeListener(signal, handler);
    bridge?.cleanup();
  }
}
