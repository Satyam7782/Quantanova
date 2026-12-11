/**
 * Decorative subtle metallic-gold PCB circuit-board traces for top-right and bottom-left corners.
 * Pure vector SVG, non-interactive and invisible to assistive screen readers.
 */
export function CircuitCorners({ opacityClass = 'opacity-40', className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${opacityClass} ${className}`}
    >
      {/* Top-right PCB circuit traces */}
      <svg
        viewBox="0 0 360 280"
        fill="none"
        className="absolute -top-2 -right-2 w-48 sm:w-64 md:w-80 text-[#D4AF37]"
      >
        <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 360 18 H 250 L 224 44 H 136 L 114 66" />
          <path d="M 360 40 H 272 L 246 66 H 178 L 154 90 V 134" />
          <path d="M 340 0 V 64 L 308 96 V 164 L 284 188" />
          <path d="M 314 0 V 48 L 282 80 H 214 L 188 106 V 166" />
          <path d="M 278 0 V 26 L 254 50" />
          <path d="M 360 88 H 328 L 298 118 V 196 L 270 224" />
          <path d="M 360 132 H 344 L 320 156 V 236" />
        </g>
        <g fill="#F5B041">
          <circle cx="114" cy="66" r="3.2" />
          <circle cx="154" cy="134" r="3.2" />
          <circle cx="188" cy="166" r="3" />
          <circle cx="284" cy="188" r="3.5" />
          <circle cx="270" cy="224" r="3" />
          <circle cx="320" cy="236" r="3.5" />
          <circle cx="254" cy="50" r="2.6" />
        </g>
        <g stroke="#FFAA00" strokeWidth="1.3" fill="#000000">
          <circle cx="224" cy="44" r="3.5" />
          <circle cx="282" cy="80" r="3.5" />
        </g>
      </svg>

      {/* Bottom-left PCB circuit traces */}
      <svg
        viewBox="0 0 360 280"
        fill="none"
        className="absolute -bottom-2 -left-2 w-48 sm:w-64 md:w-80 text-[#D4AF37]"
      >
        <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 0 262 H 110 L 136 236 H 224 L 246 214" />
          <path d="M 0 240 H 88 L 114 214 H 182 L 206 190 V 146" />
          <path d="M 20 280 V 216 L 52 184 V 116 L 76 92" />
          <path d="M 46 280 V 232 L 78 200 H 146 L 172 174 V 114" />
          <path d="M 82 280 V 254 L 106 230" />
          <path d="M 0 192 H 32 L 62 162 V 84 L 90 56" />
          <path d="M 0 148 H 16 L 40 124 V 44" />
        </g>
        <g fill="#F5B041">
          <circle cx="246" cy="214" r="3.2" />
          <circle cx="206" cy="146" r="3.2" />
          <circle cx="172" cy="114" r="3" />
          <circle cx="76" cy="92" r="3.5" />
          <circle cx="90" cy="56" r="3" />
          <circle cx="40" cy="44" r="3.5" />
          <circle cx="106" cy="230" r="2.6" />
        </g>
        <g stroke="#FFAA00" strokeWidth="1.3" fill="#000000">
          <circle cx="136" cy="236" r="3.5" />
          <circle cx="78" cy="200" r="3.5" />
        </g>
      </svg>
    </div>
  );
}
