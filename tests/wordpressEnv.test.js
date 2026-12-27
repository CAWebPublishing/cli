import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import test from 'node:test';
import { runWordPressEnvironment } from '../lib/wordpress/env.js';
import { cawebOptions, diviOptions } from '../lib/wordpress/options.js';

const require = createRequire(import.meta.url);
const { loadConfig } = require('@wordpress/env/lib/config');
const cli = path.resolve(import.meta.dirname, '../bin/caweb.js');
const ok = { code: 0, signal: null };

/**
 * Create a temporary WordPress project directory cleaned up after the test.
 * @param {import('node:test').TestContext} t Test context used for cleanup.
 * @returns {string} Consumer project directory.
 */
function fixture(t) {
  const cwd = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'caweb-env-test-')));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

test('start generates CAWeb configuration and configures WordPress after wp-env starts', async (t) => {
  const cwd = fixture(t);
  fs.writeFileSync(path.join(cwd, '.wp-env.json'), '{"old":true}');
  fs.writeFileSync(path.join(cwd, '.wp-env.override.json'), JSON.stringify({
    config: { ET_USERNAME: 'example-user', ET_API_KEY: 'example-key', WP_DEBUG: false },
    port: 8088,
  }));
  const calls = [];
  /** Record wp-env invocations without starting Docker. */
  const execute = async (args, context) => {
    calls.push({ args, context });
    return ok;
  };
  assert.deepEqual(await runWordPressEnvironment(
    ['start', '--plugin', '--theme', '--multisite', '--subdomain', '--update'],
    { cwd, env: {}, execute },
  ), ok);

  const config = JSON.parse(fs.readFileSync(path.join(cwd, '.wp-env.json'), 'utf8'));
  assert.equal(config.multisite, true);
  assert.equal(config.config.SUBDOMAIN_INSTALL, true);
  assert.equal(config.config.WP_DEFAULT_THEME, 'CAWeb');
  assert.deepEqual(config.themes, ['CAWebPublishing/CAWeb#1.13.4', '.']);
  assert.ok(config.plugins.includes('.'));
  assert.equal(config.config.CAWEB_COLORSCHEME, 'oceanside');
  assert.equal(config.config.ET_DYNAMIC_CSS, 'on');
  assert.equal(config.config.ET_API_KEY, undefined);
  assert.deepEqual(calls[0].args, ['start', '--update']);
  assert.equal(calls[0].context.cwd, cwd);
  assert.equal(calls[0].context.env.WORDPRESS_CONFIG_EXTRA, 'set_time_limit(300);');
  assert.deepEqual(calls[1].args, ['run', 'cli', '--', 'wp', 'eval-file', '-']);
  assert.match(calls[1].context.stdin, /delete_theme/);
  assert.doesNotMatch(calls[1].context.stdin, /example-user|example-key/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(cwd, '.wp-env.override.json'))).port, 8088);
  const loaded = await loadConfig(cwd);
  assert.equal(loaded.env.development.config.ET_USERNAME, 'example-user');
  assert.equal(loaded.env.development.config.WP_DEBUG, false);
});

test('start uses version and WordPress defaults from the CLI package config', async (t) => {
  const cwd = fixture(t);
  const settings = require('../package.json').config;
  const original = structuredClone(settings);
  t.after(() => Object.assign(settings, original));
  Object.assign(settings, {
    WP_VER: '99.1',
    PHP_VER: '9.0',
    CAWEB_VER: '98.2',
    QUERY_MONITOR: '97.3',
    DEFAULTS: { ...settings.DEFAULTS, WP_MEMORY_LIMIT: '999M' },
  });
  await runWordPressEnvironment(['start', '--no-scripts'], {
    cwd,
    env: { ET_USERNAME: 'example-user', ET_API_KEY: 'example-key' },
    execute: async () => ok,
  });
  const generated = JSON.parse(fs.readFileSync(path.join(cwd, '.wp-env.json')));
  assert.equal(generated.core, 'WordPress/WordPress#99.1');
  assert.equal(generated.phpVersion, '9.0');
  assert.ok(generated.themes.includes('CAWebPublishing/CAWeb#98.2'));
  assert.ok(generated.plugins.includes('https://downloads.wordpress.org/plugin/query-monitor.97.3.zip'));
  assert.equal(generated.config.WP_MEMORY_LIMIT, '999M');

  settings.WP_VER = '';
  await assert.rejects(runWordPressEnvironment(['start'], { cwd }), /nonempty WP_VER/);
});

