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
          white: 'var(--qn-white)',
          grey: 'var(--qn-grey)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['Manrope', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      borderRadius: {
        qn: '0.5rem',
        'qn-lg': '0.75rem',
      },
      boxShadow: {
        'qn-subtle': '0 1px 2px 0 rgba(16, 16, 16, 0.7)',
        'qn-elevated': '0 12px 32px -8px rgba(16, 16, 16, 0.85)',
      },
    },
  },
  plugins: [],
};
