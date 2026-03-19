/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#edf6f4",
          100: "#d6ebe6",
          500: "#2c8f7b",
          600: "#247663",
          700: "#1d5f51"
        },
        ink: {
          50: "#f6f7f8",
          100: "#ebedef",
          300: "#c6ccd2",
          500: "#6b7683",
          700: "#33414f",
          900: "#16202b"
        },
        sand: {
          50: "#fcfaf5",
          100: "#f5efdf",
          200: "#eadbb7"
        }
      },
      boxShadow: {
        panel: "0 20px 45px -28px rgba(16, 32, 43, 0.35)"
      },
      fontFamily: {
        sans: ["Merriweather", "Battambang", "serif"],
        khmer: ["Battambang", "Merriweather", "sans-serif"]
      }
    }
  },
  plugins: []
};
