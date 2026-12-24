# Changelog

What changed in each version of the statusbar plugin. To get notified of new versions, **Watch → Custom → Releases** on GitHub.

To update:

```bash
claude plugin marketplace update ian-exnodes
claude plugin update statusbar@ian-exnodes
```

Then `/reload-plugins` in an open session, or start a new `claude`.

## 0.9.16 (2026-12-24)

### Changed

- The picker always lists the newest version of each model family, as soon as Claude Code knows about it: you no longer
  have to run a model once before its button shows the new version.
- Older versions no longer take up buttons. One shows only while the session is on it; `/model <id>` still switches to any.

## 0.9.15 (2026-12-24)

### Changed

- A new version of a model family starts at the effort you saved for its older version: a session on Opus 5.6
  with nothing saved for it, where Opus 5.5 is saved at Medium, runs `/effort medium` once at start, and Claude Code
  then keeps that level for Opus 5.6. A level you set for the new version yourself is never changed, and switching
  model during a session changes nothing (the session's level carries over, as before).

## 0.9.14 (2026-11-17)

### Changed

- The picker's MODEL families come from Claude Code's own Model list in `/config`, so a new family shows up by itself.
  A family button shows the newest version you have run, else just the family name, and always switches to that
  family's newest model. Fable 5.2 now shows as itself instead of under a "Fable 5.1" label.

## 0.9.13 (2026-11-09)

### Fixed

- After `/clear` the status bar disappeared until the next reply, and Clean View was off for the cleared session:
  `/clear` wipes the plugin's session values and Claude Code starts no new session for it. Both now come back
  within a second.

## 0.9.12 (2026-11-05)

### Changed

- The working task's label ends in dots that count up, `Running a command.` `..` `...`, and start over every half
  second. They take three cells either way, so nothing after them moves.

## 0.9.11 (2026-11-05)

### Changed

- Clean View's working task shows a face that changes every 3 seconds, `\(^o^)/`, `(o_O)`, `(-_-) zzz` and five more,
  instead of the sliding `▱▱▰▰▰▱▱` bar: plain ASCII, which every terminal font draws one cell each, so it no longer
  looks uneven or runs into `Running a command…`. A task with helper agents keeps its `▰▱` count bar.

## 0.9.10 (2026-11-05)

### Changed

- Clean View's task bar is back to `▰▱`, as before 0.9.9.

## 0.9.8 (2026-11-05)

### Changed

- A space after the reset mark, so it no longer runs into the time: `↺ 3h 45m`, `↺ Fri`.

## 0.9.7 (2026-11-04)

### Changed

- Clean View hides Claude Code's working line (`· Razzmatazzing… (51s · ↓ 2.3k tokens)`) while the checklist card is
  open: the card's spinning mark, timer and activity line already say Claude is working. The line still shows when it
  carries a state message (such as compacting), when no card is open, and after `[ Details ]`.

## 0.9.6 (2026-10-27)

### Added

- Each limit shows when it resets: `Limit 5h ━━━╸─ 76% ↺1h 40m | Limit 7d ━━━━╸ 92% ↺Fri`. Within a day it counts
  down each minute; further out it names the weekday, in your time zone. The reset time turns red once the limit is
  used up. With plain icons it reads `resets 1h 40m`.

### Fixed

- `Limit 5h` disappeared when the 5-hour window reset while the session was idle: Claude Code stops reporting a
  window once it resets, until the next reply. The bar now shows that window as a fresh 100% instead of hiding it.

## 0.9.5 (2026-10-22)

### Fixed

- On Windows, typing `1` did not answer the fullscreen question: the digit landed in the prompt instead of pressing
  the button. Now `1` or `yes` (and `2` or `no`) sent with Enter answers it, and is not sent to Claude. While Claude
  is working the question is hidden, so a `1` you send then goes to Claude as usual.

## 0.9.4 (2026-10-22)

### Added

- On Windows' normal screen, a question above the prompt makes `⚙ Command` clickable with one key: type `1` and
  Claude Code switches to fullscreen (where clicks reach the button), `2` to keep typing `/statusbar`. It asks until
  answered, never while Claude works, and not over SSH. `/tui default` undoes it. See the README's Windows section.

### Fixed

- On a narrow screen, whole items wrap to the next line instead of every word breaking into its own column.
- On Windows the folder shows its name (`c4k-website`), not the whole path, and Clean View's `Editing <file>…`
  names the file.
- Clean View's activity line has a space after its bar (`▱▰▰▱ Running a command…`).
- Toasts no longer repeat `statusbar:`, and the Windows tip now says `CLAUDE_CODE_NO_FLICKER=1` makes the button
  clickable over SSH.

## 0.9.3 (2026-10-22)

### Added

- An Icons setting (`/plugin` → statusbar): `auto`, `emoji` or `plain`. `auto` draws the status bar as plain text
  on Windows, where many terminal fonts show its icons as boxes (`🌿 branch` → `branch`, `↻ 12k` → `cache 12k`).
  Once per install there, a tip suggests Windows Terminal or a Nerd Font, and `"tui": "fullscreen"` in
  `~/.claude/settings.json` to make `⚙ Command` clickable (not over SSH).

### Fixed

- `⚙ Command` could not be clicked where Claude Code does not pass clicks to plugins: its normal (non-fullscreen)
  screen, which Windows over SSH always uses, as do tmux and `CLAUDE_CODE_NO_FLICKER=0`. There the row now shows
  `⚙ /statusbar`: type `/statusbar` to open the picker. Fullscreen and the desktop app keep the button.

## 0.9.2 (2026-10-19)

### Added

- `↻` after `↓` on the status bar: input tokens read from the prompt cache, summed over the turns since the
  plugin loaded.

### Changed

- The context and usage-limit bars are thin and quieter: `━━━╸─` instead of `███░░`, still 5 cells long. A half
  cell (`╸`) shows each 10%, and only the filled part takes the green, yellow or red; the rest is dim.
- An idle session no longer redraws the status bar every second; it redraws when something on it changes (the
  timer once a minute). A working Clean View card still counts its seconds.
- The picker also lists models you have used (those with an effort saved in `modelSettings`), so a new model no
  longer waits for a statusbar release. They switch with `/model <id>`, so an older Opus stays that Opus.

### Fixed

- Untracked files are counted: `?3` after the staged and unstaged counts.
- A detached HEAD shows its short commit, `🌿 (a1b2c3d)`, instead of an empty branch.
- The status bar runs one `git status` per refresh instead of three git commands, gives up after 3 seconds on a
  slow filesystem (keeping the last branch and counts), and no longer takes git's index lock, so it cannot get in
  the way of your own `git add`.

## 0.9.1 (2026-10-09)

### Added

- MIT license.
- CI: GitHub Actions validates and tests the plugin on each push to `main` and each pull request.

### Changed

- The checklist tool is registered only while Clean View is on, so a session without it carries no extra tool.
  Turned off mid-session, the tool tells Claude its list was not shown instead of claiming it was.

### Fixed

- A note of Claude's that happened to be part of a line of a recent answer could show through Clean View. Hidden
  rows now show only when they fill whole lines of a final answer.
- `/effort` output with "cancel" anywhere in it was read as a cancel.
- Helper agents that had finished could stay `Running` on the Clean View card (`Waiting for 2 agents`) once Claude Code
  stopped listing them. An agent that leaves the list now keeps its last status, and counts as done if it was running.

## 0.9.0 (2026-10-08)

### Added

- The Clean View card says what Claude is doing, in plain words: `Reading files…`, `Running a command…`,
  `Editing register.tsx…`, `Starting helpers…`, `Looking things up…`, `Using figma…`. It labels the working task's
  bar, or stands in for `Working…` when Claude made no checklist.
- The finished card counts the files changed for the request, helper agents' edits included:
  `✓ 3 of 3 done · 2m · 4 files changed`.
- `[ Details ]` on the card shows Claude's hidden rows (tool calls, results, in-between notes) without switching
  Clean View off; `[ Hide details ]` hides them again, and the next request starts hidden.
- A dim trail line above each final answer, `✓ Fix the login bug · 3 of 3 done · 2m · 1 file changed`, so scrolling
  back shows what each request did. Answers from before a resumed session have none.
- Clean View's working task animates: its mark spins and a bar slides under it.
- Helper agents are listed under the task that was in progress when they started, one row each (`✓ Done`,
  `⠹ Running`, `✗ Failed`; past 5, `+N more`), and that task's bar shows how many have finished
  (`1 of 3 · 33%`). Tasks without agents get the sliding bar and no %, since nothing reports their progress.

### Changed

- Claude's checklist tool is in the prompt's tool list from the start, so Claude no longer loads it through
  ToolSearch before its first call.
- The `↳ 3 agents: 2 done, 1 running` line is replaced by those rows. Agents still running keep their rows under a
  task marked done.

### Fixed

- A turn that ends while background agents still run no longer collapses the card to `✓ 1 of 2 done · … still
  running`: the card stays open on the agents' rows with `Waiting for 3 agents · 12s`, and collapses to its done
  line once they all finish.
- Only a prompt you send opens a new card. A background agent reporting back (`<task-notification>`) or sending a
  message (`<agent-message …>`) no longer replaces the card with one of its own; the card of your request carries on.

## 0.8.1 (2026-10-06)

### Added

- Clean View counts Claude's helper agents on the card: `↳ 3 agents: 2 done, 1 running` under the working task
  (failures in red). A card closed while agents still run says `· 1 agent still running`, and it re-opens when they
  report back and Claude carries on.

## 0.8.0 (2026-10-06)

### Added

- **Clean View**, a toggle in the Command picker. It hides Claude's tool calls, results, code changes and in-between
  notes, and shows a live checklist card above the prompt (`Step 2 of 4`, each task Done / Working / Next / Up next)
  with Claude's final answer in the transcript. It stays on across sessions; row 1 shows `◐ Clean`. While on, Claude
  is asked to plan each request as tasks. Turn it off and every hidden row shows again.

## 0.7.2 (2026-10-06)

### Changed

- Row 2 is labeled and shorter: `Context █░░░░ 21% | Limit 5h ███░░ 76% | Limit 7d ████░ 92%`. Each bar is 5 blocks
  of 20% instead of 10 of 10%; the % beside it is still exact.
- The session timer shows minutes, then hours and minutes (`52m`, `3h 19m`), without seconds.

## 0.7.1 (2026-10-06)

### Fixed

- The picker is the small box above the prompt again. In 0.7.0 it opened as a full-height panel beside the
  transcript in the fullscreen layout. It closes on `✕`, the button again, `/statusbar`, or sending a message;
  Esc does not close it.

## 0.7.0 (2026-10-06)

### Added

- **Effort on row 1**, next to the model: `[Opus 5.5] high ⚙ Command`. Colored by cost: low gray, medium cyan,
  high yellow, xhigh orange, max red. Hidden until the session's effort is known.
- **Model and effort picker.** Press `⚙ Command` (or run `/statusbar`) for a small box above the prompt to switch
  model and effort. A model switches at once through `/config`'s Model setting and also becomes your default
  for new sessions, as `/model` does; when Claude Code needs to ask first, it runs `/model` instead. An effort
  runs `/effort` and also becomes that model's default effort, as typing `/effort` does. It closes on `✕`, the button again, or when you send a message.
- The status bar redraws as soon as the model or effort changes, instead of at the next turn.

### Changed

- The model name is colored by family: Opus magenta, Sonnet blue, Haiku green, Fable yellow. Other models
  stay cyan, as before.

## 0.6.0 (2026-10-06)

First public version. Two rows under the prompt: model, folder, git branch and changes; context fill,
5h and 7d quota left, tokens, cost, session time and last-turn growth. Requires Claude Code 2.1.290 or later.
