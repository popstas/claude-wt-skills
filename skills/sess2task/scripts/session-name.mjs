#!/usr/bin/env node
// Печатает имя текущей сессии Claude Code для подпункта задачи.
// Имя: последний custom-title (/rename) -> иначе id + ai-title в скобках -> иначе id.
// Использование: node session-name.mjs [session-id]
import { readdirSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';

const id = process.argv[2] || process.env.CLAUDE_CODE_SESSION_ID;
if (!id) {
  console.error('нет CLAUDE_CODE_SESSION_ID — запусти из сессии Claude Code или передай id аргументом');
  process.exit(2);
}

const root = join(homedir(), '.claude', 'projects');
const file = readdirSync(root)
  .map((d) => join(root, d, `${id}.jsonl`))
  .find((f) => existsSync(f));

let custom = '', ai = '';
if (file) {
  for (const line of readFileSync(file, 'utf8').split('\n')) {
    if (!line.includes('-title"')) continue;
    try {
      const e = JSON.parse(line);
      if (e.type === 'custom-title' && e.customTitle) custom = e.customTitle;
      if (e.type === 'ai-title' && e.aiTitle) ai = e.aiTitle;
    } catch {}
  }
}

console.log(custom || (ai ? `${id} (${ai})` : id));
