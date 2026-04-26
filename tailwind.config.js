/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          light: '#e6f8f1',
          DEFAULT: '#00c07f',
          dark: '#00a86f',
        },
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.5rem',
        'system-card': 'var(--radius-system-card)',
        'system-button': 'var(--radius-system-button)',
        'system-input': 'var(--radius-system-input)',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'fade-in-backdrop': 'fadeIn 0.3s ease-out',
        'modal-entry': 'modalEntry 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'scan-line': 'scanLine 2s linear infinite',
        'slide-in-from-top': 'slideInFromTop 0.2s ease-out',
        'slide-in-from-right': 'slideInFromRight 0.3s ease-out',
        'zoom-in': 'zoomIn 0.1s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        modalEntry: {
          '0%': { transform: 'scale(0.9) translateY(10px)', opacity: '0' },
          '100%': { transform: 'scale(1) translateY(0)', opacity: '1' },
        },
        scanLine: {
          '0%': { top: '0%' },
          '50%': { top: '100%' },
          '100%': { top: '0%' },
        },
        slideInFromTop: {
          '0%': { transform: 'translateY(-0.5rem)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideInFromRight: {
          '0%': { transform: 'translateX(1rem)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        zoomIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
