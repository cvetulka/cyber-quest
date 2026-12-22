import test from 'node:test'
import assert from 'node:assert/strict'
import {
  STALL_MS, REWARD_MS, FADE_MS, STRINGS, initialStartup, startupReducer as r, nextDeadline, rewardPlan,
  statusText, isStartupCovering, shouldSwallowKey, sessionPct,
} from '../../src/state/startup.mjs'

const key = (k, m = {}) => ({ key: k, ctrlKey: false, metaKey: false, altKey: false, ...m })
const inReward = (t = 1000) => r(initialStartup(0), { type: 'loading', loading: false, now: t })

test('initialStartup is loading, not played, no fail', () => {
  const s = initialStartup(5)
  assert.deepEqual(s, { phase: 'loading', isLoading: true, rewardPlayed: false, lastProgressAt: 5, rewardEndsAt: null, fail: null })
})

test('loading(false) before reward played → reward with rewardEndsAt', () => {
  const s = inReward(1000)
  assert.equal(s.phase, 'reward')
  assert.equal(s.rewardEndsAt, 1000 + REWARD_MS)
})

test('loading during reward does not end it early; tick before end keeps reward', () => {
  let s = inReward(1000)
  s = r(s, { type: 'loading', loading: false, now: 1100 })
  s = r(s, { type: 'tick', now: 1000 + REWARD_MS - 1 })
  assert.equal(s.phase, 'reward')
})

test('tick at rewardEndsAt → hidden and rewardPlayed', () => {
  const s = r(inReward(1000), { type: 'tick', now: 1000 + REWARD_MS })
  assert.equal(s.phase, 'hidden')
  assert.equal(s.rewardPlayed, true)
  assert.equal(s.rewardEndsAt, null)
})

test('reward end while isLoading → loading with fresh clock', () => {
  let s = inReward(1000)
  s = r(s, { type: 'loading', loading: true, now: 1500 })
  s = r(s, { type: 'tick', now: 3200 })
  assert.equal(s.phase, 'loading')
  assert.equal(s.lastProgressAt, 3200)
  assert.equal(s.rewardPlayed, true)
})

test('hidden + loading(true) → loading; next ready goes to hidden without reward', () => {
  let s = r(inReward(1000), { type: 'tick', now: 4000 })
  s = r(s, { type: 'loading', loading: true, now: 5000 })
  assert.equal(s.phase, 'loading')
  assert.equal(s.lastProgressAt, 5000)
  s = r(s, { type: 'loading', loading: false, now: 5500 })
  assert.equal(s.phase, 'hidden')
})

test('stall: 19999 stays loading, 20000 → error stalled', () => {
  const s = initialStartup(100)
  assert.equal(r(s, { type: 'tick', now: 100 + STALL_MS - 1 }), s)
  const e = r(s, { type: 'tick', now: 100 + STALL_MS })
  assert.equal(e.phase, 'error')
  assert.equal(e.fail, 'stalled')
})

test('progress resets the stall clock', () => {
  let s = r(initialStartup(0), { type: 'progress', now: 15000 })
  assert.equal(s.lastProgressAt, 15000)
  assert.equal(r(s, { type: 'tick', now: 20000 }), s)
})

test('stall clock does not run in reward or hidden', () => {
  const s = inReward(0)
  assert.equal(r(s, { type: 'tick', now: 1000 + 100000 }).phase, 'hidden')
  const h = r(s, { type: 'tick', now: 3000 })
  assert.equal(r(h, { type: 'tick', now: 999999 }), h)
})

test('fail from any phase → error failed; error is terminal', () => {
  for (const s of [initialStartup(0), inReward(0), r(inReward(0), { type: 'tick', now: 9999 })]) {
    const e = r(s, { type: 'fail', kind: 'failed', now: 1 })
    assert.equal(e.phase, 'error')
    assert.equal(e.fail, 'failed')
    for (const ev of [
      { type: 'loading', loading: false, now: 2 }, { type: 'progress', now: 2 }, { type: 'tick', now: 1e9 },
      { type: 'fail', kind: 'stalled', now: 2 },
    ]) assert.equal(r(e, ev), e)
  }
})

test('unchanged transitions return the same object', () => {
  const s = initialStartup(0)
  assert.equal(r(s, { type: 'loading', loading: true, now: 1 }), s)
  const rw = inReward(0)
  assert.equal(r(rw, { type: 'progress', now: 1 }), rw)
  const h = r(rw, { type: 'tick', now: 3000 })
  assert.equal(r(h, { type: 'progress', now: 1 }), h)
})

test('nextDeadline per phase', () => {
  assert.equal(nextDeadline(initialStartup(10)), 10 + STALL_MS)
  assert.equal(nextDeadline(inReward(1000)), 1000 + REWARD_MS)
  assert.equal(nextDeadline(r(inReward(0), { type: 'tick', now: 3000 })), null)
  assert.equal(nextDeadline(r(initialStartup(0), { type: 'fail', kind: 'failed', now: 1 })), null)
})

test('rewardPlan same totalMs; reduced → no burst, no bob', () => {
  assert.equal(rewardPlan(true).totalMs, rewardPlan(false).totalMs)
  assert.deepEqual(rewardPlan(true), { totalMs: REWARD_MS, burst: false, bob: false })
  assert.deepEqual(rewardPlan(false), { totalMs: REWARD_MS, burst: true, bob: true })
})

test('REWARD_MS + FADE_MS within 2000..3000', () => {
  assert.ok(REWARD_MS + FADE_MS >= 2000 && REWARD_MS + FADE_MS <= 3000)
})

test('statusText variants', () => {
  assert.equal(statusText(initialStartup(0)), STRINGS.loading)
  assert.equal(statusText(inReward(0)), STRINGS.ready)
  const f = r(initialStartup(0), { type: 'fail', kind: 'failed', now: 1 })
  assert.equal(statusText(f), `${STRINGS.errorTitle} ${STRINGS.errorFailed}`)
  const st = r(initialStartup(0), { type: 'tick', now: STALL_MS })
  assert.equal(statusText(st), `${STRINGS.errorTitle} ${STRINGS.errorStalled}`)
})

test('shouldSwallowKey', () => {
  const s = initialStartup(0)
  for (const k of ['Enter', ' ', 'ArrowLeft', 'e']) assert.equal(shouldSwallowKey(s, key(k)), true)
  assert.equal(shouldSwallowKey(inReward(0), key('Enter')), true)
  assert.equal(shouldSwallowKey(s, key('Tab')), false)
  assert.equal(shouldSwallowKey(s, key('F5')), false)
  assert.equal(shouldSwallowKey(s, key('r', { ctrlKey: true })), false)
  assert.equal(shouldSwallowKey(s, key('r', { metaKey: true })), false)
  const played = r(inReward(0), { type: 'tick', now: 3000 })
  assert.equal(isStartupCovering(played), false)
  assert.equal(shouldSwallowKey(played, key('Enter')), false)
  const e = r(s, { type: 'fail', kind: 'failed', now: 1 })
  assert.equal(shouldSwallowKey(e, key('Enter')), false)
})

test('sessionPct: monotonic, capped at 99, prevBest when total <= 0', () => {
  const base = { loaded: 2, total: 4 }
  assert.equal(sessionPct({ loaded: 2, total: 4 }, base, 7), 7)
  assert.equal(sessionPct({ loaded: 3, total: 6 }, base, 0), 50)
  assert.equal(sessionPct({ loaded: 3, total: 6 }, base, 80), 80)
  assert.equal(sessionPct({ loaded: 6, total: 6 }, base, 0), 99)
})
