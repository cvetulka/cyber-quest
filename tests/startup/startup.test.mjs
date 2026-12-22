import test from 'node:test'
import assert from 'node:assert/strict'
import {
  STALL_MS, FADE_MS, STRINGS, initialStartup, startupReducer as r, nextDeadline,
  statusText, isStartupCovering, keyAction, sessionPct,
} from '../../src/state/startup.mjs'

const key = (k, m = {}) => ({ key: k, ctrlKey: false, metaKey: false, altKey: false, inLoader: false, ...m })
const sc = (phase, now = 0) => ({ type: 'script', phase, now })
const ld = (loading, now) => ({ type: 'loading', loading, now })
const atCredit = () => r(r(initialStartup(0), sc('finale')), sc('credit'))
const atHold = (now = 9500) => r(atCredit(), sc('end', now))
const atFade = (now = 9500) => r(r(atCredit(), ld(false, 100)), sc('end', now))
const PHASES = ['run', 'finale', 'credit', 'hold', 'fade', 'hidden', 'loading']
const state = (phase, extra = {}) => ({ ...initialStartup(0), phase, ...extra })

test('initial state shape', () => {
  assert.deepEqual(initialStartup(5), { phase: 'run', isLoading: true, introPlayed: false, lastProgressAt: 5, fadeEndsAt: null, fail: null })
})

test('script events go forward; out-of-order ones return the same object', () => {
  const s0 = initialStartup(0)
  assert.equal(r(s0, sc('credit')), s0)
  const f = r(s0, sc('finale'))
  assert.equal(f.phase, 'finale')
  assert.equal(r(f, sc('finale')), f)
  assert.equal(r(f, sc('credit')).phase, 'credit')
  for (const p of ['hold', 'fade', 'hidden', 'loading']) {
    const s = state(p, { fadeEndsAt: 1 })
    for (const ph of ['finale', 'credit', 'end']) assert.equal(r(s, sc(ph, 5)), s)
  }
})

test('the intro is never cut short: loading(false), progress, tick (below stall) keep the phase', () => {
  for (const p of ['run', 'finale', 'credit']) {
    const s = state(p)
    for (const e of [ld(false, 10), ld(true, 10), { type: 'progress', now: 10 }, { type: 'tick', now: 10 }]) {
      assert.equal(r(s, e).phase, p)
    }
  }
})

test('script end, not loading → fade with fadeEndsAt=now+FADE_MS', () => {
  const s = atFade(9500)
  assert.equal(s.phase, 'fade')
  assert.equal(s.fadeEndsAt, 9500 + FADE_MS)
  assert.equal(s.isLoading, false)
})

test('script end while loading → hold; hold + loading(false) → fade', () => {
  const h = atHold()
  assert.equal(h.phase, 'hold')
  const f = r(h, ld(false, 12000))
  assert.deepEqual([f.phase, f.fadeEndsAt], ['fade', 12000 + FADE_MS])
  assert.equal(r(h, ld(true, 1)), h)
})

test('fade tick: before the deadline same object; at it → hidden + introPlayed; loading again → loading', () => {
  const f = atFade(1000)
  assert.equal(r(f, { type: 'tick', now: 1000 + FADE_MS - 1 }), f)
  const done = r(f, { type: 'tick', now: 1000 + FADE_MS })
  assert.deepEqual([done.phase, done.introPlayed, done.fadeEndsAt], ['hidden', true, null])
  const again = r(r(f, ld(true, 1100)), { type: 'tick', now: 1400 })
  assert.deepEqual([again.phase, again.introPlayed, again.lastProgressAt], ['loading', true, 1400])
})

test('scene switches: hidden + loading(true) → loading; loading(false) → fade; intro is not played again', () => {
  const hidden = r(atFade(1000), { type: 'tick', now: 2000 })
  const l = r(hidden, ld(true, 3000))
  assert.deepEqual([l.phase, l.lastProgressAt, l.introPlayed], ['loading', 3000, true])
  const f = r(l, ld(false, 3500))
  assert.deepEqual([f.phase, f.introPlayed], ['fade', true])
  assert.equal(r(hidden, ld(false, 4000)), hidden)
})

test('stall: 19999 stays, 20000 → error stalled while loading; never when not loading or in fade/hidden', () => {
  for (const p of ['run', 'finale', 'credit', 'hold', 'loading']) {
    const s = state(p)
    assert.equal(r(s, { type: 'tick', now: STALL_MS - 1 }).phase, p)
    const e = r(s, { type: 'tick', now: STALL_MS })
    assert.deepEqual([e.phase, e.fail], ['error', 'stalled'])
    const idle = state(p, { isLoading: false })
    assert.equal(r(idle, { type: 'tick', now: STALL_MS * 3 }), idle)
  }
  const hidden = state('hidden', { isLoading: false })
  assert.equal(r(hidden, { type: 'tick', now: 99999 }), hidden)
})

