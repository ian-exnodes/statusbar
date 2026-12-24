import type { StatusEffort, StatusFigures, StatusQuota } from '../types'

// Same colors as ~/.claude/statusline.sh
// isPicker: drawn as the button that opens the model and effort picker
export type Segment = { text: string; color?: string; isPicker?: true }

const capital = (name: string) => `${name.charAt(0).toUpperCase()}${name.slice(1)}`

// claude-opus-5-5 → Opus 5.5; anything else shown as is
export const prettyModel = (id: string) => {
  const [, name, major, minor] = /^claude-([a-z]+)-(\d+)-(\d+)/.exec(id) ?? []
  return name ? `${capital(name)} ${major}.${minor}` : id
}

export const EFFORTS: readonly StatusEffort[] = ['low', 'medium', 'high', 'xhigh', 'max']

const FAMILY_COLORS: Record<string, string> = { opus: 'magenta', sonnet: 'blue', haiku: 'green', fable: 'yellow' }

// opus, sonnet…: also the alias /config's Model row takes. Not anchored, so a Bedrock or Vertex id
// (us.anthropic.claude-opus-…) still finds its family
export const family = (id: string) => /claude-([a-z]+)-\d/.exec(id)?.[1]

export const modelColor = (id: string) => FAMILY_COLORS[family(id) ?? ''] ?? 'cyan'

const EFFORT_COLORS: Record<StatusEffort, string> = {
  low: 'subtle', medium: 'cyan', high: 'yellow', xhigh: '#ff8700', max: 'red',
}

export const effortColor = (level: StatusEffort) => EFFORT_COLORS[level]

// From settings, /effort's argument or turn.step: 'auto', '' or a number is not a level to show
export const parseEffort = (value: unknown): StatusEffort | undefined => {
  const level = typeof value === 'string' ? value.trim().toLowerCase() : ''
  return EFFORTS.find(e => e === level)
}

export const sameModel = (a: string, b: string) => prettyModel(a) === prettyModel(b)

export type EffortSettings = { effortLevel?: unknown; modelSettings?: Record<string, { effortLevel?: unknown } | undefined> }

// The level a session starts at: interactive /effort saves it per model (modelSettings), older settings keep one.
// After the start, the session's level carries across a model switch, so this is read only until one is known
export const defaultEffort = (settings: EffortSettings, model: string) =>
  parseEffort(settings.modelSettings?.[model]?.effortLevel) ?? parseEffort(settings.effortLevel)

// /effort saves a level per id, so a family's new version starts at the default: the level of the newest older
// version with one saved carries over. Any effortLevel of its own, auto included, means it has been set already
export const inheritedEffort = (settings: EffortSettings, model: string): StatusEffort | undefined => {
  const fam = model.startsWith('claude-') ? family(model) : undefined
  const saved = settings.modelSettings ?? {}
  const bare = model.replace(/\[[^\]]*\]$/, '')
  if (!fam || saved[model]?.effortLevel !== undefined || saved[bare]?.effortLevel !== undefined) return undefined
  return Object.keys(saved)
    .filter(id => id.startsWith('claude-') && family(id) === fam && version(id) < version(model))
    .sort((a, b) => version(b) - version(a))
    .map(id => parseEffort(saved[id]?.effortLevel))
    .find(level => level !== undefined)
}

// A button's alias is the family /model takes; an older-version slot has none
export type PickerModel = { id: string; label: string; alias?: string }

// family → newest id seen in a session
export type SeenModels = Record<string, string>

// The families /config's Model row can offer: known ones first in a fixed order
export const FAMILIES: readonly string[] = ['haiku', 'sonnet', 'opus', 'fable']

// ponytail: 6 fit one picker row at 120 columns; a wider list would need a second row
const PICKER_MAX = 6

// 4-5 → 4.05, 4-1-20250805 → 4.01, 4-20250514 → 4: orders ids of a family newest first
const version = (id: string) => {
  const [, major = '0', minor = '0'] = /claude-[a-z]+-(\d+)(?:-(\d{1,2}))?(?!\d)/.exec(id) ?? []
  return Number(major) + Number(minor) / 100
}

// The Model row's bare names (sonnet, opus…) are the families; default, best and *plan are modes, [1m] is a variant
export const familiesFrom = (options: readonly string[] | undefined): string[] => {
  const names = (options ?? []).filter(o => /^[a-z]+$/.test(o) && o !== 'default' && o !== 'best' && !o.endsWith('plan'))
  const out = [...FAMILIES.filter(f => names.includes(f)), ...new Set(names.filter(o => !FAMILIES.includes(o)))]
  return out.length ? out : [...FAMILIES]
}

