/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#DC2626",
        secondary: "#FFFFFF",
        accent: "#2563EB",
        success: "#16A34A",
        background: "#F8FAFC",
      },
    },
  },
  plugins: [],
}