test('progress resets the stall clock but only while covering', () => {
  const s = r(state('hold'), { type: 'progress', now: 15000 })
  assert.equal(s.lastProgressAt, 15000)
  assert.equal(r(s, { type: 'tick', now: 15000 + STALL_MS - 1 }).phase, 'hold')
  const f = state('fade', { fadeEndsAt: 5 })
  assert.equal(r(f, { type: 'progress', now: 3 }), f)
})

test('fail from any phase → error; terminal', () => {
  for (const p of PHASES) {
    const e = r(state(p, { fadeEndsAt: 4 }), { type: 'fail', kind: 'failed', now: 1 })
    assert.deepEqual([e.phase, e.fail, e.fadeEndsAt], ['error', 'failed', null])
    for (const ev of [ld(false, 2), sc('end', 2), { type: 'tick', now: 99999 }, { type: 'progress', now: 3 }, { type: 'fail', kind: 'stalled', now: 4 }]) {
      assert.equal(r(e, ev), e)
    }
  }
})

test('nextDeadline per phase', () => {
  for (const p of ['run', 'finale', 'credit', 'hold', 'loading']) assert.equal(nextDeadline(state(p, { lastProgressAt: 100 })), 100 + STALL_MS)
  assert.equal(nextDeadline(state('run', { isLoading: false })), null)
  assert.equal(nextDeadline(state('fade', { fadeEndsAt: 777 })), 777)
  assert.equal(nextDeadline(state('hidden', { isLoading: false })), null)
  assert.equal(nextDeadline(state('error')), null)
})

test('statusText variants', () => {
  assert.equal(statusText(state('run')), 'Зареждане')
  assert.equal(statusText(state('hold')), 'Зареждане')
  assert.equal(statusText(state('fade')), 'Играта е готова')
  assert.equal(statusText(state('hidden')), 'Играта е готова')
  assert.equal(statusText(state('error', { fail: 'failed' })), `${STRINGS.errorTitle} ${STRINGS.errorFailed}`)
  assert.equal(statusText(state('error', { fail: 'stalled' })), `${STRINGS.errorTitle} ${STRINGS.errorStalled}`)
})

test('isStartupCovering is exactly run/finale/credit/hold', () => {
  for (const p of PHASES.concat('error')) assert.equal(isStartupCovering(state(p)), ['run', 'finale', 'credit', 'hold'].includes(p), p)
})

test('keyAction matrix', () => {
  const cov = state('run')
  assert.equal(keyAction(cov, key('a')), 'swallow')
  assert.equal(keyAction(cov, key(' ')), 'swallow')
  assert.equal(keyAction(cov, key('Enter', { inLoader: true })), 'stop')
  for (const k of [key('c', { ctrlKey: true }), key('c', { metaKey: true }), key('x', { altKey: true }), key('Tab'), key('F5'), key('F12')]) {
    assert.equal(keyAction(cov, k), 'pass')
  }
  assert.equal(keyAction(cov, key('F13')), 'swallow')
  assert.equal(keyAction(state('fade'), key('a')), 'pass')
  assert.equal(keyAction(state('hidden'), key('a', { inLoader: true })), 'pass')
})

test('FADE_MS is within 300..500', () => {
  assert.ok(FADE_MS >= 300 && FADE_MS <= 500)
})

test('sessionPct is monotonic, capped at 99 and keeps the previous best without total', () => {
  assert.equal(sessionPct({ loaded: 5, total: 5 }, { loaded: 0, total: 0 }, 0), 99)
  assert.equal(sessionPct({ loaded: 1, total: 4 }, { loaded: 0, total: 0 }, 60), 60)
  assert.equal(sessionPct({ loaded: 2, total: 4 }, { loaded: 0, total: 0 }, 0), 50)
  assert.equal(sessionPct({ loaded: 3, total: 3 }, { loaded: 3, total: 3 }, 7), 7)
})

test('STRINGS: no reward title, credit strings verbatim', () => {
  assert.equal('rewardTitle' in STRINGS, false)
  assert.equal(STRINGS.credit, 'Създадено с Worca')
  assert.equal(STRINGS.creditUrl, 'www.worca.dev')
  assert.equal(STRINGS.creditHref, 'https://worca.dev/')
  assert.equal(STRINGS.status, 'Зареждане')
})
