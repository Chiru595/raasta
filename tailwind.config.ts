import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Noto Sans"', '"Noto Sans Devanagari"', '"Noto Sans Kannada"', '"Noto Sans Bengali"',
          '"Noto Sans Tamil"', '"Noto Sans Telugu"', '"Noto Sans Malayalam"', '"Noto Sans Gujarati"',
          '"Noto Sans Oriya"', '"Noto Sans Gurmukhi"', "system-ui", "-apple-system", "Segoe UI", "sans-serif",
        ],
      },
      colors: {
        canvas: "#F7F7F5",
        ink: { DEFAULT: "#111111", soft: "#3F3F3F" },
        muted: "#6B6B6B",
        line: "#E6E4E0",
        accent: { DEFAULT: "#0B7A5E", soft: "#E7F3EF", ink: "#075943" },
        danger: { DEFAULT: "#D92D20", soft: "#FEF0EF", ink: "#A51C12" },
      },
      borderRadius: { xl: "14px", "2xl": "20px" },
      keyframes: {
        ring: {
          "0%": { boxShadow: "0 0 0 0 rgba(11,122,94,0.45)" },
          "100%": { boxShadow: "0 0 0 24px rgba(11,122,94,0)" },
        },
        ringdanger: {
          "0%": { boxShadow: "0 0 0 0 rgba(217,45,32,0.45)" },
          "100%": { boxShadow: "0 0 0 24px rgba(217,45,32,0)" },
        },
        wave: { "0%,100%": { transform: "scaleY(0.35)" }, "50%": { transform: "scaleY(1)" } },
        fadeup: { "0%": { opacity: "0", transform: "translateY(6px)" }, "100%": { opacity: "1", transform: "translateY(0)" } },
        fadein: { "0%": { opacity: "0" }, "100%": { opacity: "1" } },
        sheet: { "0%": { transform: "translateY(100%)" }, "100%": { transform: "translateY(0)" } },
      },
      animation: {
        ring: "ring 1.3s ease-out infinite",
        ringdanger: "ringdanger 1.3s ease-out infinite",
        wave: "wave 0.9s ease-in-out infinite",
        fadeup: "fadeup 220ms ease-out both",
        fadein: "fadein 200ms ease-out both",
        sheet: "sheet 220ms ease-out both",
      },
    },
  },
  plugins: [],
};
export default config;
