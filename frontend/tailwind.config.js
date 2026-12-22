/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Segoe UI"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Roboto', 'sans-serif'],
        mono: ['"Segoe UI"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Roboto', 'sans-serif'],
      },
      fontWeight: {
        extrabold: '700',
        black: '700',
      },
      colors: {
        fia: {
          navy: '#1E2956',
          'navy-dark': '#141D3B',
          'navy-deep': '#0C1226',
          'navy-hover': '#26346B',
          border: '#334375',
          red: '#DD1A2B',
          'red-hover': '#C41625',
          'red-active': '#A8121F',
          gold: '#F8C901',
          blue: '#6EA0FF',
        },
        app: {
          bg: '#F4F6FB',
          panel: '#FFFFFF',
          secondary: '#EEF2F8',
          input: '#FFFFFF',
          'input-focus': '#F8FAFC',
          border: '#CBD5E1',
          primary: '#DD1A2B',
          'primary-hover': '#C41625',
          'primary-pressed': '#A8121F',
          accent: '#1E2956',
          gold: '#F8C901',
          success: '#047857',
          'success-light': '#10B981',
          warning: '#A16207',
          error: '#B91C1C',
          text: '#141D3B',
          'text-secondary': '#334155',
          'text-muted': '#52607A',
        },
        fiesta: {
          50: '#fafafa',
          100: '#f5f5f5',
          200: '#e5e5e5',
          300: '#d4d4d4',
          400: '#a3a3a3',
          500: '#DD1A2B',
          600: '#C41625',
          700: '#A8121F',
          800: '#1E2956',
          900: '#141D3B',
          950: '#0C1226',
        },
        navy: {
          800: '#1E2956',
          850: '#141D3B',
          900: '#101836',
          950: '#0C1226',
        }
      }
    },
  },
  plugins: [],
}
