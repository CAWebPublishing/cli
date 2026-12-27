import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const cli = path.resolve(import.meta.dirname, '../bin/caweb.js');

/**
 * Create a disposable consumer project for CLI build integration tests.
 * @param {import('node:test').TestContext} t Test context used for cleanup.
 * @returns {string} Consumer project directory.
 */
function fixture(t) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'caweb build test ')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'package.json'), '{"name":"consumer","type":"module"}');
  return root;
}

/**
 * Run `caweb build` and capture its output for assertions.
 * @param {string} cwd Consumer project directory.
 * @param {...string} args Build arguments.
 * @returns {import('node:child_process').SpawnSyncReturns<string>} Captured process result.
 */
function run(cwd, ...args) {
  return spawnSync(process.execPath, [cli, 'build', ...args], {
    cwd, encoding: 'utf8', timeout: 120_000,
  });
}

test('shared Webpack resolves from a registry rather than a local tarball', () => {
  const lock = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, '../package-lock.json'), 'utf8'));
  const webpack = lock.packages['node_modules/@caweb/webpack'];
  assert.match(webpack.resolved, /^https?:\/\//);
});

test('build emits development and production assets with shared defaults', (t) => {
  const cwd = fixture(t);
  fs.mkdirSync(path.join(cwd, 'src/scripts'), { recursive: true });
  fs.writeFileSync(path.join(cwd, 'src/scripts/index.js'), 'globalThis.cawebBuild = "shared default";');
  const result = run(cwd, '--stats=errors-only');
  assert.equal(result.status, 0, result.stderr);
  for (const file of ['index.js', 'index.min.js']) {
    assert.ok(fs.existsSync(path.join(cwd, 'build', file)), `${file} was not generated`);
  }
  const selected = run(cwd, '--config-name', 'production', '--stats=errors-only');
  assert.equal(selected.status, 0, selected.stderr);
});

test('project configuration overrides entry for both JavaScript and Sass builds', (t) => {
  const cwd = fixture(t);
  fs.writeFileSync(path.join(cwd, 'custom.js'), 'globalThis.cawebBuild = "custom entry";');
  fs.writeFileSync(path.join(cwd, 'custom.scss'), '$color: red; .example { color: $color; }');
  fs.writeFileSync(path.join(cwd, 'webpack.config.cjs'), `
    module.exports = { entry: { custom: ['./custom.js', './custom.scss'] } };
  `);
  const result = run(cwd, '--stats=errors-only');
  assert.equal(result.status, 0, result.stderr);
  for (const file of ['custom.js', 'custom.min.js', 'custom.css', 'custom.min.css']) {
    assert.ok(fs.existsSync(path.join(cwd, 'build', file)), `${file} was not generated`);
  }
  assert.match(fs.readFileSync(path.join(cwd, 'build/custom.css'), 'utf8'), /color:\s*red/);
  assert.match(fs.readFileSync(path.join(cwd, 'build/custom.min.css'), 'utf8'), /color:red/);
  assert.ok(!fs.existsSync(path.join(cwd, 'build/index.js')));
});

test('named project configuration arrays apply the matching override to each build', (t) => {
  const cwd = fixture(t);
  fs.writeFileSync(path.join(cwd, 'custom.js'), 'globalThis.cawebBuild = "custom entry";');
  fs.writeFileSync(path.join(cwd, 'webpack.config.js'), `
    export default [
      { name: 'production', entry: { prod: './custom.js' } },
      { name: 'development', entry: { dev: './custom.js' } },
    ];
  `);
  const result = run(cwd, '--stats=errors-only');
  assert.equal(result.status, 0, result.stderr);
  assert.ok(fs.existsSync(path.join(cwd, 'build/dev.js')));
  assert.ok(fs.existsSync(path.join(cwd, 'build/prod.min.js')));
  assert.ok(!fs.existsSync(path.join(cwd, 'build/prod.js')));
});

test('explicit configuration receives Webpack arguments and supports a single production build', (t) => {
  const cwd = fixture(t);
  fs.writeFileSync(path.join(cwd, 'custom.js'), 'globalThis.cawebBuild = "production";');
  fs.writeFileSync(path.join(cwd, 'webpack.config.cjs'), 'throw new Error("Auto config must not load");');
  fs.writeFileSync(path.join(cwd, 'custom.cjs'), `
    module.exports = async (env, argv) => {
      if (env.target !== 'example' || argv.mode !== 'production') throw new Error('Missing build arguments');
      return { entry: { custom: './custom.js' } };
    };
  `);
  fs.writeFileSync(path.join(cwd, 'output.cjs'), "module.exports = { output: { filename: 'result.min.js' } };");
  const result = run(cwd, '--config', 'custom.cjs', 'output.cjs', '--mode', 'production',
    '--env', 'target=example', '--stats=errors-only');
  assert.equal(result.status, 0, result.stderr);
  assert.ok(fs.existsSync(path.join(cwd, 'build/result.min.js')));
  assert.ok(!fs.existsSync(path.join(cwd, 'build/custom.js')));
});

test('invalid configurations and failed Webpack builds fail visibly', (t) => {
  const cwd = fixture(t);
  const missingValue = run(cwd, '--config');
  assert.equal(missingValue.status, 1);
  assert.match(missingValue.stderr, /requires a configuration file/);
  const missingFile = run(cwd, '--config', 'missing.cjs');
  assert.notEqual(missingFile.status, 0);
  assert.match(missingFile.stderr, /missing\.cjs/);
  const missingEntry = run(cwd, '--stats=errors-only');
  assert.notEqual(missingEntry.status, 0);
  assert.match(missingEntry.stderr || missingEntry.stdout, /index\.js/);
});
