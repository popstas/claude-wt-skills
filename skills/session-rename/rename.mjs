#!/usr/bin/env node
// Queue a rename for a running Claude Code session; pending-title-hook.sh applies it
// on the target's next prompt (a SendMessage to it is enough).
//   node rename.mjs --session-id <uuid> --to <new name> [--settings <file>]
//   node rename.mjs --session-id <uuid> --cancel
// Moved into the CLI: this is `claude-wt session rename` with the same arguments (ccfzf, docs/claude-wt.md).
// Output: JSON on stdout. Exit 0 = queued, 1 = error.
import { runCli } from '../lib/run-cli.mjs';

runCli(['session', 'rename'], process.argv.slice(2));
