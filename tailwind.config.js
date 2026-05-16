/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: "#000000",
          panel: "#0d0f14",
          card: "#11141b",
          input: "#1a1f2b",
        },
        line: {
          DEFAULT: "#1f2632",
          strong: "#2a3242",
        },
        brand: {
          blue: "#4d7cff",
          purple: "#a259ff",
          red: "#ef4444",
          green: "#22c55e",
          yellow: "#facc15",
        },
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
      },
      boxShadow: {
        glow: "0 0 24px rgba(77, 124, 255, 0.35)",
      },
    },
  },
  plugins: [],
};
