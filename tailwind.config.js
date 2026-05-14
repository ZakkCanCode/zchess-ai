/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        background: '#0a0a0a',
        surface: '#111111',
        elevated: '#1a1a1a',
        border: '#1e1e1e',
        accent: '#00d4ff',
        'accent-hover': '#00aacc',
        primary: '#f5f5f5',
        muted: '#888888',
        success: '#22c55e',
        error: '#ef4444',
      },
      boxShadow: {
        card: '0 4px 24px rgba(0,212,255,0.05)',
        'card-hover': '0 4px 32px rgba(0,212,255,0.12)',
        glow: '0 0 16px rgba(0,212,255,0.2)',
      },
      borderRadius: {
        btn: '6px',
      },
    },
  },
  plugins: [],
}
