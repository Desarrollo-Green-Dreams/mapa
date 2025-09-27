import { useEffect, useState } from "react";
import Logo from "./Logo";

export default function HeaderPublic() {
  return (
    <header className="absolute top-0 left-0 w-full z-10 bg-textura" style={{height: 72}}>
      {/* Capa blanca semitransparente sobre la textura */}
      <div className="absolute inset-0 bg-white/40 pointer-events-none" />
      <div className="relative mx-auto text-center flex items-center justify-center h-[60px] mt-6 z-10">
        <Logo />
      </div>
    </header>
  );
}
