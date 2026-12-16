/** Glitch, the mischievous pixel-cube blob (05b §10.5). Pure SVG, decorative for the mission's story. */
export default function Glitch({ mood, hit, heal }: { mood: 'mean' | 'friendly'; hit?: boolean; heal?: boolean }) {
  const friendly = mood === 'friendly'
  const body = friendly ? '#6f7bff' : '#8b3dff'
  const accent = friendly ? '#3ee8c5' : '#ff2fd0'
  const cyan = '#2ff3ff'
  const dark = '#5b1fc9'
  const ink = '#1b0b3a'
  const cls = `mx-glitch ${friendly ? 'mx-glitch-friendly' : ''} ${hit ? 'mx-glitch-hit' : ''} ${heal ? 'mx-glitch-heal' : ''}`
  return (
    <svg className={cls} viewBox="0 0 160 160" role="img" aria-label={friendly ? 'Глич — приятелски настроен' : 'Глич'}>
      <ellipse cx="80" cy="146" rx="46" ry="7" fill="rgba(0,0,0,.28)" />
      <rect x="26" y="26" width="14" height="14" fill={body} />
      <rect x="120" y="22" width="12" height="12" fill={accent} />
      <rect x="136" y="64" width="10" height="10" fill={cyan} />
      <rect x="12" y="84" width="10" height="10" fill={accent} />
      <g className="mx-glitch-body">
        <rect x="46" y="34" width="68" height="14" fill={body} />
        <rect x="34" y="48" width="92" height="74" fill={body} />
        <rect x="46" y="122" width="68" height="12" fill={body} />
        <rect x="34" y="48" width="18" height="18" fill={accent} />
        <rect x="108" y="104" width="18" height="18" fill={cyan} />
        <rect x="62" y="20" width="16" height="16" fill={cyan} />
        <rect x="86" y="14" width="16" height="16" fill={accent} />
        <rect x="40" y="108" width="14" height="14" fill={dark} />
        <rect x="100" y="48" width="14" height="14" fill={dark} />
        <rect className="mx-glitch-slice" x="30" y="84" width="100" height="8" fill={cyan} opacity={0.55} />
        <rect className="mx-glitch-slice mx-glitch-s2" x="30" y="60" width="100" height="6" fill={accent} opacity={0.5} />
        <circle cx="62" cy="78" r="19" fill="#fff" />
        <circle cx="100" cy="78" r="19" fill="#fff" />
        <g className="mx-glitch-pupils">
          <circle cx="65" cy="81" r="9" fill={ink} />
          <circle cx="103" cy="81" r="9" fill={ink} />
          <circle cx="62" cy="77" r="3.2" fill="#fff" />
          <circle cx="100" cy="77" r="3.2" fill="#fff" />
        </g>
        {friendly ? (
          <>
            <path d="M46 56 Q62 46 78 56" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
            <path d="M84 56 Q100 46 116 56" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
            <path d="M60 106 Q80 126 100 106 Z" fill="#ff7aa8" stroke={ink} strokeWidth="4" strokeLinejoin="round" />
            <circle cx="46" cy="104" r="7" fill="#ff9ec4" opacity={0.8} />
            <circle cx="114" cy="104" r="7" fill="#ff9ec4" opacity={0.8} />
          </>
        ) : (
          <>
            <line x1="46" y1="54" x2="78" y2="60" stroke={ink} strokeWidth="5" strokeLinecap="round" />
            <line x1="84" y1="60" x2="116" y2="54" stroke={ink} strokeWidth="5" strokeLinecap="round" />
            <path d="M60 108 Q70 118 80 110 Q90 118 100 108" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
      </g>
    </svg>
  )
}
