import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "#0a0e17",
        foreground: "#f1f5f9",
        muted: {
          DEFAULT: "#1e293b",
          foreground: "#94a3b8",
        },
        border: "rgba(0, 255, 200, 0.1)",
        sentinel: {
          bg: "#0a0e17",
          surface: "#111827",
          card: "rgba(17, 24, 39, 0.6)",
          border: "rgba(0, 255, 200, 0.1)",
          cyan: "#00ffc8",
          blue: "#3b82f6",
          purple: "#8b5cf6",
          red: "#ef4444",
          orange: "#f97316",
          yellow: "#eab308",
          green: "#22c55e",
        },
      },
      backgroundImage: {
        "grid-pattern": "linear-gradient(rgba(0,255,200,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,255,200,0.03) 1px, transparent 1px)",
      },
      backgroundSize: {
        grid: "50px 50px",
      },
      animation: {
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        "fade-in": "fade-in 0.5s ease-out",
      },
      keyframes: {
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 5px rgba(0, 255, 200, 0.2)" },
          "50%": { boxShadow: "0 0 20px rgba(0, 255, 200, 0.4)" },
        },
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
