import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync } from 'node:fs';
import { join } from 'node:path';
import { makeEnv, run } from './harness.mjs';

// Обёртки скриптов над claude-wt: старый claude-wt в PATH (без команды) — внятный отказ, код 1 (RF 2).
const FIND = 'session-find/find.mjs';
let e;
beforeEach(() => { e = makeEnv(); });
afterEach(() => e.cleanup());

const fakeCli = (help) => {
  e.write('bin/old-claude-wt', `#!/bin/sh\nif [ "$1" = "--help" ]; then printf '%s\\n' '${help}'; exit 0; fi\necho "claude-wt: unknown command: $*" >&2\nexit 1\n`);
  chmodSync(join(e.home, 'bin/old-claude-wt'), 0o755);
  return join(e.home, 'bin/old-claude-wt');
};

test('claude-wt без нужной команды: код 1 и подсказка обновить ccfzf', () => {
  const r = run(FIND, ['--list'], { ...e.env, WT_CLI_BIN: fakeCli('usage: claude-wt tree window focus') });
  assert.equal(r.code, 1);
  assert.match(r.stderr, /claude-wt: unknown command "session find" — update ccfzf and run hooks\/install\.sh/);
  assert.equal(r.json.ok, false);
  assert.match(r.json.error, /update ccfzf/);
});

test('claude-wt не найден: код 1 и подсказка', () => {
  const r = run(FIND, ['--list'], { ...e.env, WT_CLI_BIN: join(e.home, 'bin/nope') });
  assert.equal(r.code, 1);
  assert.match(r.stderr, /claude-wt not found .*hooks\/install\.sh/);
  assert.equal(r.json.ok, false);
});

test('обёртка передаёт argv, код и вывод CLI как есть', () => {
  const r = run(FIND, ['--session-id', e.me.sessionId, '--timeout', '0'], e.env);
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.equal(r.json.found, true);
  assert.equal(r.json.name, 'boss');
  const n = run(FIND, ['--name', 'ghost'], e.env);
  assert.equal(n.code, 2);
  assert.deepEqual(n.json, { found: false, name: 'ghost' });
});
