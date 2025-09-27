/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        weidemann: ["Weidemann", "sans-serif"],
        humanist: ["Humanist", "sans-serif"],
      },
      backgroundImage: {
        atardecer: "url('/atardecer.jpg')",
        flores: "url('/fondo-gracias.png')", 
        textura: "url('/textura.webp')",
        footermobile: "url('/check-in/footer_mobile_ilustracion.png')",
        footerdesktop: "url('/check-in/footer_desktop_ilustracion.png')",
      },
      colors: {
        primary: "#383D44",
      },
    },
  },
  plugins: [],
};