// A new map when id is a Claude id newer than the one kept for its family, else undefined (nothing to save)
export const withSeen = (seen: SeenModels, id: string): SeenModels | undefined => {
  const fam = id.startsWith('claude-') ? family(id) : undefined
  const old = fam && seen[fam]
  return fam && (!old || version(id) > version(old)) ? { ...seen, [fam]: id } : undefined
}

// The newest id per family in ~/.claude.json, from the price list Claude Code keeps there and updates by itself.
// That file is Claude Code's own and undocumented: anything unexpected in it reads as nothing known
export const latestFrom = (claudeJson: string): SeenModels => {
  try {
    const list: unknown = JSON.parse(claudeJson)?.additionalModelCostsCache
    if (typeof list !== 'object' || list === null) return {}
    return Object.keys(list).reduce<SeenModels>((seen, id) => withSeen(seen, id) ?? seen, {})
  } catch {
    return {}
  }
}

// One button per family, labelled by the newest id known (Claude Code's list, seen, modelSettings, the session's
// model), else its name. Aliases, 'default' and other vendors' ids have no claude-<family>-<n>.
// An older version gets a slot only while the session is on it, so the picker can highlight it
export const pickerModels = (settings: EffortSettings, current?: string, families: readonly string[] = FAMILIES, ...seen: SeenModels[]): PickerModel[] => {
  const known = [...Object.keys(settings.modelSettings ?? {}), ...seen.flatMap(s => Object.values(s)), ...(current ? [current] : [])]
  const newest = known.reduce<SeenModels>((best, id) => withSeen(best, id) ?? best, {})
  const found: PickerModel[] = families.map(fam => {
    const id = newest[fam]
    return { id: id ?? fam, label: id ? prettyModel(id) : capital(fam), alias: fam }
  })
  const shown = found.slice(0, PICKER_MAX)
  if (!current?.startsWith('claude-') || !family(current) || shown.some(m => sameModel(m.id, current))) return shown
  const own = found.find(m => sameModel(m.id, current)) ?? { id: current, label: prettyModel(current) }
  return [...shown.slice(0, PICKER_MAX - 1), own]
}

// turn.step fires for subagents too, and an agent may run at its own effort: only the main loop's counts
export const mainEffort = (step: { effort?: unknown; agentId?: string }) =>
  step.agentId === undefined ? parseEffort(step.effort) : undefined

// After /effort ran: a cancelled confirm reads "Kept …" (as /model's does) or "… cancelled" and changed nothing
export const effortFromCommand = (args: string, output: string) =>
  /^Kept\b|\bcancell?ed\b/i.test(output.trim()) ? undefined : parseEffort(args)

export const tokens = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : `${n}`

export const turnDelta = (n: number) =>
  `${n < 0 ? '▼ -' : '▲ +'}${tokens(Math.abs(n))} last turn`

export const barColor = (percent: number) =>
  percent >= 90 ? 'red' : percent >= 70 ? 'yellow' : 'green'

// Mirror of barColor: a quota warns as what is left runs out
export const quotaColor = (remaining: number) =>
  remaining <= 10 ? 'red' : remaining <= 30 ? 'yellow' : 'green'

// 5 thin cells of 20%, ╸ for a half cell (10%), rounded down, so row 2 stays short; the % beside it is exact.
// Only the filled part takes the status color
export const meter = (percent: number, color: string): Segment[] => {
  const halves = Math.max(0, Math.min(10, Math.floor(percent / 10)))
  const filled = '━'.repeat(Math.floor(halves / 2)) + (halves % 2 ? '╸' : '')
  const empty = '─'.repeat(5 - Math.ceil(halves / 2))
  return [...(filled ? [{ text: filled, color }] : []), ...(empty ? [{ text: empty, color: 'subtle' }] : [])]
}

const duration = (ms: number) => {
  const mins = Math.floor(ms / 60_000)
  return mins < 60 ? `${mins}m` : `${Math.floor(mins / 60)}h ${mins % 60}m`
}

const LABELS: Record<string, string> = { five_hour: '5h', seven_day: '7d' }

// Within a day a countdown, like the session timer; further out the weekday, in the person's time zone
const resetsIn = (at: number, now: number) =>
  at - now < 86_400_000 ? duration(at - now + 59_999) : new Date(at).toLocaleDateString('en-US', { weekday: 'short' })

// The engine stops reporting a window once it resets, until the next reply: on a subscription (either window
// present) a missing or already-reset one is a fresh window, 100% left, not a reason to hide it
// ponytail: a window the engine drops mid-life would also read 100%; keep the last reading if that ever happens
export const quotas = (limits: readonly { kind: string; percentUsed: number; resetsAt?: string }[], now: number): StatusQuota[] => {
  if (!limits.some(l => LABELS[l.kind])) return []
  return Object.entries(LABELS).map(([kind, label]) => {
    const l = limits.find(l => l.kind === kind)
    const at = Date.parse(l?.resetsAt ?? '')
    if (!l || at <= now) return { label, remaining: 100 }
    return { label, remaining: Math.max(0, Math.floor(100 - l.percentUsed)), ...(Number.isFinite(at) ? { resets: resetsIn(at, now) } : {}) }
  })
}

