/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          dark: '#030712', // 950 slate/zinc
          card: '#0f172a', // 900 slate
          border: '#1e293b', // 800 slate
          primary: '#3b82f6', // blue
          danger: '#ef4444', // red
          warning: '#f59e0b', // amber
          success: '#10b981', // emerald
          info: '#06b6d4', // cyan
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        pulseSlow: 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      }
    },
  },
  plugins: [],
}
