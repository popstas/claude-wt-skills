import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { makeEnv, runAsync, liveProcess } from './harness.mjs';

// runAsync: a blocked event loop would not reap the signalled sleep, close.mjs would see a zombie as alive.

const CLOSE = 'session-close/close.mjs';
let e;
let proc;
beforeEach(() => { e = makeEnv(); e.mark(); });
afterEach(() => { proc?.kill(); proc = undefined; e.cleanup(); });

// A live child C of mine: a real `sleep` process registered as a Claude session.
function liveChild(record = {}, status = 'idle') {
  proc = liveProcess();
  const sid = randomUUID();
  e.write(`.claude/sessions/${proc.pid}.json`, { pid: proc.pid, sessionId: sid, name: 'kid', procStart: proc.procStart });
  e.agents([e.meAgent, { pid: proc.pid, cwd: '/p/x', kind: 'interactive', sessionId: sid, name: 'kid', status }]);
  e.write(`.ccfzf/children/${sid}.json`, { sessionId: sid, name: 'kid', head: 'boss', headId: e.me.sessionId, cwd: '/p/x', createdAt: 1, ...record });
  return sid;
}

test('close из head, который сам ребёнок', async () => {
  e.write(`.ccfzf/children/${e.me.sessionId}.json`, { sessionId: e.me.sessionId, head: 'top', headId: 'T' });
  const sid = liveChild();
  const r = await runAsync(CLOSE, ['--session-id', sid, '--wait', '5'], e.env);
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.closed, true);
});

test('привязанный: closed и adopted:true', async () => {
  const sid = liveChild({ adopted: true });
  const r = await runAsync(CLOSE, ['--session-id', sid, '--wait', '5'], e.env);
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.closed, true);
  assert.equal(r.json.adopted, true);
});

test('старая запись spawn: adopted:false', async () => {
  const sid = liveChild();
  assert.deepEqual(readdirSync(join(e.home, '.ccfzf/prompts')), []);
  const r = await runAsync(CLOSE, ['--session-id', sid, '--wait', '5'], e.env);
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.closed, true);
  assert.equal(r.json.adopted, false);
});

test('busy привязанный: отказ с adopted', async () => {
  const sid = liveChild({ adopted: true }, 'busy');
  const r = await runAsync(CLOSE, ['--session-id', sid, '--wait', '5'], e.env);
  assert.equal(r.code, 1, r.stdout);
  assert.equal(r.json.closed, false);
  assert.equal(r.json.adopted, true);
  process.kill(proc.pid, 0); // still alive: throws if it is gone
});

test('close удаляет копии промпта и файлы канала', async () => {
  const sid = liveChild();
  for (const ext of ['md', 'task.md', 'mcp.json', 'channels', 'fork']) e.write(`.ccfzf/prompts/${sid}.${ext}`, 'x');
  e.write('.ccfzf/prompts/other.md', 'x');
  const r = await runAsync(CLOSE, ['--session-id', sid, '--wait', '5'], e.env);
  assert.equal(r.code, 0, r.stdout);
  assert.deepEqual(readdirSync(join(e.home, '.ccfzf/prompts')), ['other.md']);
});
