# statusbar

A Claude Code plugin (a "mod") that draws a colored, live status line under the prompt input:

```
[Opus 5.5] high [ ⚙ Command ] | 📁 main-2 | 🌿 main +1~2
Context ━──── 21% | Limit 5h ━━━╸─ 76% ↺ 1h 40m | Limit 7d ━━━━╸ 92% ↺ Thu | ↑ 208.1k ↓ 36.8k ↻ 1.2M | $5.79 | ⏱️ 52m | ▲ +21.4k last turn
```

It sits below the prompt, under Claude Code's own mode line (`▸▸ bypass permissions on …`).

## Requirements

- **Claude Code 2.1.290 or later** (check with `claude --version`). Older versions, such as 2.1.241, install the plugin and list it as enabled but show nothing, because they can't run plugin function hooks. Run `claude update`; if it stays on an older version, set the auto-update channel to **latest** in `/config` and update again.
- `git` on your `PATH` (for the branch and change counts)
- Tested on macOS. Windows support is new (see [Windows](#windows) for the one-key setup that makes `⚙ Command`
  clickable) and has not yet been checked on a real Windows machine.

## Install

At the prompt of a Claude Code session:

```
/plugin install statusbar --marketplace ian-exnodes/statusbar
```

Answer `y` to add the marketplace, then pick the **user** scope so it runs in every session.

Or from a terminal:

```bash
claude plugin marketplace add ian-exnodes/statusbar
claude plugin install statusbar@ian-exnodes
```

A session that was already open picks it up after `/reload-plugins`, or start a new `claude`.

### Update

```bash
claude plugin marketplace update ian-exnodes
claude plugin update statusbar@ian-exnodes
```

What changed in each version: [CHANGELOG.md](CHANGELOG.md). To be notified of new versions, **Watch → Custom → Releases** on this repo.

### Uninstall

```bash
claude plugin uninstall statusbar
claude plugin marketplace remove ian-exnodes
```

## What each number means

### Row 1: where you are

| Shown | Meaning |
|---|---|
| `[Opus 5.5]` | The model this session runs on, colored by family: Opus magenta, Sonnet blue, Haiku green, Fable yellow. Other models are cyan. |
| `high` | The session's reasoning effort, colored by cost: low gray, medium cyan, high yellow, xhigh orange, max red. Hidden until known. |
| `[ ⚙ Command ]` | A button: opens the model and effort picker. Clicks only reach it in Claude Code's fullscreen layout; on the main screen (including Windows over SSH) the row shows `⚙ /statusbar` instead: type `/statusbar`. |
| `📁 main-2` | The last folder of the session's working directory. |
| `🌿 main` | The current git branch. Hidden outside a git repo. |
| `+1` (green) | Files with **staged** changes. |
| `~2` (yellow) | Files with **unstaged** changes to tracked files, conflicts included. |
| `?3` (dim) | **Untracked** files; an untracked folder counts once. |
| `🌿 (a1b2c3d)` | A detached HEAD shows its short commit in parentheses. |

### Row 2: what the session is using

| Shown | Meaning |
|---|---|
| `Context ━──── 21%` | **Context window fill.** Each thin cell is 20% and a half cell (`╸`) 10%, rounded down; the % is exact. Only the filled part is colored. It goes **up** as the conversation grows. Green below 70%, yellow from 70%, red from 90%. Near full, Claude Code compacts the conversation. |
| `Limit 5h ━━━╸─ 76% ↺ 1h 40m` | **5-hour usage limit left, and when it resets.** It goes **down** as you work. Green above 30%, yellow at 30% or less, red at 10% or less (the opposite of the context bar). `↺` counts down to the reset (gray, or red once the limit is used up). |
| `Limit 7d ━━━━╸ 92% ↺ Thu` | **Weekly (7-day) usage limit left.** Same bar and colors as the 5h one. `↺` names the day it resets, in your time zone, or counts down once it is less than a day away. |
| `↑ 208.1k` (cyan) | Input tokens the latest model response read: the whole conversation, system prompt and tools. This is what fills the context bar. |
| `↓ 36.8k` (yellow) | Output tokens the model has written, summed over every turn since the plugin loaded in this session. |
| `↻ 1.2M` (green) | Input tokens read from the prompt cache, summed over every turn since the plugin loaded in this session. |
| `$5.79` (magenta) | Estimated cost of the session at API list prices. On a Claude subscription you are not billed this; it shows how much usage the session represents. |
| `⏱️ 52m` | Time since the session started, in minutes, then hours and minutes (`3h 19m`) (a resumed session counts from its first launch). |
| `▲ +21.4k last turn` (gray) | How much the context grew during the last turn: context size now minus after the turn before. `▼ -N` means it shrank, for example after a compaction. The first turn of a new session counts from an empty context. |

The 5h and 7d bars appear only on a Claude subscription, once Claude Code has received its first limit reading. Other sessions (API key, gateways) show the line without them. When a window resets while the session is idle, Claude Code stops reporting it until the next reply; the bar then shows that window as a fresh 100%, without a `↺`.

### Picker

Press `⚙ Command` (or run `/statusbar`) to open a small box above the prompt:

    MODEL   Haiku 5.5  Sonnet 5.6  Opus 5.6  Fable 5.2   ✕
    EFFORT  Low  Medium  High  Xhigh  Max

The MODEL row lists the newest version of each family. The families come from Claude Code's own Model list in `/config`,
and the version numbers from the model list Claude Code keeps in `~/.claude.json`, so a new model shows up by itself,
before you have run it. If that list can't be read, a button shows the newest version you have run, or just the family
name (`Opus`). A family button always switches to that family's newest model.

Older versions are not listed. If the session is on one (after `/model claude-opus-5-5`, say), it gets its own button until you switch away.

The current model and effort are highlighted. A model is set through `/config`'s Model setting, which switches
at once and, like `/model`, also makes it your default for new sessions. When Claude Code needs to ask first (in a
long conversation, where the new model reads the whole conversation again, or Fable's one-time consent), the picker
runs `/model` instead and you answer its question; cancel and nothing changes. An effort runs `/effort`: it applies to
the session at once and also becomes that model's default effort for new sessions, as typing `/effort` does.
Claude Code prints nothing for it in the transcript; the status bar shows the new level. When a session starts on a new version of a family with no effort saved for it (Opus 5.6 after Opus 5.5), the plugin runs `/effort` once with the level saved for the family's newest older version, so your level follows the family. Clicks only reach the button in Claude Code's fullscreen layout. On the main screen (including Windows over SSH) the row shows `⚙ /statusbar`: type `/statusbar` to open the picker. It closes on `✕`, pressing `⚙ Command` again, `/statusbar`, or when you send a message. Esc does not close it: Claude Code does not pass Esc to a plugin's box above the prompt.

### Clean View

Turn it on in the picker (`CLEAN VIEW  Off  On`); it stays on across sessions until you turn it off, and row 1
shows `◐ Clean`. Claude's tool calls, their results, code changes and its in-between notes are hidden; you see your
request, a checklist card above the prompt, and Claude's final answer:

    ╭──────────────────────────────────────────────────╮
    │ ✧ Build a weather dashboard for New… [ Details ] │
    │ Step 2 of 4   ▓▓▓▓▓░░░░░░░░░░░░░░░               │
    │ ✓ Pick the page style and layout          Done   │
    │ ◐ Check how the page gets live weather Working   │
    │   (^_^)     Looking things up…                   │
    │ ○ Build the weather dashboard             Next   │
    │ ○ Publish it and share the link        Up next   │
    ╰──────────────────────────────────────────────────╯

While it is on, Claude is asked to break each request into a few tasks first, so the card has a list. When Claude
finishes, the card reads `✓ 4 of 4 done · 3m · 2 files changed` until your next request, and a dim line above the
answer keeps the same summary in the transcript. The working task's mark spins and a face under it changes every 3 seconds
(`\(^o^)/`, `(o_O)`, `(-_-) zzz`) beside what Claude is doing (`Reading files…`, `Running a command…`, `Editing register.tsx…`), so you can see it is still busy.
While the card is open, Claude Code's own working line (`· Razzmatazzing… (51s · ↓ 2.3k tokens)`) is hidden, since
the card already says the same; it still shows when it carries a state such as compacting, and when no card is open.
`[ Details ]` shows the hidden rows for a look inside, and `[ Hide details ]` hides them again. When Claude starts helper agents, they join the task in progress:
the face becomes a bar, a real count of the agents that finished (`▰▰▰▰▱▱▱▱▱▱▱▱ 1 of 3 · 33%`), with a row for each agent
(`✓ Done`, `⠹ Running`, `✗ Failed` in red; past 5, `+3 more`). A task without agents never shows a %, because
nothing reports how far along it is. If any agents are still running when Claude
answers, the card says so, and it re-opens when they report back and Claude carries on. Permission prompts, Claude's questions to you,
and Claude Code's notices are never hidden. Nothing is deleted: turn Clean View off and every hidden row shows again.

**What you don't see.** Commands and file edits that your permission settings allow without asking run with no row
on screen; only permission prompts reach you. Until you click `[ Details ]`, the trace is the card's activity line
(`Running a command…`, `Editing register.tsx…`) and the files-changed count. If you rely on watching each command,
for example with bypass permissions or broad allow rules, keep Clean View off or open Details.

## Windows

statusbar works on Windows with no setup beyond install. This is what to expect, and what to do when something looks off.

### 1. Install or update

Run the commands under [Install](#install), or [Update](#update) if you already have it, then start a new `claude`.

### 2. Make `⚙ Command` clickable (one key)

Claude Code passes mouse clicks to plugins only in its **fullscreen** layout. On its normal screen, statusbar shows
`/statusbar` where the button would be, and a question appears above the prompt:

```
statusbar: make Command clickable? This switches Claude Code to fullscreen (/tui default undoes it). Type 1 or 2 and press Enter.
1: Yes   2: No
```

- Type **`1`** (or `yes`) and press Enter: Claude Code switches to fullscreen and `[ Command ]` becomes a button you can click.
  Nothing to restart.
- Type **`2`** (or `no`) and press Enter: nothing changes; type `/statusbar` and press Enter whenever you want the picker.

Your answer is not sent to Claude. The question shows until you answer it, then never again. It stays away while
Claude is working, so a `1` you send then goes to Claude as usual.

Change your mind later:

| To | Type |
|---|---|
| turn fullscreen on | `/tui fullscreen` |
| go back to the normal screen | `/tui default` |
| open the picker without clicking | `/statusbar` |

Prefer to set it by hand? Add `"tui": "fullscreen"` to `%USERPROFILE%\.claude\settings.json` and start a new
`claude`.

**Over SSH** to a Windows machine, Claude Code keeps fullscreen off whatever `tui` says, so there is no question. To
force it, set the variable once in PowerShell and open a new terminal (Claude Code turns it off there because the
screen can redraw badly):

```powershell
setx CLAUDE_CODE_NO_FLICKER 1
```

Or keep typing `/statusbar`.

### 3. Icons show as empty boxes

Many Windows terminal fonts have no glyph for `⚙ 📁 🌿 ↻ ⏱️`. With the **Icons** option (`/plugin` → statusbar →
Icons) on its default, `auto`, Windows gets plain text instead:

```
[Opus 5.5] high Command | c4k-website | main ~2
Context ━──── 21% | Limit 5h ━━━╸─ 76% resets 1h 40m | ↑ 208.1k ↓ 36.8k cache 1.2M | $5.79 | 52m
```

- `auto` (default): plain text on Windows, icons elsewhere.
- `emoji`: always the icons.
- `plain`: never the icons.

To get the icons, run Claude Code in [Windows Terminal](https://aka.ms/terminal) (its Cascadia font falls back to
Segoe UI Emoji) or set your terminal's font to a [Nerd Font](https://www.nerdfonts.com/), then set Icons to `emoji`.
Claude Code's own symbols, such as `⏵⏵` before "auto mode on", need such a font too; statusbar can't change them.

A one-time toast on Windows says this too.

### 4. A narrow window

When a row doesn't fit, whole items move to the next line (`Limit 5h ━━━╸─ 76% |` stays together). Widen the
window to get each row back on one line.

## When it updates

- Every second: context %, quotas, `↑`, `$`, the timer, and the model.
- At session start and after each turn: model, folder, git branch and counts, `↓`, `↻`, and `last turn`.
- Right after `/model` or `/effort`, typed or picked: model and effort.

## Your own status line

If you already have a `statusLine` command in `~/.claude/settings.json`, it keeps showing. The plugin can't turn it off. To keep only this one, remove `statusLine` from your settings, or make your script print nothing.

## What it runs

Read-only git commands in the session's folder (`git branch --show-current`, `git diff --numstat`, `git diff --cached --numstat`). It makes no network calls.

- **What it reads:** `~/.claude.json`, for the names of the newest models only. Nothing else in that file is kept or sent anywhere.
- **What it writes:** your Clean View on/off choice, in the plugin's own store under your Claude Code configuration folder. Nothing else.
- **The picker:** when you pick, it changes `/config`'s Model setting or runs `/model` or `/effort`, as you would.
- **A tool for Claude:** while Clean View is on, the session gets one tool from this plugin, `mcp__statusbar__checklist`, which Claude uses to send its plan to the Clean View card. It only reads the list it is given. It sits in Claude's tool list from the start, which adds its short description to each request. With Clean View off at session start it is not registered at all; turned off mid-session, it stays listed until the next session and answers Claude that the list was not shown.
- **With Clean View on:** it attaches a short note to each of your prompts, which only Claude reads, asking it to plan the request with that tool.

## Develop

```bash
claude plugin validate .
claude plugin test .
claude --plugin-dir .
```

GitHub Actions runs `validate` and `test` on each push to `main` and each pull request (`.github/workflows/test.yml`).

`.claude-plugin/types/` is generated by Claude Code on each machine and is git-ignored.

## License

MIT. See [LICENSE](LICENSE).
