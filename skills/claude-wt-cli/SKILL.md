---
name: claude-wt-cli
description: Use when an agent acts on Claude Code session windows — raise its own or a child's window, move it to a FancyZones zone, lay out its head group, restore a layout snapshot, mark itself seen or unseen, or read sessions, windows and heads as JSON (`claude-wt tree`), or find which session and prompt a line of code came from (`claude-wt why`). Not for opening, renaming or closing sessions (session-*).
---

# claude-wt: окна своих сессий одной командой

`claude-wt` — CLI агента для окон сессий claude-wt. Одна команда за вызов,
`--json` для разбора, код выхода по смыслу. Код — в репозитории ccfzf
(`cli/claude-wt.mjs`), на машине агентов ставится симлинком `~/bin/claude-wt`
через `hooks/install.sh` основного клона ccfzf.

```bash
claude-wt tree --json                          # сессии, окна, head/дети, снимки; "own": true у своих
claude-wt neighbors [--json]                   # живые чужие сессии: каталог, ветка, задача, работает или ждёт; без себя, своих детей и предков (ccfzf #215)
claude-wt window focus <session>               # поднять СУЩЕСТВУЮЩЕЕ окно своей сессии
claude-wt window layout <head>                 # разложить окна своей группы head
claude-wt window place <session> --zone 3:1    # перенести СУЩЕСТВУЮЩЕЕ окно своей сессии в зону FancyZones
claude-wt session unread <session>             # вернуть свою сессию в «непросмотрено» в пикере
claude-wt session seen <session>               # отметить просмотренной: снять unread, погасить кнопку на панели задач
claude-wt window icon <session> <name>|--clear # иконка окна своей сессии из папки иконок (скилл set-icon)
claude-wt window badge <session> <name>|--clear # значок на кнопке панели задач (скилл set-badge)
claude-wt window taskbar <session> hide|show|background|auto # кнопка окна на панели задач: спрятать, держать, скрытый режим, вернуть автоматике
claude-wt window icons                         # имена для window icon/badge
claude-wt snapshot list --json                 # снимки машин с http-менеджером
claude-wt snapshot restore <id|last> [--sessions a,b]
claude-wt waiting [--tree] [--json]            # кто чего ждёт: declared, permission, question, reply, pr — и чем снять
claude-wt wait set --kind decision|review|external --ask "…" [--clear-by "…"] [<session>]
claude-wt wait clear|show [<session>]          # снять / показать объявленное ожидание
claude-wt session snooze --until чч:мм|--for 40m|--clear [<session>]  # отложить свою сессию до срока, от 1 минуты до 24 часов: уходит из Answer, возвращается непросмотренной (ccfzf #257)
claude-wt steps set|add "<процент> <название>"… [--forecast <мин>] [--session <s>]  # шаги выполнения: полоса в пикере, строка в Answer (ccfzf #229)
claude-wt steps types [--save | --reset]  # типы шагов: id, слова, цвет; тип шага - приставкой "45 code: Пикер", без неё по словам (ccfzf #245)
claude-wt steps forecast <мин> [--session <s>]  # прогноз на всё выполнение от начала (ccfzf #231)
claude-wt steps done|undo N… | show | clear [--session <s>]  # done печатает план-факт шага и прогноза
claude-wt mark important                       # сохранить итог этого хода в окне Answer пикера (Ctrl+↑/↓, группа Closed после self-close) и кончить ход громко, даже при своём ожидании `external` (ccfzf #202, #252); своя сессия Claude Code, `agy` или Codex; итог писать после команды, последним текстом хода; вопросы сохраняются сами
claude-wt session type <child> "<текст>" [--enter] [--check]  # напечатать в поле ввода ребёнка (WezTerm на nb)
claude-wt session compact <session> [--min-idle <мин>] [--dry-run] --json  # /compact в чужую idle-сессию; зовёт таймер пикера, не агент
claude-wt why <файл>:<строка> [--json]         # откуда строка кода: коммит, PR, сессия, её задание и промпт перед правкой (ccfzf #211); только чтение, подсказка, а не доказательство; PR до 12.2026 в журнале нет
```

`<session>` — sessionId, его префикс от 6 символов или имя. Тёзки — отказ
со списком `candidates`: возьми id оттуда.

## Что можно без спроса

- `window focus`, `window layout` — **решение Стаса (2026-11-22): без спроса**,
  хотя оба уводят ввод у человека, если он печатает в другом окне. Не зови их
  без причины и не зови в цикле.
- `window place --zone` — **пока не влиты ccfzf#38 и windows11-manager#56,
  команды в `~/bin/claude-wt` нет** (unknown command, код 1); после мержа эту
  строку убрать. Затем — **без спроса: решение head по аналогии** с
  focus/layout (тот же класс — двигает окно человека), а не слово Стаса.
  Окно не поднимается и фокус не уводит, но под рукой у человека переезжает:
  без причины и в цикле не звать.
