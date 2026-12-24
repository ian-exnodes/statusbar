/** A usage-limit window, how much of it is left (0 to 100), and when it resets: `1h 40m` within a day, else `Thu`. */
export type StatusQuota = { label: string; remaining: number; resets?: string }

/** A reasoning effort level, as /effort takes it. */
export type StatusEffort = 'low' | 'medium' | 'high' | 'xhigh' | 'max'

/** A task on the Clean View card, as Claude's task tools report it. */
export type CleanTaskStatus = 'pending' | 'in_progress' | 'completed'
export type CleanTask = { id: string; subject: string; status: CleanTaskStatus }
/** A helper agent on the card: the Agent call's description, and the task in progress when it started. */
export type CleanAgent = { id: string; description: string; taskId?: string }

/** The Clean View card for the current request. */
export type CleanChecklist = {
  title: string
  tasks: CleanTask[]
  startedAt: number
  /** Set when the turn completes. */
  endedAt?: number
  outcome?: 'answer' | 'stopped'
  /** Helper agents the main conversation started for this request. */
  agents?: CleanAgent[]
  /** What Claude is doing now, from its last tool call ("Editing register.tsx…"). */
  activity?: string
  /** Files edited or written for this request, once each. */
  files?: string[]
}

export type StatusFigures = {
  model: string
  /** The session's effort; absent until settings, /effort or a turn names one. */
  effort?: StatusEffort
  /** Clean View is on: row 1 shows ◐ Clean. */
  isClean?: boolean
  dir: string
  branch?: string
  staged: number
  modified: number
  /** Untracked files; an untracked folder counts once, as `git status` lists it. */
  untracked: number
  percent: number
  tokensIn: number
  tokensOut: number
  /** Input tokens the prompt cache served, summed over turns since install (same ceiling as tokensOut). */
  cacheRead: number
  usd: number
  ms: number
  /** Context tokens the last turn added (negative after a compaction); absent before a second turn. */
  turnDelta?: number
  /** 5h and 7d windows; empty off a Claude subscription or before the first reading. */
  quotas: StatusQuota[]
  /** The picker's models: a button per family from the /config Model row, then the session's own model when it is an older version. */
  models?: { id: string; label: string; alias?: string }[]
}

declare module 'claude-code' {
  interface PluginState {
    'statusbar': {
      figures: StatusFigures | null
      tokensOut: number
      cacheRead: number
      lastTurnTokens: number | null
      turnDelta: number | null
      effort: StatusEffort | null
      isPickerOpen: boolean
      cleanView: boolean
      checklist: CleanChecklist | null
      finals: string[]
      showNotes: boolean
      nextCard: string | null
      trails: { answer: string; line: string }[]
      agentStatus: Record<string, string>
      frame: number
    }
  }
}
