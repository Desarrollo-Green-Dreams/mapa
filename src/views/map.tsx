import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import proj4 from 'proj4';
import 'leaflet/dist/leaflet.css';

// Arreglar iconos de Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Definir sistemas de coordenadas
proj4.defs("EPSG:32718", "+proj=utm +zone=18 +south +datum=WGS84 +units=m +no_defs");
proj4.defs("EPSG:4326", "+proj=longlat +datum=WGS84 +no_defs");

// Convertir UTM a Lat/Lng
function convertirUTMaLatLng(geojson) {
  if (!geojson?.features) return geojson;
  
  const geojsonConvertido = JSON.parse(JSON.stringify(geojson));
  
  geojsonConvertido.features.forEach((feature) => {
    if (feature.geometry.type === 'LineString') {
      feature.geometry.coordinates = feature.geometry.coordinates.map((coord) => {
        const [lng, lat] = proj4('EPSG:32718', 'EPSG:4326', coord);
        return [lng, lat];
      });
    } else if (feature.geometry.type === 'Point') {
      const [lng, lat] = proj4('EPSG:32718', 'EPSG:4326', feature.geometry.coordinates);
      feature.geometry.coordinates = [lng, lat];
    }
  });
  
  return geojsonConvertido;
}

// GPS en tiempo real
function UbicacionUsuario() {
  const [pos, setPos] = useState(null);
  const [error, setError] = useState('');
  const map = useMap();

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('GPS no disponible');
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const coords = [latitude, longitude];
        setPos(coords);
        if (!pos) map.setView(coords, 17);
      },
      (err) => setError(`GPS: ${err.message}`),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [map]);

  if (error) return null;

  return pos ? (
    <>
      <CircleMarker
        center={pos}
        radius={8}
        pathOptions={{
          color: '#3b82f6',
          fillColor: '#3b82f6',
          fillOpacity: 1,
          weight: 3,
        }}
      />
      <CircleMarker
        center={pos}
        radius={20}
        pathOptions={{
          color: '#3b82f6',
          fillColor: '#3b82f6',
          fillOpacity: 0.15,
          weight: 1,
        }}
      />
    </>
  ) : null;
}

