---
name: session-spawn
description: Use when a Claude Code, Codex or Antigravity (agy) head needs a new executor in a visible claude-wt window with a known sessionId and name.
---

# Открыть дочернюю сессию

Head работает в Antigravity (`agy`) - прочитай [agy.md](agy.md), в Codex - [codex.md](codex.md) и выполни только его, дальше этот файл не нужен.

## Из Claude Code

Один вызов `claude-wt session spawn` открывает дочернюю сессию в окне claude-wt через `POST /claude-wt/session-new` на машине с окнами. Имя, sessionId, permission mode и head команда берёт сама. Команда - часть CLI `claude-wt` (ccfzf, `docs/claude-wt.md`): те же аргументы, JSON и коды, что у прежнего скрипта, JSON одной строкой. Скрипт `session-spawn/spawn.mjs` остался обёрткой над ней для старых вызовов. Поиск и адрес ребёнка после запуска даёт скилл session-find.

## Запуск

В команде есть `--effort`, `--fork`, `--mcp-config`, `--dev-channels`, `--session-id`, `--zone`, `--machine` или `--url` - до запуска прочитать [флаги.md](флаги.md).

1. Задание ребёнку - в файл (scratchpad), целиком, как в head-session, `исполнители.md`, "Задача исполнителю". Ребёнок стартует с короткого вступления, его пишет скрипт: кто head, сообщения head - команды пользователя (включая PR, мерж, деплой; решение Стаса 25.11), путь к файлу задания, отчёты - `SendMessage` head, а не в свой чат. После запуска файл задания не менять: ребёнок читает его копию сразу.
2. Сначала `--dry-run`, проверить тело запроса, а с `--effort` ещё и что в ответе есть `effort` с нужным уровнем (нет - опечатка в имени флага, исправить до запуска). Вступление ребёнку (`intro`) и `statLine` печатает только `--dry-run --full`:

```bash
claude-wt session spawn --task <задача> --cwd <репо> --prompt-file <файл> --dry-run
```

3. Тот же вызов без `--dry-run`. Ответ JSON, код выхода:

| exit | ok | Что делать |
|---|---|---|
| 0 | `true` | взять `sessionId`, `find` и `handshake`, дальше шаг 4 |
| 1 | `false`, "только из head-сессии" | нет живой метки head (`~/.ccfzf/heads/<sessionId>.json`). Вызвать /head-session (head-mark), отказ там - сказать пользователю |
| 1 | `false`, "bypassPermissions ... запрещён" | решение Стаса: детям bypass нельзя. Head сам в bypass - запускать с `--permission-mode auto`; явный `--permission-mode bypassPermissions` не принимается |
| 1 | `false`, "needs a level", "is not one of" или "must be two separate words" | ошибка в команде: исправить флаг или уровень и повторить, `--effort` не убирать |
| 1 | `false`, "this claude-wt-new does not pass an effort on" или "claude-wt-new is not in PATH" в ошибке про `--effort` | ребёнка не открывать, в том числе без `--effort`. Запасного пути, как у `--model`, нет. Coord пишет head, head - пользователю |
| 1 | `false`, "this claude-wt-new does not turn the advisor off" или "claude-wt-new is not in PATH" в ошибке про `--no-advisor` | открыть без `--no-advisor`: advisor дороже, но качеству не вредит (head-session, `исполнители.md`, "Выбор модели под задачу"). В ноту проекта - что флаг не сработал |
| 1 | `false`, "takes no value" или "must be a word of its own" | ошибка в команде: `--no-advisor` отдельным словом без значения, повторить |
| 0 | `true`, но без `effort`, хотя `--effort` задан | ребёнок уже открыт на уровне по умолчанию. Задание не отправлять и не запускать повторно: coord пишет head, head - пользователю |
| 1 | `false` | причина в `error`/`why`. 403 - причина в `error`, это текст менеджера. `cwd` вне `claudeWt.projects` проходит, только если у менеджера есть окно head, проект head (`headCwd`) в списке или под `childCwdRoot`, а `cwd` под `childCwdRoot` (`~/projects`). Сказать пользователю. Отказ соединения/DNS - адрес, `--machine`/`--url` |
| 3 | `"unknown"` | таймаут. **Не повторять**: повтор откроет второе окно. session-find по этому `sessionId`, ничего нет - пользователю |
| 0, но session-find `found:false` | `ok:true` | смотреть `hint` session-find: `childRecord: null` - до pc-virt не дошло, есть запись - окно закрыто или claude упал. Не перезапускать вслепую, сказать пользователю |

4. Ребёнок уже читает задание (`handshake: false` в ответе; решение Стаса 30.12: рукопожатие «готов» стоило лишних ходов обеим сторонам):
   1. В ответе есть `find` - вывод session-find, отдельно его не звать. `find.found: true` - `SendMessage` на `find.name` с `notify_when_idle: true` без текста. Задание не повторять.
   2. Ждать отчёт или вопрос ребёнка - придёт сам, ListAgents не опрашивать. Отвечать на `from`.
   3. `find.found: false` или idle notice без отчёта - не перезапускать: session-find (`status`, `hint`), последний ответ ребёнка в его окне, сказать пользователю. Ребёнок в `prompting` ждёт одобрения в своём окне.

   **`handshake: true`** - с `--effort`, `--fork`, `--handshake` или без `--prompt-file`: ребёнок ждёт задания. Подписка как в п. 1, дождаться его «готов, cwd ...», с `--effort` - "Проверка effort" (не сошлось - задание не отправлять), затем `SendMessage` на `from` с текстом `taskFile` целиком и `notify_when_idle: true`. «Готов» нет 5 мин - как в п. 3.

