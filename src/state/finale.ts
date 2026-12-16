import { create } from 'zustand'

/** In-memory only (never persisted): true while the 3D Glitch defeat sequence runs, so the ending waits for it. */
export const useFinale = create<{ defeatPlaying: boolean }>(() => ({ defeatPlaying: false }))
