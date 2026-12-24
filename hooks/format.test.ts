import { describe, expect, test } from 'claude-code/testing'

import { FAMILIES, barColor, chunks, defaultEffort, inheritedEffort, latestFrom, meter, effortColor, effortFromCommand, familiesFrom, family, mainEffort, modelColor, parseEffort, parseGitStatus, pickerModels, prettyModel, quotaColor, quotas, rows, sameModel, sameRows, tokens, withSeen } from './format'

const base = { model: 'claude-opus-5-5', dir: '/x/main-2', branch: 'main', staged: 1, modified: 2, untracked: 3,
  percent: 37, tokensIn: 45_230, tokensOut: 1_200, cacheRead: 38_100, usd: 1.234, ms: 125_000, quotas: [] }
const plain = (r: { text: string }[]) => r.map(s => s.text).join('')
const colorOf = (r: { text: string; color?: string }[], text: string) => r.find(s => s.text.includes(text))?.color

describe('statusbar rows', () => {

  test('a Windows path shows only its last folder', async () => {
    expect(plain(rows({ ...base, dir: 'D:\\c4k-website-2026\\c4k-website' })[0]!)).toContain('| 📁 c4k-website |')
  })

  test('a row splits into whole items after each " | ", so a narrow screen wraps items, not words', async () => {
    const row = rows({ ...base, quotas: [{ label: '5h', remaining: 94 }] })[1]!
    const items = chunks(row)
    expect(items.map(plain)).toEqual([
      'Context ━╸─── 37% | ', 'Limit 5h ━━━━╸ 94% | ', '↑ 45.2k ↓ 1.2k ↻ 38.1k | ', '$1.23 | ', '⏱️ 2m'])
    expect(items.flat().map(s => s.text).join('')).toBe(plain(row))
    expect(colorOf(items[2]!, '↑')).toBe('cyan')
    const first = chunks(rows(base)[0]!)
    expect(first[0]!.some(s => s.isPicker)).toBe(true)
    expect(first.map(plain).at(-1)).toBe('🌿 main +1~2?3')
  })
  test('model ids read the way the old statusline.sh showed them', async () => {
    expect(prettyModel('claude-opus-5-5')).toBe('Opus 5.5')
    expect(prettyModel('claude-haiku-4-5-20251001')).toBe('Haiku 4.5')
    expect(prettyModel('some-gateway-model')).toBe('some-gateway-model')
  })

  test('token counts shorten to k and M', async () => {
    expect(tokens(999)).toBe('999')
    expect(tokens(45_230)).toBe('45.2k')
    expect(tokens(1_250_000)).toBe('1.3M')
  })

  test('the bar warns as the context window fills', async () => {
    expect(barColor(69)).toBe('green')
    expect(barColor(70)).toBe('yellow')
    expect(barColor(90)).toBe('red')
  })

  test('two rows with the statusline.sh text and colors', async () => {
    const [top = [], bottom = []] = rows(base)
    expect(plain(top)).toBe('[Opus 5.5] ⚙ Command | 📁 main-2 | 🌿 main +1~2?3')
    expect(colorOf(top, '?3')).toBe('subtle')
    expect(plain(bottom)).toBe('Context ━╸─── 37% | ↑ 45.2k ↓ 1.2k ↻ 38.1k | $1.23 | ⏱️ 2m')
    expect(colorOf(top, 'Opus')).toBe('magenta')
    expect(colorOf(top, '+1')).toBe('green')
    expect(colorOf(top, '~2')).toBe('yellow')
    expect(colorOf(bottom, '↑')).toBe('cyan')
    expect(colorOf(bottom, '↓')).toBe('yellow')
    expect(colorOf(bottom, '↻')).toBe('green')
    expect(colorOf(bottom, '$')).toBe('magenta')
  })

  test('last turn shows context growth, and shrinkage after a compaction', async () => {
    const [, bottom = []] = rows({ ...base, turnDelta: 98_300 })
    expect(plain(bottom)).toContain(' | ▲ +98.3k last turn')
    const [, shrunk = []] = rows({ ...base, turnDelta: -120_000 })
    expect(plain(shrunk)).toContain('▼ -120.0k last turn')
    const [, first = []] = rows(base)
    expect(plain(first)).not.toContain('last turn')
  })

  test('quota bars show what is left, warning as it runs out (opposite of the context bar)', async () => {
    expect(quotaColor(31)).toBe('green')
    expect(quotaColor(30)).toBe('yellow')
    expect(quotaColor(10)).toBe('red')
    expect(quotas([
      { kind: 'five_hour', percentUsed: 23.5 },
      { kind: 'seven_day', percentUsed: 8 },
      { kind: 'spend_limit', percentUsed: 50 },
    ], 0)).toEqual([{ label: '5h', remaining: 76 }, { label: '7d', remaining: 92 }])
    expect(quotas([{ kind: 'five_hour', percentUsed: 104 }, { kind: 'seven_day', percentUsed: 8 }], 0))
      .toEqual([{ label: '5h', remaining: 0 }, { label: '7d', remaining: 92 }])
    // The 5h window reset while idle: the engine reports only 7d until the next reply
    expect(quotas([{ kind: 'seven_day', percentUsed: 16 }], 0)).toEqual([{ label: '5h', remaining: 100 }, { label: '7d', remaining: 84 }])
    // Off a subscription, or a gateway's spend limit only: no Limit items
    expect(quotas([], 0)).toEqual([])
    expect(quotas([{ kind: 'spend_limit', percentUsed: 50 }], 0)).toEqual([])

    const [, bottom = []] = rows({ ...base, quotas: [{ label: '5h', remaining: 76 }, { label: '7d', remaining: 8 }] })
    expect(plain(bottom)).toBe('Context ━╸─── 37% | Limit 5h ━━━╸─ 76% | Limit 7d ───── 8% | ↑ 45.2k ↓ 1.2k ↻ 38.1k | $1.23 | ⏱️ 2m')
    expect(colorOf(bottom, '━━━╸')).toBe('green')
  })

  test('each limit shows when it resets: a countdown within a day, else the weekday', async () => {
    const now = Date.parse('2026-10-27T07:30:00Z')
    const limits = [
      { kind: 'five_hour', percentUsed: 100, resetsAt: '2026-10-27T09:10:00Z' },
      // Noon UTC: the same Friday in any time zone from UTC-11 to UTC+11
      { kind: 'seven_day', percentUsed: 8, resetsAt: '2026-10-30T12:00:00Z' },
    ]
    const q = quotas(limits, now)
    expect(q).toEqual([{ label: '5h', remaining: 0, resets: '1h 40m' }, { label: '7d', remaining: 92, resets: 'Fri' }])
    // Seconds left round up, so a window never reads 0m before it resets
    expect(quotas([{ ...limits[0]!, resetsAt: '2026-10-27T07:30:30Z' }, limits[1]!], now)[0]!.resets).toBe('1m')
    // Past its reset the window is fresh again, until the next reply brings its new reading
    expect(quotas([{ ...limits[0]!, resetsAt: '2026-10-27T07:00:00Z' }, limits[1]!], now)[0]).toEqual({ label: '5h', remaining: 100 })
    // No reset time from the engine: no ↺
    expect(quotas([{ kind: 'seven_day', percentUsed: 8 }], now)[1]).toEqual({ label: '7d', remaining: 92 })

    const [, bottom = []] = rows({ ...base, quotas: q })
    expect(plain(bottom)).toContain('| Limit 5h ───── 0% ↺ 1h 40m | Limit 7d ━━━━╸ 92% ↺ Fri | ')
    expect(colorOf(bottom, '↺ 1h')).toBe('red')
    expect(colorOf(bottom, '↺ Fri')).toBe('subtle')
    expect(chunks(bottom).map(plain)[1]).toBe('Limit 5h ───── 0% ↺ 1h 40m | ')
    expect(plain(rows({ ...base, quotas: q }, true)[1]!)).toContain('92% resets Fri | ')
  })

  test('bars are 5 thin cells, a half cell per 10%, the filled part in the status color', async () => {
    expect(meter(37, 'green')).toEqual([{ text: '━╸', color: 'green' }, { text: '───', color: 'subtle' }])
    expect(meter(95, 'red').map(s => s.text).join('')).toBe('━━━━╸')
    expect(meter(100, 'red')).toEqual([{ text: '━━━━━', color: 'red' }])
    expect(meter(0, 'green')).toEqual([{ text: '─────', color: 'subtle' }])
    // Out of range still draws 5 cells
    expect(meter(-5, 'green').map(s => s.text).join('')).toBe('─────')
    expect(meter(140, 'red').map(s => s.text).join('')).toBe('━━━━━')
  })

  test('session time shows hours and minutes, no seconds', async () => {
    const at = (ms: number) => plain(rows({ ...base, ms })[1] ?? [])
    expect(at(59 * 60_000 + 59_000)).toContain('⏱️ 59m')
    expect(at(59 * 60_000 + 59_000)).not.toContain('59s')
    expect(at(3 * 3_600_000 + 19 * 60_000 + 41_000)).toContain('⏱️ 3h 19m')
    expect(at(3_600_000)).toContain('⏱️ 1h 0m')
  })

  test('row 1 shows ◐ Clean after the button while Clean View is on', async () => {
    const [on = []] = rows({ ...base, isClean: true })
    expect(plain(on)).toBe('[Opus 5.5] ⚙ Command ◐ Clean | 📁 main-2 | 🌿 main +1~2?3')
    expect(colorOf(on, '◐')).toBe('green')
    const [off = []] = rows(base)
    expect(plain(off)).not.toContain('◐')
  })

  test('plain rows swap the icons for words and keep the bars and arrows', async () => {
    const [top = [], bottom = []] = rows({ ...base, isClean: true }, true)
    const text = plain(top) + plain(bottom)
    for (const glyph of ['⚙', '📁', '🌿', '↻', '⏱️', '◐']) expect(text).not.toContain(glyph)
    expect(plain(top)).toBe('[Opus 5.5] Command Clean | main-2 | main +1~2?3')
    expect(plain(bottom)).toBe('Context ━╸─── 37% | ↑ 45.2k ↓ 1.2k cache 38.1k | $1.23 | 2m')
    expect(top.find(s => s.isPicker)?.text).toBe('Command')
  })

  test('no git segment outside a repo', async () => {
    const [top = []] = rows({ ...base, branch: undefined })
    expect(plain(top)).not.toContain('🌿')
  })

  test('the model is colored by family; unknown ids stay cyan', async () => {
    expect(modelColor('claude-opus-5-5')).toBe('magenta')
    expect(modelColor('claude-opus-5-5[1m]')).toBe('magenta')
    expect(modelColor('claude-sonnet-5-5')).toBe('blue')
    expect(modelColor('claude-haiku-4-5-20251001')).toBe('green')
    expect(modelColor('claude-fable-5-1')).toBe('yellow')
    expect(modelColor('us.anthropic.claude-opus-5-5-v1')).toBe('magenta')
    expect(modelColor('some-gateway-model')).toBe('cyan')
  })

  test("a model's family is the alias /config's Model row takes", async () => {
    expect(family('claude-haiku-4-5-20251001')).toBe('haiku')
    expect(family('claude-sonnet-5-5')).toBe('sonnet')
    expect(family('claude-opus-5-5[1m]')).toBe('opus')
    expect(family('claude-fable-5-1')).toBe('fable')
    expect(family('some-gateway-model')).toBeUndefined()
  })

  test("a session starts at the model's saved effort, else the global one", async () => {
    const settings = { effortLevel: 'high', modelSettings: { 'claude-sonnet-5-5': { effortLevel: 'medium' } } }
    expect(defaultEffort(settings, 'claude-sonnet-5-5')).toBe('medium')
    expect(defaultEffort(settings, 'claude-opus-5-5')).toBe('high')
    expect(defaultEffort({}, 'claude-opus-5-5')).toBeUndefined()
    expect(defaultEffort({ modelSettings: { 'claude-opus-5-5': { effortLevel: 'auto' } }, effortLevel: 'low' }, 'claude-opus-5-5')).toBe('low')
  })

  test("a new version takes the newest older version's saved effort", async () => {
    const saved = (m: Record<string, string>) => ({ modelSettings: Object.fromEntries(Object.entries(m).map(([k, v]) => [k, { effortLevel: v }])) })
    const opus = saved({ 'claude-opus-5-5': 'medium', 'claude-opus-4-1': 'low' })
    expect(inheritedEffort(opus, 'claude-opus-5-6')).toBe('medium')
    expect(inheritedEffort(opus, 'claude-opus-5-6[1m]')).toBe('medium')
    expect(inheritedEffort(saved({ 'claude-opus-5-5': 'auto', 'claude-opus-4-1': 'low' }), 'claude-opus-5-6')).toBe('low')
    expect(inheritedEffort(saved({ 'claude-opus-5-6': 'auto', 'claude-opus-5-5': 'medium' }), 'claude-opus-5-6')).toBeUndefined()
    expect(inheritedEffort(saved({ 'claude-opus-5-6': 'low', 'claude-opus-5-5': 'medium' }), 'claude-opus-5-6[1m]')).toBeUndefined()
    expect(inheritedEffort(saved({ 'claude-opus-6-0': 'low' }), 'claude-opus-5-6')).toBeUndefined()
    expect(inheritedEffort(saved({ 'claude-sonnet-5-5': 'medium' }), 'claude-opus-5-6')).toBeUndefined()
    expect(inheritedEffort(opus, 'opus')).toBeUndefined()
    expect(inheritedEffort(opus, 'some-gateway-model')).toBeUndefined()
    expect(inheritedEffort({}, 'claude-opus-5-6')).toBeUndefined()
  })

  test('effort colors rise with cost', async () => {
    expect(effortColor('low')).toBe('subtle')
    expect(effortColor('medium')).toBe('cyan')
    expect(effortColor('high')).toBe('yellow')
    expect(effortColor('xhigh')).toBe('#ff8700')
    expect(effortColor('max')).toBe('red')
  })

  test('only the five effort levels are read, in any case', async () => {
    expect(parseEffort('high')).toBe('high')
    expect(parseEffort(' High ')).toBe('high')
    expect(parseEffort('XHIGH')).toBe('xhigh')
    expect(parseEffort('auto')).toBeUndefined()
    expect(parseEffort('')).toBeUndefined()
    expect(parseEffort(5)).toBeUndefined()
    expect(parseEffort(undefined)).toBeUndefined()
  })

  test('the picker marks a model current only for the same version', async () => {
    expect(sameModel('claude-opus-5-5', 'claude-opus-5-5[1m]')).toBe(true)
    expect(sameModel('claude-opus-5-5', 'claude-opus-4-1')).toBe(false)
    expect(sameModel('claude-haiku-4-5-20251001', 'claude-haiku-4-5')).toBe(true)
  })

  test("a subagent's requests do not change the session's effort", async () => {
    expect(mainEffort({ effort: 'xhigh' })).toBe('xhigh')
    expect(mainEffort({ effort: 'low', agentId: 'agent-1' })).toBeUndefined()
    expect(mainEffort({ effort: 4 })).toBeUndefined()
  })

  test('/effort is recorded only when Claude Code applied it', async () => {
    expect(effortFromCommand('medium', 'Set effort level to medium (this session only)')).toBe('medium')
    expect(effortFromCommand('max', 'Kept effort as high')).toBeUndefined()
    expect(effortFromCommand('max', 'Effort change cancelled')).toBeUndefined()
    expect(effortFromCommand('auto', 'Set effort level to auto')).toBeUndefined()
    expect(effortFromCommand('max', 'Effort change canceled')).toBeUndefined()
    // "cancel" elsewhere in a success message is not a cancel
    expect(effortFromCommand('low', 'Set effort level to low (press Esc to cancel a turn)')).toBe('low')
  })

  test('row 1 shows the effort in its color, then the picker button', async () => {
    const [top = []] = rows({ ...base, effort: 'high' })
    expect(plain(top)).toBe('[Opus 5.5] high ⚙ Command | 📁 main-2 | 🌿 main +1~2?3')
    expect(colorOf(top, 'high')).toBe('yellow')
    expect(top.find(s => s.isPicker)?.text).toBe('⚙ Command')

    const [unknown = []] = rows(base)
    expect(plain(unknown)).toBe('[Opus 5.5] ⚙ Command | 📁 main-2 | 🌿 main +1~2?3')
    expect(plain(unknown)).not.toContain('undefined')
  })
})

