// Pure state machine for the startup loading screen. No imports, no DOM: importable by `node --test` and by TS.
export const STALL_MS = 20000
export const REWARD_MS = 2200
export const FADE_MS = 300

export const STRINGS = {
  loading: 'Зареждане…',
  ready: 'Играта е готова',
  rewardTitle: 'Награда: Worca',
  credit: 'Създадено с Worca',
  errorTitle: 'Опа! Играта не се зареди.',
  errorFailed: 'Провери връзката с интернет и опитай отново.',
  errorStalled: 'Зареждането отнема твърде дълго. Провери връзката с интернет и опитай отново.',
  retry: 'Опитай отново',
}

export function initialStartup(now) {
  return { phase: 'loading', isLoading: true, rewardPlayed: false, lastProgressAt: now, rewardEndsAt: null, fail: null }
}

export function startupReducer(s, e) {
  if (s.phase === 'error') return s
  if (e.type === 'fail') return { ...s, phase: 'error', fail: e.kind, rewardEndsAt: null }
  switch (s.phase) {
    case 'loading':
      if (e.type === 'progress') return { ...s, lastProgressAt: e.now }
      if (e.type === 'loading') {
        if (e.loading) return s.isLoading ? s : { ...s, isLoading: true }
        return s.rewardPlayed
          ? { ...s, isLoading: false, phase: 'hidden' }
          : { ...s, isLoading: false, phase: 'reward', rewardEndsAt: e.now + REWARD_MS }
      }
      if (e.type === 'tick' && e.now - s.lastProgressAt >= STALL_MS) return { ...s, phase: 'error', fail: 'stalled' }
      return s
    case 'reward':
      if (e.type === 'loading') return s.isLoading === e.loading ? s : { ...s, isLoading: e.loading }
      if (e.type === 'tick' && e.now >= s.rewardEndsAt) {
        const done = { ...s, rewardPlayed: true, rewardEndsAt: null }
        return s.isLoading ? { ...done, phase: 'loading', lastProgressAt: e.now } : { ...done, phase: 'hidden' }
      }
      return s
    case 'hidden':
      if (e.type === 'loading' && e.loading) return { ...s, phase: 'loading', isLoading: true, lastProgressAt: e.now }
      return s
    default:
      return s
  }
}

export function nextDeadline(s) {
  if (s.phase === 'loading') return s.lastProgressAt + STALL_MS
  if (s.phase === 'reward') return s.rewardEndsAt
  return null
}

export function rewardPlan(reducedMotion) {
  return { totalMs: REWARD_MS, burst: !reducedMotion, bob: !reducedMotion }
}

export function statusText(s) {
  if (s.phase === 'loading') return STRINGS.loading
  if (s.phase === 'error') return `${STRINGS.errorTitle} ${s.fail === 'stalled' ? STRINGS.errorStalled : STRINGS.errorFailed}`
  return STRINGS.ready
}

export function isStartupCovering(s) {
  return (s.phase === 'loading' || s.phase === 'reward') && !s.rewardPlayed
}

export function shouldSwallowKey(s, k) {
  if (!isStartupCovering(s)) return false
  if (k.ctrlKey || k.metaKey || k.altKey) return false
  if (k.key === 'Tab' || /^F([1-9]|1[0-2])$/.test(k.key)) return false
  return true
}

export function sessionPct(cur, base, prevBest) {
  const total = cur.total - base.total
  if (total <= 0) return prevBest
  return Math.max(prevBest, Math.min(99, Math.round(((cur.loaded - base.loaded) / total) * 100)))
}
