# claude-wt-skills

[English](README.md)

Скиллы, которыми я веду много сессий Claude Code сразу: одна головная сессия говорит со мной, открывает сессии-исполнители, проверяет их работу и закрывает.

**Это пример, а не продукт.** Скиллы выложены такими, какими работают каждый день: с моим именем (Стас), моими машинами и датами моих решений. Из коробки они не заработают. Читайте, берите идеи, пишите свои.

## Что внутри

| Скилл | Что делает |
|---|---|
| [head-session](skills/head-session/SKILL.md) | Делает сессию руководителем проекта: роли, раздача работы, вопросы пользователю, проверка, мерж, уроки |
| [session-spawn](skills/session-spawn/SKILL.md) | Открывает исполнителя в видимом окне с известными id и именем |
| [session-find](skills/session-find/SKILL.md) | Находит текущее имя сессии перед отправкой сообщения |
| [session-rename](skills/session-rename/SKILL.md) | Переименовывает другую работающую сессию |
| [session-close](skills/session-close/SKILL.md) | Закрывает дочернюю сессию или саму себя |
| [router-sessions](skills/router-sessions/SKILL.md) | Спрашивает другие сессии или передаёт им сообщение |
| [claude-wt-cli](skills/claude-wt-cli/SKILL.md) | Поднимает, двигает и раскладывает окна сессий |
| [set-icon](skills/set-icon/SKILL.md), [set-badge](skills/set-badge/SKILL.md) | Помогают различать похожие окна |
| [sess2task](skills/sess2task/SKILL.md) | Записывает имя сессии в задачу, чтобы потом вернуться |

Что посмотреть в `head-session`:

- [слова.md](skills/head-session/слова.md): слова-режимы `autopilot`, `consult`, `autoclose`, `background`
- [coord.md](skills/head-session/coord.md): координатор между головной сессией и исполнителями
- [rules/](skills/head-session/rules/README.md): как ошибка становится правилом
- [adr.md](skills/head-session/adr.md): когда записывать решение

## Что им нужно

- [ccfzf](https://github.com/popstas/ccfzf): команда `claude-wt`, состояние сессий, хуки
- [windows11-manager](https://github.com/popstas/windows11-manager): окна сессий в Windows
- [ccfzf-picker](https://github.com/popstas/ccfzf-picker): список сессий и окно ответа

Не выложены `user_answers.md` (как я обычно решаю, есть [образец](skills/head-session/user_answers.example.md)), `errors_draft.md` (черновые разборы сбоев) и `estimate_errors.md` (прогнозы времени, которые разошлись с фактом больше чем в 2 раза).

## Разработка

```bash
git config core.hooksPath hooks   # лимит SKILL.md, секреты и личные слова
node --test test/*.test.mjs       # нужен claude-wt в PATH
```

В `~/.claude/skills` лежат симлинки: по одному на скилл и на `lib`.

## Лицензия

MIT
