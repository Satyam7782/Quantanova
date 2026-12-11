export function PillarExploreIcon({ className = 'h-12 w-12' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <ellipse cx="32" cy="32" rx="24" ry="9.5" stroke="#F5B041" strokeWidth="1.8" />
      <ellipse
        cx="32"
        cy="32"
        rx="24"
        ry="9.5"
        transform="rotate(60 32 32)"
        stroke="#D4AF37"
        strokeWidth="1.8"
      />
      <ellipse
        cx="32"
        cy="32"
        rx="24"
        ry="9.5"
        transform="rotate(-60 32 32)"
        stroke="#D4AF37"
        strokeWidth="1.8"
      />
      <circle cx="32" cy="32" r="3.5" fill="#FFAA00" />
      <circle cx="52" cy="32" r="2.2" fill="#FFF0B8" />
    </svg>
  );
}

export function PillarResearchIcon({ className = 'h-12 w-12' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      {/* Small top precision gear */}
      <g transform="translate(32 13)" stroke="#F5B041" strokeWidth="1.5">
        <circle cx="0" cy="0" r="4.2" fill="#0A0A0A" />
        <path d="M0 -7.5V-5.5 M0 5.5V7.5 M-7.5 0H-5.5 M5.5 0H7.5 M-5.3 -5.3L-3.8 -3.8 M3.8 3.8L5.3 5.3 M5.3 -5.3L3.8 -3.8 M-3.8 3.8L-5.3 5.3" strokeLinecap="round" />
      </g>
      {/* Network nodes radiating from flask */}
      <path d="M23 36L14 31 M41 36L50 31 M20 46L13 51 M44 46L51 51" stroke="#D4AF37" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="13" cy="30.5" r="2.3" fill="#FFAA00" />
      <circle cx="51" cy="30.5" r="2.3" fill="#FFAA00" />
      <circle cx="12.5" cy="51.5" r="2.3" fill="#F5B041" />
      <circle cx="51.5" cy="51.5" r="2.3" fill="#F5B041" />
      {/* Erlenmeyer laboratory flask */}
      <path
        d="M27 23H37M28.5 23V31L20.5 47C19.5 49 21 51.5 23.3 51.5H40.7C43 51.5 44.5 49 43.5 47L35.5 31V23"
        stroke="#F5B041"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M23.5 43.5H40.5L42.5 47.5C43 48.6 42.2 50 40.8 50H23.2C21.8 50 21 48.6 21.5 47.5L23.5 43.5Z" fill="#D4AF37" fillOpacity="0.4" />
    </svg>
  );
}

export function PillarCollaborateIcon({ className = 'h-12 w-12' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      {/* Left cuff & hand */}
      <path d="M8 27L16 23L22 35L14 39Z" stroke="#F5B041" strokeWidth="1.8" strokeLinejoin="round" fill="#D4AF37" fillOpacity="0.22" />
      {/* Right cuff & hand */}
      <path d="M56 27L48 23L42 35L50 39Z" stroke="#F5B041" strokeWidth="1.8" strokeLinejoin="round" fill="#D4AF37" fillOpacity="0.22" />
      {/* Clasped hands & fingers */}
      <path
        d="M17 24.5C21 22 25.5 22 29.5 24.5L36.5 20.5C39.5 19 43.5 20.5 46.5 24.5"
        stroke="#F5B041"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M21.5 35.5L28 42C29.5 43.5 31.8 43.5 33 42L34.5 40.5L37 42.5C38.5 43.5 40.5 43 41.5 41.5L44 38.5C45 37 45 34.5 43.5 33L33.5 24.5C31.5 23 28.5 23.5 26.8 25.5L24.5 28.2C23.5 29.4 24 31 25.5 31.6C27.2 32.3 29.2 31.5 30.2 29.8L32 27.5"
        stroke="#FFAA00"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M27.5 39L30.5 35.5 M31.5 41.5L34.5 38 M36 41L39 37.5" stroke="#F5B041" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function PillarInnovateIcon({ className = 'h-12 w-12' }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      {/* Left half: mechanical precision gear */}
      <path
        d="M31 12H26.8L25.6 16.5C24.2 16.9 22.9 17.5 21.7 18.2L17.8 15.8L14.8 18.8L17.2 22.7C16.5 23.9 15.9 25.2 15.5 26.6L11 27.8V32.2L15.5 33.4C15.9 34.8 16.5 36.1 17.2 37.3L14.8 41.2L17.8 44.2L21.7 41.8C22.9 42.5 24.2 43.1 25.6 43.5L26.8 48H31V12Z"
        stroke="#F5B041"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill="#D4AF37"
        fillOpacity="0.22"
      />
      <path d="M31 23A7 7 0 0 0 31 37" stroke="#FFAA00" strokeWidth="1.8" />
      {/* Right half: glowing lightbulb & filament */}
      <path
        d="M31 12.5C40.4 12.5 47.5 19.8 47.5 28.8C47.5 34.3 44.6 38.7 41.5 41.8C39.8 43.5 39 45.4 39 47.8H31"
        stroke="#F5B041"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M31 22.5C34.8 22.5 37.5 25.4 37.5 29C37.5 32 35.6 34.1 34 36.2V42" stroke="#FFAA00" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M26 51.5H38.5 M27.5 55H37" stroke="#D4AF37" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
