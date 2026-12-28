import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOOKS = fileURLToPath(new URL('../hooks', import.meta.url));

function repo(words) {
  const dir = mkdtempSync(join(tmpdir(), 'private-words-'));
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
  env.SKILLS_PRIVATE_WORDS = join(dir, '.git', 'words.txt');
  const git = (...a) => execFileSync('git', a, { cwd: dir, env, stdio: 'pipe' });
  git('init', '-q');
  git('config', 'user.name', 't');
  git('config', 'user.email', 't@example.com');
  git('config', 'core.hooksPath', HOOKS);
  if (words !== undefined) writeFileSync(env.SKILLS_PRIVATE_WORDS, words);
  const commit = (file, text) => {
    writeFileSync(join(dir, file), text);
    git('add', '-A');
    return spawnSync('git', ['commit', '-qm', 'x'], { cwd: dir, env, encoding: 'utf8' });
  };
  return { commit, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

test('личное слово: отказ без учёта регистра, само слово не печатается', () => {
  const r = repo('# список\n\nТайнаяФирма\n');
  try {
    assert.equal(r.commit('a.md', 'обычный текст\n').status, 0, 'комментарий и пустая строка списка не мешают');
    const c = r.commit('b.md', 'пример из тайнаяфирма\n');
    assert.equal(c.status, 1);
    assert.match(c.stderr, /личные слова в добавленных строках: 1/);
    assert.doesNotMatch(c.stderr, /тайнаяфирма/i);
  } finally { r.cleanup(); }
});

test('личное слово в имени файла: отказ', () => {
  const r = repo('secretcorp\n');
  try { assert.equal(r.commit('secretcorp.md', 'текст\n').status, 1); } finally { r.cleanup(); }
});

test('секрет: отказ и без списка слов', () => {
  const r = repo();
  try {
    assert.equal(r.commit('a.md', 'текст\n').status, 0);
    const c = r.commit('b.md', `token ghp_${'a1'.repeat(18)}\n`);
    assert.equal(c.status, 1);
    assert.doesNotMatch(c.stderr, /ghp_/);
  } finally { r.cleanup(); }
});
