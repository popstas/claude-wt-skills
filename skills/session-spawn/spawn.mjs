#!/usr/bin/env node
// Open a child Claude Code session in a claude-wt window (POST /claude-wt/session-new).
//   node spawn.mjs --task <slug> --prompt-file <path> [--cwd <dir>] [--dry-run]
//                  [--name <full name>] [--machine <host>] [--url http://host:port]
//                  [--permission-mode <mode>] [--terminal <t>] [--cursor <c>] [--timeout 20]
//                  [--zone <monitor>:<position>] [--session-id <uuid>] [--mcp-config <file.json>]
//                  [--dev-channels server:a,...] [--fork]
// Moved into the CLI: this is `claude-wt session spawn` with the same arguments (ccfzf, docs/claude-wt.md).
// Must run inside the head Claude Code session (needs CLAUDE_PID / CLAUDE_CODE_SESSION_ID; passed through).
// Output: JSON on stdout.
// Exit: 0 = spawned (or dry run), 1 = refused / error, 3 = outcome unknown (timeout) - do NOT resend.
import { runCli } from '../lib/run-cli.mjs';

// The CLI killed by a signal mid-request: the window may still open - unknown, like a timeout.
runCli(['session', 'spawn'], process.argv.slice(2), { unknownCode: 3 });
