import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface Ubicacion {
  title: string;
  image: string;
  lat: number;
  lng: number;
}

/** 🔵 Muestra tu ubicación actual en tiempo real */
function UbicacionUsuario() {
  const [pos, setPos] = useState<[number, number] | null>(null);
  const map = useMap();

  useEffect(() => {
    if (!navigator.geolocation) {
      console.warn('⚠️ GPS no soportado en este dispositivo');
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const coords: [number, number] = [latitude, longitude];
        setPos(coords);
        map.setView(coords, 18);
      },
      (err) => console.error('❌ Error obteniendo ubicación:', err),
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );

    // ✅ Limpieza: detener seguimiento GPS al desmontar
    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [map]);

  return pos ? (
    <>
      <CircleMarker
        center={pos}
        radius={8}
        pathOptions={{
          color: '#1E90FF',
          fillColor: '#1E90FF',
          fillOpacity: 0.9,
          weight: 2,
        }}
      />
      <CircleMarker
        center={pos}
        radius={20}
        pathOptions={{
          color: '#1E90FF',
          fillColor: '#1E90FF',
          fillOpacity: 0.15,
          stroke: false,
        }}
      />
    </>
  ) : null;
}

/** 📍 Muestra puntos numerados desde un GeoJSON */
function PuntosConNumeros({
  data,
  onSelect,
}: {
  data: any;
  onSelect: (ubicacion: Ubicacion) => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (!data) return;

    const layer = L.geoJSON(data, {
      pointToLayer: (feature, latlng) => {
        const index = data.features.findIndex((f: any) => f === feature);

        return L.marker(latlng, {
          icon: L.divIcon({
            html: `<div class="custom-marker">${index + 1}</div>`,
            className: 'leaflet-div-icon',
            iconAnchor: [16, 32],
          }),
        });
      },
      onEachFeature: (feature, layer) => {
        layer.on('click', (e) => {
          const { lat, lng } = e.latlng;
          onSelect({
            title: feature.properties?.nombre || 'Ubicación',
            image:
              feature.properties?.imagen ||
              'https://source.unsplash.com/400x300/?nature',
            lat,
            lng,
          });
        });
      },
    });

    layer.addTo(map);

    // ✅ Limpieza correcta: remover capa al desmontar
    return () => {
      map.removeLayer(layer);
    };
  }, [data, map, onSelect]);

  return null;
}

/** 🗺️ Mapa principal */
export default function MapView() {
  const [peatonales, setPeatonales] = useState<any>(null);
  const [vehiculares, setVehiculares] = useState<any>(null);
  const [ubicaciones, setUbicaciones] = useState<any>(null);
  const [selectedUbicacion, setSelectedUbicacion] = useState<Ubicacion | null>(
    null
  );

  useEffect(() => {
    fetch('/mapa/Vias-peatonales-nuevas.geojson')
      .then((res) => res.json())
      .then(setPeatonales)
      .catch(() => console.error('❌ Error cargando vías peatonales'));

    fetch('/mapa/Vias-vehiculares-nuevas.geojson')
      .then((res) => res.json())
      .then(setVehiculares)
      .catch(() => console.error('❌ Error cargando vías vehiculares'));

    // Puedes añadir otras capas si lo deseas:
    // fetch('/mapa/puntos.geojson').then(res => res.json()).then(setUbicaciones);
  }, []);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        height: '100dvh',
        width: '100vw',
        overflow: 'hidden',
      }}
    >
      <MapContainer
        center={[-6.43, -76.44]}
        zoom={17}
        style={{ height: '100%', width: '100%' }}
        attributionControl={false}
        zoomControl={true}
      >
        {/* 🛰️ Capa satelital */}
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          attribution="&copy; Esri"
        />

        {/* 🔵 GPS tiempo real */}
        <UbicacionUsuario />

        {/* 🛣️ Capas de caminos */}
        {peatonales && (
          <GeoJSON data={peatonales} style={{ color: '#00ffcc', weight: 2 }} />
        )}
        {vehiculares && (
          <GeoJSON data={vehiculares} style={{ color: '#ffcc00', weight: 2 }} />
        )}

        {/* 📍 Marcadores numerados */}
        {ubicaciones && (
          <PuntosConNumeros data={ubicaciones} onSelect={setSelectedUbicacion} />
        )}
      </MapContainer>

      {/* 🧭 Modal inferior con detalles */}
      {selectedUbicacion && (
        <div
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: 'white',
            padding: '16px',
            borderTopLeftRadius: '16px',
            borderTopRightRadius: '16px',
            boxShadow: '0 -5px 20px rgba(0,0,0,0.25)',
            zIndex: 1000,
            maxHeight: '40%',
            overflowY: 'auto',
          }}
        >
          <h2
            style={{
              marginBottom: '10px',
              fontSize: '18px',
              fontWeight: '600',
              textAlign: 'center',
            }}
          >
            {selectedUbicacion.title}
          </h2>
          <img
            src={selectedUbicacion.image}
            alt="Ubicación"
            style={{ width: '100%', borderRadius: '8px', marginBottom: '12px' }}
          />
          <p
            style={{
              marginBottom: '12px',
              fontSize: '14px',
              color: '#555',
              textAlign: 'center',
            }}
          >
            {selectedUbicacion.lat.toFixed(6)}°, {selectedUbicacion.lng.toFixed(6)}°
          </p>
          <button
            onClick={() => setSelectedUbicacion(null)}
            style={{
              width: '100%',
              padding: '12px',
              backgroundColor: '#418300',
              color: 'white',
              fontSize: '16px',
              fontWeight: '500',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
            }}
          >
            Cerrar
          </button>
        </div>
      )}
    </div>
  );
}
