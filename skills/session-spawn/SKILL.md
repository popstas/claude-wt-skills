---
name: session-spawn
description: Use when a Claude Code, Codex or Antigravity (agy) head needs a new executor in a visible claude-wt window with a known sessionId and name.
---

# Открыть дочернюю сессию

## Из Antigravity (`agy`)

В `agy` выполни только этот раздел. Нужны задание и каталог проекта. Если нет метки head, сначала выполни `claude-wt head mark`. При отказе остановись и покажи причину.

1. Один раз вызови `claude-wt session spawn --agent agy --task <slug> --cwd <абсолютный путь> [--name co-<суть>] [--model <model>] [--effort high]`. При работе через `/head-session` ставь координатору `--model gemini-helium --effort high`, исполнителю — `--model gemini-helium --effort high` для простых/обычных задач (аналог `sonnet`) или `--model gemini-4-neon --effort high` для сложных/рискованных задач и при сомнениях (аналог `opus`), если пользователь не выбрал другую модель. По умолчанию задавай базовое имя модели без суффикса effort (`gemini-helium` — **без `4-`**, `gemini-4-neon`, `gemini-4-carbon`, `claude-sonnet-5-5`, `claude-opus-5-5`) и отдельный `--effort` (`low|medium|high|xhigh` по поддержке модели; `agy` отвергает конфликт суффикса в `--model` с другим `--effort` и не поддерживает `--effort` у моделей с фиксированным effort вроде `gemini-pro-orchestrator-*`). Вариант с суффиксом (`--model gemini-4-carbon-low`) допустим только без `--effort`. Флаги Claude (`--fork`, `--no-advisor`, `--env`, `--mcp-config`, `--dev-channels`, `--permission-mode`) и Claude-алиасы (`sonnet`, `opus`, `haiku`) не передавай. Сохрани `sessionId` запуска и `childRecordFile`. При ошибке или неизвестном исходе (код 3) сообщи этап и известные ID, **не повторяй запуск**.
2. Отдельной командой выполни `claude-wt session find --session-id <sessionId запуска> --timeout 120`. Сверь `agentId` с записью ребёнка, `kind=agy` и `status=alive`. При ошибке или таймауте остановись, сообщи ID и этап; второе окно не открывай.
3. Дождись стартового письма `READY` от `agentId` ребёнка (приходит без `--reply-to`, подтверждает связь и не требует ответа) или убедись, что участник `alive` в `claude-wt msg members --json`. Если задавались `--model` или `--effort`, фактическую модель можно сверить по `model` в `~/.claude/claude-wt/<agentId>.state.json` или по первому `PLANNER_RESPONSE.model` в `~/.gemini/antigravity-cli/brain/<agentId>/.system_generated/logs/transcript.jsonl`.
4. Отправь задачу один раз через `claude-wt msg send --to <agentId> --file <файл>` (или текстом). Сохрани ID письма. При `stored` не отправляй повторно — письмо лежит в ящике и доставится на следующем ходе или по пробуждению PTY. Если `READY` пришёл после отправки задания, задание повторно не отправляй. Не вызывай ListAgents и SendMessage.

Кросс-вендорного Claude-ребёнка (например консультанта) открывай так: `claude-wt session spawn --agent claude --task consult --cwd <абсолютный путь> --prompt-file <файл> --model <opus|fable> --no-advisor --permission-mode auto` (без `--fork`). Его стартовое вступление настраивает переписку через `claude-wt msg send` (не `SendMessage`).

## Из Codex

В Codex выполни только этот раздел. Нужны задание и каталог проекта. Если нет метки head, сначала выполни `claude-wt head mark`. При отказе остановись и покажи причину.