describe('the model picker', () => {
  const ROW = ['default', 'sonnet', 'opus', 'haiku', 'fable', 'best', 'sonnet[1m]', 'opus[1m]', 'fable[1m]', 'opusplan']
  const labels = (...a: Parameters<typeof pickerModels>) => pickerModels(...a).map(m => m.label)

  test('families come from the Model row: bare names in a fixed order, new ones after', async () => {
    expect(familiesFrom(ROW)).toEqual(['haiku', 'sonnet', 'opus', 'fable'])
    expect(familiesFrom(['default', 'zeta', 'sonnet', 'opus', 'haiku', 'fable', 'zetaplan'])).toEqual(['haiku', 'sonnet', 'opus', 'fable', 'zeta'])
    expect(familiesFrom(undefined)).toEqual([...FAMILIES])
    expect(familiesFrom([])).toEqual([...FAMILIES])
    expect(familiesFrom(['default', 'best'])).toEqual([...FAMILIES])
    expect(familiesFrom(['default', 'sonnet', 'opus', 'haiku'])).toEqual(['haiku', 'sonnet', 'opus'])
  })

  test('a Bedrock or Vertex id never becomes a family label', async () => {
    const id = 'us.anthropic.claude-opus-5-5-v1'
    expect(labels({}, id)).toEqual(['Haiku', 'Sonnet', 'Opus', 'Fable'])
    expect(labels({ modelSettings: { [id]: {} } }, undefined)).toEqual(['Haiku', 'Sonnet', 'Opus', 'Fable'])
  })

  test('a family shows its version once known, else just its name, and switches by alias', async () => {
    expect(labels({}, undefined)).toEqual(['Haiku', 'Sonnet', 'Opus', 'Fable'])
    const seen = { fable: 'claude-fable-5-2', haiku: 'claude-haiku-4-5-20251001' }
    expect(labels({}, 'claude-fable-5-2', FAMILIES, seen)).toEqual(['Haiku 4.5', 'Sonnet', 'Opus', 'Fable 5.2'])
    const models = pickerModels({}, 'claude-fable-5-2', FAMILIES, seen)
    expect(models[3]).toEqual({ id: 'claude-fable-5-2', label: 'Fable 5.2', alias: 'fable' })
    expect(models[1]).toEqual({ id: 'sonnet', label: 'Sonnet', alias: 'sonnet' })
    expect(labels({}, undefined, ['haiku', 'sonnet', 'opus', 'fable', 'zeta'])).toContain('Zeta')
  })

  test('only the newest version of a family is listed, and an older one only while the session is on it', async () => {
    const settings = { modelSettings: { 'claude-opus-4-1': {}, 'claude-opus-5-5': {}, default: {}, opus: {}, 'gpt-5': {} } }
    expect(labels(settings, 'claude-opus-5-5')).toEqual(['Haiku', 'Sonnet', 'Opus 5.5', 'Fable'])
    expect(labels(settings, 'claude-opus-4-1')).toEqual(['Haiku', 'Sonnet', 'Opus 5.5', 'Fable', 'Opus 4.1'])
    expect(pickerModels(settings, 'claude-opus-4-1').at(-1)).toEqual({ id: 'claude-opus-4-1', label: 'Opus 4.1' })
  })

  test("the newest id per family is read from Claude Code's own model list", async () => {
    const file = (ids: string[]) => JSON.stringify({ oauthAccount: { x: 1 }, additionalModelCostsCache: Object.fromEntries(ids.map(id => [id, {}])) })
    expect(latestFrom(file(['claude-opus-5', 'claude-opus-5-6', 'claude-opus-4-5-20251101', 'claude-haiku-4-5-20251001', 'claude-haiku-5-5', 'gpt-5'])))
      .toEqual({ opus: 'claude-opus-5-6', haiku: 'claude-haiku-5-5' })
    for (const bad of ['', '{"half":', 'null', '[]', '{}', '{"additionalModelCostsCache":null}', '{"additionalModelCostsCache":"x"}']) {
      expect(latestFrom(bad)).toEqual({})
    }
  })

  test('a [1m] session model lights its family button and adds no slot', async () => {
    const models = pickerModels({}, 'claude-opus-5-5[1m]', FAMILIES, { opus: 'claude-opus-5-5[1m]' })
    expect(models).toHaveLength(4)
    expect(models[2]?.label).toBe('Opus 5.5')
  })

  test('a seen version is replaced only by a newer one, and only for a claude- id', async () => {
    expect(withSeen({}, 'claude-fable-5-2')).toEqual({ fable: 'claude-fable-5-2' })
    expect(withSeen({ opus: 'claude-opus-5-5' }, 'claude-opus-5-6')).toEqual({ opus: 'claude-opus-5-6' })
    expect(withSeen({ opus: 'claude-opus-5-5' }, 'claude-opus-4-1')).toBeUndefined()
    expect(withSeen({ opus: 'claude-opus-5-5' }, 'claude-opus-5-5')).toBeUndefined()
    expect(withSeen({}, 'gpt-5')).toBeUndefined()
    expect(withSeen({}, 'us.anthropic.claude-opus-5-5-v1')).toBeUndefined()
  })

  test('past the cap, the current model keeps a slot', async () => {
    const many = ['haiku', 'sonnet', 'opus', 'fable', 'zeta', 'eta', 'theta']
    expect(labels({}, undefined, many)).toHaveLength(6)
    expect(labels({}, 'claude-theta-1-0', many)).toEqual(['Haiku', 'Sonnet', 'Opus', 'Fable', 'Zeta', 'Theta 1.0'])
  })
})

