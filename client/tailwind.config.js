/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#F0F9F1',
          100: '#DCF1DF',
          200: '#BBE3C1',
          300: '#8ACD96',
          400: '#55B268',
          500: '#2F9A4D',
          600: '#237A3C',
          700: '#1D6232',
          800: '#194E2A',
          900: '#123B20',
        },
        accent: {
          50: '#FFF8EB',
          100: '#FEEFC9',
          300: '#FBCB6A',
          500: '#F59E0B',
          600: '#D97706',
          700: '#B45309',
        },
        bg: '#FAF8F4',
        surface: { DEFAULT: '#FFFFFF', muted: '#F3F0E9' },
        line: '#E5E0D5',
        ink: { DEFAULT: '#1F2A24', muted: '#5B6760', subtle: '#8A948E' },
        success: { DEFAULT: '#237A3C', bg: '#E8F5EA' },
        info: { DEFAULT: '#2563EB', bg: '#E6EEFD' },
        warning: { DEFAULT: '#D97706', bg: '#FEF3DC' },
        danger: { DEFAULT: '#DC2626', bg: '#FDE8E8' },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Bengali', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'Noto Sans Bengali', 'sans-serif'],
      },
      borderRadius: { sm: '6px', md: '12px', lg: '16px', xl: '24px' },
      boxShadow: {
        sm: '0 1px 2px rgba(31,42,36,0.06)',
        md: '0 4px 12px rgba(31,42,36,0.08)',
        lg: '0 12px 28px rgba(31,42,36,0.12)',
      },
    },
  },
  plugins: [],
};
