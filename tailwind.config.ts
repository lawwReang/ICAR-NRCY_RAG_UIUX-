import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Plus Jakarta Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["Space Mono", "ui-monospace", "SFMono-Regular", "monospace"],
        serif: ["Lora", "Georgia", "serif"],
      },
      colors: {
        forest: {
          DEFAULT: "#3F7D58",
          light: "#5D9C72",
          mist: "#A8D5BA",
          pale: "#f1f5f2",
          deep: "#1e2d24",
        },
      },
    },
  },
  plugins: [],
};

export default config;
