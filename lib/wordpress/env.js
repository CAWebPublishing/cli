import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { input, password } from '@inquirer/prompts';
import { cawebOptions, diviOptions } from './options.js';

const require = createRequire(import.meta.url);
const wpEnvManifest = require.resolve('@wordpress/env/package.json');
const wpEnv = path.join(path.dirname(wpEnvManifest), 'bin/wp-env');

/**
 * Check whether a value is a non-null, non-array object.
 * @param {unknown} value Value to inspect.
 * @returns {boolean} Whether the value is an object.
 */
function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Read a JSON object from disk, using an empty object when the file is absent.
 * @param {string} file Path to the JSON file.
 * @returns {object} Parsed object.
 */
function readObject(file) {
  if (!fs.existsSync(file)) return {};
  const value = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isObject(value)) throw new Error(`${path.basename(file)} must contain a JSON object.`);
  return value;
}

/**
 * Load or request Elegant Themes credentials and store them with private permissions.
 * @param {string} cwd Consumer project directory.
 * @param {NodeJS.ProcessEnv} env Environment providing optional credentials.
 * @param {{input: typeof input, password: typeof password}} prompts Credential prompts.
 * @returns {Promise<void>}
 */
async function credentials(cwd, env, prompts) {
  const file = path.join(cwd, '.wp-env.override.json');
  const override = readObject(file);
  if (override.config !== undefined && !isObject(override.config)) {
    throw new Error('.wp-env.override.json config must be an object.');
  }
  const config = override.config ?? {};
  // Explicit local credentials win, followed by environment variables and interactive prompts.
  const username = config.ET_USERNAME || env.ET_USERNAME || await prompts.input({
    message: 'Elegant Themes username:',
    required: true,
    validate: (value) => !!value.trim() || 'A username is required.',
  });
  const apiKey = config.ET_API_KEY || env.ET_API_KEY || await prompts.password({
    message: 'Elegant Themes API key:',
    mask: '*',
    validate: (value) => !!value.trim() || 'An API key is required.',
  });
  if (typeof username !== 'string' || !username.trim() ||
      typeof apiKey !== 'string' || !apiKey.trim()) {
    throw new Error('An Elegant Themes username and API key are required.');
  }
  if (username !== config.ET_USERNAME || apiKey !== config.ET_API_KEY) {
    override.config = { ...config, ET_USERNAME: username, ET_API_KEY: apiKey };
    fs.writeFileSync(file, `${JSON.stringify(override, null, 2)}\n`, { mode: 0o600 });
  }
  fs.chmodSync(file, 0o600);
}

/**
 * Build the generated wp-env config from package defaults and consumer options.
 * @param {string} cwd Consumer project directory.
 * @param {{plugin: boolean, theme: boolean, multisite: boolean, subdomain: boolean}} options Start options.
 * @returns {object} Generated wp-env configuration.
 */
function createConfig(cwd, { plugin, theme, multisite, subdomain }) {
  const packageConfig = require('../../package.json').config;
  if (!isObject(packageConfig) || !isObject(packageConfig.DEFAULTS)) {
    throw new Error('The CLI package config must include a DEFAULTS object.');
  }
  for (const key of ['WP_VER', 'PHP_VER', 'CAWEB_VER', 'QUERY_MONITOR']) {
    if (typeof packageConfig[key] !== 'string' || !packageConfig[key].trim()) {
      throw new Error(`The CLI package config must include a nonempty ${key} string.`);
    }
  }
  // Exclude the Divi update-credential group from the public wp-env configuration.
  const config = {
    ...packageConfig.DEFAULTS,
    ...Object.fromEntries(Object.entries(cawebOptions).map(([key, [, value]]) => [key, value])),
    ...Object.fromEntries(Object.entries(diviOptions)
      .filter(([group]) => group !== 'et_automatic_updates_options')
      .flatMap(([, options]) => Object.entries(options).map(([key, [, value]]) => [key, value]))),
  };
  if (multisite) config.WP_DEFAULT_THEME = 'CAWeb';
  if (subdomain) config.SUBDOMAIN_INSTALL = true;

  const caweb = readObject(path.join(cwd, 'caweb.json'));
  if (caweb.site?.domain) {
    const domain = new URL(caweb.site.domain);
    if (domain.hostname !== 'localhost') {
      config.WP_SITEURL = domain.href.replace(/\/$/, '');
      config.WP_HOME = config.WP_SITEURL;
    }
  }

  return {
    core: `WordPress/WordPress#${packageConfig.WP_VER}`,
    phpVersion: packageConfig.PHP_VER,
    multisite,
    port: 8888,
    autoPort: true,
    phpmyadminPort: 9998,
    testsEnvironment: false,
    themes: [`CAWebPublishing/CAWeb#${packageConfig.CAWEB_VER}`, ...(theme ? ['.'] : [])],
    plugins: [
      'CAWebPublishing/caweb-dev',
      `https://downloads.wordpress.org/plugin/query-monitor.${packageConfig.QUERY_MONITOR}.zip`,
      ...(plugin ? ['.'] : []),
    ],
    config,
  };
}

/**
 * Separate caweb-specific start flags from options passed through to wp-env.
 * @param {string[]} args Arguments following the start command.
 * @returns {{options: {plugin: boolean, theme: boolean, multisite: boolean, subdomain: boolean}, forwarded: string[]}} Parsed arguments.
 */