export default function MapaHuesped() {
  const [clubhouse, setClubhouse] = useState(null);
  const [propiedades, setPropiedades] = useState(null);
  const [rutasClubhouse, setRutasClubhouse] = useState(null);
  const [viasPeatonales, setViasPeatonales] = useState(null);
  const [viasVehiculares, setViasVehiculares] = useState(null);
  
  const [capasVisibles, setCapasVisibles] = useState({
    viasPeatonales: true,
    viasVehiculares: true,
    rutasClubhouse: false
  });

  const [rutaActiva, setRutaActiva] = useState(null);
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    const cargarGeoJSON = async () => {
      try {
        const [clubhouseRes, propiedadesRes, rutasRes, peatonalesRes, vehicularesRes] = await Promise.all([
          fetch('/Clubhouse.geojson'),
          fetch('/propiedades.geojson'),
          fetch('/rutas-clubhouse-peatonal.geojson'),
          fetch('/vias-peatonales.geojson'),
          fetch('/vias-vehiculares.geojson')
        ]);

        if (clubhouseRes.ok) setClubhouse(await clubhouseRes.json());
        if (propiedadesRes.ok) setPropiedades(await propiedadesRes.json());
        if (rutasRes.ok) {
          const rutasData = await rutasRes.json();
          setRutasClubhouse(convertirUTMaLatLng(rutasData));
        }
        if (peatonalesRes.ok) setViasPeatonales(await peatonalesRes.json());
        if (vehicularesRes.ok) setViasVehiculares(await vehicularesRes.json());
      } catch (error) {
        console.error('Error cargando mapas:', error);
      }
    };

    cargarGeoJSON();
  }, []);

  const mostrarRutaDePropiedad = (nombrePropiedad) => {
    if (!rutasClubhouse) return;
    
    const ruta = rutasClubhouse.features.find((f) => 
      f.properties?.Propiedad === nombrePropiedad ||
      f.properties?.nombre === nombrePropiedad ||
      f.properties?.name === nombrePropiedad
    );
    
    if (ruta) {
      setRutaActiva({
        type: 'FeatureCollection',
        features: [ruta]
      });
      setCapasVisibles(prev => ({ ...prev, rutasClubhouse: true }));
    }
  };

  const limpiarRuta = () => {
    setRutaActiva(null);
    setCapasVisibles(prev => ({ ...prev, rutasClubhouse: false }));
  };

  const toggleCapa = (capa) => {
    setCapasVisibles(prev => ({
      ...prev,
      [capa]: !prev[capa]
    }));
    
    if (capa === 'rutasClubhouse' && capasVisibles.rutasClubhouse) {
      limpiarRuta();
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, height: '100vh', width: '100vw' }}>
      {typeof window !== 'undefined' && (() => {
        window.mostrarRutaPropiedad = mostrarRutaDePropiedad;
        return null;
      })()}
      
      <MapContainer
        center={[-6.43, -76.44]}
        zoom={17}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
        attributionControl={false}
      >
        {/* Capa base OpenStreetMap - Ligera y rápida */}
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        <UbicacionUsuario />

        {/* CLUBHOUSE */}
        {clubhouse && (
          <GeoJSON 
            data={clubhouse}
            pointToLayer={(feature, latlng) => {
              return L.marker(latlng, {
                icon: L.divIcon({
                  html: `<div style="
                    background: #dc2626;
                    color: white;
                    border-radius: 50%;
                    width: 36px;
                    height: 36px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 20px;
                    border: 3px solid white;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.4);
                  ">🏛️</div>`,
                  className: '',
                  iconSize: [36, 36],
                  iconAnchor: [18, 18]
                })
              });
            }}
            onEachFeature={(feature, layer) => {
              layer.bindPopup(`
                <div style="text-align: center; padding: 4px;">
                  <h3 style="margin: 0 0 4px 0; color: #dc2626; font-size: 16px;">🏛️ CLUBHOUSE</h3>
                  <p style="margin: 0; font-size: 13px; color: #666;">Punto central del resort</p>
                </div>
              `);
            }}
          />
        )}

        {/* PROPIEDADES */}
        {propiedades && (
          <GeoJSON 
            data={propiedades}
            pointToLayer={(feature, latlng) => {
              const index = propiedades.features.findIndex((f) => f === feature) + 1;
              return L.marker(latlng, {
                icon: L.divIcon({
                  html: `<div style="
                    background: #059669;
                    color: white;
                    border-radius: 50%;
                    width: 28px;
                    height: 28px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: bold;
                    font-size: 14px;
                    border: 2px solid white;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                  ">${index}</div>`,
                  className: '',
                  iconSize: [28, 28],
                  iconAnchor: [14, 14]
                })
              });
            }}
            onEachFeature={(feature, layer) => {
              const nombre = feature.properties?.Propiedad || feature.properties?.nombre || 'Propiedad';
              
              layer.on('click', () => mostrarRutaDePropiedad(nombre));
              
              layer.bindPopup(`
                <div style="min-width: 180px; padding: 4px;">
                  <h3 style="margin: 0 0 8px 0; color: #059669; font-size: 15px;">${nombre}</h3>
                  <button onclick="window.mostrarRutaPropiedad('${nombre}')" style="
                    width: 100%;
                    padding: 8px;
                    background: #ea580c;
                    color: white;
                    border: none;
                    border-radius: 6px;
                    cursor: pointer;
                    font-size: 14px;
                    font-weight: 500;
                  ">🗺️ Ver ruta al clubhouse</button>
                </div>
              `);
            }}
          />
        )}

        {/* RUTA ACTIVA */}
        {capasVisibles.rutasClubhouse && rutaActiva && (
          <GeoJSON 
            key={JSON.stringify(rutaActiva)}
            data={rutaActiva}
            style={{
              color: '#ea580c',
              weight: 6,
              opacity: 0.9,
              dashArray: '10, 8',
              lineCap: 'round'
            }}
            onEachFeature={(feature, layer) => {
              const nombre = feature.properties?.Propiedad || feature.properties?.nombre || 'Ruta';
              const distancia = feature.properties?.['Distancia (m)'] || feature.properties?.distancia;
              const tiempo = feature.properties?.['Tiempo (min)'] || feature.properties?.tiempo;
              
              layer.bindPopup(`
                <div style="text-align: center; padding: 4px;">
                  <h4 style="margin: 0 0 6px 0; color: #ea580c; font-size: 14px;">🚶‍♂️ ${nombre}</h4>
                  ${distancia ? `<p style="margin: 2px 0; font-size: 13px;">📏 ${distancia.toFixed(0)}m</p>` : ''}
                  ${tiempo ? `<p style="margin: 2px 0; font-size: 13px;">⏱️ ${tiempo.toFixed(1)} min</p>` : ''}
                </div>
              `);
            }}
          />
        )}

        {/* VÍAS PEATONALES */}
        {capasVisibles.viasPeatonales && viasPeatonales && (
          <GeoJSON 
            data={viasPeatonales}
            style={{
              color: '#0891b2',
              weight: 2,
              opacity: 0.6
            }}
          />
        )}

        {/* VÍAS VEHICULARES */}
        {capasVisibles.viasVehiculares && viasVehiculares && (
          <GeoJSON 
            data={viasVehiculares}
            style={{
              color: '#ca8a04',
              weight: 3,
              opacity: 0.7
            }}
          />
        )}
      </MapContainer>

      {/* Botón limpiar ruta */}
      {rutaActiva && (
        <button 
          onClick={limpiarRuta}
          style={{
            position: 'absolute',
            top: '12px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 1000,
            background: '#dc2626',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            padding: '10px 20px',
            fontSize: '15px',
            fontWeight: '500',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            cursor: 'pointer'
          }}
        >
          ✕ Ocultar ruta
        </button>
      )}

      {/* Botón menú capas */}
      <button
        onClick={() => setMenuAbierto(!menuAbierto)}
        style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          zIndex: 1000,
          background: 'white',
          border: 'none',
          borderRadius: '8px',
          padding: '10px',
          fontSize: '20px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
          cursor: 'pointer',
          width: '44px',
          height: '44px'
        }}
      >
        ☰
      </button>

      {/* Menú de capas */}
      {menuAbierto && (
        <div style={{
          position: 'absolute',
          top: '64px',
          right: '12px',
          background: 'white',
          padding: '16px',
          borderRadius: '8px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.2)',
          zIndex: 1000,
          minWidth: '200px'
        }}>
          <h4 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 'bold' }}>
            Capas del Mapa
          </h4>
          
          <label style={{ display: 'flex', alignItems: 'center', margin: '8px 0', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={capasVisibles.viasPeatonales}
              onChange={() => toggleCapa('viasPeatonales')}
              style={{ marginRight: '10px', width: '18px', height: '18px' }}
            />
            <span style={{ fontSize: '15px' }}>🚶 Senderos</span>
          </label>
          
          <label style={{ display: 'flex', alignItems: 'center', margin: '8px 0', cursor: 'pointer' }}>
            <input 
              type="checkbox" 
              checked={capasVisibles.viasVehiculares}
              onChange={() => toggleCapa('viasVehiculares')}
              style={{ marginRight: '10px', width: '18px', height: '18px' }}
            />
            <span style={{ fontSize: '15px' }}>🚗 Carreteras</span>
          </label>
        </div>
      )}

      {/* Leyenda inferior */}
      <div style={{
        position: 'absolute',
        bottom: '12px',
        left: '12px',
        background: 'rgba(0,0,0,0.75)',
        color: 'white',
        padding: '10px 14px',
        borderRadius: '8px',
        fontSize: '12px',
        zIndex: 1000,
        lineHeight: '1.6'
      }}>
        <div>🔵 Tu ubicación</div>
        <div>🏛️ Clubhouse</div>
        <div>🏠 Propiedades</div>
      </div>
    </div>
  );
}