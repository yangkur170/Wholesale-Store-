/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      // App-wide professional font stack. Inter for Latin, Noto Sans Khmer
      // for Khmer glyphs, then system fallbacks.
      fontFamily: {
        // Body / UI font
        sans: [
          'Plus Jakarta Sans',
          'Noto Sans Khmer',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
        // Title / heading font (clean neo-grotesque)
        heading: ['Inter', 'Noto Sans Khmer', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
