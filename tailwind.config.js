/** @type {import('tailwindcss').Config} */
const c = v => `rgb(var(--${v}) / <alpha-value>)`

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: c('bg'), 'bg-2': c('bg-2'), surface: c('surface'), raised: c('raised'),
        ink: c('text'), muted: c('muted'),
        cyan: c('cyan'), amber: c('amber'), verm: c('verm'), 'on-verm': c('on-verm'), 'on-accent': c('on-accent'),
        city: { tokyo: c('tokyo'), kyoto: c('kyoto'), osaka: c('osaka'), fuji: c('fuji'), san: c('san') },
        line: 'var(--line)', 'line-2': 'var(--line-2)', glass: 'var(--glass)', kanji: 'var(--kanji)',
      },
      fontFamily: {
        display: ['Archivo', 'Inter', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"Share Tech Mono"', '"JetBrains Mono"', 'ui-monospace', 'monospace'],
        jp: ['"Shippori Mincho"', 'serif'],
      },
      fontSize: {
        eyebrow: ['12px', { lineHeight: '1.4', letterSpacing: '0.18em' }],
        label: ['12px', { lineHeight: '1.4', letterSpacing: '0.14em' }],
        body: ['14px', { lineHeight: '1.5' }],
        lead: ['19px', { lineHeight: '1.5' }],
        'display-sm': ['22px', { lineHeight: '1.1' }],
        'display-md': ['34px', { lineHeight: '1.1', letterSpacing: '0.06em' }],
        'display-lg': ['56px', { lineHeight: '1' }],
        'display-xl': ['104px', { lineHeight: '0.95', letterSpacing: '0.08em' }],
      },
      spacing: { 4.5: '18px', 13: '52px', 18: '72px' },
      // Hard-edged, industrial corners (round avatars and toggles still use rounded-full).
      borderRadius: { chip: '3px', card: '4px', hero: '6px', lg: '4px', xl: '5px' },
      boxShadow: { 'glow-cyan': 'var(--glow-cyan)', 'glow-amber': 'var(--glow-amber)', 'glow-verm': 'var(--glow-verm)', lift: 'var(--lift)' },
      backgroundImage: { hero: 'var(--hero)', photo: 'var(--photo)' },
      backdropBlur: { glass: '14px' },
      transitionDuration: { fast: '120ms', base: '200ms', slow: '420ms' },
      transitionTimingFunction: { out: 'cubic-bezier(.2,.7,.2,1)', inout: 'cubic-bezier(.65,0,.35,1)' },
      keyframes: {
        pulse: { '0%,100%': { opacity: '.55' }, '50%': { opacity: '1' } },
        flash: { '0%': { boxShadow: '0 0 0 0 rgb(var(--cyan) / .6)' }, '100%': { boxShadow: '0 0 0 12px rgb(var(--cyan) / 0)' } },
      },
      animation: { pulse: 'pulse 2.4s ease-in-out infinite', flash: 'flash 600ms cubic-bezier(.2,.7,.2,1) 1' },
    },
  },
  plugins: [],
}
