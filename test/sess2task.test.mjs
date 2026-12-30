import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), '..', 'skills', 'sess2task', 'scripts', 'session-name.mjs');

let home;
beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'sess2task-test-'));
});
afterEach(() => {
  rmSync(home, { recursive: true, force: true });
});

function write(rel, content) {
  const full = join(home, rel);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content);
  return full;
}

function makeFakeClaudeWt(responseJson, exitCode = 0) {
  const bin = write(
    'bin/claude-wt',
    `#!/usr/bin/env node
const args = process.argv.slice(2);
if (args[0] === 'session' && args[1] === 'find') {
  process.stdout.write(${JSON.stringify(JSON.stringify(responseJson))} + '\\n');
  process.exit(${exitCode});
}
process.exit(1);
`,
  );
  chmodSync(bin, 0o755);
  return bin;
}

function runScript(args = [], extraEnv = {}) {
  const env = {
    PATH: process.env.PATH,
    HOME: home,
    CLAUDE_WT_BIN: extraEnv.CLAUDE_WT_BIN ?? makeFakeClaudeWt({ found: false }),
    ...extraEnv,
  };
  return spawnSync(process.execPath, [SCRIPT, ...args], { env, encoding: 'utf8' });
}

test('без аргумента и env id — exit 2', () => {
  const r = runScript();
  assert.equal(r.status, 2);
  assert.match(r.stderr, /CLAUDE_CODE_SESSION_ID|ANTIGRAVITY_CONVERSATION_ID|CODEX_THREAD_ID/);
});

test('claude: custom-title приоритетнее ai-title', () => {
  const id = '11111111-1111-1111-1111-111111111111';
  write(
    `.claude/projects/demo/${id}.jsonl`,
    [
      JSON.stringify({ type: 'ai-title', aiTitle: 'Auto Title' }),
      JSON.stringify({ type: 'custom-title', customTitle: 'demo-task' }),
    ].join('\n'),
  );
  const r = runScript([], { CLAUDE_CODE_SESSION_ID: id });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), 'demo-task');
});

test('claude: без custom-title печатает id (ai-title)', () => {
  const id = '22222222-2222-2222-2222-222222222222';
  write(
    `.claude/projects/demo/${id}.jsonl`,
    JSON.stringify({ type: 'ai-title', aiTitle: 'Auto Title' }) + '\n',
  );
  const r = runScript([], { CLAUDE_CODE_SESSION_ID: id });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), `${id} (Auto Title)`);
});

test('agy: получает имя через claude-wt session find даже с утёкшим CLAUDE_CODE_SESSION_ID', () => {
  const agyId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  const claudeId = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
  write(`.claude/projects/demo/${claudeId}.jsonl`, JSON.stringify({ type: 'custom-title', customTitle: 'wrong-claude' }));
  const bin = makeFakeClaudeWt({ found: true, sessionId: 'spawn-1', agentId: agyId, name: 'agy-task-name', kind: 'agy' });
  const r = runScript([], {
    ANTIGRAVITY_CONVERSATION_ID: agyId.toUpperCase(),
    CLAUDE_CODE_SESSION_ID: claudeId,
    CLAUDE_WT_BIN: bin,
  });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), 'agy-task-name');
});

test('agy: fallback на annotations/<id>.pbtxt при found:false', () => {
  const agyId = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  write(`.gemini/antigravity-cli/annotations/${agyId}.pbtxt`, 'title:"agy-pbtxt-name"  marked_as_unread:false\n');
  const r = runScript([], {
    ANTIGRAVITY_CONVERSATION_ID: agyId,
    CLAUDE_CODE_SESSION_ID: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
  });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), 'agy-pbtxt-name');
});

test('agy: fallback на id при отсутствии имени везде', () => {
  const agyId = 'dddddddd-dddd-dddd-dddd-dddddddddddd';
  const r = runScript([], { ANTIGRAVITY_CONVERSATION_ID: agyId });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), agyId);
});

test('codex: получает имя через claude-wt session find даже с утёкшим CLAUDE_CODE_SESSION_ID', () => {
  const codexId = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee';
  const claudeId = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
  write(`.claude/projects/demo/${claudeId}.jsonl`, JSON.stringify({ type: 'custom-title', customTitle: 'wrong-claude' }));
  const bin = makeFakeClaudeWt({ found: true, sessionId: 'spawn-2', agentId: codexId, name: 'codex-task-name', kind: 'codex' });
  const r = runScript([], {
    CODEX_THREAD_ID: codexId,
    CLAUDE_CODE_SESSION_ID: claudeId,
    CLAUDE_WT_BIN: bin,
  });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), 'codex-task-name');
});

test('codex: fallback на последнюю запись в ~/.ccfzf/codex-sessions.jsonl', () => {
  const codexId = 'ffffffff-ffff-ffff-ffff-ffffffffffff';
  write(
    '.ccfzf/codex-sessions.jsonl',
    [
      JSON.stringify({ id: codexId, name: 'old-name', spawnId: 's1', at: 1 }),
      JSON.stringify({ id: codexId, name: 'latest-codex-name', spawnId: 's1', at: 2 }),
    ].join('\n') + '\n',
  );
  const r = runScript([], { CODEX_THREAD_ID: codexId });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), 'latest-codex-name');
});

test('CLAUDE_WT_AGENT имеет приоритет над порядком env', () => {
  const agyId = '12121212-1212-1212-1212-121212121212';
  const claudeId = '34343434-3434-3434-3434-343434343434';
  write(`.claude/projects/demo/${claudeId}.jsonl`, JSON.stringify({ type: 'custom-title', customTitle: 'claude-chosen' }));
  const r = runScript([], {
    CLAUDE_WT_AGENT: 'claude',
    ANTIGRAVITY_CONVERSATION_ID: agyId,
    CLAUDE_CODE_SESSION_ID: claudeId,
  });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), 'claude-chosen');
});

test('явный argv[2] ищет и в claude-wt session find, когда нет в ~/.claude/projects', () => {
  const id = '56565656-5656-5656-5656-565656565656';
  const bin = makeFakeClaudeWt({ found: true, sessionId: id, name: 'explicit-arg-name', kind: 'agy' });
  const r = runScript([id], { CLAUDE_WT_BIN: bin });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), 'explicit-arg-name');
});
