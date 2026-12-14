/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        sumi: {
          canvas: '#0E0F12',
          surface: '#16181D',
          elevated: '#1D2028',
          border: 'rgba(255, 255, 255, 0.08)',
        },
        gold: {
          DEFAULT: '#D4AF37',
          hover: '#E5C158',
          muted: 'rgba(212, 175, 55, 0.14)',
        },
        washi: {
          off: '#F4F1EA',
          canvas: '#F6F4EF',
          surface: '#FFFFFF',
          ink: '#141518',
          indigo: '#3E5673',
        },
        muted: {
          meta: '#8E939E',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      transitionTimingFunction: {
        editorial: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      boxShadow: {
        glass: '0 16px 48px -12px rgba(0, 0, 0, 0.55)',
        gold: '0 0 24px -4px rgba(212, 175, 55, 0.3)',
      },
    },
  },
  plugins: [],
};
