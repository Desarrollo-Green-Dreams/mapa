import { useState, useEffect } from "react";
import { FaWhatsapp, FaTimes } from "react-icons/fa";

const WhatsAppTooltip = () => {
  const [showNotification, setShowNotification] = useState(false);
  const [tooltipClosed, setTooltipClosed] = useState(false);
  const [isNearBottom, setIsNearBottom] = useState(false); // 👈 Nuevo estado

  // Detectar si el usuario está cerca del final de la página
  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + window.innerHeight;
      const threshold = 200; // 200px antes de llegar al final
      const isBottom =
        scrollPosition >= document.body.scrollHeight - threshold;
      setIsNearBottom(isBottom);
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll(); // Llamar al cargar para verificar estado inicial

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Mostrar tooltip después de cierto tiempo si no está cerrado
  useEffect(() => {
    if (!tooltipClosed) {
      const timer = setTimeout(() => {
        setShowNotification(true);
      }, 20000);

      return () => clearTimeout(timer);
    }
  }, [tooltipClosed]);

  // Reiniciar tooltip después de 1 min
  useEffect(() => {
    if (tooltipClosed) {
      const resetTimer = setTimeout(() => {
        setTooltipClosed(false);
      }, 60000);

      return () => clearTimeout(resetTimer);
    }
  }, [tooltipClosed]);

  const closeTooltip = () => {
    setShowNotification(false);
    setTooltipClosed(true);
  };

  // Si está cerca del bottom, no renderizar nada
  if (isNearBottom) return null;

  return (
    <div className="text-center mt-4">
      {/* WhatsApp Icon */}
      <div className="fixed bottom-4 left-4 md:left-auto md:right-4 animate-bounce">
        <a
          href="https://api.whatsapp.com/send/?phone=51923805358&text=Hola,%20¿necesito%20apoyo%20con%20el%20llenado%20de%20mi%20check-in?&type=phone_number&app_absent=0"
          target="_blank"
          rel="noopener noreferrer"
          className="w-12 h-12 flex items-center justify-center bg-green-500 rounded-full shadow-lg hover:bg-green-600 transition"
        >
          <FaWhatsapp className="h-8 w-8 text-white" />
        </a>
      </div>

      {/* Tooltip */}
      {showNotification && (
        <div className="w-[220px] fixed bottom-20 left-[20px] md:left-auto md:right-[20px] p-[14px] bg-white border text-[#383D44] text-xs font-raleway rounded-lg shadow-lg animate-notification text-left">
          <span id="spanWsp">¿Necesitas ayuda con algo en específico?</span>
          <button
            onClick={closeTooltip}
            className="absolute top-2 right-2 text-white text-xs font-bold hover:text-gray-300 transition"
          >
            <FaTimes className="text-[#383D44]" />
          </button>
        </div>
      )}
    </div>
  );
};

export default WhatsAppTooltip;
