// Shared body of the skill scripts that moved into the claude-wt CLI (ccfzf, cli/claude-wt.mjs).
// The script stays for old callers (telegram-delegate, plans, memories with .mjs paths): it runs
// `claude-wt <command> <same argv>` and exits with its code; output and codes are the CLI's, which
// match the old script's (one JSON line instead of indented).
// CLI binary: WT_CLI_BIN, else `claude-wt` from PATH. Not CLAUDE_*/CCFZF_*: the test harness strips those.
// An older claude-wt without the command fails loudly, code 1: exit 1 alone would read as a refusal.
import { spawnSync } from 'node:child_process';

function refuse(error) {
  process.stderr.write(`${error}\n`);
  process.stdout.write(`${JSON.stringify({ ok: false, error })}\n`);
  process.exit(1);
}

// cmd: ['session', 'find']. unknownCode: exit code when the CLI died by a signal (spawn: 3, outcome unknown).
export function runCli(cmd, argv, { unknownCode = 1 } = {}) {
  const bin = process.env.WT_CLI_BIN || 'claude-wt';
  const name = cmd.join(' ');
  const help = spawnSync(bin, ['--help'], { encoding: 'utf8', env: process.env, timeout: 15000 });
  if (help.error?.code === 'ENOENT') refuse(`claude-wt not found (${bin}) — install ccfzf and run hooks/install.sh`);
  if (help.status !== 0 || !String(help.stdout).includes(name)) {
    refuse(`claude-wt: unknown command "${name}" — update ccfzf and run hooks/install.sh`);
  }
  const r = spawnSync(bin, [...cmd, ...argv], { stdio: 'inherit', env: process.env });
  if (r.error) refuse(`claude-wt ${name}: ${r.error.message}`);
  process.exit(r.status ?? unknownCode);
}
