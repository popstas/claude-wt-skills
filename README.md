# claude-wt-skills

[Русский](README_ru.md)

Skills I use to run many Claude Code sessions at once: one head session talks to me, opens executor sessions, checks their work and closes them.

**This is an example, not a product.** The skills are published as they are in daily use: in Russian, with my name (Стас), my machines and dates of my decisions in the text. They will not work out of the box. Read them, take the ideas, write your own.

## What is inside

| Skill | What it does |
|---|---|
| [head-session](skills/head-session/SKILL.md) | Makes a session the lead of a project: roles, delegation, questions to the user, review, merge, lessons learned |
| [session-spawn](skills/session-spawn/SKILL.md) | Opens an executor in a visible window with a known id and name |
| [session-find](skills/session-find/SKILL.md) | Finds a session's current name before sending it a message |
| [session-rename](skills/session-rename/SKILL.md) | Renames another running session |
| [session-close](skills/session-close/SKILL.md) | Closes a child session, or the session itself |
| [router-sessions](skills/router-sessions/SKILL.md) | Asks or tells something to other running sessions |
| [claude-wt-cli](skills/claude-wt-cli/SKILL.md) | Raises, moves and lays out session windows |
| [set-icon](skills/set-icon/SKILL.md), [set-badge](skills/set-badge/SKILL.md) | Make look-alike windows easy to tell apart |
| [sess2task](skills/sess2task/SKILL.md) | Writes the session name into a task, to come back to it later |

Ideas worth a look in `head-session`:

- [слова.md](skills/head-session/слова.md): mode words such as `autopilot`, `consult`, `autoclose`, `background`
- [coord.md](skills/head-session/coord.md): a coordinator between the head and the executors
- [rules/](skills/head-session/rules/README.md): how a mistake becomes a rule
- [adr.md](skills/head-session/adr.md): when to write down a decision

## What they need

- [ccfzf](https://github.com/popstas/ccfzf): the `claude-wt` command, session state and hooks
- [windows11-manager](https://github.com/popstas/windows11-manager): session windows on Windows
- [ccfzf-picker](https://github.com/popstas/ccfzf-picker): the session list and the answer window

Not included: `user_answers.md` (how I usually decide, [the template](skills/head-session/user_answers.example.md) is here), `errors_draft.md` (raw notes on failures) and `estimate_errors.md` (time forecasts that were off by more than 2x).

## Development

```bash
git config core.hooksPath hooks   # SKILL.md size limit, secrets and private words
node --test test/*.test.mjs       # needs claude-wt in PATH
```

The skills are linked into `~/.claude/skills`, one symlink per skill, plus `lib`.

## License

MIT
