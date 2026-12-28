import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { makeEnv, run } from './harness.mjs';

const MARK = 'head-session/head-mark.mjs';
let e;
beforeEach(() => { e = makeEnv(); });
afterEach(() => e.cleanup());

test('ребёнок становится head, parent в выводе', () => {
  e.write(`.ccfzf/children/${e.me.sessionId}.json`, { sessionId: e.me.sessionId, head: 'top', headId: 'T' });
  const r = run(MARK, [], e.env);
  assert.equal(r.code, 0, r.stdout);
  assert.deepEqual(r.json.parent, { head: 'top', headId: 'T' });
  assert.ok(e.exists(`.ccfzf/heads/${e.me.sessionId}.json`));
});

test('head без родителя: parent null', () => {
  const r = run(MARK, [], e.env);
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.parent, null);
});
