import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#f0f4fa",
          100: "#dce6f2",
          600: "#1d3a5f",
          700: "#16304f",
          800: "#12263f",
          900: "#0f2440",
        },
        brand: {
          50: "#eff6ff",
          100: "#dbeafe",
          500: "#3b82f6",
          600: "#2563eb",
          700: "#1d4ed8",
        },
        paid: "#16a34a",
        upcoming: "#ea8600",
        overdue: "#dc2626",
      },
    },
  },
  plugins: [],
};
export default config;
