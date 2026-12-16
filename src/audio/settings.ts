import { create } from 'zustand'

export const AUDIO_KEY = 'cyberquest.audio.v1'

export interface AudioSettings {
  musicOn: boolean
  musicVolume: number
  sfxOn: boolean
  sfxVolume: number
}

const DEFAULTS: AudioSettings = { musicOn: true, musicVolume: 0.7, sfxOn: true, sfxVolume: 0.7 }

const clamp01 = (n: number, fallback: number) => (typeof n === 'number' && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback)

function sanitize(p: Partial<AudioSettings>, base: AudioSettings): AudioSettings {
  return {
    musicOn: typeof p.musicOn === 'boolean' ? p.musicOn : base.musicOn,
    musicVolume: p.musicVolume === undefined ? base.musicVolume : clamp01(p.musicVolume, base.musicVolume),
    sfxOn: typeof p.sfxOn === 'boolean' ? p.sfxOn : base.sfxOn,
    sfxVolume: p.sfxVolume === undefined ? base.sfxVolume : clamp01(p.sfxVolume, base.sfxVolume),
  }
}

function load(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_KEY)
    if (raw) return sanitize(JSON.parse(raw) as Partial<AudioSettings>, DEFAULTS)
  } catch {
    /* storage unavailable or corrupt: use defaults */
  }
  return { ...DEFAULTS }
}

export const useAudioSettings = create<AudioSettings>()(() => load())

export function setAudio(patch: Partial<AudioSettings>): void {
  const next = sanitize(patch, useAudioSettings.getState())
  useAudioSettings.setState(next)
  try {
    localStorage.setItem(AUDIO_KEY, JSON.stringify(next))
  } catch {
    /* ignore */
  }
}
