/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: { 50: '#F5F3FF', 100: '#EDE9FE', 200: '#DDD6FE', 300: '#C4B5FD', 400: '#A78BFA', 500: '#8B66F2', 600: '#6C47EA', 700: '#5B3FD9', 800: '#4A2FB0', 900: '#372385' },
        ink: { 900: '#1E1B3A', 700: '#3B3760', 500: '#6B6890', 400: '#8E8BB0', 300: '#B6B3D0' },
        page: '#F6F4FE',
      },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'], mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'] },
      boxShadow: { card: '0 1px 2px rgba(91,63,217,.05), 0 4px 16px rgba(91,63,217,.06)', pop: '0 12px 40px rgba(60,40,140,.22)' },
      backgroundImage: { 'brand-gradient': 'linear-gradient(90deg,#5B3FD9 0%,#6C47EA 50%,#8B66F2 100%)', 'brand-soft': 'linear-gradient(135deg,#EDE9FE 0%,#F5F3FF 60%,#FFFFFF 100%)' },
      keyframes: { wave: { '0%,100%': { transform: 'scaleY(.35)' }, '50%': { transform: 'scaleY(1)' } }, shimmer: { '100%': { transform: 'translateX(100%)' } }, floaty: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-6px)' } }, pop: { '0%': { opacity: 0, transform: 'translateY(8px) scale(.98)' }, '100%': { opacity: 1, transform: 'none' } } },
      animation: { wave: 'wave 1s ease-in-out infinite', floaty: 'floaty 4s ease-in-out infinite', pop: 'pop .18s ease-out' },
    },
  },
  plugins: [],
};
