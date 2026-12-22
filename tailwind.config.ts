import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0b0c10",
        panel: "#12141b",
        line: "#252936",
        accent: "#a3e635",
      },
    },
  },
  plugins: [],
};

export default config;
