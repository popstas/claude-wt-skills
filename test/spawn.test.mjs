import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { chmodSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { makeEnv, run, runAsync } from './harness.mjs';

const SPAWN = 'session-spawn/spawn.mjs';
let e;
let promptFile;

beforeEach(() => {
  e = makeEnv();
  e.mark();
  e.tracker('nb', { projects: ['/p/work'], httpHost: 'nb.test' });
  e.write('task.md', 'задание');
  promptFile = join(e.home, 'task.md');
});
afterEach(() => e.cleanup());

const dry = (...extra) => run(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--dry-run', ...extra], e.env);
const asOutside = () => {
  e.write(`.claude/sessions/${e.me.pid}.json`, { pid: e.me.pid, sessionId: e.me.sessionId, name: 'boss', cwd: '/p/outside' });
};

test('headCwd: cwd head из реестра', () => {
  const r = dry();
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.body.headCwd, e.me.cwd);
});

test('profileCwd: cwd head в projects', () => {
  const r = dry();
  assert.equal(r.json.body.profileCwd, '/p/work');
});

test('profileCwd: по цепочке headId', () => {
  asOutside();
  e.write(`.ccfzf/children/${e.me.sessionId}.json`, { sessionId: e.me.sessionId, headId: 'P', head: 'top' });
  e.write('.ccfzf/heads/P.json', { sessionId: 'P', cwd: '/p/work' });
  const r = dry();
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.body.headCwd, '/p/outside');
  assert.equal(r.json.body.profileCwd, '/p/work');
});

test('profileCwd: никого в projects', () => {
  asOutside();
  const r = dry();
  assert.equal(r.code, 0, r.stdout);
  assert.ok(!('profileCwd' in r.json.body));
});

test('profileCwd: цикл в записях', () => {
  asOutside();
  e.write(`.ccfzf/children/${e.me.sessionId}.json`, { headId: 'P' });
  e.write('.ccfzf/children/P.json', { headId: e.me.sessionId, cwd: '/p/other' });
  const r = run(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--dry-run'], e.env, { timeout: 5000 });
  assert.equal(r.timedOut, false);
  assert.equal(r.code, 0, r.stdout);
  assert.ok(!('profileCwd' in r.json.body));
});

test('--url: трекер по хосту', () => {
  assert.equal(dry('--url', 'http://nb.test:9722').json.body.profileCwd, '/p/work');
  const other = dry('--url', 'http://other.test:1');
  assert.equal(other.code, 0, other.stdout);
  assert.ok(!('profileCwd' in other.json.body));
});

test('403: причина менеджера в error, why про headCwd', async () => {
  const srv = http.createServer((req, res) => {
    req.resume();
    req.on('end', () => {
      res.writeHead(403, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ ok: false, status: 403, reason: 'head window not found' }));
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  try {
    const url = `http://127.0.0.1:${srv.address().port}`;
    const r = await runAsync(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--url', url], e.env);
    assert.equal(r.code, 1, r.stdout);
    assert.equal(r.json.error, 'head window not found');
    assert.match(r.json.why, /headCwd/);
    assert.deepEqual(readdirSync(join(e.home, '.ccfzf/prompts')), []);
  } finally {
    srv.close();
  }
});

test('spawn из head, который сам ребёнок', () => {
  e.write(`.ccfzf/children/${e.me.sessionId}.json`, { sessionId: e.me.sessionId, head: 'top', headId: 'T' });
  const r = dry();
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.body.headId, e.me.sessionId);
});

test('--url без каталога трекеров', () => {
  rmSync(join(e.home, '.ccfzf/windows'), { recursive: true });
  const r = dry('--url', 'http://nb.test:9722');
  assert.equal(r.code, 0, r.stdout);
  assert.ok(!('profileCwd' in r.json.body));
});

test('--url по имени машины из трекера', () => {
  const r = dry('--url', 'http://nb:9722');
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.body.profileCwd, '/p/work');
});

test('name: знак ветки и коротко, без имени head впереди', () => {
  const r = run(SPAWN, ['--task', 'Wide 2/3', '--prompt-file', promptFile, '--dry-run'], e.env);
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.body.name, '.wide-2-3');
  assert.ok(r.json.body.head, 'head по-прежнему в теле');
});

test('name: пустой slug - отказ', () => {
  const r = run(SPAWN, ['--task', '---', '--prompt-file', promptFile, '--dry-run'], e.env);
  assert.notEqual(r.code, 0);
});

test('name: --name берётся как есть, без знака', () => {
  const r = run(SPAWN, ['--name', 'test-child', '--prompt-file', promptFile, '--dry-run'], e.env);
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.body.name, 'test-child');
});

