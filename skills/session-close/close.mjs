#!/usr/bin/env node
// Close a child session of this head: SIGTERM to its claude, wait for it to exit.
//   node close.mjs --session-id <uuid> [--wait 15] [--force] [--kill]
//     --force  close even when the child is busy
//     --kill   SIGKILL if SIGTERM did not work (only on an explicit request of the user)
// Only from a head session with a live mark, and only its own children.
// Moved into the CLI: this is `claude-wt session close` with the same arguments (ccfzf, docs/claude-wt.md).
// Output: JSON {ok, sessionId, name, closed, adopted, why}. Exit 0 = closed, 1 = refused / not closed.
import { runCli } from '../lib/run-cli.mjs';

runCli(['session', 'close'], process.argv.slice(2));
