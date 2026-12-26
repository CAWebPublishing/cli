import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';
import test from 'node:test';
import { startStorybook } from '@caweb/cli';

const packageRoot = path.resolve(import.meta.dirname, '..');
const cli = path.join(packageRoot, 'bin/caweb.js');
const packageVersion = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8')).version;

function fixture(t, { installed = true } = {}) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'caweb cli test ')));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'package.json'), '{"name":"consumer","type":"module"}');
  if (installed) {
    const directory = path.join(root, 'node_modules/storybook');
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({
      name: 'storybook', version: '11.0.8', type: 'module',
      exports: { './package.json': './package.json' }, bin: { storybook: 'bin.js' },
    }));
    fs.writeFileSync(path.join(directory, 'bin.js'), `
      import fs from 'node:fs';
      import path from 'node:path';
      import { pathToFileURL } from 'node:url';
      const args = process.argv.slice(2);
      const index = args.findIndex((arg) => ['-c', '--config-dir'].includes(arg));
      const inline = args.find((arg) => arg.startsWith('--config-dir=') || arg.startsWith('-c='));
      const configDir = index >= 0 ? args[index + 1] : inline?.slice(inline.indexOf('=') + 1);
      const main = configDir ? (await import(pathToFileURL(path.resolve(configDir, 'main.js')).href)).default : null;
      if (configDir && process.env.TEST_LOCK) {
        fs.writeFileSync(path.join(configDir, 'storybook.lock'), process.env.TEST_LOCK);
      }
      fs.writeFileSync('started.json', JSON.stringify({
        args,
        cwd: process.cwd(),
        main: main && { stories: main.stories, envMarker: main.envMarker },
        env: Object.fromEntries(['SB_DEV_PORT', 'SB_DEV_HOST', 'TEST_VALUE', 'CI', 'BROWSER']
          .map((key) => [key, process.env[key]])),
      }));
      if (process.env.TEST_HOLD) setInterval(() => {}, 1000);
      process.exitCode = Number(process.env.TEST_EXIT || 0);
    `);
  }
  return root;
}

test('launches the consumer executable without PATH lookup and filters obsolete flags', async (t) => {
  const cwd = fixture(t);
  assert.deepEqual(await startStorybook(['--no-open', '--quiet'], { cwd, env: {} }), { code: 0, signal: null });
  const started = JSON.parse(fs.readFileSync(path.join(cwd, 'started.json'), 'utf8'));
  assert.deepEqual(started.args, ['dev', '-p', '6006', '--quiet']);
  assert.equal(started.cwd, cwd);
  assert.equal(started.env.CI, 'true');
  assert.equal(started.env.BROWSER, 'none');
});

test('local files override base files while shell values and explicit flags retain priority', async (t) => {
  const cwd = fixture(t);
  fs.writeFileSync(path.join(cwd, '.env'), "# comment\nexport SB_DEV_PORT='6100'\nSB_DEV_HOST=base\nTEST_VALUE=base\n");
  fs.writeFileSync(path.join(cwd, '.env.local'), 'SB_DEV_PORT="6200"\nSB_DEV_HOST=local\nTEST_VALUE="local value"\n');
  const env = { SB_DEV_HOST: 'shell', CI: 'false', BROWSER: 'yes' };
  await startStorybook([], { cwd, env });
  let started = JSON.parse(fs.readFileSync(path.join(cwd, 'started.json'), 'utf8'));
  assert.deepEqual(started.args, ['dev', '-p', '6200', '-h', 'shell']);
  assert.equal(started.env.TEST_VALUE, 'local value');
  assert.deepEqual(env, { SB_DEV_HOST: 'shell', CI: 'false', BROWSER: 'yes' });

  await startStorybook(['--port=6300', '--host', 'explicit', '--no-open'], { cwd, env });
  started = JSON.parse(fs.readFileSync(path.join(cwd, 'started.json'), 'utf8'));
  assert.deepEqual(started.args, ['dev', '--port=6300', '--host', 'explicit']);
  await startStorybook(['-p', '6400', '-h=short'], { cwd, env });
  started = JSON.parse(fs.readFileSync(path.join(cwd, 'started.json'), 'utf8'));
  assert.deepEqual(started.args, ['dev', '-p', '6400', '-h=short']);
});

test('the command preserves child failure codes and reports missing Storybook', async (t) => {
  const cwd = fixture(t);
  const failed = spawnSync(process.execPath, [cli, 'design'], {
    cwd, env: { ...process.env, TEST_EXIT: '7' }, encoding: 'utf8',
  });
  assert.equal(failed.status, 7, failed.stderr);
  const missing = fixture(t, { installed: false });
  await assert.rejects(startStorybook([], { cwd: missing, env: {} }), /storybook/);
  const reported = spawnSync(process.execPath, [cli, 'design'], { cwd: missing, encoding: 'utf8' });
  assert.equal(reported.status, 1);
  assert.match(reported.stderr, /storybook/);
  assert.ok(!fs.existsSync(path.join(missing, 'started.json')));
});

test('help and version are available without Storybook, and removed commands fail explicitly', (t) => {
  const cwd = fixture(t, { installed: false });
  for (const args of [[], ['--help'], ['--version']]) {
    const result = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    if (args.includes('--version')) {
      assert.equal(result.stdout.trim(), packageVersion);
    } else {
      assert.match(result.stdout, /caweb design/);
    }
  }
  const unsupported = spawnSync(process.execPath, [cli, 'audit'], { cwd, encoding: 'utf8' });
  assert.equal(unsupported.status, 1);
  assert.match(unsupported.stderr, /Unknown command: audit/);
});

