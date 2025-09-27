import { BrowserRouter, Routes, Route } from "react-router-dom";
import MapView from "./views/map";
export default function Router() {
  return (
    <BrowserRouter basename="/mapa">
      <Routes>
        <Route path="/" element={<MapView />} index />
      </Routes>
    </BrowserRouter>
  );
}
