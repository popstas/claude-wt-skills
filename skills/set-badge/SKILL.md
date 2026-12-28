---
name: set-badge
description: Use when an agent wants a badge (overlay icon on the taskbar button) on its own or its child's session window to tell look-alike sessions apart. Not for the window icon (set-icon) or per-project badges in the manager config.
---

# set-badge: значок на кнопке панели задач своей сессии

`claude-wt window badge` ставит значок в угол кнопки окна своей сессии (или
ребёнка) на панели задач Windows (`SetOverlayIcon`) по имени файла из папки
иконок машины окна — у Стаса `C:\images\ico` на nb. Слот тот же, что у значка
head и правил `badges`, и **явный значок важнее обоих** (решение Стаса 23.11,
вариант A): head с явным значком на панели как head не узнать — ставь head
значок, только если это и нужно.

```bash
claude-wt window icons                            # какие имена есть (машина окна своей сессии)
claude-wt window badge <session> telegram         # поставить
claude-wt window badge <session> --clear          # снять — вернётся значок head или правило badges
claude-wt window badge <session> telegram --json  # ответ по машинам: results[].applied / reason
```

- **Без спроса** — окно не поднимается и ввод не уводится (*решение
  исполнителя плана 23.11; Стас может отменить*). Не меняй на каждом ходе.
- `<session>` — своя сессия или потомок. Чужая — код 1.
- Имя — имя `.ico` без расширения, без учёта регистра, только из `window
  icons`; иначе отказ `unknown icon <name>; see claude-wt window icons`.
- Значок виден только на кнопке панели задач (не в Alt+Tab и не в пикере) и
  только если в Windows включены значки на кнопках.
- Хранится у службы менеджера по sessionId: переживает перезапуск трея и
  `--resume`, не переживает новую сессию.

## Коды выхода

| Код | Значит | Что делать |
|---|---|---|
| 0 | сохранено; `applied: false` + `reason` (`no window`, `icons disabled`, `no overlay support`, `no icon service`, `not applied (see tray log)`) — встанет само | `reason` сказать человеку, если важно |
| 1 | отказ: неизвестное имя, нет `windowIcons.dir`, чужая сессия, нет имени и `--clear` | прочитать причину |
| 2 | у сессии нет окна (без `--machine`) | дождаться окна или `--machine HOST` |
| 3 | исход неизвестен (таймаут) | повтор безопасен |
