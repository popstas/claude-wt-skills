---
name: session-rename
description: Use when a Codex/Antigravity (agy) bus member or running Claude Code session must get a new name from another session - "переименуй сессию", "смени имя исполнителю", "rename a child session" - where /rename is not available because it only works when typed inside that session.
---

# Переименовать живую сессию снаружи

## Из Antigravity (`agy`)

В `agy` используй только этот раздел. Для своей сессии или своего прямого живого `agy`-ребёнка вызови `claude-wt session rename --session-id <ID запуска или agentId> --to <имя>`. Проверь имя через `claude-wt session find --session-id <ID> --timeout 0`. Команда немедленно меняет имя на шине, сохраняет его через `UpdateConversation` / `annotations/<id>.pbtxt` (`persisted=true`) и отправляет OSC 0 в терминал (`titleUpdated=true`; при `false` имя сохранено, но заголовок окна обновить не удалось). Для кросс-вендорного `--agent claude` ребёнка имя ставится в очередь `pending-title-hook` (доступно `--cancel`): разбуди его коротким письмом `claude-wt msg send --to <sessionId>`. Для отката `agy`-имени повтори команду со старым именем.

## Из Codex

В Codex используй только этот раздел. Для своего треда или своего прямого ребёнка вызови `claude-wt session rename --session-id <ID запуска или треда> --to <имя>`. Проверь имя через `claude-wt session find --session-id <ID> --timeout 0`. Команда меняет имя на шине и сохраняет его в журнале ccfzf для пикера и возобновления сессии. При успехе ответ содержит persisted=true. При titleUpdated=true команда отправила заголовок в терминал. При false сообщи, что имя сохранено, но заголовок окна обновить не удалось. Для кросс-вендорного `--agent claude` ребёнка имя ставится в очередь `pending-title-hook` (доступно `--cancel`): разбуди его коротким письмом `claude-wt msg send --to <sessionId>`. Для отката Codex-имени повтори команду со старым именем.

## Из Claude Code

Команды CLI для этого нет. Работает хук: UserPromptSubmit отдаёт `hookSpecificOutput.sessionTitle`, и это то же, что `/rename`. Peer-сообщение тоже считается промптом и будит хук. Проверено вживую на 2.1.322: имя из `-n` перебивается, nameSource становится `hook`, ListAgents показывает новое имя через секунды.

**Нужен зарегистрированный хук** `pending-title-hook.sh` в `hooks.UserPromptSubmit` настроек. Регистрировать только с ока Стаса (через head проекта). Если хука нет, `claude-wt session rename` ничего не ставит в очередь и возвращает `ok:false, hookRegistered:false`: забытое имя иначе сработало бы позже, после регистрации хука.

## Шаги

```bash
claude-wt session rename --session-id <uuid> --to <новое имя>
```

1. Скрипт проверяет, что сессия жива и имя свободно, и кладёт имя в `~/.claude/hooks/state/session-rename/<sessionId>`.
2. SendMessage цели на её **текущее** имя (`from` в ответе скрипта): короткое служебное "смена имени, ничего не делай". Сообщение и есть триггер.
3. session-find `--session-id <uuid> --timeout 0`: `name` = новое, `nameSource: hook`.

Передумал до отправки - `claude-wt session rename --session-id <uuid> --cancel`.

Команда - часть CLI `claude-wt` (ccfzf, `docs/claude-wt.md`): те же аргументы, JSON и коды, что у прежнего скрипта, JSON одной строкой. Скрипт `session-rename/rename.mjs` остался обёрткой над ней для старых вызовов.

## Своя сессия

Без аргументов или по "переименуй эту сессию" цель - текущая сессия, id в `$CLAUDE_CODE_SESSION_ID`. SendMessage самой себе не доходит ("no one to send to"), поэтому шаг 2 пропусти: триггером станет следующий промпт пользователя. Скажи ему одной строкой, что имя сменится на следующем сообщении.

Если следующим промптом пришла просто точка (`.`), пользователь лишь будит хук. Ответ - ровно `ok`, без проверок и пояснений.

## Частые ошибки

| Ошибка | Как надо |
|---|---|
| Ждать, что имя сменится само | без промпта хук не сработает: шаг 2 обязателен |
| SessionStart со `sessionTitle` вместо UserPromptSubmit | имя из `-n` он не перебил (тест 11.11) |
| Ветка `feat/...` в репо ребёнка | глобальный `session-name-from-branch.sh` тоже пишет sessionTitle и перебьёт имя: перечитывать имя через session-find |
| Писать в транскрипт `custom-title` руками | формат внутренний, живая сессия подхватывает его лениво (после ~32 КБ записей или compact) |
