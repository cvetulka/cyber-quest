import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'
import './loading.css'
import { useLoading } from '../state/loading'
import {
  FADE_MS,
  STRINGS,
  initialStartup,
  isStartupCovering,
  nextDeadline,
  rewardPlan,
  sessionPct,
  shouldSwallowKey,
  startupReducer,
  statusText,
} from '../state/startup.mjs'
import { handOverSplash } from './splash'

/** Show delay on scene switches, so an already cached scene never flashes the overlay. */
const SHOW_DELAY = 140

/** Branded full-screen loading screen: progress bar, a one-time Worca reward moment, and an error card with retry. */
export default function LoadingOverlay() {
  const started = useLoading((s) => s.started)
  const pending = useLoading((s) => s.pending)
  const failed = useLoading((s) => s.failed)
  const loading = !started || pending > 0
  const [state, dispatch] = useReducer(startupReducer, undefined, () => initialStartup(performance.now()))
  const { phase } = state
  const [shown, setShown] = useState(true) // mounted
  const [hidden, setHidden] = useState(false) // fading out
  const [pct, setPct] = useState(0)
  const [reduced, setReduced] = useState(false)
  const [sawReward, setSawReward] = useState(false) // the fade-out after the reward keeps the reward on screen
  const base = useRef({ loaded: 0, total: 0 })
  const best = useRef(0)
  const first = useRef(true)

  // the React overlay paints underneath in this same frame, so the static splash can go without a flash
  useLayoutEffect(() => handOverSplash(), [])

  // safety net: if nothing ever suspended, don't block the game forever
  useEffect(() => {
    const t = setTimeout(() => useLoading.setState({ started: true }), 10_000)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => dispatch({ type: 'loading', loading, now: performance.now() }), [loading])
  useEffect(() => {
    if (failed) dispatch({ type: 'fail', kind: 'failed', now: performance.now() })
  }, [failed])

  // stall clock: any change of drei's progress or of the loading flags counts as progress
  useEffect(() => dispatch({ type: 'progress', now: performance.now() }), [pending, started])
  useEffect(() => {
    let prev = ''
    return useProgress.subscribe((p) => {
      const sig = `${p.loaded}/${p.total}/${p.errors.length}`
      if (sig === prev) return
      prev = sig
      dispatch({ type: 'progress', now: performance.now() })
    })
  }, [])

  // a frozen or backgrounded tab must not count its sleep as a stall
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') dispatch({ type: 'progress', now: performance.now() })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  // one timer for the next deadline (stall or end of reward)
  useEffect(() => {
    const deadline = nextDeadline(state)
    if (deadline === null) return
    const t = setTimeout(
      () => dispatch({ type: 'tick', now: performance.now() }),
      Math.max(0, deadline - performance.now()),
    )
    return () => clearTimeout(t)
  }, [state])

  // reduced motion mirrors the CSS media query (timing is identical either way)
  useEffect(() => {
    if (phase === 'reward') {
      setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      setSawReward(true)
    } else if (phase === 'loading') setSawReward(false)
  }, [phase])

  // visibility and fade
  useEffect(() => {
    if (phase === 'error') {
      setShown(true)
      setHidden(false)
      return
    }
    if (phase === 'hidden') {
      setPct(100)
      setHidden(true)
      const t = setTimeout(() => setShown(false), FADE_MS)
      return () => clearTimeout(t)
    }
    if (phase === 'loading') {
      // new loading session: measure drei's accumulated progress relative to now
      const p = useProgress.getState()
      base.current = { loaded: p.loaded, total: p.total }
      best.current = 0
      setPct(0)
      const t = setTimeout(
        () => {
          setShown(true)
          setHidden(false)
        },
        first.current ? 0 : SHOW_DELAY,
      )
      first.current = false
      return () => clearTimeout(t)
    }
  }, [phase])

  // progress of the assets requested since the session began (monotonic, capped below 100 until done)
  useEffect(() => {
    if (phase !== 'loading') return
    return useProgress.subscribe((p) => {
      best.current = sessionPct(p, base.current, best.current)
      setPct(best.current)
    })
  }, [phase])

  // while the startup overlay covers the screen, plain keys must not reach the game underneath
  const covering = isStartupCovering(state)
  useEffect(() => {
    if (!covering) return
    const h = (e: KeyboardEvent) => {
      if (!shouldSwallowKey(state, e)) return
      e.preventDefault()
      e.stopPropagation()
    }
    const types = ['keydown', 'keypress', 'keyup'] as const
    for (const t of types) window.addEventListener(t, h, true)
    return () => {
      for (const t of types) window.removeEventListener(t, h, true)
    }
  }, [covering, state])

  if (!shown) return null
  const plan = rewardPlan(reduced)
  return (
    <div
      className="cq-loading"
      data-hide={hidden}
      data-phase={phase}
      data-motion={plan.burst ? 'full' : 'reduced'}
      style={{ fontSize: 'clamp(10px, min(0.95vw, 1.75vh), 17px)' }}
    >
      {phase === 'error' ? (
        <p className="cq-sr" role="alert">
          {statusText(state)}
        </p>
      ) : (
        <p className="cq-sr" role="status" aria-live="polite">
          {statusText(state)}
        </p>
      )}
      <div className="cq-box">
        <div className="cq-banner">
          <span className="cq-title">Cyber Quest</span>
        </div>
        {(phase === 'loading' || (phase === 'hidden' && !sawReward)) && (
          <>
            <img className="cq-robot" src="/assets/icons/robot.png" alt="" draggable={false} />
            <div className="cq-bar" aria-hidden="true">
              <div className="cq-fill" style={{ width: `${pct}%` }} />
            </div>
            <div className="cq-text" aria-hidden="true">
              {STRINGS.loading} {pct}%
            </div>
          </>
        )}
        {(phase === 'reward' || (phase === 'hidden' && sawReward)) && (
          <div className="cq-reward">
            {plan.burst && <div className="cq-burst" aria-hidden="true" />}
            <svg className="cq-badge" viewBox="0 0 100 120" aria-hidden="true" focusable="false">
              <defs>
                <linearGradient id="cq-gold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff0a8" />
                  <stop offset="0.55" stopColor="#ffc83d" />
                  <stop offset="1" stopColor="#f0961c" />
                </linearGradient>
              </defs>
              <path d="M30 70 L16 116 L36 106 L46 118 L54 74 Z" fill="#2d9bff" stroke="#1a2c57" strokeWidth="3" strokeLinejoin="round" />
              <path d="M70 70 L84 116 L64 106 L54 118 L46 74 Z" fill="#1a6df0" stroke="#1a2c57" strokeWidth="3" strokeLinejoin="round" />
              <circle cx="50" cy="48" r="40" fill="url(#cq-gold)" stroke="#1a2c57" strokeWidth="4" />
              <circle cx="50" cy="48" r="30" fill="none" stroke="#1a2c57" strokeWidth="3" />
              <path
                d="M50 24 L56.5 40 L74 41 L60.5 52 L65 69 L50 59.5 L35 69 L39.5 52 L26 41 L43.5 40 Z"
                fill="#1a2c57"
                strokeLinejoin="round"
              />
            </svg>
            <p className="cq-reward-title">{STRINGS.rewardTitle}</p>
            <p className="cq-credit">{STRINGS.credit}</p>
          </div>
        )}
        {phase === 'error' && (
          <div className="cq-error hud-panel">
            <p className="cq-error-title">{STRINGS.errorTitle}</p>
            <p className="cq-error-detail">{state.fail === 'stalled' ? STRINGS.errorStalled : STRINGS.errorFailed}</p>
            <button type="button" className="cq-retry" autoFocus onClick={() => location.reload()}>
              {STRINGS.retry}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/** Rendered next to the scene: marks loading as started once a scene mounted, even if nothing ever suspended. */
export function SceneMounted() {
  useEffect(() => {
    if (!useLoading.getState().started) useLoading.setState({ started: true })
  }, [])
  return null
}
