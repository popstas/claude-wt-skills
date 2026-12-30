#!/usr/bin/env node
// Печатает имя текущей сессии (Claude Code, agy или codex) для подпункта задачи.
// Приоритет выбора id: argv[2] > CLAUDE_WT_AGENT > ANTIGRAVITY_CONVERSATION_ID > CODEX_THREAD_ID > CLAUDE_CODE_SESSION_ID.
// Claude: последний custom-title (/rename) -> id (ai-title) -> id.
// agy/codex: claude-wt session find -> annotations/<id>.pbtxt (agy) / codex-sessions.jsonl (codex) -> id.
// Использование: node session-name.mjs [session-id]
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { homedir } from 'node:os';

const home = process.env.HOME || homedir();
const env = process.env;

function resolveTarget() {
  if (process.argv[2]) return { agent: null, id: process.argv[2] };

  const byAgent = {
    agy: () => env.ANTIGRAVITY_CONVERSATION_ID && { agent: 'agy', id: env.ANTIGRAVITY_CONVERSATION_ID.toLowerCase() },
    codex: () => env.CODEX_THREAD_ID && { agent: 'codex', id: env.CODEX_THREAD_ID },
    claude: () => env.CLAUDE_CODE_SESSION_ID && { agent: 'claude', id: env.CLAUDE_CODE_SESSION_ID },
  };

  const explicit = env.CLAUDE_WT_AGENT && byAgent[env.CLAUDE_WT_AGENT]?.();
  if (explicit) return explicit;

  return byAgent.agy() || byAgent.codex() || byAgent.claude() || null;
}

function claudeName(id) {
  const root = join(home, '.claude', 'projects');
  if (!existsSync(root)) return '';
  let file;
  try {
    file = readdirSync(root)
      .map((d) => join(root, d, `${id}.jsonl`))
      .find((f) => existsSync(f));
  } catch {
    return '';
  }
  if (!file) return '';

  let custom = '', ai = '';
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.includes('-title"')) continue;
    try {
      const e = JSON.parse(line);
      if (e.type === 'custom-title' && e.customTitle) custom = e.customTitle;
      if (e.type === 'ai-title' && e.aiTitle) ai = e.aiTitle;
    } catch {}
  }
  return custom || (ai ? `${id} (${ai})` : '');
}

function findViaCli(id) {
  const bin = env.CLAUDE_WT_BIN || 'claude-wt';
  const r = spawnSync(bin, ['session', 'find', '--session-id', id, '--timeout', '0'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  if (r.status !== 0 || !r.stdout) return '';
  try {
    const j = JSON.parse(r.stdout.trim());
    return j?.found && j?.name ? String(j.name) : '';
  } catch {
    return '';
  }
}

function agyPbtxtName(id) {
  const candidates = [id, id.toLowerCase()];
  for (const cand of candidates) {
    const p = join(home, '.gemini', 'antigravity-cli', 'annotations', `${cand}.pbtxt`);
    if (!existsSync(p)) continue;
    try {
      const text = readFileSync(p, 'utf8');
      const m = text.match(/\btitle\s*:\s*"((?:\\.|[^"\\])*)"/);
      if (!m) continue;
      try {
        return JSON.parse(`"${m[1]}"`);
      } catch {
        return m[1];
      }
    } catch {}
  }
  return '';
}

function codexRegistryName(id) {
  const p = join(home, '.ccfzf', 'codex-sessions.jsonl');
  if (!existsSync(p)) return '';
  const needle = id.toLowerCase();
  let name = '';
  try {
    for (const line of readFileSync(p, 'utf8').split('\n')) {
      if (!line.trim()) continue;
      try {
        const e = JSON.parse(line);
        const matchId = String(e.id || '').toLowerCase() === needle;
        const matchSpawn = String(e.spawnId || '').toLowerCase() === needle;
        if ((matchId || matchSpawn) && e.name) name = String(e.name);
      } catch {}
    }
  } catch {
    return '';
  }
  return name;
}

const target = resolveTarget();
if (!target) {
  console.error('нет CLAUDE_CODE_SESSION_ID / ANTIGRAVITY_CONVERSATION_ID / CODEX_THREAD_ID — запусти из сессии агента или передай id аргументом');
  process.exit(2);
}

const { agent, id } = target;
let out = '';

if (agent === 'claude') {
  out = claudeName(id);
} else if (agent === 'agy') {
  out = findViaCli(id) || agyPbtxtName(id);
} else if (agent === 'codex') {
  out = findViaCli(id) || codexRegistryName(id);
} else {
  out = claudeName(id) || findViaCli(id) || agyPbtxtName(id) || codexRegistryName(id);
}

console.log(out || id);
