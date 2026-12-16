export type SfxName =
  | 'step'
  | 'interact'
  | 'portal'
  | 'locked'
  | 'correct'
  | 'wrong'
  | 'coin'
  | 'levelUp'
  | 'fanfare'
  | 'glitchHit'
  | 'glitchHeal'
  | 'poof'
  | 'tap'
  | 'toast'
  | 'open'
  | 'close'
  | 'collect';

// Stub: the Audio plan replaces this with the real implementation.
export function play(_name: SfxName): void {}
