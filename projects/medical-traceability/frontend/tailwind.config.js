/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        medical: {
          50:  '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
        },
        status: {
          success: '#059669',
          warning: '#d97706',
          danger:  '#e11d48',
          neutral: '#64748b',
        }
      },
      animation: {
        shimmer:  'shimmer 2s infinite',
        'slide-in': 'slideIn 0.3s ease-out',
        'fade-in':  'fadeIn 0.5s ease-out',
        'blur-out': 'blurOut 0.5s ease-out forwards',
      },
      keyframes: {
        shimmer: {
          '0%':   { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        slideIn: {
          '0%':   { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)',    opacity: '1' },
        },
        fadeIn: {
          '0%':   { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        blurOut: {
          '0%':   { filter: 'blur(8px)', opacity: '0' },
          '100%': { filter: 'blur(0)',   opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
