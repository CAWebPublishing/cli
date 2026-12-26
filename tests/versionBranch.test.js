import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import test from 'node:test';

const script = path.resolve(import.meta.dirname, '../.github/scripts/create-version-branch.sh');

function command(cwd, executable, args) {
  return spawnSync(executable, args, { cwd, encoding: 'utf8' });
}

function git(cwd, ...args) {
  const result = command(cwd, 'git', args);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'caweb-version-branch-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const remote = path.join(root, 'remote.git');
  const work = path.join(root, 'work');
  fs.mkdirSync(work);
  git(root, 'init', '--bare', '--quiet', remote);
  git(work, 'init', '--quiet');
  git(work, 'config', 'user.name', 'Test');
  git(work, 'config', 'user.email', 'test@example.invalid');
  git(work, 'commit', '--quiet', '--allow-empty', '-m', 'Initial commit');
  git(work, 'remote', 'add', 'origin', remote);
  return { root, remote, work };
}

test('creates a version branch at the published commit and preserves existing branches', (t) => {
  const { remote, work } = fixture(t);
  const first = git(work, 'rev-parse', 'HEAD');
  const created = command(work, 'bash', [script, '2.0.0', first]);
  assert.equal(created.status, 0, created.stderr);
  assert.equal(git(work, '--git-dir', remote, 'rev-parse', 'refs/heads/2.0.0'), first);

  git(work, 'commit', '--quiet', '--allow-empty', '-m', 'Later commit');
  const second = git(work, 'rev-parse', 'HEAD');
  const existing = command(work, 'bash', [script, '2.0.0', second]);
  assert.equal(existing.status, 0, existing.stderr);
  assert.match(existing.stdout, /already exists/);
  assert.equal(git(work, '--git-dir', remote, 'rev-parse', 'refs/heads/2.0.0'), first);
});

test('invalid branch names and remote errors fail instead of being treated as existing', (t) => {
  const { root, work } = fixture(t);
  const commit = git(work, 'rev-parse', 'HEAD');
  const invalid = command(work, 'bash', [script, 'invalid version', commit]);
  assert.notEqual(invalid.status, 0);
  assert.match(invalid.stderr, /Invalid version branch name/);
  git(work, 'remote', 'set-url', 'origin', path.join(root, 'missing.git'));
  const unavailable = command(work, 'bash', [script, '2.0.0', commit]);
  assert.notEqual(unavailable.status, 0);
  assert.match(unavailable.stderr, /repository|remote/i);
});
