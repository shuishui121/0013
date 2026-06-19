/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        ink: {
          DEFAULT: "#0d0b09",
          800: "#14110c",
          700: "#1c1813",
          600: "#2a2419",
          500: "#3a3120",
        },
        gold: {
          DEFAULT: "#c5a059",
          light: "#d4af37",
          bright: "#f0d98a",
          dark: "#a07d3a",
          faint: "#6b5328",
        },
        vermilion: {
          DEFAULT: "#b23a2e",
          dark: "#9b2d20",
          light: "#d4574a",
        },
        parchment: {
          DEFAULT: "#e8dcc0",
          muted: "#b8a982",
          dim: "#8a7d5e",
        },
      },
      fontFamily: {
        kai: ['"Ma Shan Zheng"', '"STKaiti"', '"KaiTi"', "serif"],
        song: ['"Noto Serif SC"', '"Songti SC"', '"STSong"', '"SimSun"', "serif"],
      },
      boxShadow: {
        gold: "0 0 0 1px rgba(197,160,89,0.4), 0 8px 30px -10px rgba(0,0,0,0.7)",
        "gold-glow": "0 0 22px -4px rgba(197,160,89,0.4)",
        inset: "inset 0 1px 0 rgba(212,175,55,0.1), inset 0 -1px 0 rgba(0,0,0,0.45)",
      },
      backgroundImage: {
        "gold-gradient": "linear-gradient(135deg, #f0d98a 0%, #c5a059 45%, #a07d3a 100%)",
        "ink-radial": "radial-gradient(ellipse at top, #1c1813 0%, #0d0b09 65%)",
      },
      keyframes: {
        glow: {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
        sweep: {
          "0%": { transform: "translateX(-120%)" },
          "100%": { transform: "translateX(220%)" },
        },
      },
      animation: {
        glow: "glow 2.6s ease-in-out infinite",
        sweep: "sweep 2.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
