/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          // Dark base (deeper than before)
          dark:    "#060912",
          card:    "#0d1220",
          sidebar: "#090e1a",
          border:  "#1e2a45",
          muted:   "#1a2540",

          // Accent gradient — blue to pink
          blue:    "#3b82f6",
          indigo:  "#6366f1",
          violet:  "#8b5cf6",
          pink:    "#ec4899",
          rose:    "#f43f5e",

          // Text
          text:    "#e2e8f0",
          subtle:  "#64748b",
        }
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 50%, #ec4899 100%)',
        'gradient-hero':  'linear-gradient(135deg, #060912 0%, #0d1a3a 40%, #1a0a2e 100%)',
        'gradient-card':  'linear-gradient(135deg, rgba(59,130,246,0.08) 0%, rgba(139,92,246,0.08) 100%)',
      },
      animation: {
        'fade-up':    'fadeUp 0.6s ease-out forwards',
        'fade-in':    'fadeIn 0.5s ease-out forwards',
        'typing':     'typing 0.05s steps(1) infinite',
        'blink':      'blink 0.7s step-end infinite',
        'float':      'float 6s ease-in-out infinite',
        'glow-pulse': 'glowPulse 3s ease-in-out infinite',
      },
      keyframes: {
        fadeUp:    { '0%': { opacity: 0, transform: 'translateY(30px)' }, '100%': { opacity: 1, transform: 'translateY(0)' } },
        fadeIn:    { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        blink:     { '0%,100%': { opacity: 1 }, '50%': { opacity: 0 } },
        float:     { '0%,100%': { transform: 'translateY(0px)' }, '50%': { transform: 'translateY(-12px)' } },
        glowPulse: { '0%,100%': { boxShadow: '0 0 20px rgba(99,102,241,0.3)' }, '50%': { boxShadow: '0 0 40px rgba(236,72,153,0.4)' } },
      }
    }
  },
  plugins: []
}