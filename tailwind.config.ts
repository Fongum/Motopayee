import type { Config } from "tailwindcss";

// Brand values are sampled from the MotoPayee logo (public/brand/*). Navy is
// the logo's ink; green is its car/leaf green, darkened just enough that white
// text on a green button passes WCAG AA (4.5:1). Amber is the logo's swoosh and
// is reserved for small accents (ratings) — never for large surfaces.
const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
        brand: {
          navy: "#102a56",
          "navy-dark": "#0a1a3a",
          green: "#2b801c",
          "green-dark": "#226817",
          amber: "#f5a623",
          "amber-dark": "#d98b0f",
        },
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      // `font-extrabold` (800) is used on ~100 headings across the app and reads
      // shouty at large sizes. Capping it at 700 calms every heading at once.
      fontWeight: {
        extrabold: "700",
      },
      boxShadow: {
        card: "0 1px 2px rgba(10, 26, 58, 0.05)",
        "card-hover": "0 8px 24px -8px rgba(10, 26, 58, 0.16)",
        panel: "0 24px 48px -16px rgba(10, 26, 58, 0.35)",
      },
    },
  },
  plugins: [],
};
export default config;
