import { BrowserRouter, Routes, Route } from "react-router-dom";
import MapView from "./views/map";

export default function Router() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<MapView />} index />
      </Routes>
    </BrowserRouter>
  );
}