// --no-optional-locks: a plain status refreshes .git/index and can leave the person's own git add facing index.lock
export const GIT_STATUS = ['git', '--no-optional-locks', 'status', '--porcelain=v2', '--branch'] as const
// A slow filesystem stalls the turn hook no longer than this
export const GIT_TIMEOUT_MS = 3000

export type GitFigures = { branch: string; staged: number; modified: number; untracked: number }

// 1/2 = changed/renamed (XY: index, worktree; '.' unchanged), u = conflict (unstaged work), ? = untracked
export const parseGitStatus = (stdout: string): GitFigures => {
  let head = ''
  let oid = ''
  const n = { staged: 0, modified: 0, untracked: 0 }
  for (const line of stdout.split('\n')) {
    if (line.startsWith('# branch.head ')) head = line.slice('# branch.head '.length)
    else if (line.startsWith('# branch.oid ')) oid = line.slice('# branch.oid '.length)
    else if (line[0] === '?') n.untracked++
    else if (line[0] === 'u') n.modified++
    else if (line[0] === '1' || line[0] === '2') {
      if (line[2] !== '.') n.staged++
      if (line[3] !== '.') n.modified++
    }
  }
  return { branch: head === '(detached)' ? `(${oid.slice(0, 7)})` : head, ...n }
}

// isPlain: words for the icons, for terminal fonts that draw them as boxes (Windows)
export const rows = (f: StatusFigures, isPlain = false): Segment[][] => {
  const icon = (glyph: string) => isPlain ? '' : `${glyph} `
  const git: Segment[] = f.branch === undefined ? [] : [
    { text: ` | ${icon('🌿')}${f.branch} ` },
    ...(f.staged ? [{ text: `+${f.staged}`, color: 'green' }] : []),
    ...(f.modified ? [{ text: `~${f.modified}`, color: 'yellow' }] : []),
    ...(f.untracked ? [{ text: `?${f.untracked}`, color: 'subtle' }] : []),
  ]

  return [
    [
      { text: `[${prettyModel(f.model)}]`, color: modelColor(f.model) },
      ...(f.effort ? [{ text: ` ${f.effort}`, color: effortColor(f.effort) }] : []),
      { text: ' ' },
      { text: `${icon('⚙')}Command`, isPicker: true },
      ...(f.isClean ? [{ text: ` ${icon('◐')}Clean`, color: 'green' }] : []),
      { text: ` | ${icon('📁')}${f.dir.split(/[\\/]/).pop()}` },
      ...git,
    ],
    [
      { text: 'Context ' },
      ...meter(f.percent, barColor(f.percent)),
      { text: ` ${f.percent}% | ` },
      ...f.quotas.flatMap(q => [
        { text: `Limit ${q.label} ` },
        ...meter(q.remaining, quotaColor(q.remaining)),
        { text: ` ${q.remaining}%` },
        // Red once the window is used up: then when it resets is what matters
        ...(q.resets ? [{ text: ` ${isPlain ? 'resets ' : '↺ '}${q.resets}`, color: q.remaining <= 0 ? 'red' : 'subtle' }] : []),
        { text: ' | ' },
      ]),
      { text: `↑ ${tokens(f.tokensIn)}`, color: 'cyan' },
      { text: ' ' },
      { text: `↓ ${tokens(f.tokensOut)}`, color: 'yellow' },
      { text: ' ' },
      { text: `${isPlain ? 'cache' : '↻'} ${tokens(f.cacheRead)}`, color: 'green' },
      { text: ' | ' },
      { text: `$${f.usd.toFixed(2)}`, color: 'magenta' },
      { text: ` | ${icon('⏱️')}${duration(f.ms)}` },
      ...(f.turnDelta === undefined ? [] : [{ text: ' | ' }, { text: turnDelta(f.turnDelta), color: 'subtle' }]),
    ],
  ]
}

// What the person sees is all that counts: the timer shows minutes, so a second that changes nothing drawn is no change
// A row's items, each ending after its " | ": drawn unshrunk in a wrapping row, a narrow screen moves a whole
// item to the next line instead of squeezing every segment into a column of broken words
export const chunks = (row: Segment[]): Segment[][] => {
  const out: Segment[][] = [[]]
  for (const s of row) {
    for (const piece of s.text.split(/(?<= \| )/)) {
      out.at(-1)!.push({ ...s, text: piece })
      if (piece.endsWith(' | ')) out.push([])
    }
  }
  return out.filter(c => c.length)
}

export const sameRows =(a: StatusFigures, b: StatusFigures) => JSON.stringify(rows(a)) === JSON.stringify(rows(b))
