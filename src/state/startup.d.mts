export const STALL_MS: 20000
export const REWARD_MS: 2200
export const FADE_MS: 300
export const STRINGS: {
  loading: 'Зареждане…'
  ready: 'Играта е готова'
  rewardTitle: 'Награда: Worca'
  credit: 'Създадено с Worca'
  errorTitle: string
  errorFailed: string
  errorStalled: string
  retry: 'Опитай отново'
}
export type Phase = 'loading' | 'reward' | 'hidden' | 'error'
export type FailKind = 'failed' | 'stalled'
export interface StartupState {
  phase: Phase
  /** last value of (!started || pending > 0) */
  isLoading: boolean
  rewardPlayed: boolean
  /** ms timestamp of the last progress change / session start */
  lastProgressAt: number
  rewardEndsAt: number | null
  fail: FailKind | null
}
export type StartupEvent =
  | { type: 'loading'; loading: boolean; now: number }
  | { type: 'progress'; now: number }
  | { type: 'tick'; now: number }
  | { type: 'fail'; kind: FailKind; now: number }
export function initialStartup(now: number): StartupState
export function startupReducer(s: StartupState, e: StartupEvent): StartupState
export function nextDeadline(s: StartupState): number | null
export function rewardPlan(reducedMotion: boolean): { totalMs: number; burst: boolean; bob: boolean }
export function statusText(s: StartupState): string
export function isStartupCovering(s: StartupState): boolean
export function shouldSwallowKey(
  s: StartupState,
  k: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean },
): boolean
export interface ProgressSnap {
  loaded: number
  total: number
}
export function sessionPct(cur: ProgressSnap, base: ProgressSnap, prevBest: number): number
