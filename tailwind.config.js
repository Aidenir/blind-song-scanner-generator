/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        night: '#160b29',
        nightdark: '#0b0518',
        party: {
          pink: '#FF2E97',
          orange: '#FF7A00',
          gold: '#FFD23F',
          cyan: '#19E3FF',
          violet: '#9D4EDD',
        },
      },
      fontFamily: {
        display: ['Unbounded', 'system-ui', 'sans-serif'],
        body: ['"Hanken Grotesk"', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'party-grad':
          'linear-gradient(100deg, #FF2E97 0%, #FF7A00 52%, #FFD23F 100%)',
        'gradient-radial-t':
          'radial-gradient(ellipse at top, var(--tw-gradient-stops))',
      },
      boxShadow: {
        glow: '0 10px 40px -8px rgba(255,46,151,0.55)',
        'glow-cyan': '0 10px 40px -8px rgba(25,227,255,0.45)',
      },
      keyframes: {
        floaty: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%,100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        floaty: 'floaty 6s ease-in-out infinite',
        shimmer: 'shimmer 6s ease infinite',
      },
    },
  },
  plugins: [],
};
