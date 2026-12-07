/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./App.tsx", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        ink: "#0d315d",
        muted: "#58749a",
        line: "#e1eaf6",
        brand: "#b7e961",
        success: "#168146",
        link: "#1766e7",
        surface: "#f8fbff",
      },
      fontFamily: { sans: ["Arimo"], bold: ["Arimo-Bold"] },
    },
  },
  plugins: [],
};
