---
name: session-find
description: Use when a head session needs a child's current name before SendMessage, waits for a just-spawned session, or gets "No agent named ... is reachable" — sessions get renamed while the ListAgents ref and sessionId stay.
---

# Найти сессию по sessionId

## Из Antigravity (`agy`)

В `agy` используй только этот раздел. Вызови `claude-wt session find --name <имя>`, `--session-id <ID> --timeout 0` или `--list [--cwd <путь>]`. По ID можно ждать вступления, по умолчанию 45 секунд. Код 2 означает, что живой участник не найден.

Поиск принимает и `sessionId` запуска (`children/<id>.json`), и `agentId` разговора (`ANTIGRAVITY_CONVERSATION_ID`). Для кросс-вендорного `--agent claude` ребёнка ищи по его `sessionId` (для писем `claude-wt msg send --to` тоже используется этот ID). Для писем `agy`-ребёнку `claude-wt msg send --to` используй `agentId`, для закрытия ребёнка — `sessionId` запуска. У самостоятельного окна оба поля совпадают. Поля `windowHost`, `monitor`, `zone`, `slot` показывают регистрацию окна в менеджере. Статус `alive` подтверждает жизнь процесса.

## Из Codex

В Codex используй только этот раздел. Вызови `claude-wt session find --name <имя>`, `--session-id <ID> --timeout 0` или `--list [--cwd <путь>]`. По ID можно ждать вступления, по умолчанию 45 секунд. Код 2 означает, что живой участник не найден. При ошибке чтения покажи причину.

Поиск принимает ID запуска и треда (а также `sessionId` кросс-вендорного `--agent claude` ребёнка). Для писем используй `agentId` треда (у Claude-ребёнка — его `sessionId`), для закрытия ребёнка — `sessionId` запуска. У самостоятельного треда оба поля совпадают. При нескольких совпадениях уточни ID. Статус `alive` подтверждает жизнь процесса. Занятость уточняй письмом.

## Из Claude Code

Имя сессии меняется (`/rename`, хук по ветке `feat/...`, session-rename), sessionId - никогда. Head хранит sessionId ребёнка и перед каждой отправкой берёт текущее имя отсюда.

```bash
claude-wt session find --session-id <uuid> --timeout 45   # ждать появления (после session-spawn)
claude-wt session find --session-id <uuid> --timeout 0    # текущее имя прямо сейчас
claude-wt session find --name <имя>                       # кто носит имя сейчас
claude-wt session find --list [--cwd <репо>]              # все живые: name, sessionId, status
```

Команда - часть CLI `claude-wt` (ccfzf, `docs/claude-wt.md`): те же аргументы, JSON и коды, что у прежнего скрипта, JSON одной строкой. Скрипт `session-find/find.mjs` остался обёрткой над ней для старых вызовов.

Источник - `claude agents --json`, плюс `nameSource`/`formerNames` из `~/.claude/sessions/<pid>.json`. Exit 0 - найдено, 2 - нет.

## Как читать ответ

| Поле | Значение |
|---|---|
| `name` | адрес для SendMessage `to` |
| `duplicateName: true` | имя носят две сессии: голое имя не доставится, нужен `[ref]` из ListAgents, у строки с этим `cwd`/`status` |
| `status` | `busy` / `idle` |
| `nameSource` | `user` (`-n`, `/rename`), `hook` (хук), `collision` (суффикс от Claude Code) |
| `windowHost`, `monitor`, `zone`, `slot` | где стоит окно, из `~/.ccfzf/windows/<host>.json`: машина, монитор и зона FancyZones, место в стопке 1-3. `null` - окна нет в трекере, оно свёрнуто или не в основной зоне, либо трекер старый, без этих полей. Файл отстаёт до 30 с |
| `found:false` + `childRecord` | claude-wt-new записал запуск, но сессии нет: окно закрыто, claude упал или ещё стартует |
| `found:false`, `childRecord: null` | запрос до pc-virt не дошёл |

## Правила

- После session-spawn: `--timeout 45`. Не нашлось - не перезапускать вслепую, сначала разобрать `hint`.
- SendMessage вернул "No agent named ... is reachable" - `--session-id`, отправить на новое имя. Это не повод сдаваться.
- Запись в `~/.ccfzf/children/<id>.json` появляется до старта claude и готовность не означает.
