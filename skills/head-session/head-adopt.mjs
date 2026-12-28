#!/usr/bin/env node
// Adopt live sessions this head did not open as its children (Stas 2026-11-12).
//   node ~/.claude/skills/head-session/head-adopt.mjs <name|sessionId>...
//   node ~/.claude/skills/head-session/head-adopt.mjs --release <name|sessionId>...   (only adopted:true records)
// Moved into the CLI: this is `claude-wt head adopt` with the same arguments (ccfzf, docs/claude-wt.md).
// Output: JSON {ok, results:[...]}. Exit 0 = nothing refused, 1 = something refused / not a head.
import { runCli } from '../lib/run-cli.mjs';

runCli(['head', 'adopt'], process.argv.slice(2));
