# A new model version starts at its family's saved effort

## Why

`/effort` saves a level per model id in `modelSettings`. When a family gets a new version (Opus 5.5 → 5.6,
Fable 5.1 → 5.2), the new id has no entry, so a session on it starts at Claude Code's default and the level
chosen for the older version is lost. The person wants the level to follow the family without picking it again.

## What was checked (2026-12-24, Claude Code 2.1.357)

- Claude Code does not inherit by family: with `claude-opus-5-5: low` saved, a session on `claude-opus-5-6`
  started at `medium`, and one on `claude-opus-5-5` at `low` (`CLAUDE_EFFORT` in Bash).
- A plugin's `$.command.run({ command: 'effort', args })` in an interactive session saves
  `modelSettings[<session model>]` in `~/.claude/settings.json`.
- A user plugin's `settings.read` hook is skipped: `cc-plugin-sec-default` passes the event on before it.
- Per `hooks/format.ts`, the session's level carries across a model switch, so `modelSettings` matters at session start.

## Approaches

1. **`/effort` at session start (picked).** At set-up (session start and after `/clear`), when the session's model
   has no `effortLevel` of its own and an older version of its family has a level, run `/effort <that level>`.
   Claude Code saves it for the new id, so this runs once per new version and the person's later `/effort` wins.
2. `settings.read` hook that fills the missing entry: blocked by `cc-plugin-sec-default`.
3. Only show the family's level in the status line: it would not match what Claude Code runs at.

Also running it on every model switch was dropped: the session's level carries across a switch, and changing it
on a click would be a surprise.

## Rules

- Source level: the newest version of the same family older than the session's model whose saved
  `effortLevel` parses as a level (`auto` and other values are skipped).
- The session's model "has its own" when its entry has any `effortLevel`, `auto` included: then nothing runs.
- Non-Claude ids, aliases and ids with no family: nothing runs.
- The level applied is recorded like the picker's Effort button (`effortFromCommand`, then the `effort` atom and
  `figures`), since this plugin's own `/effort` hook does not see its runs.
- A failed or refused `/effort` is not retried until the next set-up.