function startArguments(args) {
  const options = { plugin: false, theme: false, multisite: false, subdomain: false };
  const flags = new Map([
    ['-p', 'plugin'], ['--plugin', 'plugin'],
    ['-t', 'theme'], ['--theme', 'theme'],
    ['-m', 'multisite'], ['--multisite', 'multisite'],
    ['--subdomain', 'subdomain'],
  ]);
  const forwarded = [];
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (flags.has(arg)) options[flags.get(arg)] = true;
    else if (arg === '--sync' || arg.startsWith('--sync=')) {
      throw new Error('Site synchronization is not supported by caweb env.');
    } else if (arg === '--config' || arg.startsWith('--config=')) {
      throw new Error('caweb env start generates .wp-env.json and does not support --config.');
    } else if (arg === '--runtime' || arg.startsWith('--runtime=')) {
      const runtime = arg === '--runtime' ? args[++index] : arg.slice('--runtime='.length);
      if (runtime !== 'docker') {
        throw new Error('caweb env start requires the Docker runtime for CAWeb setup.');
      }
      forwarded.push('--runtime', runtime);
    } else forwarded.push(arg);
  }
  if (options.subdomain && !options.multisite) {
    throw new Error('--subdomain requires --multisite.');
  }
  return { options, forwarded };
}

/**
 * Run wp-env, forwarding signals and optionally piping setup code to its stdin.
 * @param {string[]} args Arguments for wp-env.
 * @param {{cwd: string, env: NodeJS.ProcessEnv, stdin?: string}} context Process options.
 * @returns {Promise<{code: number|null, signal: NodeJS.Signals|null}>} Child process result.
 */
function runWpEnv(args, { cwd, env, stdin }) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [wpEnv, ...args], {
      cwd, env, stdio: [stdin === undefined ? 'inherit' : 'pipe', 'inherit', 'inherit'],
    });
    const handlers = new Map();
    for (const signal of ['SIGINT', 'SIGTERM']) {
      const handler = () => child.kill(signal);
      handlers.set(signal, handler);
      process.once(signal, handler);
    }
    /** Remove process-level signal handlers after the child completes. */
    const cleanup = () => {
      for (const [signal, handler] of handlers) process.removeListener(signal, handler);
    };
    child.once('error', (error) => { cleanup(); reject(error); });
    child.once('exit', (code, signal) => { cleanup(); resolve({ code, signal }); });
    if (stdin !== undefined) {
      child.stdin.once('error', (error) => { cleanup(); reject(error); });
      child.stdin.end(stdin);
    }
  });
}

/**
 * Embed the shared CAWeb/Divi settings into the PHP setup script.
 * @returns {string} PHP script to pass to wp-env.
 */
function configureScript() {
  // Base64 preserves the JSON payload when it is embedded inside PHP source.
  const mappings = Buffer.from(JSON.stringify({ cawebOptions, diviOptions })).toString('base64');
  const setup = fs.readFileSync(new URL('./configure.php', import.meta.url), 'utf8')
    .replace(/^<\?php\s*/, '');
  return `<?php\n$options = json_decode(base64_decode('${mappings}'), true, 512, JSON_THROW_ON_ERROR);\n` +
    `$cawebOptions = $options['cawebOptions'];\n$diviOptions = $options['diviOptions'];\n${setup}`;
}

/**
 * Run a wp-env command and apply CAWeb setup after a successful environment start.
 * @param {string[]} [args=[]] Arguments after `caweb env`.
 * @param {object} [options={}] Execution, environment, and prompt overrides.
 * @returns {Promise<{code: number|null, signal: NodeJS.Signals|null}>} wp-env result.
 */
export async function runWordPressEnvironment(args = [], {
  cwd = process.cwd(),
  env = process.env,
  execute = runWpEnv,
  prompts = { input, password },
} = {}) {
  const root = path.resolve(cwd);
  const [command = '--help', ...rest] = args;
  const context = { cwd: root, env: { ...env } };
  if (command === 'shell') {
    const environment = rest[0] && !rest[0].startsWith('-') ? rest.shift() : 'development';
    if (!['development', 'tests'].includes(environment)) {
      throw new Error('The shell environment must be development or tests.');
    }
    return execute(['run', environment === 'tests' ? 'tests-cli' : 'cli', 'bash', ...rest], context);
  }
  const name = ({ launch: 'start', shutdown: 'destroy', clean: 'reset' })[command] ?? command;
  if (name !== 'start' || rest.includes('--help') || rest.includes('--version')) {
    return execute([name, ...rest], context);
  }

  const { options, forwarded } = startArguments(rest);
  const config = createConfig(root, options);
  await credentials(root, context.env, prompts);
  fs.writeFileSync(path.join(root, '.wp-env.json'), `${JSON.stringify(config, null, 2)}\n`);
  context.env.WORDPRESS_CONFIG_EXTRA = 'set_time_limit(300);';

  const result = await execute(['start', ...forwarded], context);
  // CAWeb setup runs only after wp-env succeeds and its scripts have not been disabled.
  const scriptsDisabled = forwarded.some((arg, index) =>
    arg === '--no-scripts' || arg === '--scripts=false' ||
    (arg === '--scripts' && forwarded[index + 1] === 'false'));
  if (result.code !== 0 || result.signal || scriptsDisabled) return result;
  return execute(['run', 'cli', '--', 'wp', 'eval-file', '-'], {
    ...context, stdin: configureScript(),
  });
}
