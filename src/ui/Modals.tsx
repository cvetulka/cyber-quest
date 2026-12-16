import { useEffect, useState, type ReactNode } from 'react'
import { play } from '../audio/sfx'
import { setAudio, useAudioSettings } from '../audio/settings'
import { setInputMode, useInput, type InputMode } from '../state/input'
import { useProgress } from '../state/progress'
import { useG } from '../state/profile'
import { closeModal, openModal, showToast, useUI } from '../state/ui'

export function Backdrop({ title, wide, children }: { title: string; wide?: boolean; children: ReactNode }) {
  // Captured during render: autoFocus runs at commit, before any effect, so an effect would see the modal's own button.
  const [prev] = useState(() => (typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null)))
  useEffect(() => {
    return () => {
      if (useUI.getState().modal === null && prev?.isConnected) prev.focus?.()
    }
  }, [prev])
  return (
    <div
      className="absolute inset-0 z-40 grid place-items-center pointer-events-auto"
      style={{ background: 'rgba(4,10,30,.55)' }}
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) closeModal()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="anim-pop hud-panel"
        style={{ width: wide ? '52em' : '26em', maxWidth: '92vw', maxHeight: '92vh', overflowY: 'auto', padding: '1.2em 1.4em' }}
      >
        <h2 className="title-gold" style={{ fontSize: '1.9em', margin: '0 0 .5em', textAlign: 'center' }}>
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}

const TONES = {
  blue: 'linear-gradient(#4aa3ff,#1f6fe0)',
  red: 'linear-gradient(#ff6b6b,#d62f2f)',
  ghost: 'rgba(255,255,255,.12)',
} as const

export function Btn({
  children,
  onClick,
  tone = 'blue',
  autoFocus,
}: {
  children: ReactNode
  onClick: () => void
  tone?: 'blue' | 'red' | 'ghost'
  autoFocus?: boolean
}) {
  return (
    <button
      type="button"
      autoFocus={autoFocus}
      onClick={onClick}
      className="min-h-[44px] w-full cursor-pointer rounded-xl px-4 font-bold text-white"
      style={{ background: TONES[tone], border: '2px solid rgba(255,255,255,.35)', fontSize: '1em' }}
    >
      {children}
    </button>
  )
}

export function SoundRow({
  label,
  on,
  volume,
  onToggle,
  onVolume,
}: {
  label: string
  on: boolean
  volume: number
  onToggle: () => void
  onVolume: (v: number) => void
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '.7em', margin: '.5em 0' }}>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        onClick={onToggle}
        className="min-h-[44px] cursor-pointer rounded-xl px-3 font-bold text-white"
        style={{ minWidth: '6.5em', background: on ? TONES.blue : TONES.ghost, border: '2px solid rgba(255,255,255,.35)' }}
      >
        {label}: {on ? 'Вкл.' : 'Изкл.'}
      </button>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(volume * 100)}
        disabled={!on}
        aria-label={`${label}: сила на звука`}
        onChange={(e) => onVolume(Number(e.target.value) / 100)}
        onPointerUp={() => play('tap')}
        style={{ flex: 1, opacity: on ? 1 : 0.4 }}
      />
    </div>
  )
}

const MODES: { id: InputMode; label: string }[] = [
  { id: 'auto', label: 'Автоматично' },
  { id: 'keyboard', label: 'Клавиатура и мишка' },
  { id: 'touch', label: 'Докосване' },
]

function ControlsRow() {
  const mode = useInput((s) => s.mode)
  return (
    <div role="radiogroup" aria-label="Управление" style={{ margin: '.5em 0' }}>
      <div style={{ fontWeight: 700, marginBottom: '.3em' }}>Управление</div>
      <div style={{ display: 'flex', gap: '.4em', flexWrap: 'wrap' }}>
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="radio"
            aria-checked={mode === m.id}
            onClick={() => {
              if (mode !== m.id) {
                setInputMode(m.id)
                play('tap')
              }
            }}
            className="min-h-[44px] flex-1 cursor-pointer rounded-xl px-2 font-bold text-white"
            style={{ background: mode === m.id ? TONES.blue : TONES.ghost, border: '2px solid rgba(255,255,255,.35)' }}
          >
            {m.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function SettingsModal() {
  const musicOn = useAudioSettings((s) => s.musicOn)
  const musicVolume = useAudioSettings((s) => s.musicVolume)
  const sfxOn = useAudioSettings((s) => s.sfxOn)
  const sfxVolume = useAudioSettings((s) => s.sfxVolume)
  return (
    <Backdrop title="Настройки">
      <div className="settings-grid">
        <style>{`@media (max-height: 500px) { .settings-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: .6em; align-items: start; } }`}</style>
        <SoundRow
          label="Музика"
          on={musicOn}
          volume={musicVolume}
          onToggle={() => {
            setAudio({ musicOn: !musicOn })
            play('tap')
          }}
          onVolume={(v) => setAudio({ musicVolume: v })}
        />
        <SoundRow
          label="Звуци"
          on={sfxOn}
          volume={sfxVolume}
          onToggle={() => {
            const next = !sfxOn
            setAudio({ sfxOn: next })
            if (next) play('tap')
          }}
          onVolume={(v) => setAudio({ sfxVolume: v })}
        />
        <ControlsRow />
      </div>
      <div style={{ display: 'grid', gap: '.5em', marginTop: '.8em' }}>
        <Btn tone="red" onClick={() => openModal('confirmReset')}>
          Нулирай прогреса
        </Btn>
        <Btn autoFocus onClick={() => closeModal()}>
          Затвори
        </Btn>
      </div>
    </Backdrop>
  )
}

export function ConfirmResetModal() {
  const g = useG()
  return (
    <Backdrop title={g('Сигурен ли си?', 'Сигурна ли си?')}>
      <p style={{ textAlign: 'center', margin: '0 0 .8em' }}>Целият ти прогрес (точки, монети и мисии) ще бъде изтрит.</p>
      <div style={{ display: 'grid', gap: '.5em' }}>
        <Btn
          tone="red"
          onClick={() => {
            useProgress.getState().resetProgress()
            closeModal()
            showToast('Прогресът е нулиран')
          }}
        >
          Да, нулирай
        </Btn>
        <Btn tone="ghost" autoFocus onClick={() => openModal('settings')}>
          Отказ
        </Btn>
      </div>
    </Backdrop>
  )
}
