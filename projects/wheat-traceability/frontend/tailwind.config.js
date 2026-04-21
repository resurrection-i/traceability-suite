/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        wheat: {
          50: '#fff9eb',
          100: '#fef0c7',
          200: '#fddd8c',
          300: '#f9c95d',
          400: '#e9af2c',
          500: '#c89016',
          600: '#a87312',
          700: '#885810',
          800: '#6d4612',
          900: '#593b14',
        },
        field: {
          50: '#eefbf1',
          100: '#d8f5df',
          200: '#b4e8c2',
          300: '#84d69c',
          400: '#54bf73',
          500: '#339c56',
          600: '#247d43',
          700: '#1f6338',
          800: '#1c4f2f',
          900: '#194129',
        },
      },
      animation: {
        shimmer: 'shimmer 2s infinite',
        'slide-in': 'slideIn 0.3s ease-out',
        'fade-in': 'fadeIn 0.5s ease-out',
        'blur-out': 'blurOut 0.5s ease-out forwards',
      },
      keyframes: {
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        slideIn: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        blurOut: {
          '0%': { filter: 'blur(8px)', opacity: '0' },
          '100%': { filter: 'blur(0)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
