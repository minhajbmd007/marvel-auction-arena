export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}"
  ],

  theme: {
    extend: {
      colors: {
        arena: {
          950: "#080b14",
          900: "#0e1320",
          800: "#151c2d",
          700: "#202a40"
        },

        marvel: {
          red: "#e62429",
          gold: "#facc15"
        },

        rarity: {
          common: "#94a3b8",
          rare: "#38bdf8",
          epic: "#c084fc",
          omega: "#facc15"
        },

        affinity: {
          tech: "#38bdf8",
          mystic: "#c084fc",
          cosmic: "#facc15",
          mutant: "#4ade80",
          street: "#fb923c"
        }
      },

      fontFamily: {
        sans: [
          "Segoe UI",
          "Arial",
          "sans-serif"
        ],

        display: [
          "Impact",
          "Arial Black",
          "Segoe UI",
          "sans-serif"
        ]
      },

      boxShadow: {
        "red-glow":
          "0 0 28px rgba(230,36,41,0.25)",

        "gold-glow":
          "0 0 28px rgba(250,204,21,0.2)",

        "blue-glow":
          "0 0 28px rgba(56,189,248,0.18)"
      },

      backgroundImage: {
        "arena-grid":
          "linear-gradient(rgba(255,255,255,.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.025) 1px, transparent 1px)"
      }
    }
  },

  plugins: []
};