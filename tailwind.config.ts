import { nextui } from "@nextui-org/react";
import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./node_modules/@nextui-org/theme/dist/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        lb: {
          bg: "#0f1117",
          surface: "#1a1f2e",
          sidebar: "#0a0b10",
          border: "rgba(255,255,255,0.06)",
          "border-hover": "rgba(255,255,255,0.12)",
          text: "#e8e9ed",
          "text-secondary": "#8b8fa3",
          "text-muted": "#6b6f82",
          accent: "#1e6deb",
          "accent-light": "#4d94ff",
          success: "#22c55e",
          warning: "#f59e0b",
          danger: "#ef4444",
        },
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    nextui({
      themes: {
        dark: {
          colors: {
            background: "#0f1117",
            foreground: "#e8e9ed",
            primary: {
              DEFAULT: "#1e6deb",
              foreground: "#ffffff",
            },
            secondary: {
              DEFAULT: "#1a1f2e",
              foreground: "#e8e9ed",
            },
            success: {
              DEFAULT: "#22c55e",
              foreground: "#ffffff",
            },
            warning: {
              DEFAULT: "#f59e0b",
              foreground: "#ffffff",
            },
            danger: {
              DEFAULT: "#ef4444",
              foreground: "#ffffff",
            },
          },
        },
      },
    }),
  ],
} satisfies Config;
