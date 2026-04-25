/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        bg:       "#080b12",
        surface:  "#111827",
        surface2: "#1a2236",
        border:   "#1e2d45",
        "border-h":"#2d4060",
        text:     "#e2e8f0",
        muted:    "#64748b",
        dim:      "#94a3b8",
        accent1:  "#14b8a6",
        accent2:  "#6366f1",
        accent3:  "#818cf8",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};