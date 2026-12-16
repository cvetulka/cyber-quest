import { useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'
import './loading.css'
import { useLoading } from '../state/loading'

/** Show delay on scene switches, so an already cached scene never flashes the overlay. */
const SHOW_DELAY = 140
const FADE_MS = 300

/** Branded full-screen loading screen with a progress bar ("Зареждане… NN%"). */
export default function LoadingOverlay() {
  const started = useLoading((s) => s.started)
  const pending = useLoading((s) => s.pending)
  const loading = !started || pending > 0
  const [shown, setShown] = useState(true) // mounted
  const [hidden, setHidden] = useState(false) // fading out
  const [pct, setPct] = useState(0)
  const base = useRef({ loaded: 0, total: 0 })
  const best = useRef(0)
  const first = useRef(true)

  // safety net: if nothing ever suspended, don't block the game forever
  useEffect(() => {
    const t = setTimeout(() => useLoading.setState({ started: true }), 10_000)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    if (loading) {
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
    setPct(100)
    setHidden(true)
    const t = setTimeout(() => setShown(false), FADE_MS)
    return () => clearTimeout(t)
  }, [loading])

  // progress of the assets requested since the session began (monotonic, capped below 100 until done)
  useEffect(() => {
    if (!loading) return
    return useProgress.subscribe((p) => {
      const total = p.total - base.current.total
      if (total <= 0) return
      const raw = ((p.loaded - base.current.loaded) / total) * 100
      best.current = Math.max(best.current, Math.min(99, Math.round(raw)))
      setPct(best.current)
    })
  }, [loading])

  if (!shown) return null
  return (
    <div
      className="cq-loading"
      data-hide={hidden}
      role="status"
      aria-live="polite"
      style={{ fontSize: 'clamp(10px, min(0.95vw, 1.75vh), 17px)' }}
    >
      <div className="cq-box">
        <div className="cq-banner">
          <span className="cq-title">Cyber Quest</span>
        </div>
        <img className="cq-robot" src="/assets/icons/robot.png" alt="" draggable={false} />
        <div className="cq-bar" aria-hidden="true">
          <div className="cq-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="cq-text">Зареждане… {pct}%</div>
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
