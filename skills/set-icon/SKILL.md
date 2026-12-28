---
name: set-icon
description: Use when an agent wants to change the window icon of its own or its child's session to tell look-alike sessions apart in the taskbar and Alt+Tab. Not for the taskbar badge (set-badge) or a project-wide icon (projects[].icon).
---

# set-icon: иконка окна своей сессии

`claude-wt window icon` ставит окну своей сессии (или ребёнка) главную иконку
(`WM_SETICON`: панель задач, Alt+Tab, заголовок) по имени файла из папки
иконок машины окна — у Стаса `C:\images\ico` на nb. Явная иконка важнее всего
автоматического: иконки проекта/профиля и значка head в `headMode: icon`
(решение Стаса 23.11).

```bash
claude-wt window icons                          # какие имена есть (машина окна своей сессии)
claude-wt window icon <session> telegram        # поставить
claude-wt window icon <session> --clear         # снять — вернётся автоматическая
claude-wt window icon <session> telegram --json # ответ по машинам: results[].applied / reason
```

- **Без спроса** — окно не поднимается и ввод не уводится (*решение
  исполнителя плана 23.11; Стас может отменить*). Но не меняй иконку на
  каждом ходе: смысл — отличать сессии, а не мигать.
- `<session>` — своя сессия или потомок (sessionId, префикс от 6 символов,
  имя). Чужая — код 1.
- Имя — имя `.ico` без расширения, без учёта регистра, только из списка
  `window icons`; путь, `..`, `.png` — отказ `unknown icon <name>; see claude-wt
  window icons`. Новой иконки в папке нет — попроси человека положить файл,
  сам не клади.
- Заданное хранит служба менеджера по sessionId: переживает перезапуск трея и
  `--resume`, не переживает новую сессию.

## Коды выхода

| Код | Значит | Что делать |
|---|---|---|
| 0 | сохранено; `applied: false` + `reason` (`no window`, `icons disabled`, `no icon service`, `not applied (see tray log)`) — встанет само, когда причина уйдёт | `reason` сказать человеку, если важно |
| 1 | отказ: неизвестное имя, нет `windowIcons.dir` у менеджера, чужая сессия, нет имени и `--clear` | прочитать причину; имя — из `window icons` |
| 2 | у сессии нет окна (без `--machine`) | дождаться окна или `--machine HOST` |
| 3 | исход неизвестен (таймаут) | повтор безопасен |
