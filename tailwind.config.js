/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        arena: "#07070c",
        panel: "#12121c",
        accent: "#00e5ff",
        accent2: "#ff2e97",
        gold: "#ffd23f",
      },
      fontFamily: {
        display: ["'Space Grotesk'", "system-ui", "sans-serif"],
        body: ["Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        glow: "0 0 40px -8px rgba(0,229,255,0.55)",
        glowpink: "0 0 40px -8px rgba(255,46,151,0.55)",
      },
      keyframes: {
        popin: {
          "0%": { transform: "scale(0.7)", opacity: "0" },
          "70%": { transform: "scale(1.06)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        slideup: {
          "0%": { transform: "translateY(30px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        pulseglow: {
          "0%,100%": { opacity: "1" },
          "50%": { opacity: "0.55" },
        },
      },
      animation: {
        popin: "popin 0.45s cubic-bezier(.2,.9,.3,1.4) both",
        slideup: "slideup 0.5s ease both",
        pulseglow: "pulseglow 1.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
