import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOOKS = fileURLToPath(new URL('../hooks', import.meta.url));

test('pre-commit: SKILL.md больше лимита не растёт, но уменьшать его можно', () => {
  const dir = mkdtempSync(join(tmpdir(), 'skill-size-'));
  // GIT_* от внешнего хука увели бы git в чужой репозиторий
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
  const git = (...a) => execFileSync('git', a, { cwd: dir, env, stdio: 'pipe' });
  const commit = (file, n, ...extra) => {
    writeFileSync(join(dir, file), 'я'.repeat(n));
    git('add', '-A');
    return spawnSync('git', ['commit', '-qm', 'x', ...extra], { cwd: dir, env, encoding: 'utf8' });
  };
  try {
    git('init', '-q');
    git('config', 'user.name', 't');
    git('config', 'user.email', 't@example.com');
    git('config', 'core.hooksPath', HOOKS);
    mkdirSync(join(dir, 'скилл'));
    assert.equal(commit('скилл/SKILL.md', 22000).status, 0, 'ровно лимит, считаются символы, не байты');
    const over = commit('скилл/SKILL.md', 22001);
    assert.equal(over.status, 1);
    assert.match(over.stderr, /скилл\/SKILL\.md: 22001 символов/);
    assert.equal(commit('скилл/SKILL.md', 30000, '--no-verify').status, 0);
    assert.equal(commit('скилл/SKILL.md', 29000).status, 0, 'большой файл уменьшился');
    assert.equal(commit('скилл/другое.md', 40000).status, 0, 'файлы рядом без лимита');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
