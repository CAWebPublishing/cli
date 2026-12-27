import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

/**
 * Load simple KEY=VALUE entries unless the caller's shell already supplied the key.
 * @param {string} filePath Environment file to read when present.
 * @param {NodeJS.ProcessEnv} env Child environment to update.
 * @param {Set<string>} shellKeys Keys originally supplied by the caller.
 * @returns {void}
 */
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

/**
 * Launch Storybook with consumer environment and config support.
 * @param {string[]} [argv=[]] Storybook development-server arguments.
 * @param {{cwd?: string, env?: NodeJS.ProcessEnv}} [options={}] Consumer directory and environment.
 * @returns {Promise<{code: number|null, signal: NodeJS.Signals|null}>} Child process result.
 */
export async function startStorybook(argv = [], { cwd = process.cwd(), env = process.env } = {}) {
  const rootDir = path.resolve(cwd);
  const environment = { ...env };
  const shellKeys = new Set(Object.keys(environment));
  // Local files may override one another, but never override values inherited from the shell.
  loadEnvFile(path.join(rootDir, '.env'), environment, shellKeys);
  loadEnvFile(path.join(rootDir, '.env.local'), environment, shellKeys);

  const extraArgs = argv.filter((arg) => arg !== '--no-open');
  /**
   * Check for a flag in separate or equals-assignment form.
   * @param {string[]} names Equivalent flag names.
   * @returns {boolean} Whether a flag was supplied.
   */
  const hasFlag = (names) =>
    extraArgs.some((arg) => names.some((name) => arg === name || arg.startsWith(`${name}=`)));
  const args = ['dev'];
  if (!hasFlag(['-p', '--port'])) args.push('-p', environment.SB_DEV_PORT || '6006');
  const host = environment.SB_DEV_HOST?.trim();
  if (host && !hasFlag(['-h', '--host'])) args.push('-h', host);
  args.push(...extraArgs);

  let bridge;
  const handlers = new Map();
  try {
    const require = createRequire(path.join(rootDir, 'package.json'));
    const cliRequire = createRequire(import.meta.url);
    const configFile = path.join(rootDir, 'storybook.config.js');
    if (!hasFlag(['-c', '--config-dir']) && fs.existsSync(configFile)) {
      const { createConfigBridge } = await import('@caweb/storybook/config');
      bridge = createConfigBridge(configFile);
      try {
        require.resolve('@storybook/react-vite/package.json');
      } catch (error) {
        if (error.code !== 'MODULE_NOT_FOUND') throw error;
        // Generated configs live under the consumer, so nested CLI dependencies need an absolute framework path.
        const main = path.join(bridge.directory, 'main.js');
        fs.renameSync(main, path.join(bridge.directory, 'caweb-main.js'));
        const framework = path.dirname(cliRequire.resolve('@storybook/react-vite/package.json'));
        fs.writeFileSync(main, `import config from './caweb-main.js';\n` +
          `if (config.framework === '@storybook/react-vite') config.framework = ${JSON.stringify(framework)};\n` +
          `else if (config.framework?.name === '@storybook/react-vite') config.framework.name = ${JSON.stringify(framework)};\n` +
          'export default config;\n');
      }
      args.push('--config-dir', bridge.directory);
    }

    let manifestPath;
    try {
      manifestPath = require.resolve('storybook/package.json');
    } catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND') throw error;
      // The dependency may be nested beneath the CLI instead of hoisted into the project.
      manifestPath = cliRequire.resolve('storybook/package.json');
    }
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