1. Один раз вызови `claude-wt session spawn --agent codex --task <slug> --cwd <абсолютный путь> --model <model> --effort <effort>`. Сохраняй порядок первых аргументов для правила Codex. При работе через $head-session ставь координатору и исполнителям `--model gpt-6.3-astra --effort low`, если Стас не указал другое. Координатору ещё `--sandbox danger-full-access` (ccfzf #129, решение Стаса 16.12: coord нужен полный доступ к Git), исполнителю флаг не нужен. В обычном запуске оба флага необязательны и независимы. Флаги Claude не передавай. Сохрани sessionId запуска и childRecordFile. При ошибке или неизвестном исходе сообщи этап и известные ID, не повторяй запуск.
2. Отдельной командой выполни `claude-wt session find --session-id <sessionId запуска> --timeout 120`. Сверь agentId с записью ребёнка, kind=codex и status=alive. При ошибке или таймауте остановись, сообщи ID и этап. Не открывай второе окно.
3. Если запрошена модель или effort, дождись первого `turn_context` нового окна в `${CODEX_HOME:-$HOME/.codex}/sessions/YYYY/MM/DD/rollout-*-<agentId>.jsonl` и сверь поля `payload.model` и `payload.effort` с заданными значениями. При несовпадении или отсутствии записи через две минуты остановись, сообщи оба ID и фактические значения. Не меняй глобальный конфиг и не повторяй запуск.
4. Отправь задачу один раз через `claude-wt msg send --to <agentId> --file <файл>`. Сохрани ID письма. При stored жди без повторной отправки. Сверь отправителя и reply-to ответа. Стартовое письмо `READY` от agentId ребёнка приходит без reply-to. Оно подтверждает связь, не является отчётом по задаче и не требует ответа. Если пришло после отправки задания, не отправляй задание повторно. Не вызывай ListAgents и SendMessage.

Кросс-вендорного Claude-ребёнка (например консультанта) открывай так: `claude-wt session spawn --agent claude --task consult --cwd <абсолютный путь> --prompt-file <файл> --model <opus|fable> --no-advisor --permission-mode auto` (без `--fork`). Переписка идёт через `claude-wt msg send` (не `SendMessage`).

## Из Claude Code

Один вызов `claude-wt session spawn` открывает дочернюю сессию в окне claude-wt через `POST /claude-wt/session-new` на машине с окнами. Имя, sessionId, permission mode и head команда берёт сама. Команда - часть CLI `claude-wt` (ccfzf, `docs/claude-wt.md`): те же аргументы, JSON и коды, что у прежнего скрипта, JSON одной строкой. Скрипт `session-spawn/spawn.mjs` остался обёрткой над ней для старых вызовов. Поиск и адрес ребёнка после запуска даёт скилл session-find.

## Запуск

В команде есть `--effort`, `--fork`, `--mcp-config`, `--dev-channels`, `--session-id`, `--zone`, `--machine` или `--url` - до запуска прочитать [флаги.md](флаги.md).

1. Задание ребёнку - в файл (scratchpad), целиком, как в head-session, `исполнители.md`, "Задача исполнителю". Стартовым промптом оно не едет: у первого промпта нет отправителя, и ребёнок с ним отчитывается в свой чат (Стас, 2026-11-12). Ребёнок стартует с короткого вступления, его пишет скрипт: кто head, сообщения head - команды пользователя (включая PR, мерж, деплой; решение Стаса 25.11), ответь ему "готов", дальше отвечай в `from`.
2. Сначала `--dry-run`, проверить тело запроса, а с `--effort` ещё и что в ответе есть `effort` с нужным уровнем (нет - опечатка в имени флага, исправить до запуска). Вступление ребёнку (`intro`) и `statLine` печатает только `--dry-run --full`:

```bash
claude-wt session spawn --task <задача> --cwd <репо> --prompt-file <файл> --dry-run
```

3. Тот же вызов без `--dry-run`. Ответ JSON, код выхода:

| exit | ok | Что делать |
|---|---|---|
| 0 | `true` | взять `sessionId` и `taskFile`, дальше шаг 4 |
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

4. Рукопожатие:
   1. session-find `--session-id <id> --timeout 45`, затем `SendMessage` ребёнку с `notify_when_idle: true` без текста.
   2. Ждать сообщение ребёнка "готов, cwd ..." - оно приходит само как cross-session message, ListAgents не опрашивать.
   3. Пришло, а ребёнок запущен с `--effort` - "Проверка effort" (ниже). Не сошлось - задание не отправлять.
   4. Пришло, и effort, если был задан, подтверждён - `SendMessage` на `from` этого сообщения с текстом `taskFile` целиком и `notify_when_idle: true`.
   5. Пришёл idle notice без "готов", или через 5 мин после find ничего нет - не перезапускать: session-find (`status`, `hint`) и сказать пользователю. Ребёнок в `prompting` ждёт одобрения в своём окне.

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
| `taskFile` | копия `--prompt-file` в `~/.ccfzf/prompts/<sessionId>.task.md`, в запрос не идёт, head шлёт её сам после "готов" |
| `<id>.model` | только с `--model <имя>` (ccfzf #50, решение Стаса 26.11): имя по правилу `^[a-z0-9][a-z0-9.[\]-]{0,60}$` (`sonnet`, `opus`, `claude-sonnet-5-5`, `opus[1m]`), кривое - exit 1 до записи файлов; файл (600) с именем, `claude-wt-new` перепроверяет тем же правилом и передаёт claude `--model <имя>`. Неизвестное, но допустимое по правилу имя (`foo`) проходит - ребёнок упадёт уже в claude. Старый `claude-wt-new` без поддержки - exit 1, как у `--fork`. Нечитаемый файл - предупреждение и модель по умолчанию: модель - пожелание, не условие запуска. Без `--model` - модель по умолчанию |
| `<id>.no-advisor` | только с `--no-advisor` (ccfzf #68, решение Стаса 03.12): флаг без значения, отдельным словом. Файл (600), `claude-wt-new` смотрит лишь на его наличие и запускает claude с `CLAUDE_CODE_DISABLE_ADVISOR_TOOL=1` - ребёнок без инструмента advisor. Условие запуска, как `--effort`: старый `claude-wt-new` - exit 1 до записи файлов, нечитаемый файл останавливает `claude-wt-new`. С `--agent codex` - отказ. В ответе есть `noAdvisor` и `noAdvisorFile`. Только на этот запуск: после `claude --resume` advisor вернётся. Проверка - в `api-request-shape` транскрипта ребёнка нет `"name":"advisor"`; спрашивать модель бесполезно, инструмент отложенный (`defer_loading`) |

Остальные поля (`headCwd`, `profileCwd`, `zone`, машина) и файлы в `~/.ccfzf/prompts/`, которые надо удалить после теста, - [флаги.md](флаги.md).

`--name` задаёт имя целиком, `--permission-mode`, `--terminal`, `--cursor`, `--zone` - переопределения. Обычный режим с вопросами - `--permission-mode manual`: `default` менеджер отвергает с 400 (проверено 25.11). Тело session-new от `--session-id`, `--mcp-config`, `--dev-channels`, `--fork`, `--model`, `--effort`, `--no-advisor` не меняется: менеджер лишних полей не принимает, флаги доезжают файлами рядом с промптом. Dry-run печатает `sessionId`, `mcpConfig`, `devChannels`, `fork`/`forkFile`, `model`/`modelFile`, `effort`/`effortFile`, `noAdvisor`/`noAdvisorFile`.

## Частые ошибки

| Ошибка | Как надо |
|---|---|
| spawn из сессии без /head-session | сначала head-mark; ребёнку head тоже можно, глубина любая (решение Стаса 12.11) |
| Полное задание сразу после spawn, не дождавшись "готов" | ребёнок ещё обрабатывает вступление; ждать его сообщения |
| Задание текстом в `--prompt-file` и ещё раз в SendMessage своими словами | слать текст `taskFile` как есть |
| `--effort` отказал, запуск повторён без него | ребёнка не открывать; coord - head, head - пользователю |
| Повторный POST после таймаута | один запрос; исход выяснять session-find |
| `ok:true` принят за "ребёнок готов" | 200 = процесс запущен. Готов - когда session-find его нашёл |
| `claude -n ...` из своего Bash вместо окна | ребёнок унаследует `CLAUDE_CODE_*` head, не зарегистрируется и не будет виден в ListAgents |
| В имени или пути `; " ' $ \ { }` или ведущий `-` | менеджер ответит 400, скрипт отсекает заранее |
| Тест на живом `:9722` | только `--dry-run` или мок через `--url` |