- `session unread`, `session seen` — без спроса: окно не поднимается и фокус
  не уходит, только отметки (решение head 22.11). `unread`
  — когда человеку правда надо посмотреть результат (например, head просит
  глянуть итог ребёнка), не на каждом ходе: точка в пикере, которая горит
  всегда, перестаёт что-либо значить.
- `session snooze` — когда Стас просит напомнить в пределах 3 часов
  (head-session, `напоминание.md`). По своей инициативе не звать: он не увидит
  ответа до срока.
- `window icon`, `window badge` — без спроса: окно не поднимается и ввод не
  уводится (решение исполнителя плана 23.11, Стас может отменить); подробности
  — скиллы `set-icon`, `set-badge`.
- `window taskbar` — без спроса: окно не поднимается и ввод не уходит. Звать,
  когда сессия отработала и кнопка на панели задач только мешает (`hide`), либо
  когда её надо держать на виду (`show`). `show` сильнее автоматического
  гашения приглушённых в пикере; `auto` отдаёт решение обратно. `hide` снимается
  само на следующем ходу сессии и при закрытии её окна. Сигнал (вопрос,
  непросмотренный итог хода, мигание кеша) держит кнопку при любом режиме.
  Повтор безопасен (код 3 — перезапросить).
- `window taskbar … background` — скрытый режим: окно сворачивается, кнопки
  нет, следующий ход отметку не снимает, дети от `session spawn` скрыты тоже.
  Кнопку возвращают вопрос, запрос разрешения, ошибка API и свой
  непросмотренный итог; мигание кеша — нет. Только по слову `background`
  head-session или по просьбе пользователя. Снять — `auto`.
- `snapshot restore` своих сессий — можно, но он поднимает несколько окон
  разом: только когда это и есть задача.