test('the npm tarball ships only launcher code and documentation', (t) => {
  const directory = fixture(t, { installed: false });
  const result = spawnSync('npm', ['pack', '--ignore-scripts', '--json', '--pack-destination', directory], {
    cwd: packageRoot, encoding: 'utf8', timeout: 120_000,
  });
  assert.equal(result.status, 0, result.stderr);
  const packed = JSON.parse(result.stdout);
  const packages = Array.isArray(packed) ? packed : Object.values(packed);
  const artifact = packages.find((entry) => entry.name === '@caweb/cli');
  assert.ok(artifact.files.some((file) => file.path === 'bin/caweb.js'));
  assert.ok(artifact.files.some((file) => file.path === 'lib/storybook/start.js'));
  assert.ok(artifact.files.some((file) => file.path === 'lib/webpack/build.js'));
  assert.ok(artifact.files.some((file) => file.path === 'lib/webpack/config.js'));
  assert.ok(artifact.files.every((file) => /^(bin\/|lib\/|package\.json$|README\.md$|CHANGELOG\.md$)/.test(file.path)));
});

test('the root bridge runs configuration in the child environment and cleans up on success or failure', async (t) => {
  const cwd = fixture(t);
  fs.writeFileSync(path.join(cwd, '.env'), 'TEST_VALUE=from-file\n');
  fs.writeFileSync(path.join(cwd, 'storybook.config.js'),
    'export default { main: { stories: ["./stories/*.jsx"], envMarker: process.env.TEST_VALUE } };');
  const result = await startStorybook([], { cwd, env: { TEST_LOCK: 'Storybook record bytes' } });
  assert.equal(result.code, 0);
  const started = JSON.parse(fs.readFileSync(path.join(cwd, 'started.json'), 'utf8'));
  assert.deepEqual(started.main, { stories: ['../stories/*.jsx'], envMarker: 'from-file' });
  const directory = started.args[started.args.indexOf('--config-dir') + 1];
  assert.ok(!fs.existsSync(directory));
  assert.equal(fs.readFileSync(path.join(cwd, 'storybook.lock'), 'utf8'), 'Storybook record bytes');
  assert.equal((await startStorybook([], { cwd, env: { TEST_EXIT: '7' } })).code, 7);
  assert.ok(!fs.readdirSync(cwd).some((entry) => entry.startsWith('.caweb-storybook-')));
  fs.writeFileSync(path.join(cwd, 'storybook.config.js'), 'export default { main: { stories: "invalid" } };');
  const invalid = spawnSync(process.execPath, [cli, 'design'], { cwd, env: {}, encoding: 'utf8' });
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /main.stories must be an array/);
  assert.ok(!fs.readdirSync(cwd).some((entry) => entry.startsWith('.caweb-storybook-')));
  const missing = fixture(t, { installed: false });
  fs.writeFileSync(path.join(missing, 'storybook.config.js'), 'export default {};');
  await assert.rejects(startStorybook([], { cwd: missing, env: {} }), /storybook/);
  assert.ok(!fs.readdirSync(missing).some((entry) => entry.startsWith('.caweb-storybook-')));
});

test('explicit native config directories bypass the root bridge in both flag forms', async (t) => {
  const cwd = fixture(t);
  fs.writeFileSync(path.join(cwd, 'storybook.config.js'), 'throw new Error("Root config must not load");');
  fs.mkdirSync(path.join(cwd, 'legacy'));
  fs.writeFileSync(path.join(cwd, 'legacy/main.js'), 'export default { stories: ["./legacy/*.jsx"] };');
  for (const args of [['-c', 'legacy'], ['--config-dir=legacy']]) {
    assert.equal((await startStorybook(args, { cwd, env: {} })).code, 0);
    assert.ok(!fs.readdirSync(cwd).some((entry) => entry.startsWith('.caweb-storybook-')));
    const started = JSON.parse(fs.readFileSync(path.join(cwd, 'started.json'), 'utf8'));
    assert.deepEqual(started.main.stories, ['./legacy/*.jsx']);
  }
});

test('interrupting the CLI forwards the signal and cleans its generated directory', {
  skip: process.platform === 'win32', timeout: 10_000,
}, async (t) => {
  const cwd = fixture(t);
  fs.writeFileSync(path.join(cwd, 'storybook.config.js'), 'export default {};');
  const child = spawn(process.execPath, [cli, 'design'], {
    cwd, env: { ...process.env, TEST_HOLD: '1' }, stdio: 'ignore',
  });
  t.after(() => child.kill('SIGTERM'));
  for (let attempt = 0; attempt < 100 && !fs.existsSync(path.join(cwd, 'started.json')); attempt += 1) {
    await delay(20);
  }
  assert.ok(fs.existsSync(path.join(cwd, 'started.json')));
  const exited = once(child, 'exit');
  child.kill('SIGTERM');
  const [code, signal] = await exited;
  assert.equal(code, null);
  assert.equal(signal, 'SIGTERM');
  assert.ok(!fs.readdirSync(cwd).some((entry) => entry.startsWith('.caweb-storybook-')));
});
