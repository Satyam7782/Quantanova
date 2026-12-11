import { useId } from 'react';

/**
 * Official MRU-QUANTANOVA CLUB circular metallic gold emblem.
 * Features curved crest typography, laurel wreaths, central metallic Q,
 * elliptical atomic orbitals with electron nodes, and an intersecting quantum wave.
 */
export function ClubEmblem({ size = 240, animated = true, decorative = false, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const goldGradId = `qn-emblem-gold-${uid}`;
  const bevelGradId = `qn-emblem-bevel-${uid}`;
  const coreGlowId = `qn-emblem-core-${uid}`;
  const topArcId = `qn-emblem-top-arc-${uid}`;
  const bottomArcId = `qn-emblem-bot-arc-${uid}`;

  const laurelAngles = [-34, -22, -10, 2, 14, 26];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 320 320"
      fill="none"
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative ? 'true' : undefined}
      aria-label={decorative ? undefined : 'MRU-QUANTANOVA CLUB circular gold quantum emblem'}
      className={`select-none shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={goldGradId} x1="40" y1="24" x2="280" y2="296" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF0B8" />
          <stop offset="30%" stopColor="#F5B041" />
          <stop offset="65%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#A67C1E" />
        </linearGradient>

        <linearGradient id={bevelGradId} x1="20" y1="20" x2="300" y2="300" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5B041" />
          <stop offset="45%" stopColor="#8C6B1F" />
          <stop offset="75%" stopColor="#FFF2BF" />
          <stop offset="100%" stopColor="#D4AF37" />
        </linearGradient>

        <radialGradient id={coreGlowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFF7D6" stopOpacity="1" />
          <stop offset="28%" stopColor="#FFAA00" stopOpacity="0.85" />
          <stop offset="62%" stopColor="#D4AF37" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </radialGradient>

        {/* Top text path: clockwise along upper crest */}
        <path id={topArcId} d="M 48,160 A 112,112 0 1,1 272,160" />
        {/* Bottom text path: counter-clockwise along lower crest so text reads upright */}
        <path id={bottomArcId} d="M 44,164 A 116,116 0 0,0 276,164" />
      </defs>

      {/* Subtle obsidian medallion backdrop */}
      <circle cx="160" cy="160" r="150" fill="#050505" />

      {/* Outer segmented metallic crest rings */}
      <circle cx="160" cy="160" r="147" stroke={`url(#${bevelGradId})`} strokeWidth="4.5" />
      <circle cx="160" cy="160" r="139" stroke={`url(#${goldGradId})`} strokeWidth="1.25" strokeOpacity="0.7" />
      <circle
        cx="160"
        cy="160"
        r="134"
        stroke="#D4AF37"
        strokeWidth="1"
        strokeOpacity="0.4"
        strokeDasharray="6 4"
      />
      <circle cx="160" cy="160" r="98" stroke={`url(#${goldGradId})`} strokeWidth="1.75" strokeOpacity="0.82" />
      <circle cx="160" cy="160" r="93" stroke="#D4AF37" strokeWidth="0.75" strokeOpacity="0.4" />

      {/* Circular crest typography */}
      <text
        fill={`url(#${goldGradId})`}
        fontSize="16.5"
        fontWeight="700"
        letterSpacing="2.2"
        fontFamily="Space Grotesk, Inter, sans-serif"
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          MRU-QUANTANOVA CLUB
        </textPath>
      </text>

      <text
        fill={`url(#${goldGradId})`}
        fontSize="16.5"
        fontWeight="700"
        letterSpacing="3.4"
        fontFamily="Space Grotesk, Inter, sans-serif"
      >
        <textPath href={`#${bottomArcId}`} startOffset="50%" textAnchor="middle">
          QUANTANOVA
        </textPath>
      </text>

      {/* Side diamond crest separators */}
      <circle cx="42" cy="160" r="3" fill="#F5B041" />
      <circle cx="278" cy="160" r="3" fill="#F5B041" />

      {/* Left & Right Laurel Wreaths curving inside the inner ring */}
      <g opacity="0.9">
        {laurelAngles.map((deg) => (
          <g key={`left-${deg}`} transform={`rotate(${deg} 160 160)`}>
            <path
              d="M 80 160 C 74 154, 73 145, 79 140 C 85 145, 85 154, 80 160 Z"
              fill={`url(#${goldGradId})`}
            />
            <path
              d="M 86 164 C 90 158, 92 150, 88 144 C 82 149, 82 158, 86 164 Z"
              fill="#D4AF37"
              fillOpacity="0.82"
            />
          </g>
        ))}
        {laurelAngles.map((deg) => (
          <g key={`right-${deg}`} transform={`rotate(${-deg} 160 160) scale(-1 1) translate(-320 0)`}>
            <path
              d="M 80 160 C 74 154, 73 145, 79 140 C 85 145, 85 154, 80 160 Z"
              fill={`url(#${goldGradId})`}
            />
            <path
              d="M 86 164 C 90 158, 92 150, 88 144 C 82 149, 82 158, 86 164 Z"
              fill="#D4AF37"
              fillOpacity="0.82"
            />
          </g>
        ))}
      </g>

      {/* Vertical quantum axis with terminal micro-nodes */}
      <line x1="160" y1="68" x2="160" y2="252" stroke="#F5B041" strokeOpacity="0.45" strokeWidth="1" />
      <circle cx="160" cy="76" r="2.2" fill="#FFF0B8" />
      <circle cx="160" cy="244" r="2.2" fill="#FFF0B8" />

      {/* Central luminous quantum glow */}
      <circle cx="160" cy="160" r="64" fill={`url(#${coreGlowId})`} className={animated ? 'qn-core-pulse' : ''} />

      {/* Elliptical atomic orbitals + electron nodes */}
      <g className={animated ? 'qn-orbit-spin' : ''}>
        <ellipse
          cx="160"
          cy="160"
          rx="74"
          ry="28"
          transform="rotate(-32 160 160)"
          stroke={`url(#${goldGradId})`}
          strokeWidth="1.5"
          strokeOpacity="0.82"
        />
        <circle cx="222" cy="121" r="4.2" fill="#FFF0B8" />
        <circle cx="222" cy="121" r="7" fill="#FFAA00" fillOpacity="0.28" />
      </g>

      <g className={animated ? 'qn-orbit-spin-reverse' : ''}>
        <ellipse
          cx="160"
          cy="160"
          rx="74"
          ry="28"
          transform="rotate(34 160 160)"
          stroke="#F5B041"
          strokeWidth="1.4"
          strokeOpacity="0.72"
        />
        <circle cx="101" cy="199" r="4" fill="#F5B041" />
        <circle cx="101" cy="199" r="6.8" fill="#FFAA00" fillOpacity="0.25" />
      </g>

      {/* Intersecting Quantum Interference Wave */}
      <path
        d="M 102 160 Q 112 142 122 160 T 142 160 T 160 160 T 178 160 T 198 160 T 218 160"
        stroke="#FFF0B8"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeOpacity="0.95"
      />
      <path
        d="M 102 160 Q 112 178 122 160 T 142 160 T 160 160 T 178 160 T 198 160 T 218 160"
        stroke="#F5B041"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.75"
      />
      <line x1="94" y1="160" x2="226" y2="160" stroke="#FFF3C4" strokeOpacity="0.35" strokeWidth="1" />

      {/* Central Metallic Gold Q */}
      <circle cx="160" cy="160" r="44" stroke={`url(#${goldGradId})`} strokeWidth="9.5" />
      <circle cx="160" cy="160" r="48.5" stroke="#FFF0B8" strokeWidth="0.9" strokeOpacity="0.55" />
      <path
        d="M 164 166 L 210 212 L 200 214 L 158 171 Z"
        fill={`url(#${goldGradId})`}
        stroke="#FFF0B8"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />

      {/* Luminous quantum core */}
      <circle cx="160" cy="160" r="5" fill="#FFF8DC" />
    </svg>
  );
}
