import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    fontFamily: {
      sans: [
        "-apple-system",
        "BlinkMacSystemFont",
        "'Segoe UI'",
        "system-ui",
        "Roboto",
        "sans-serif",
      ],
      mono: [
        "ui-monospace",
        "'SF Mono'",
        "'Cascadia Code'",
        "'Segoe UI Mono'",
        "'Liberation Mono'",
        "monospace",
      ],
    },
    fontSize: {
      xs: ["11px", "16px"],
      sm: ["13px", "18px"],
      base: ["14px", "20px"],
      lg: ["16px", "22px"],
      xl: ["18px", "26px"],
      "2xl": ["24px", "32px"],
    },
    extend: {
      colors: {
        bg: {
          primary: "#0F1117",
          secondary: "#161922",
          tertiary: "#1C1F2B",
          input: "#232635",
        },
        text: {
          primary: "#E8E9ED",
          secondary: "#8B8D98",
          tertiary: "#5C5E6A",
          disabled: "#3D3F4A",
        },
        accent: {
          DEFAULT: "#3D9A5F",
          dim: "#2D7A4A",
          subtle: "#1A3D2A",
        },
        status: {
          success: "#3D9A5F",
          pending: "#C4A035",
          failed: "#C4453A",
          info: "#4A8FCC",
        },
        border: {
          DEFAULT: "#252836",
          hover: "#353848",
        },
      },
      borderRadius: {
        sm: "2px",
        DEFAULT: "4px",
      },
    },
  },
  plugins: [],
};

export default config;
