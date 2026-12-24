/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Uch rang: feruza (asosiy), qora (yozuv), kulrang (fon). Qizil faqat bekor qilish uchun.
        navy: { DEFAULT: '#101817', 2: '#EEF2F1', 3: '#98A5A2' },
        brand: { DEFAULT: '#12CDBB', soft: '#E4F9F6', ink: '#00796F' },
        gold: { DEFAULT: '#12CDBB', soft: '#F1F4F3', ink: '#101817' },
        ink: { DEFAULT: '#101817', 2: '#47524F', 3: '#66716E' },
        line: '#DDE4E2',
        bg: '#F7F9F8',
      },
      fontFamily: { sans: ['Manrope Variable', 'Manrope', 'system-ui', 'sans-serif'] },
      borderRadius: { xl2: '18px' },
    },
  },
  plugins: [],
};
