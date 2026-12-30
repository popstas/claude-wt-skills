---
name: sess2task
description: Записать имя текущей сессии (Claude Code, agy или codex) подпунктом в задачу tasks.md, чтобы потом вернуться в неё. Запускается вручную - /sess2task [задача]; prepare-task вызывает его сам по правилу из CLAUDE.md вольта.
---

# sess2task

Подпункт `Сессия <имя>` в задаче говорит, в какой сессии по ней работали (в Claude Code `claude --resume <имя>` возвращает весь контекст).

1. **Задача** - из аргумента. Без аргумента - та, над которой работала эта сессия; непонятно, какая, - спроси. Лежит в `tasks.md` текущего вольта; путь к другому вольту - в `~/.claude/vaults-config.md` (поле `vault`).

2. **Имя сессии** - только скриптом (работает в Claude Code, Antigravity `agy` и Codex):

   ```bash
   node ~/.claude/skills/sess2task/scripts/session-name.mjs
   ```

   Приоритет id: аргумент > `CLAUDE_WT_AGENT` > `ANTIGRAVITY_CONVERSATION_ID` > `CODEX_THREAD_ID` > `CLAUDE_CODE_SESSION_ID`.
   - Claude Code: имя из `/rename`, без него - `id (автозаголовок)`, иначе `id`.
   - `agy`: `claude-wt session find --session-id <id> --timeout 0`, fallback - `~/.gemini/antigravity-cli/annotations/<id>.pbtxt`, иначе `id`.
   - `codex`: `claude-wt session find --session-id <id> --timeout 0`, fallback - `~/.ccfzf/codex-sessions.jsonl`, иначе `id`.
   - Exit 2 - не в сессии агента (нет id ни в аргументе, ни в env): скажи об этом и остановись.

3. **Имя должно подходить под `^[a-z0-9]+(-[a-z0-9]+)*$`**: английское, 2-4 слова по сути задачи (`ssh-ed25519-migration`, `backup-retention`). Не подходит - придумай такое и переименуй свою сессию:

   ```bash
   claude-wt session rename --session-id <свой sessionId> --to <имя>
   ```

   - `ok:false`, имя занято - возьми другое.
   - `hookRegistered:false` - всё равно запиши придуманное имя и скажи пользователю: в Claude Code он переименует сам через `/rename`.
   - В Claude Code имя сменится на следующем промпте пользователя, это нормально.

4. **Подпункт** - командой, `<вольт>` - корень вольта с задачей:

   ```bash
   bash <вольт>/skills/tasks-list/scripts/tasks.sh sub '<часть текста задачи>' 'Сессия <имя>'
   ```

   Она ставит строку первой в задаче, после других `Сессия`, повтор не добавляет. Скилла `tasks-list` в вольте нет - вставь `\t- Сессия <имя>` сразу под строкой задачи сам, саму строку не меняй.

5. **Ответ** - одной строкой: файл, задача, записанное имя, переименована ли сессия. Ничего не коммить.
