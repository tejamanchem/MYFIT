/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './mobile.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        sidebar: {
          DEFAULT: '#2B3044',
          dark: '#222638',
          hover: '#363C54',
          active: '#3F4762',
        },
        coral: {
          50: '#FFF1EE',
          100: '#FFE0DA',
          200: '#FFC2B6',
          400: '#F77964',
          500: '#F25C43',
          600: '#E0462C',
          700: '#BC331D',
        },
        surface: '#F4F6FA',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.05), 0 1px 2px rgba(15, 23, 42, 0.03)',
        elevated: '0 10px 25px -5px rgba(15, 23, 42, 0.12), 0 4px 10px -4px rgba(15, 23, 42, 0.06)',
        phone: '0 24px 60px -15px rgba(15, 23, 42, 0.35), 0 0 0 8px #111827',
      },
    },
  },
  plugins: [],
};
