#!/usr/bin/env node
// Find a live Claude Code session by sessionId (or name) and print its current name.
//   node find.mjs --session-id <uuid> [--timeout 45] [--interval 2]
//   node find.mjs --name <name>
//   node find.mjs --list [--cwd <path>]
// Moved into the CLI: this is `claude-wt session find` with the same arguments (ccfzf, docs/claude-wt.md).
// Output: JSON on stdout. Exit 0 = found, 2 = not found (after timeout), 1 = usage error.
import { runCli } from '../lib/run-cli.mjs';

runCli(['session', 'find'], process.argv.slice(2));
