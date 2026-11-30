import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Noto Sans"', '"Noto Sans Devanagari"', '"Noto Sans Kannada"', '"Noto Sans Bengali"',
          '"Noto Sans Tamil"', '"Noto Sans Telugu"', '"Noto Sans Malayalam"', '"Noto Sans Gujarati"',
          '"Noto Sans Oriya"', '"Noto Sans Gurmukhi"', "system-ui", "sans-serif",
        ],
      },
      colors: {
        ink: "#0b1220",
        road: { DEFAULT: "#f59e0b", dark: "#b45309" },
        go: "#15803d",
        alert: "#b91c1c",
      },
      keyframes: {
        pulsering: {
          "0%": { boxShadow: "0 0 0 0 rgba(245,158,11,0.7)" },
          "100%": { boxShadow: "0 0 0 28px rgba(245,158,11,0)" },
        },
        wave: { "0%,100%": { transform: "scaleY(0.3)" }, "50%": { transform: "scaleY(1)" } },
      },
      animation: {
        pulsering: "pulsering 1.2s ease-out infinite",
        wave: "wave 0.9s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
export default config;
