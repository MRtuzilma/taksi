/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0B1F4D', 2: '#16306E', 3: '#2D4C93' },
        brand: { DEFAULT: '#1E6BFF', soft: '#E8F0FF' },
        gold: { DEFAULT: '#F5B700', soft: '#FFF6D6', ink: '#5C4300' },
        ink: { DEFAULT: '#0B1F4D', 2: '#3A4A6B', 3: '#5A6785' },
        line: '#D3DCEB',
        bg: '#F7F9FD',
      },
      fontFamily: { sans: ['Manrope Variable', 'Manrope', 'system-ui', 'sans-serif'] },
      borderRadius: { xl2: '18px' },
    },
  },
  plugins: [],
};
