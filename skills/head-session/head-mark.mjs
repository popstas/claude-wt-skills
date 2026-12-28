#!/usr/bin/env node
// Mark this Claude Code session as a head: ~/.ccfzf/heads/<sessionId>.json.
// A session recorded as someone's child may be a head too (Stas 2026-11-12): the output names that parent.
//   node ~/.claude/skills/head-session/head-mark.mjs
// Moved into the CLI: this is `claude-wt head mark` (ccfzf, docs/claude-wt.md).
// Output: JSON on stdout. Exit 0 = marked (idempotent), 1 = refused / error.
import { runCli } from '../lib/run-cli.mjs';

runCli(['head', 'mark'], process.argv.slice(2));