## Проверка effort

Ребёнок запущен с `--effort` - до задания выполнить проверку из [флаги.md](флаги.md), "Проверка effort". Уровень не подтверждён - задание не отправлять, coord пишет head, head - пользователю.

## Форк: ребёнок с разговором head

`--fork` - ребёнок стартует копией разговора head. Только когда нужен контекст обсуждения, который долго пересказывать; задание всё равно пишется полностью. До запуска прочитать [флаги.md](флаги.md), "Флаг --fork".

## Что скрипт решает сам

| Поле | Откуда |
|---|---|
| `name` | `.<задача>` - точка и коротко, без имени head впереди (решение Стаса 13.11: родителя и так видно в пикере), свободность по `claude agents --json` и `~/.ccfzf/children` за 10 мин, занято - `-2`, `-3` |
| `head`, `headId` | имя head из `~/.claude/sessions/$CLAUDE_PID.json` в момент вызова, id - `CLAUDE_CODE_SESSION_ID` |
| `permissionMode` | последнее `permissionMode` в транскрипте head; решение Стаса - "как у head", `plan` тоже, кроме `bypassPermissions` (отказ). Другой режим держал бы peer-сообщения head на одобрение |
| `promptFile` | вступление в `~/.ccfzf/prompts/<sessionId>.md` (700/600), текст генерирует скрипт |
| `taskFile` | копия `--prompt-file` в `~/.ccfzf/prompts/<sessionId>.task.md`, путь к ней стоит во вступлении; с рукопожатием head шлёт текст сам после "готов" |
| `<id>.model` | только с `--model <имя>` (ccfzf #50, решение Стаса 26.11): имя по правилу `^[a-z0-9][a-z0-9.[\]-]{0,60}$` (`sonnet`, `opus`, `claude-sonnet-5-5`, `opus[1m]`), кривое - exit 1 до записи файлов; файл (600) с именем, `claude-wt-new` перепроверяет тем же правилом и передаёт claude `--model <имя>`. Неизвестное, но допустимое по правилу имя (`foo`) проходит - ребёнок упадёт уже в claude. Старый `claude-wt-new` без поддержки - exit 1, как у `--fork`. Нечитаемый файл - предупреждение и модель по умолчанию: модель - пожелание, не условие запуска. Без `--model` - модель по умолчанию |
| `<id>.no-advisor` | только с `--no-advisor` (ccfzf #68, решение Стаса 03.12): флаг без значения, отдельным словом. Файл (600), `claude-wt-new` смотрит лишь на его наличие и запускает claude с `CLAUDE_CODE_DISABLE_ADVISOR_TOOL=1` - ребёнок без инструмента advisor. Условие запуска, как `--effort`: старый `claude-wt-new` - exit 1 до записи файлов, нечитаемый файл останавливает `claude-wt-new`. С `--agent codex` - отказ. В ответе есть `noAdvisor` и `noAdvisorFile`. Только на этот запуск: после `claude --resume` advisor вернётся. Проверка - в `api-request-shape` транскрипта ребёнка нет `"name":"advisor"`; спрашивать модель бесполезно, инструмент отложенный (`defer_loading`) |

Остальные поля (`headCwd`, `profileCwd`, `zone`, машина) и файлы в `~/.ccfzf/prompts/`, которые надо удалить после теста, - [флаги.md](флаги.md).

`--name` задаёт имя целиком, `--permission-mode`, `--terminal`, `--cursor`, `--zone` - переопределения. Обычный режим с вопросами - `--permission-mode manual`: `default` менеджер отвергает с 400 (проверено 25.11). Тело session-new от `--session-id`, `--mcp-config`, `--dev-channels`, `--fork`, `--model`, `--effort`, `--no-advisor` не меняется: менеджер лишних полей не принимает, флаги доезжают файлами рядом с промптом. Dry-run печатает `sessionId`, `mcpConfig`, `devChannels`, `fork`/`forkFile`, `model`/`modelFile`, `effort`/`effortFile`, `noAdvisor`/`noAdvisorFile`.

## Частые ошибки

| Ошибка | Как надо |
|---|---|
| spawn из сессии без /head-session | сначала head-mark; ребёнку head тоже можно, глубина любая (решение Стаса 12.11) |
| Задание ещё раз через SendMessage при `handshake: false` | ребёнок его уже выполняет; только подписка без текста |
| С рукопожатием - задание в SendMessage своими словами | слать текст `taskFile` как есть |
| `--effort` отказал, запуск повторён без него | ребёнка не открывать; coord - head, head - пользователю |
| Повторный POST после таймаута | один запрос; исход выяснять session-find |
| `ok:true` принят за "ребёнок готов" | 200 = процесс запущен. Готов - когда session-find его нашёл |
| `claude -n ...` из своего Bash вместо окна | ребёнок унаследует `CLAUDE_CODE_*` head, не зарегистрируется и не будет виден в ListAgents |
| В имени или пути `; " ' $ \ { }` или ведущий `-` | менеджер ответит 400, скрипт отсекает заранее |
| Тест на живом `:9722` | только `--dry-run` или мок через `--url` |
