/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        qn: {
          black: 'var(--qn-black)',
          charcoal: 'var(--qn-charcoal)',
          surface: 'var(--qn-surface)',
          gold: 'var(--qn-gold)',
          champagne: 'var(--qn-champagne)',
          amber: 'var(--qn-amber)',
          white: 'var(--qn-white)',
          grey: 'var(--qn-grey)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      borderRadius: {
        qn: '0.5rem',
        'qn-lg': '0.75rem',
      },
      boxShadow: {
        'qn-subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.85)',
        'qn-elevated': '0 14px 36px -10px rgba(0, 0, 0, 0.92), 0 0 24px -10px rgba(212, 175, 55, 0.2)',
        'qn-gold-glow': '0 0 28px -6px rgba(245, 176, 65, 0.28)',
      },
    },
  },
  plugins: [],
};
