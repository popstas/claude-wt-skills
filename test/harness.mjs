// Test stand for the head-session / session-* scripts.
// Every run gets a temporary HOME with fake ~/.claude and ~/.ccfzf and a fake `claude` in PATH,
// so tests never touch the real records or the manager on :9722.
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SKILLS = join(dirname(dirname(fileURLToPath(import.meta.url))), 'skills');
export const script = (rel) => join(SKILLS, rel);

let nextPid = 900001;

// The scripts are wrappers over the claude-wt CLI (ccfzf). Its absolute path is fixed here, from the real
// PATH, so a test that narrows PATH (no claude-wt-new) still reaches the CLI. WT_CLI_BIN wins if set.
const CLI_BIN = process.env.WT_CLI_BIN
  || spawnSync('sh', ['-c', 'command -v claude-wt'], { encoding: 'utf8' }).stdout.trim()
  || 'claude-wt';

export function makeEnv({ name = 'boss', cwd = '/p/work' } = {}) {
  const home = mkdtempSync(join(tmpdir(), 'skills-test-'));
  for (const d of ['.claude/sessions', '.claude/projects', '.ccfzf/heads', '.ccfzf/children', '.ccfzf/windows', '.ccfzf/prompts', 'bin']) {
    mkdirSync(join(home, d), { recursive: true });
  }
  const me = { sessionId: randomUUID(), pid: nextPid++, name, cwd };
  const agentsFile = join(home, 'agents.json');
  writeFileSync(join(home, 'bin', 'claude'), '#!/bin/sh\ncat "$FAKE_AGENTS_FILE"\n');
  chmodSync(join(home, 'bin', 'claude'), 0o755);

  const write = (rel, obj) => {
    const p = join(home, rel);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, typeof obj === 'string' ? obj : JSON.stringify(obj));
  };
  const read = (rel) => JSON.parse(readFileSync(join(home, rel), 'utf8'));
  const exists = (rel) => existsSync(join(home, rel));
  const agents = (list) => writeFileSync(agentsFile, JSON.stringify(list));
  const meAgent = { pid: me.pid, cwd, kind: 'interactive', sessionId: me.sessionId, name, status: 'busy' };

  write(`.claude/sessions/${me.pid}.json`, { pid: me.pid, sessionId: me.sessionId, name, cwd, procStart: '1' });
  agents([meAgent]);

  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(CLAUDE_|CCFZF_|SPAWN_TEST_|TD_|XDG_|FAKE_SPAWN_)/.test(k)));
  Object.assign(env, {
    HOME: home,
    PATH: `${join(home, 'bin')}:${process.env.PATH}`,
    CLAUDE_CODE_SESSION_ID: me.sessionId,
    CLAUDE_PID: String(me.pid),
    FAKE_AGENTS_FILE: agentsFile,
    SPAWN_TEST_HEAD_MODE: 'auto',
    WT_CLI_BIN: CLI_BIN,
  });

  return {
    home, env, me, meAgent, write, read, exists, agents,
    mark: () => write(`.ccfzf/heads/${me.sessionId}.json`, { sessionId: me.sessionId, name, cwd, createdAt: 1 }),
    // A tracker file of the window machine, fresh, with an http port.
    tracker: (host, { projects = [], httpHost } = {}) => write(`.ccfzf/windows/${host}.json`, {
      host, generated: Math.floor(Date.now() / 1000), windows: {},
      http: { port: 9722, ...(httpHost && { host: httpHost }) },
      projects: projects.map((p) => ({ cwd: p, name: p.split('/').pop() })),
    }),
    cleanup: () => rmSync(home, { recursive: true, force: true }),
  };
}

export function run(rel, args, env, { timeout = 10000 } = {}) {
  const r = spawnSync('node', [script(rel), ...args], { env, encoding: 'utf8', timeout });
  let json = null;
  try { json = JSON.parse(r.stdout); } catch {}
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, json, timedOut: r.error?.code === 'ETIMEDOUT' };
}

// Async variant for tests that run a mock server in this process: spawnSync would block its event loop.
export function runAsync(rel, args, env, { timeout = 10000 } = {}) {
  return new Promise((resolve) => {
    const c = spawn('node', [script(rel), ...args], { env });
    let stdout = '';
    c.stdout.on('data', (d) => (stdout += d));
    const t = setTimeout(() => c.kill('SIGKILL'), timeout);
    c.on('close', (code) => {
      clearTimeout(t);
      let json = null;
      try { json = JSON.parse(stdout); } catch {}
      resolve({ code, stdout, json });
    });
  });
}

// A real process the close tests may signal: `sleep 60`, with its procStart from /proc.
export function liveProcess() {
  const c = spawn('sleep', ['60'], { stdio: 'ignore' });
  const stat = readFileSync(`/proc/${c.pid}/stat`, 'utf8');
  const procStart = stat.split(') ')[1].split(' ')[19];
  const exited = new Promise((r) => c.on('exit', (code, signal) => r({ code, signal })));
  return { pid: c.pid, procStart, exited, kill: () => { try { c.kill('SIGKILL'); } catch {} } };
}
