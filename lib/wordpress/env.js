import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { input, password } from '@inquirer/prompts';
import { cawebOptions, diviOptions } from './options.js';

const require = createRequire(import.meta.url);
const wpEnvManifest = require.resolve('@wordpress/env/package.json');
const wpEnv = path.join(path.dirname(wpEnvManifest), 'bin/wp-env');

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readObject(file) {
  if (!fs.existsSync(file)) return {};
  const value = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isObject(value)) throw new Error(`${path.basename(file)} must contain a JSON object.`);
  return value;
}

async function credentials(cwd, env, prompts) {
  const file = path.join(cwd, '.wp-env.override.json');
  const override = readObject(file);
  if (override.config !== undefined && !isObject(override.config)) {
    throw new Error('.wp-env.override.json config must be an object.');
  }
  const config = override.config ?? {};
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

function configureScript() {
  const mappings = Buffer.from(JSON.stringify({ cawebOptions, diviOptions })).toString('base64');
  const setup = fs.readFileSync(new URL('./configure.php', import.meta.url), 'utf8')
    .replace(/^<\?php\s*/, '');
  return `<?php\n$options = json_decode(base64_decode('${mappings}'), true, 512, JSON_THROW_ON_ERROR);\n` +
    `$cawebOptions = $options['cawebOptions'];\n$diviOptions = $options['diviOptions'];\n${setup}`;
}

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
  const scriptsDisabled = forwarded.some((arg, index) =>
    arg === '--no-scripts' || arg === '--scripts=false' ||
    (arg === '--scripts' && forwarded[index + 1] === 'false'));
  if (result.code !== 0 || result.signal || scriptsDisabled) return result;
  return execute(['run', 'cli', '--', 'wp', 'eval-file', '-'], {
    ...context, stdin: configureScript(),
  });
}