- `tree`, `snapshot list`, `waiting` — всегда.
- `wait set` — без спроса, **обязательно**, когда ход кончается вопросом
  человеку или ожиданием head или третьего лица: последним шагом хода, после
  отчёта через SendMessage. `decision` — нужен выбор, `review` — посмотреть
  результат или PR, `external` — ждём не Стаса (коллегу, CI, другую сессию).
  `--ask` — одной строкой, чего ждёшь. Снимается само следующим промптом
  человека или сообщением своего head (хук `wt-progress.sh`), только если оно
  застало сессию в idle. Ответ пришёл посреди хода (system-reminder — хука на
  нём нет), в том же ходе или ожидание отпало — `wait clear` сам. Уведомления
  харнесса `[Cross-session …]` ожидание не снимают (ccfzf#47).
  Отсюда же тихий конец хода head (решение Стаса 26.11, ccfzf#51,
  windows11-manager#69): ход начат не человеком и не своим head, вопроса в
  нём не было, нет своего `decision`/`review`, а работа идёт (свой `external`
  или живой потомок в `active`) — `quiet: true` в state.json, кнопка не
  мигает, WezTerm не звенит. Итог для Стаса после отчёта ребёнка — объяви
  `review`, иначе при работающих детях он уйдёт тихо.
- `steps` — без спроса, своя сессия или потомок. Когда ставить и отмечать — head-session,
  «Шаги выполнения». `set` — новый список, доли приводятся к сумме 100; `add` — в конец,
  прежние доли ужимаются. До 12 шагов, процент целый, название до 40 знаков.
- `session type` — печать в поле ввода ребёнка: текст неотличим от набранного
  Стасом, и решение Стаса 25.11 сводит его к самому узкому кругу. Только дети,
  которых head поднял через `session spawn` (усыновлённым — отказ), только в
  `idle` без открытого диалога и вопроса, только WezTerm (wt — отказ
  `unsupported terminal`). В диалог разрешения не печатает никогда. Звать, когда
  ребёнок отказывается от PR, мержа или деплоя по слову head и нужен текст «от
  Стаса» — и только с тем, что Стас действительно решил (head-session,
  «Полномочия head»). Каждая попытка — в `~/.ccfzf/typed.jsonl`. Код 3 — сначала
  `--check`, слепой повтор запрещён.
- `session compact` (27.11, ccfzf#53) — не для агентов: это рука таймера
  автокомпакта пикера (`autoCompact.*` в его конфиге, `docs/rules/state-sources.md`
  пикера). Печатает фиксированный `/compact` в любую idle-сессию с окном WezTerm,
  не только в дочернюю; `--min-idle` меряется от `agent.cacheAt`, не от
  `updated`. Отказ — JSON с `reason` (`not-idle`, `question`, `min-idle`,
  `disabled`, `no-window`, `not-wezterm`, `input-busy`, …), код 3 — не
  повторять. Выключить для сессии: `ccfzf --auto-compact <id> off`; признак —
  `autoCompact: false` в `--state`. Сам автокомпакт тихий: `review` остаётся
  `review`, `updated`/`loudAt` не сдвигаются, WezTerm не звенит. Агенту этот
  вызов нужен только для `--dry-run` при отладке.

## Чего нельзя

- **Только свои сессии** (решение Стаса): эта сессия и её потомки по
  `~/.ccfzf/children`. Head — себя, детей и привязанных вглубь; исполнитель —
  себя и своих детей. Чужое — код 1, CLI это проверяет сам; не обходи его
  через `curl` к менеджеру.
- **`focus` не открывает окно** (решение Стаса). Окна нет — код 2 `no window`.
  Открыть окно своей сессии, когда его нет, — `claude-wt session open <session>`,
  без спроса (решение Стаса 2026-11-22);
  код 3 — **не повторять** (второе окно), проверить через `tree` через 30 с.
  Живая сессия без окна (только что запущенный ребёнок, разорванная) — отказ, код 1:
  второй claude на ту же сессию не запускается; ждать окна или Reopen в пикере.
- Закрытие, запуск, переименование — не здесь: `session-close` (только с
  подтверждения пользователя по конкретной сессии), `session-spawn`,
  `session-rename`.

## Коды выхода

| Код | Значит | Что делать |
|---|---|---|
| 0 | сделано; у `snapshot restore` — `pending: true`, «принято, исход неизвестен» | для restore исход смотреть в `tree` через 30 с |
| 1 | отказ, причина в stderr (`error` при `--json`) | прочитать причину; не повторять вслепую |
| 2 | не найдено: сессия, окно или машина (`no window` — и от своей проверки, и от менеджера; `no tracker for <host>`) | проверить `tree --json` |
| 3 | исход неизвестен: таймаут 5 с или обрыв соединения после отправки | повтор безопасен только для `focus`/`layout`/`place`/`session unread`/`session seen`/`window icon`/`window badge`/`window taskbar`, не для `snapshot restore` |

`window place`: зона — `<монитор>:<позиция>` в нумерации FancyZones (та
же, что у `claudeWt.headZones`), целые от 1; кривая — код 1 до запроса.
Менеджер проверяет зону по раскладке FancyZones подключённого монитора, в
`headZones` она быть не обязана. Код 0 с `"placed": 0` — окно уже там.
Отказы с причиной от менеджера: `zone M:P is not in the FancyZones layout of
monitor M (zones 1..N)`, `monitor M is not connected…`, `window is
minimized`, `manager does not know mode zone (old manager?)`. Сразу за
`layout` — `throttled` (общий ограничитель раз в секунду). Проверка —
`session find` (`monitor`/`zone`/`slot`), но там только основные зоны:
окно в зоне вне `headZones` видно основной зоной, в которую попало, или
`zone: null`.

Частые причины кода 1: `window did not come to front` (окно есть, Windows не
отдала ему передний план), `nothing to lay out` (в группе меньше двух окон),
`throttled` (менеджер отбросил повтор чаще раза в секунду — подожди и
повтори один раз), `tracker stale: <file>` (файл трекера старше 15 мин —
на Windows почти всегда отвалившийся сетевой диск, сказать пользователю),
`manager unreachable` (соединиться не удалось: машина с окнами спит или служба лежит), `unexpected answer from manager` (ответ 2xx без `ok:true` — прокси или чужой сервис на порту), `lists no sessions by id` (снимок без id сессий — `last` такие пропускает), `bad --url`.

`layout` отдаёт `skipped: [{id, why}]` — потомки без окна (`no window`) или на другой машине (`other machine`) в раскладку не входят.

`--machine`/`--url` у `focus` не могут увести его на машину, где окна нет: код 1.

`layout` с кодом 0 и `"placed": 0` — группа уже стояла как надо: менеджер
считает только окна, которые сдвинул.

Код 0 у `focus` с `"foreground": null` и предупреждением в stderr — менеджер
старой версии, подъём не подтверждён: так и скажи, не выдавай за успех.

`session unread|seen`: отметка ложится у трекеров **всех** окон сессии,
результат по машинам — в `results`. Окна нет — код 2 `no window` (отметка
живёт в записи окна у трекера); менеджер не держит слота сессии —
`unknown session`, тоже код 2; `no agent record yet` у `unread` — код 1, хук
ещё не писал состояния, возвращать нечего. `pending: true` — отметка ушла
демону и ляжет на его ближайшем тике (секунда). Код 0 с предупреждением
`manager did not report unreadAt` (`focusedAt` у `seen`) — менеджер старой
версии: у `unread` точка в пикере может не появиться, у `seen` погасла только
кнопка на панели задач — так и скажи. Обе идемпотентны: код 3 можно повторить.
Как пикер считает «непросмотрено»: сессия непросмотрена, пока `unreadAt`
трекера новее и отметки пикера (`seen.json`), и `focusedAt` окна; снимает её
сам взгляд на окно. Только у состояний, которые зовут человека (review,
question, idle после «waiting for your input»): у работающей сессии точки нет
и так — зелёный кружок.

## Вне сессии агента

Без `CLAUDE_CODE_SESSION_ID`, `CODEX_THREAD_ID` и `ANTIGRAVITY_CONVERSATION_ID` (скрипт, cron) работают только `tree` и `snapshot list`; остальное — код 1: «свои» определить не из чего.