// --- --session-id, --mcp-config, --dev-channels (telegram-delegate, задача 8) ---

const SID = '11111111-2222-4333-8444-555555555555';

// Mock manager on port 0: records the bodies, answers with the given status.
async function mockManager(status = 200) {
  const bodies = [];
  const srv = http.createServer((req, res) => {
    let b = '';
    req.on('data', (d) => (b += d));
    req.on('end', () => {
      const body = JSON.parse(b || '{}');
      bodies.push(body);
      const ok = status === 200;
      res.writeHead(status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(ok ? { ok: true, sessionId: body.sessionId, name: body.name } : { ok: false, reason: 'nope' }));
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  return { bodies, url: `http://127.0.0.1:${srv.address().port}`, close: () => srv.close() };
}

const mcpFile = () => {
  e.write('mcp.json', { mcpServers: { 'telegram-delegate': { command: 'node', args: ['x.ts'] } } });
  return join(e.home, 'mcp.json');
};
const prompts = () => readdirSync(join(e.home, '.ccfzf/prompts')).sort();
const mode = (rel) => statSync(join(e.home, rel)).mode & 0o777;

test('session-id flag is used', async () => {
  const m = await mockManager();
  try {
    const r = await runAsync(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--url', m.url, '--session-id', SID], e.env);
    assert.equal(r.code, 0, r.stdout);
    assert.equal(m.bodies[0].sessionId, SID);
    assert.equal(m.bodies[0].promptFile, join(e.home, `.ccfzf/prompts/${SID}.md`));
    assert.equal(r.json.sessionId, SID);
  } finally { m.close(); }
});

test('bad session-id fails', () => {
  for (const bad of [['--session-id', 'not-a-uuid'], ['--session-id']]) {
    const r = dry(...bad);
    assert.equal(r.code, 1, r.stdout);
    assert.match(r.json.error, /session-id/);
  }
});

test('dry-run prints sessionId, mcpConfig, devChannels', () => {
  const r = dry('--session-id', SID, '--mcp-config', mcpFile(), '--dev-channels', 'server:telegram-delegate');
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.sessionId, SID);
  assert.equal(r.json.mcpConfig, join(e.home, `.ccfzf/prompts/${SID}.mcp.json`));
  assert.deepEqual(r.json.devChannels, ['server:telegram-delegate']);
  assert.deepEqual(prompts(), [], 'dry-run ничего не пишет');
});

test('mcp-config and dev-channels written next to prompt', async () => {
  const m = await mockManager();
  try {
    const src = mcpFile();
    const r = await runAsync(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--url', m.url, '--session-id', SID,
      '--mcp-config', src, '--dev-channels', 'server:telegram-delegate'], e.env);
    assert.equal(r.code, 0, r.stdout);
    assert.deepEqual(prompts(), [`${SID}.channels`, `${SID}.mcp.json`, `${SID}.md`, `${SID}.task.md`]);
    assert.equal(mode(`.ccfzf/prompts/${SID}.mcp.json`), 0o600);
    assert.equal(mode(`.ccfzf/prompts/${SID}.channels`), 0o600);
    assert.equal(readFileSync(join(e.home, `.ccfzf/prompts/${SID}.channels`), 'utf8'), 'server:telegram-delegate\n');
    assert.deepEqual(e.read(`.ccfzf/prompts/${SID}.mcp.json`), JSON.parse(readFileSync(src, 'utf8')));
    assert.ok(!('mcpConfig' in m.bodies[0]) && !('devChannels' in m.bodies[0]), 'в теле session-new лишних полей нет');
  } finally { m.close(); }
});

test('several dev-channels: one line each', async () => {
  const m = await mockManager();
  try {
    const r = await runAsync(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--url', m.url, '--session-id', SID,
      '--dev-channels', 'server:a1, server:b-2'], e.env);
    assert.equal(r.code, 0, r.stdout);
    assert.equal(readFileSync(join(e.home, `.ccfzf/prompts/${SID}.channels`), 'utf8'), 'server:a1\nserver:b-2\n');
  } finally { m.close(); }
});

test('bad dev-channel fails before request', async () => {
  const m = await mockManager();
  try {
    for (const bad of ['server:x; rm -rf ~', 'plugin:telegram', 'server:', 'server:-x', `server:${'a'.repeat(42)}`, '']) {
      const r = await runAsync(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--url', m.url, '--dev-channels', bad], e.env);
      assert.equal(r.code, 1, `${bad}: ${r.stdout}`);
      assert.match(r.json.error, /dev-channels/);
    }
    assert.equal(m.bodies.length, 0);
    assert.deepEqual(prompts(), []);
  } finally { m.close(); }
});

test('bad mcp-config fails before request', async () => {
  const m = await mockManager();
  try {
    e.write('broken.json', '{nope');
    for (const bad of [join(e.home, 'missing.json'), join(e.home, 'broken.json')]) {
      const r = await runAsync(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--url', m.url, '--mcp-config', bad], e.env);
      assert.equal(r.code, 1, r.stdout);
      assert.match(r.json.error, /mcp-config/);
    }
    assert.equal(m.bodies.length, 0);
    assert.deepEqual(prompts(), []);
  } finally { m.close(); }
});

test('side files removed on refusal', async () => {
  const m = await mockManager(403);
  try {
    const r = await runAsync(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--url', m.url, '--session-id', SID,
      '--mcp-config', mcpFile(), '--dev-channels', 'server:telegram-delegate'], e.env);
    assert.equal(r.code, 1, r.stdout);
    assert.equal(m.bodies.length, 1);
    assert.deepEqual(prompts(), []);
  } finally { m.close(); }
});

test('side files removed when the manager is unreachable', async () => {
  const m = await mockManager();
  m.close();
  await new Promise((r) => setTimeout(r, 50));
  const r = await runAsync(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--url', m.url, '--session-id', SID,
    '--mcp-config', mcpFile(), '--dev-channels', 'server:telegram-delegate'], e.env);
  assert.equal(r.code, 1, r.stdout);
  assert.deepEqual(prompts(), []);
});

test('no new flags: no side files, body unchanged', async () => {
  const m = await mockManager();
  try {
    const r = await runAsync(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--url', m.url], e.env);
    assert.equal(r.code, 0, r.stdout);
    const sid = m.bodies[0].sessionId;
    assert.deepEqual(prompts(), [`${sid}.md`, `${sid}.task.md`]);
    assert.deepEqual(Object.keys(m.bodies[0]).sort(),
      ['cwd', 'head', 'headCwd', 'headId', 'name', 'permissionMode', 'promptFile', 'sessionId']);
  } finally { m.close(); }
});

// --- --fork: the child starts as a copy of the head's conversation (Stas 2026-11-21) ---

// A claude-wt-new in the fake PATH ahead of the real one: with or without fork support.
const wtNew = (fork = true) => {
  e.write('bin/claude-wt-new', `#!/bin/sh\n${fork ? 'f=$side_dir/$sid.fork\n' : ''}exit 0\n`);
  chmodSync(join(e.home, 'bin/claude-wt-new'), 0o755);
};

test('fork: same body, fork file with the head id, own intro', async () => {
  wtNew();
  const m = await mockManager();
  try {
    const plain = await runAsync(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--url', m.url, '--session-id', SID], e.env);
    assert.equal(plain.code, 0, plain.stdout);
    rmSync(join(e.home, '.ccfzf/prompts'), { recursive: true, force: true });
    const r = await runAsync(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--url', m.url, '--session-id', SID, '--fork'], e.env);
    assert.equal(r.code, 0, r.stdout);
    assert.deepEqual(m.bodies[1], m.bodies[0], 'тело session-new от --fork не меняется');
    assert.deepEqual(prompts(), [`${SID}.fork`, `${SID}.md`, `${SID}.task.md`]);
    assert.equal(mode(`.ccfzf/prompts/${SID}.fork`), 0o600);
    assert.equal(readFileSync(join(e.home, `.ccfzf/prompts/${SID}.fork`), 'utf8'), `${e.me.sessionId}\n`);
    assert.equal(r.json.fork, true);
    assert.equal(r.json.forkFile, join(e.home, `.ccfzf/prompts/${SID}.fork`));
    const intro = readFileSync(join(e.home, `.ccfzf/prompts/${SID}.md`), 'utf8');
    assert.match(intro.split('\n')[0], /^Ты НЕ head/, 'роль - первой строкой');
    assert.match(intro, /не вызывай head-mark, session-spawn/);
    assert.match(intro, /SendMessage на "boss" с одной строкой "готов, cwd/);
  } finally { m.close(); }
});

test('fork: dry-run shows it and writes nothing', () => {
  wtNew();
  const r = dry('--session-id', SID, '--fork');
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.fork, true);
  assert.match(r.json.intro, /^Ты НЕ head/);
  assert.deepEqual(prompts(), [], 'dry-run ничего не пишет');
  const plain = dry('--session-id', SID);
  assert.deepEqual(plain.json.body, r.json.body);
  assert.ok(!('fork' in plain.json) && !('forkFile' in plain.json));
  assert.match(plain.json.intro, /^Ты дочерняя сессия head-сессии/);
});

test('fork takes no value', () => {
  const r = dry('--fork', 'yes');
  assert.equal(r.code, 1, r.stdout);
  assert.match(r.json.error, /--fork takes no value/);
});

test('fork file removed on refusal', async () => {
  wtNew();
  const m = await mockManager(403);
  try {
    const r = await runAsync(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--url', m.url, '--session-id', SID, '--fork'], e.env);
    assert.equal(r.code, 1, r.stdout);
    assert.deepEqual(prompts(), []);
  } finally { m.close(); }
});

test('fork: an older claude-wt-new is refused before any write or request', async () => {
  wtNew(false);
  const m = await mockManager();
  try {
    const r = await runAsync(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--url', m.url, '--session-id', SID, '--fork'], e.env);
    assert.equal(r.code, 1, r.stdout);
    assert.match(r.json.error, /не умеет форк/);
    assert.equal(m.bodies.length, 0);
    assert.deepEqual(prompts(), []);
    const d = dry('--fork');
    assert.equal(d.code, 1, 'dry-run тоже отказывает');
    wtNew();
    const plainOld = dry();
    assert.equal(plainOld.code, 0, 'без --fork проверки нет');
  } finally { m.close(); }
});

test('fork: no claude-wt-new in PATH is refused', () => {
  const r = run(SPAWN, ['--task', 't', '--prompt-file', promptFile, '--dry-run', '--fork'], { ...e.env, PATH: join(e.home, 'bin') + ':/usr/bin:/bin' });
  assert.equal(r.code, 1, r.stdout);
  assert.match(r.json.error, /не найден в PATH/);
});
