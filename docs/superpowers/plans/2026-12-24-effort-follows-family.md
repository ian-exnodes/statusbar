# Effort Follows Family Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** At set-up, a session on a model version with no saved effort runs `/effort` with the level saved for the newest older version of its family.

**Architecture:** A pure `inheritedEffort(settings, model)` in `hooks/format.ts` picks the level; `setUp` in `hooks/register.tsx` runs `/effort` with it and records the result the way the picker's Effort button does.

**Tech Stack:** TypeScript plugin, `claude plugin test`.

**Spec:** `docs/superpowers/specs/2026-12-24-effort-follows-family-design.md`

## Global Constraints

- Only at set-up (session start, and the set-up after `/clear`); never on a model switch.
- An entry with any `effortLevel` (`auto` included) on the session's model means nothing runs.
- Release 0.9.15: `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, CHANGELOG, README.

## Review Focus

- Session model with a `[1m]` suffix (`claude-opus-5-6[1m]`): its family and version still resolve; the saved entry under either spelling counts as its own.
- A newer version saved but no older one (`claude-opus-6-0: low`, session on 5.6): nothing runs.
- `/effort` answered "Kept…" or cancelled: the shown effort does not change.
- `settings.read` failing: set-up still finishes, nothing runs.

---

### Task 1: Pick the inherited level

**Files:** Modify `hooks/format.ts`; Test `hooks/format.test.ts`

**Interfaces:** Produces `inheritedEffort(settings: EffortSettings, model: string): StatusEffort | undefined`

- [ ] Test `'a new version takes the newest older version's saved effort'`:
  - `{ 'claude-opus-5-5': medium, 'claude-opus-4-1': low }`, `claude-opus-5-6` → `'medium'`
  - same with `claude-opus-5-6[1m]` → `'medium'`
  - `{ 'claude-opus-5-5': 'auto', 'claude-opus-4-1': 'low' }`, `claude-opus-5-6` → `'low'`
  - `{ 'claude-opus-5-6': { effortLevel: 'auto' }, 'claude-opus-5-5': medium }` → `undefined`
  - `{ 'claude-opus-6-0': low }`, `claude-opus-5-6` → `undefined`
  - `{ 'claude-sonnet-5-5': medium }`, `claude-opus-5-6` → `undefined`
  - `opus`, `some-gateway-model` → `undefined`
- [ ] Run `claude plugin test .`: FAIL (not exported)
- [ ] Implement with `family`, `version`, `parseEffort`; strip a `[...]` suffix for the own-entry check
- [ ] Run: PASS; commit

### Task 2: Run it at set-up

**Files:** Modify `hooks/register.tsx` (`setUp`); Test `hooks/register.test.tsx`

**Interfaces:** Consumes `inheritedEffort`, `effortFromCommand`

- [ ] Tests in a `describe('effort follows the family')`:
  - model `claude-opus-5-6`, saved `claude-opus-5-5: medium` → `w.commands` contains `effort medium`; the picker's Medium button is highlighted
  - saved `claude-opus-5-6: low` too → no `effort` command
  - a model switch to `claude-opus-5-6` after start (tick) → no `effort` command
- [ ] Run: FAIL
- [ ] In `setUp`, after `refresh`: read settings (catch → skip), run `/effort <level>` via `$.command.run`, then on `effortFromCommand` update `effort` and `figures` (factor the picker's `pickEffort` recording into a shared `applyEffort($, level)` helper)
- [ ] Run: PASS; commit

### Task 3: Release 0.9.15

- [ ] Bump version in both manifests, CHANGELOG entry, README line under the picker's effort section; `claude plugin validate .` and `claude plugin test .` pass; commit
