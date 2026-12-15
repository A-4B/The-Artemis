import type { Config } from 'tailwindcss';

/**
 * Warm, calming pastel palette. Colours are defined as HSL-friendly hex values so
 * they can be swapped without touching components. Contrast pairs were checked
 * for WCAG AA (>= 4.5:1) against the surfaces they are used on.
 */
const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        lavender: {
          50: '#f6f4ff',
          100: '#ece7ff',
          200: '#d9d0ff',
          300: '#bda9f7',
          400: '#9d82ea',
          500: '#7f63d6',
          600: '#6549b3',
          700: '#4f398c',
          800: '#3a2a66',
          900: '#281d46',
        },
        peach: {
          50: '#fff7f2',
          100: '#ffeade',
          200: '#ffd6bd',
          300: '#ffb98e',
          400: '#fb9a63',
          500: '#ef7d40',
          600: '#c85f28',
          700: '#9b481d',
          800: '#6f3315',
          900: '#4a220e',
        },
        sage: {
          50: '#f3f8f4',
          100: '#e3f0e6',
          200: '#c6e0cd',
          300: '#9cc9a8',
          400: '#6faa80',
          500: '#4f8c62',
          600: '#3d6f4d',
          700: '#2f563c',
          800: '#223e2c',
          900: '#17291d',
        },
        ink: {
          50: '#f7f7f9',
          400: '#8b8b98',
          500: '#6a6a78',
          700: '#3b3b47',
          900: '#1d1d24',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '1.25rem',
      },
      boxShadow: {
        soft: '0 8px 30px -12px rgba(40, 29, 70, 0.25)',
      },
      keyframes: {
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(4px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 200ms ease-out both',
      },
    },
  },
  plugins: [],
};

export default config;
