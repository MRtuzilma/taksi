/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Uch rang: feruza (asosiy), qora (yozuv), to‘q feruza (ikkinchi rang, fonlar), kulrang (fon). Qizil faqat bekor qilish uchun.
        // Kunduzgi va tungi qiymatlari src/index.css da (:root va .dark).
        navy: { DEFAULT: 'rgb(var(--navy) / <alpha-value>)', 2: 'rgb(var(--soft) / <alpha-value>)', 3: 'rgb(var(--mute) / <alpha-value>)' },
        brand: { DEFAULT: '#12CDBB', soft: 'rgb(var(--brand-soft) / <alpha-value>)', ink: 'rgb(var(--brand-ink) / <alpha-value>)' },
        gold: { DEFAULT: '#12CDBB', soft: 'rgb(var(--soft) / <alpha-value>)', ink: 'rgb(var(--ink) / <alpha-value>)' },
        ink: { DEFAULT: 'rgb(var(--ink) / <alpha-value>)', 2: 'rgb(var(--ink-2) / <alpha-value>)', 3: 'rgb(var(--ink-3) / <alpha-value>)' },
        line: 'rgb(var(--line) / <alpha-value>)',
        hair: 'rgb(var(--hair) / <alpha-value>)',
        soft: 'rgb(var(--soft) / <alpha-value>)',
        canvas: 'rgb(var(--base) / <alpha-value>)',
        mute: 'rgb(var(--mute) / <alpha-value>)',
        bg: 'rgb(var(--bg) / <alpha-value>)',
      },
      backgroundColor: { white: 'rgb(var(--surface) / <alpha-value>)' },
      fontFamily: { sans: ['Manrope Variable', 'Manrope', 'system-ui', 'sans-serif'] },
      borderRadius: { xl2: '18px' },
    },
  },
  plugins: [],
};
