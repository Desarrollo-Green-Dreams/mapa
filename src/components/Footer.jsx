import {
  FaInstagram,
  FaYoutube,
  FaTiktok,
  FaPinterest,
  FaFacebookF,
} from "react-icons/fa";
import { FiExternalLink, FiMapPin } from "react-icons/fi";

import TooltipWsp from "../components/TooltipWsp";

export default function FooterPublic() {
  return (
    <>
      {/* Imagen desktop con sombra top controlada */}
      {/* Imagen desktop con sombra top visible */}
      <div className="relative hidden md:block w-full h-auto max-h-[500px] lg:max-h-[700px] overflow-hidden">
        <img
          src="/check-in/portadaFooterDesktop.png"
          alt="Portada Mundo Yanashpa"
          className="w-full h-full object-cover"
        />

        <div className="absolute top-0 left-0 w-full h-20 bg-gradient-to-b from-black/60 to-transparent pointer-events-none z-10" />
      </div>

      {/* Imagen mobile con sombra top visible */}
      <div className="relative block md:hidden w-full h-auto max-h-[350px] overflow-hidden">
        <img
          src="/check-in/portadaFooterMobile.png"
          alt="Portada Mundo Yanashpa"
          className="w-full h-full object-cover"
        />
        <div className="absolute top-0 left-0 w-full h-20 bg-gradient-to-b from-black/60 to-transparent pointer-events-none z-10" />
      </div>
      <footer className="relative font-light text-[13px] md:text-[15px] w-full h-[430px] bg-textura lg:h-[250px] xl:h-[300px] pt-2 font-humanist">
        {/* 👉 Imagen portada arriba */}

        {/* 👉 Capa de color F0ECEC al 50% sobre la textura */}
        <div className="absolute inset-0 z-5 bg-[white]/70 pointer-events-none" />

        {/* 👉 Imagen de fondo encima de la capa de color */}
        <div className="absolute inset-0 z-10 bg-footermobile md:bg-footerdesktop bg-no-repeat bg-cover bg-bottom pointer-events-none" />

        {/* 👉 Contenido */}
        <div className="relative z-20 container mx-auto px-10 py-6 flex flex-col md:flex-col justify-between items-center max-w-[1200px]">
          {/* Media Icons */}
          <div className="relative z-20 container mx-auto px-4 py-4 flex flex-col justify-between items-center md:flex-row md:items-start max-w-screen-lg">
            <div className="md:flex md:gap-6">
              <p className="pb-2 text-primary mx-auto text-center text-[20px] font-medium transition flex items-center gap-2 w-[200px] mb-4 md:text-left">
                <span>Mantente al tanto de las novedades:</span>
              </p>

              <div className="flex gap-4 mt-4 md:mt-0">
                {/* Facebook */}
                <a
                  href="https://www.facebook.com/elresortdeyanashpa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 flex items-center justify-center bg-transparent text-primary border border-primary p-1 rounded-full transition hover:bg-primary hover:text-white"
                >
                  <FaFacebookF className="h-5 w-5" />
                </a>

                {/* Instagram */}
                <a
                  href="https://www.instagram.com/elresortdeyanashpa/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 flex items-center justify-center bg-transparent text-primary border border-primary p-1 rounded-full transition hover:bg-primary hover:text-white"
                >
                  <FaInstagram className="h-5 w-5" />
                </a>

                {/* YouTube */}
                <a
                  href="https://www.youtube.com/@ElResortdeYanashpa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 flex items-center justify-center bg-transparent text-primary border border-primary p-1 rounded-full transition hover:bg-primary hover:text-white"
                >
                  <FaYoutube className="h-5 w-5" />
                </a>

                {/* TikTok */}
                <a
                  href="https://www.tiktok.com/@elresortdeyanashpa"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 flex items-center justify-center bg-transparent text-primary border border-primary p-1 rounded-full transition hover:bg-primary hover:text-white"
                >
                  <FaTiktok className="h-5 w-5" />
                </a>

                {/* Pinterest */}
                <a
                  href="https://www.pinterest.com/elresortdeyanashpa/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-10 h-10 flex items-center justify-center bg-transparent text-primary border border-primary p-1 rounded-full transition hover:bg-primary hover:text-white"
                >
                  <FaPinterest className="h-5 w-5" />
                </a>
              </div>
            </div>

            <div className="mt-7 lg:mt-4">
              <a
                href="https://maps.app.goo.gl/1JF6YzmjvwC38Gva6"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-primary"
              >
                <FiMapPin className="w-4 h-4 text-primary" />
                <span className="underline underline-offset-[25%] decoration-[1px] decoration-[#E64F1B] text-base font-medium hover:text-[#E64F1B]">
                  Mundo Yanashpa, Perú
                </span>
                <FiExternalLink className="w-3.5 h-3.5 text-[#E64F1B]" />
              </a>
            </div>

            <TooltipWsp />
          </div>

          <div className="text-center md:text-left">
            <div className="flex flex-col gap-1 mt-4 justify-center items-center md:justify-start mb-3 md:flex-row md:gap-20">
              <a
                href="https://elresort.pe/terminos-y-condiciones/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary text-sm lg:text-base hover:text-[#E64F1B] transition underline underline-offset-4 font-humanist font-normal"
              >
                Términos y Condiciones
              </a>

              <a
                href="https://elresort.pe/libro-de-reclamaciones/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary text-sm lg:text-base hover:text-[#E64F1B] transition flex items-center gap-2 underline underline-offset-4 font-humanist font-normal"
              >
                <span>Libro de Reclamaciones</span>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
