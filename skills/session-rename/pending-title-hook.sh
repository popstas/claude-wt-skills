#!/usr/bin/env bash
# UserPromptSubmit hook: apply a rename queued by session-rename.
#   queue:  $SESSION_RENAME_DIR/<session_id> (default ~/.claude/hooks/state/session-rename),
#           one line - the new name. Written by rename.mjs, removed here after use.
#   stdin:  hook JSON (.session_id, .hook_event_name).
#   stdout: {"hookSpecificOutput":{"hookEventName":...,"sessionTitle":...}} or nothing.
# A peer message (SendMessage) counts as a prompt, so it is what wakes this hook.
# Register in settings.json -> hooks.UserPromptSubmit only after the owner's OK.
set -uo pipefail
command -v jq >/dev/null 2>&1 || exit 0

input="$(cat 2>/dev/null || true)"
[ -n "$input" ] || exit 0
session=$(printf '%s' "$input" | jq -r '.session_id // empty' 2>/dev/null)
event=$(printf '%s' "$input" | jq -r '.hook_event_name // "UserPromptSubmit"' 2>/dev/null)
[ -n "$session" ] || exit 0
[ "$event" = "UserPromptSubmit" ] || exit 0

dir="${SESSION_RENAME_DIR:-$HOME/.claude/hooks/state/session-rename}"
file="$dir/$session"
[ -f "$file" ] || exit 0
name=$(head -n1 "$file" | tr -d '\r')
rm -f "$file"
[ -n "$name" ] || exit 0

jq -nc --arg e "$event" --arg t "$name" \
  '{hookSpecificOutput:{hookEventName:$e,sessionTitle:$t},suppressOutput:true}'
