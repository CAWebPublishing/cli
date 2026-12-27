import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const webpackCli = require.resolve('webpack-cli/bin/cli.js');
const configBridge = fileURLToPath(new URL('./config.js', import.meta.url));

/**
 * Run the consumer's Webpack CLI with shared defaults and optional config overlays.
 * @param {string[]} [argv=[]] Build arguments from the command line.
 * @param {{cwd?: string, env?: NodeJS.ProcessEnv}} [options={}] Working directory and child environment.
 * @returns {Promise<{code: number|null, signal: NodeJS.Signals|null}>} Child process result.
 */
export async function build(argv = [], { cwd = process.cwd(), env = process.env } = {}) {
  const root = path.resolve(cwd);
  const configs = [];
  const forwarded = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--') {
      // Everything after `--` belongs to Webpack and must pass through unchanged.
      forwarded.push(...argv.slice(index));
      break;
    }
    if (arg === '--config' || arg === '-c') {
      const value = argv[++index];
      if (!value || value.startsWith('-')) throw new Error(`${arg} requires a configuration file.`);
      configs.push(path.resolve(root, value));
      while (index + 1 < argv.length && !argv[index + 1].startsWith('-')) {
        configs.push(path.resolve(root, argv[++index]));
      }
    } else if (arg.startsWith('--config=') || arg.startsWith('-c=')) {
      const value = arg.slice(arg.indexOf('=') + 1);
      if (!value) throw new Error(`${arg.split('=')[0]} requires a configuration file.`);
      configs.push(path.resolve(root, value));
    } else if (arg !== '--merge' && arg !== '-m') {
      forwarded.push(arg);
    }
  }
  if (!configs.length) {
    // Use a project config when present; otherwise the shared defaults stand alone.
    const file = ['webpack.config.cjs', 'webpack.config.js']
      .map((name) => path.join(root, name))
      .find((candidate) => fs.existsSync(candidate));
    if (file) configs.push(file);
  }

  const child = spawn(process.execPath, [webpackCli, 'build', '--config', configBridge, ...forwarded], {
    cwd: root,
    env: { ...env, CAWEB_WEBPACK_CONFIGS: JSON.stringify(configs) },
    stdio: 'inherit',
  });
  let interrupted;
  const handlers = new Map();
  for (const signal of ['SIGINT', 'SIGTERM']) {
    const handler = () => { interrupted = signal; child.kill(signal); };
    handlers.set(signal, handler);
    process.once(signal, handler);
  }
  try {
    return await new Promise((resolve, reject) => {
      child.once('error', reject);
      child.once('exit', (code, signal) => resolve({ code, signal: signal ?? interrupted ?? null }));
    });
  } finally {
    for (const [signal, handler] of handlers) process.removeListener(signal, handler);
  }
}
