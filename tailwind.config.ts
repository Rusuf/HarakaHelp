import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      colors: {
        haraka: {
          navy: "#0f2744",
          blue: "#1e4a7a",
          red: "#dc2626",
          green: "#22c55e",
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
