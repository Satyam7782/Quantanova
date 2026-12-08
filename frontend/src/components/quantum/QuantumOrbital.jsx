/**
 * Minimal quantum orbital illustration.
 * Uses CSS-only slow rotation that respects prefers-reduced-motion.
 */
export function QuantumOrbital({ size = 280, animated = true, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 320 320"
      fill="none"
      aria-hidden="true"
      className={`select-none pointer-events-none ${className}`}
    >
      {/* Coordinate crosshairs */}
      <line x1="160" y1="16" x2="160" y2="304" stroke="#252525" strokeWidth="1" strokeDasharray="3 5" />
      <line x1="16" y1="160" x2="304" y2="160" stroke="#252525" strokeWidth="1" strokeDasharray="3 5" />

      {/* Outer precision ring */}
      <circle cx="160" cy="160" r="132" stroke="#252525" strokeWidth="1" />

      {/* Primary orbital group */}
      <g className={animated ? 'qn-orbit-spin' : ''}>
        <ellipse
          cx="160"
          cy="160"
          rx="124"
          ry="48"
          transform="rotate(-24 160 160)"
          stroke="#B89A5A"
          strokeOpacity="0.55"
          strokeWidth="1"
        />
        <circle cx="272" cy="110" r="3.5" fill="#D8BD83" />
      </g>

      {/* Secondary orbital group */}
      <g className={animated ? 'qn-orbit-spin-reverse' : ''}>
        <ellipse
          cx="160"
          cy="160"
          rx="116"
          ry="44"
          transform="rotate(36 160 160)"
          stroke="#D8BD83"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        <circle cx="67" cy="92" r="3" fill="#B89A5A" />
      </g>

      {/* Inner reference ring & nucleus */}
      <circle cx="160" cy="160" r="56" stroke="#252525" strokeWidth="1" />
      <circle cx="160" cy="160" r="10" stroke="#B89A5A" strokeWidth="1.25" />
      <circle cx="160" cy="160" r="3.5" fill="#D8BD83" />
    </svg>
  );
}
