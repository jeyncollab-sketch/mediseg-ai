import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          950: "#020B18",
          900: "#041429",
          800: "#082040",
          700: "#0F3060",
          600: "#1A4280",
          500: "#1E5BA8",
        },
        electric: {
          600: "#0062FF",
          500: "#1A7FFF",
          400: "#4DA6FF",
          300: "#80C4FF",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      animation: {
        "pulse-slow": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "scan-appear": "scanAppear 0.5s ease-out forwards",
      },
    },
  },
  plugins: [],
};

export default config;