test('credentials are requested only when missing and stored in the local override', async (t) => {
  const cwd = fixture(t);
  fs.writeFileSync(path.join(cwd, '.wp-env.override.json'), '{"config":{"WP_DEBUG":false}}');
  const prompts = {
    input: async () => 'example-user',
    password: async () => 'example-key',
  };
  await runWordPressEnvironment(['start', '--no-scripts'], {
    cwd, env: {}, prompts, execute: async () => ok,
  });
  const override = JSON.parse(fs.readFileSync(path.join(cwd, '.wp-env.override.json')));
  assert.deepEqual(override.config, {
    WP_DEBUG: false, ET_USERNAME: 'example-user', ET_API_KEY: 'example-key',
  });
  if (process.platform !== 'win32') {
    assert.equal(fs.statSync(path.join(cwd, '.wp-env.override.json')).mode & 0o777, 0o600);
  }
});

test('failed starts and disabled scripts do not run CAWeb setup', async (t) => {
  const cwd = fixture(t);
  const calls = [];
  const env = { ET_USERNAME: 'example-user', ET_API_KEY: 'example-key' };
  const failed = { code: 7, signal: null };
  assert.deepEqual(await runWordPressEnvironment(['start'], {
    cwd, env, execute: async (args) => { calls.push(args); return failed; },
  }), failed);
  assert.equal(calls.length, 1);
  calls.length = 0;
  assert.deepEqual(await runWordPressEnvironment(['start', '--no-scripts'], {
    cwd, env, execute: async (args) => { calls.push(args); return ok; },
  }), ok);
  assert.equal(calls.length, 1);
});

test('shell, clean, and native wp-env arguments are forwarded', async (t) => {
  const cwd = fixture(t);
  const calls = [];
  /** Record forwarded arguments without starting wp-env. */
  const execute = async (args) => { calls.push(args); return ok; };
  await runWordPressEnvironment(['shell', 'tests', '--debug'], { cwd, execute });
  await runWordPressEnvironment(['clean', 'development'], { cwd, execute });
  await runWordPressEnvironment(['logs', '--no-watch'], { cwd, execute });
  await runWordPressEnvironment(['start', '--help'], { cwd, execute });
  assert.deepEqual(calls, [
    ['run', 'tests-cli', 'bash', '--debug'],
    ['reset', 'development'],
    ['logs', '--no-watch'],
    ['start', '--help'],
  ]);
  assert.deepEqual(fs.readdirSync(cwd), []);
  await assert.rejects(runWordPressEnvironment(['shell', 'all'], { cwd, execute }), /development or tests/);
});

test('invalid start options and malformed override fail before overwriting configuration', async (t) => {
  const cwd = fixture(t);
  const config = path.join(cwd, '.wp-env.json');
  fs.writeFileSync(config, '{"existing":true}');
  /** Reject unexpected wp-env invocations while validating inputs. */
  const execute = async () => { throw new Error('must not start'); };
  for (const args of [
    ['start', '--subdomain'], ['start', '--sync'], ['start', '--config=other.json'],
    ['start', '--runtime=playground'],
  ]) {
    await assert.rejects(runWordPressEnvironment(args, { cwd, execute }));
    assert.equal(fs.readFileSync(config, 'utf8'), '{"existing":true}');
  }
  fs.writeFileSync(path.join(cwd, '.wp-env.override.json'), '{"config":[]}');
  await assert.rejects(runWordPressEnvironment(['start'], { cwd, execute }), /config must be an object/);
  assert.equal(fs.readFileSync(config, 'utf8'), '{"existing":true}');
});