describe('the 1s tick', () => {
  test('figures that draw the same rows are the same, though the clock moved', async () => {
    expect(sameRows(base, { ...base, ms: base.ms + 1_000 })).toBe(true)
    expect(sameRows(base, { ...base, usd: 1.2341 })).toBe(true)
    expect(sameRows({ ...base, ms: 59_000 }, { ...base, ms: 60_000 })).toBe(false)
    expect(sameRows(base, { ...base, percent: 38 })).toBe(false)
    expect(sameRows(base, { ...base, quotas: [{ label: '5h', remaining: 50 }] })).toBe(false)
  })
})

describe('git status', () => {
  const v2 = (...lines: string[]) => lines.join('\n') + '\n'

  test('counts staged, unstaged and untracked from one porcelain v2 listing', async () => {
    expect(parseGitStatus(v2(
      '# branch.oid 1234567890abcdef',
      '# branch.head feat/x',
      '# branch.upstream origin/feat/x',
      '# branch.ab +1 -0',
      '1 M. N... 100644 100644 100644 aaa bbb hooks/a.ts',
      '1 .M N... 100644 100644 100644 aaa bbb hooks/b.ts',
      '1 MM N... 100644 100644 100644 aaa bbb hooks/c.ts',
      '2 R. N... 100644 100644 100644 aaa bbb R100 new.ts\told.ts',
      'u UU N... 100644 100644 100644 100644 aaa bbb ccc conflict.ts',
      '? notes.md',
      '? scratch/',
    ))).toEqual({ branch: 'feat/x', staged: 3, modified: 3, untracked: 2 })
  })

  test('a detached HEAD shows its short commit, a repo with no commits its branch', async () => {
    expect(parseGitStatus(v2('# branch.oid 1234567890abcdef', '# branch.head (detached)')).branch).toBe('(1234567)')
    expect(parseGitStatus(v2('# branch.oid (initial)', '# branch.head main'))).toEqual({ branch: 'main', staged: 0, modified: 0, untracked: 0 })
  })

  test('the row leaves out counts that are zero', async () => {
    const [top = []] = rows({ ...base, staged: 0, modified: 0, untracked: 0 })
    expect(plain(top)).toEndWith('| 🌿 main ')
  })
})
