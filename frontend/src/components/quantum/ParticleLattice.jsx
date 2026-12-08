const NODES = [
  { cx: 24, cy: 28, r: 1.5, gold: true },
  { cx: 92, cy: 18, r: 1, gold: false },
  { cx: 164, cy: 42, r: 1.5, gold: false },
  { cx: 238, cy: 20, r: 2, gold: true },
  { cx: 312, cy: 56, r: 1.2, gold: false },
  { cx: 56, cy: 96, r: 1.2, gold: false },
  { cx: 138, cy: 112, r: 2, gold: true },
  { cx: 214, cy: 88, r: 1, gold: false },
  { cx: 286, cy: 120, r: 1.5, gold: true },
];

/**
 * Restrained geometric particle lattice without heavy continuous animation loops.
 */
export function ParticleLattice({ className = '' }) {
  return (
    <svg
      viewBox="0 0 340 140"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M24 28 L92 18 L164 42 L238 20 L312 56 M56 96 L138 112 L214 88 L286 120 M92 18 L138 112 M164 42 L214 88 M238 20 L286 120"
        stroke="#252525"
        strokeWidth="1"
      />
      {NODES.map((node, idx) => (
        <circle
          key={idx}
          cx={node.cx}
          cy={node.cy}
          r={node.r}
          fill={node.gold ? '#D8BD83' : '#A3A3A3'}
          fillOpacity={node.gold ? 0.85 : 0.45}
        />
      ))}
    </svg>
  );
}