test('the env namespace exposes wp-env help without creating configuration', (t) => {
  const cwd = fixture(t);
  const result = spawnSync(process.execPath, [cli, 'env', '--help'], { cwd, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /wp-env start/);
  assert.deepEqual(fs.readdirSync(cwd), []);
});

test('CAWeb setup installs missing Divi products and preserves unrelated options', (t) => {
  const php = spawnSync('php', ['--version'], { encoding: 'utf8' });
  if (php.error?.code === 'ENOENT') return t.skip('PHP is not installed');
  assert.ifError(php.error);
  assert.equal(php.status, 0, php.stderr);
  const cwd = fixture(t);
  const includes = path.join(cwd, 'wp-admin/includes');
  fs.mkdirSync(includes, { recursive: true });
  for (const name of ['file.php', 'theme.php', 'plugin.php', 'class-wp-upgrader.php']) {
    fs.writeFileSync(path.join(includes, name), '<?php\n');
  }
  const mappings = Buffer.from(JSON.stringify({ cawebOptions, diviOptions })).toString('base64');
  const source = String.raw`
    define('ABSPATH', ${JSON.stringify(`${cwd}/`)});
    define('WP_PLUGIN_DIR', ${JSON.stringify(path.join(cwd, 'plugins'))});
    define('ET_USERNAME', 'example-user');
    define('ET_API_KEY', 'example-key');
    define('ET_DYNAMIC_CSS', 'off');
    define('CAWEB_STICKY_NAV', false);
    $GLOBALS['active'] = 'twentytwentyfour';
    $GLOBALS['deleted'] = [];
    $GLOBALS['installed'] = [];
    $GLOBALS['themes'] = ['CAWeb' => true, 'twentytwentyfour' => true];
    $GLOBALS['options'] = ['et_divi' => ['unrelated' => 'keep']];
    class WP_CLI {
      static function error($message) { throw new Exception($message); }
      static function success($message) {}
    }
    class FakeTheme {
      function __construct(public $name) {}
      function exists() { return $GLOBALS['themes'][$this->name] ?? false; }
    }
    function wp_get_theme($name) { return new FakeTheme($name); }
    function switch_theme($name) { $GLOBALS['active'] = $name; }
    function get_stylesheet() { return $GLOBALS['active']; }
    function delete_theme($name) { $GLOBALS['deleted'][] = $name; unset($GLOBALS['themes'][$name]); return true; }
    function is_wp_error($value) { return false; }
    function download_url($url) { return tempnam(sys_get_temp_dir(), 'caweb-test-'); }
    class Automatic_Upgrader_Skin {}
    class Theme_Upgrader {
      function __construct($skin) {}
      function install($archive) { $GLOBALS['installed'][] = 'theme'; $GLOBALS['themes']['Divi'] = true; return true; }
    }
    class Plugin_Upgrader {
      function __construct($skin) {}
      function install($archive) {
        $GLOBALS['installed'][] = 'plugin';
        mkdir(WP_PLUGIN_DIR . '/divi-builder', 0777, true);
        file_put_contents(WP_PLUGIN_DIR . '/divi-builder/divi-builder.php', '');
        return true;
      }
    }
    function get_option($name, $default) { return $GLOBALS['options'][$name] ?? $default; }
    function update_option($name, $value) { $GLOBALS['options'][$name] = $value; }
    class FakeRewrite {
      public $structure;
      function set_permalink_structure($value) { $this->structure = $value; }
      function flush_rules($hard) {}
    }
    $wp_rewrite = new FakeRewrite();
    $mappings = json_decode(base64_decode('${mappings}'), true, 512, JSON_THROW_ON_ERROR);
    function runSetup($cawebOptions, $diviOptions) {
      require ${JSON.stringify(path.resolve(import.meta.dirname, '../lib/wordpress/configure.php'))};
    }
    runSetup($mappings['cawebOptions'], $mappings['diviOptions']);
    runSetup($mappings['cawebOptions'], $mappings['diviOptions']);
    echo json_encode([
      'active' => $GLOBALS['active'], 'deleted' => $GLOBALS['deleted'],
      'installed' => $GLOBALS['installed'], 'options' => $GLOBALS['options'],
      'permalink' => $wp_rewrite->structure,
    ], JSON_THROW_ON_ERROR);
  `;
  const result = spawnSync('php', ['-r', source], { encoding: 'utf8' });
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout.trimStart(), /^\{/, result.stdout + result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.active, 'CAWeb');
  assert.deepEqual(output.deleted, ['twentytwentyfour']);
  assert.deepEqual(output.installed, ['theme', 'plugin']);
  assert.equal(output.options.ca_sticky_navigation, false);
  assert.equal(output.options.et_divi.divi_dynamic_css, 'off');
  assert.equal(output.options.et_divi.unrelated, 'keep');
  assert.equal(output.permalink, '/%year%/%monthnum%/%postname%/');
});
