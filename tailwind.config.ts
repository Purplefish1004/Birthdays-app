import type { Config } from 'tailwindcss';

/**
 * Two themes, one set of components.
 *
 * Every token below resolves to a CSS variable, so switching `data-theme` on
 * <html> re-skins the entire app without a single component knowing about it.
 * Colours are stored as "R G B" triplets so Tailwind's opacity modifiers
 * (bg-ink/10, bg-white/85) keep working.
 *
 *   default  — editorial: serif, flat saturated tiles, tight radii
 *   chill    — relaxed: rounded sans, bright playful tiles, big soft radii
 */
const rgb = (name: string) => `rgb(var(${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: ['selector', '[data-theme="never"]'],
  content: ['./src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: rgb('--c-ink'),
          2: rgb('--c-ink-2'),
          3: rgb('--c-ink-3'),
        },
        hairline: rgb('--c-hairline'),
        surface: rgb('--c-surface'),
        danger: rgb('--c-danger'),
        // Rotating tile colours. Deliberately unnamed by hue — what "hue-1"
        // actually looks like is the theme's business, not the component's.
        'hue-1': rgb('--c-hue-1'),
        'hue-2': rgb('--c-hue-2'),
        'hue-3': rgb('--c-hue-3'),
        'hue-4': rgb('--c-hue-4'),
        'hue-5': rgb('--c-hue-5'),
        'hue-6': rgb('--c-hue-6'),
      },
      fontFamily: {
        sans: ['var(--font-ui)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        tile: 'var(--r-tile)',
        inner: 'var(--r-inner)',
        pill: '999px',
      },
      letterSpacing: {
        tightest: 'var(--ls-tightest)',
        tighter: 'var(--ls-tighter)',
        tight: 'var(--ls-tight)',
      },
      transitionTimingFunction: {
        ease: 'cubic-bezier(.22,1,.36,1)',
        bounce: 'cubic-bezier(.34,1.56,.64,1)',
      },
      keyframes: {
        drift: {
          '0%,100%': { transform: 'translateY(0) rotate(var(--rot,0deg))' },
          '50%': { transform: 'translateY(-14px) rotate(calc(var(--rot,0deg) + 3.5deg))' },
        },
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        pop: {
          '0%': { opacity: '0', transform: 'scale(.9) translateY(10px)' },
          '70%': { transform: 'scale(1.02) translateY(0)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
      },
      animation: {
        drift: 'drift 9s ease-in-out infinite',
        'fade-up': 'var(--anim-enter)',
        pop: 'pop .55s cubic-bezier(.34,1.56,.64,1) both',
      },
    },
  },
  plugins: [],
};

export default config;
