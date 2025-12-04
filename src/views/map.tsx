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

// Mapeo de propiedades (value → label)
const PROPIEDADES = [
  { value: "Bungalow FL 01", label: "Bungalow Forestal 1", sheetCode: "FL-1" },
  { value: "Bungalow FL 02", label: "Bungalow Forestal 2", sheetCode: "FL-2" },
  { value: "Bungalow FL 03", label: "Bungalow Forestal 3", sheetCode: "FL-3" },
  { value: "Bungalow FL 04", label: "Bungalow Forestal 4", sheetCode: "FL-4" },
  { value: "Cabaña OY 01", label: "Cabaña Old Yanashpa 1", sheetCode: "OY - 1" },
  { value: "Cabaña OY 02", label: "Cabaña Old Yanashpa 2", sheetCode: "OY - 2" },
  { value: "Cabaña OY 03", label: "Cabaña Old Yanashpa 3", sheetCode: "OY - 3" },
  { value: "Casa YV 19", label: "Casa Village 19", sheetCode: "YV-19" },
  { value: "Casa YV 30", label: "Casa Village 30", sheetCode: "YV-30" },
  { value: "Casa YV 33", label: "Casa Village 33", sheetCode: "YV-33" },
  { value: "Casa YV 5", label: "Casa Village 5", sheetCode: "YV-5" },
  { value: "Casa YV 2", label: "Casa Village 2", sheetCode: "YV-2" },
  { value: "Casa YV 21", label: "Casa Village 21", sheetCode: "YV-21" },
  { value: "Tiny House VB 01", label: "Casa Vibras 1", sheetCode: "VY - 1" },
  { value: "Casa VB 40", label: "Casa Vibras 40", sheetCode: "VY - 40" },
  { value: "Casa VB 56", label: "Casa Vibras 56", sheetCode: "VY - 56" },
  { value: "Casa VB 57", label: "Casa Vibras 57", sheetCode: "VY - 57" },
  { value: "Casa VB 156", label: "Casa Vibras 156", sheetCode: "VY - 156" }
];

// Función para convertir value → label
const obtenerLabelPropiedad = (value) => {
  const propiedad = PROPIEDADES.find(p => p.value === value);
  return propiedad ? propiedad.label : value;
};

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

// Componente para centrar mapa en propiedad del usuario
function CentrarEnPropiedad({ coordenadas }) {
  const map = useMap();
  
  useEffect(() => {
    if (coordenadas) {
      map.setView(coordenadas, 18);
    }
  }, [coordenadas, map]);
  
  return null;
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
  const [propiedadFiltrada, setPropiedadFiltrada] = useState(null);
  const [rutasPeatonales, setRutasPeatonales] = useState(null);
  const [rutasVehiculares, setRutasVehiculares] = useState(null);
  const [viasPeatonales, setViasPeatonales] = useState(null);
  const [viasVehiculares, setViasVehiculares] = useState(null);
  
  const [capasVisibles, setCapasVisibles] = useState({
    viasPeatonales: true,
    viasVehiculares: true,
    rutasClubhouse: false
  });

  const [rutaActiva, setRutaActiva] = useState(null);
  const [tipoRuta, setTipoRuta] = useState('peatonal'); // 'peatonal' o 'vehicular'
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [propiedadUsuario, setPropiedadUsuario] = useState(null);
  const [coordenadasPropiedad, setCoordenadasPropiedad] = useState(null);

  // Leer userData de localStorage
  useEffect(() => {
    try {
      const userDataStr = localStorage.getItem('userData');
      if (userDataStr) {
        const userData = JSON.parse(userDataStr);
        if (userData.propiedad) {
          const labelPropiedad = obtenerLabelPropiedad(userData.propiedad);
          setPropiedadUsuario(labelPropiedad);
          console.log(`👤 Usuario asignado a: ${labelPropiedad} (${userData.propiedad})`);
        }
      }
    } catch (error) {
      console.error('Error leyendo userData:', error);
    }
  }, []);

  useEffect(() => {
    const cargarGeoJSON = async () => {
      try {
        const [clubhouseRes, propiedadesRes, rutasPeatonalesRes, rutasVehicularesRes, peatonalesRes, vehicularesRes] = await Promise.all([
          fetch('/Clubhouse.geojson'),
          fetch('/propiedades.geojson'),
          fetch('/rutas-clubhouse-peatonal.geojson'),
          fetch('/rutas-clubhouse-vehicular.geojson'),
          fetch('/vias-peatonales.geojson'),
          fetch('/vias-vehiculares.geojson')
        ]);

        if (clubhouseRes.ok) setClubhouse(await clubhouseRes.json());
        
        if (propiedadesRes.ok) {
          const propiedadesData = await propiedadesRes.json();
          setPropiedades(propiedadesData);
          
          // Si hay propiedad del usuario, filtrar
          if (propiedadUsuario) {
            const propiedadEncontrada = propiedadesData.features.find((f) => {
              const nombrePropiedad = f.properties?.Propiedad || 
                                      f.properties?.nombre || 
                                      f.properties?.name;
              return nombrePropiedad?.toUpperCase() === propiedadUsuario.toUpperCase();
            });
            
            if (propiedadEncontrada) {
              setPropiedadFiltrada({
                type: 'FeatureCollection',
                features: [propiedadEncontrada]
              });
              
              const coords = propiedadEncontrada.geometry.coordinates;
              setCoordenadasPropiedad([coords[1], coords[0]]);
              
              console.log(`✅ Propiedad encontrada en mapa: ${propiedadUsuario}`);
            } else {
              console.warn(`⚠️ No se encontró la propiedad en el mapa: ${propiedadUsuario}`);
            }
          }
        }
        
        // Cargar AMBAS rutas (peatonales y vehiculares)
        if (rutasPeatonalesRes.ok) {
          const rutasData = await rutasPeatonalesRes.json();
          setRutasPeatonales(convertirUTMaLatLng(rutasData));
          console.log('✅ Rutas peatonales cargadas');
        }
        
        if (rutasVehicularesRes.ok) {
          const rutasData = await rutasVehicularesRes.json();
          setRutasVehiculares(convertirUTMaLatLng(rutasData));
          console.log('✅ Rutas vehiculares cargadas');
        }
        
        if (peatonalesRes.ok) setViasPeatonales(await peatonalesRes.json());
        if (vehicularesRes.ok) setViasVehiculares(await vehicularesRes.json());
      } catch (error) {
        console.error('Error cargando mapas:', error);
      }
    };

    cargarGeoJSON();
  }, [propiedadUsuario]);

  // Activar ruta automáticamente cuando se cargan las rutas y hay usuario
  useEffect(() => {
    if (propiedadUsuario && ((tipoRuta === 'peatonal' && rutasPeatonales) || (tipoRuta === 'vehicular' && rutasVehiculares))) {
      activarRutaUsuario();
    }
  }, [propiedadUsuario, rutasPeatonales, rutasVehiculares, tipoRuta]);

  const activarRutaUsuario = () => {
    if (!propiedadUsuario) return;
    
    const rutasActuales = tipoRuta === 'peatonal' ? rutasPeatonales : rutasVehiculares;
    if (!rutasActuales) return;
    
    const rutaUsuario = rutasActuales.features.find((f) => {
      const nombreRuta = f.properties?.Propiedad || 
                         f.properties?.nombre || 
                         f.properties?.name;
      return nombreRuta?.toUpperCase() === propiedadUsuario.toUpperCase();
    });
    
    if (rutaUsuario) {
      setRutaActiva({
        type: 'FeatureCollection',
        features: [rutaUsuario]
      });
      setCapasVisibles(prev => ({ ...prev, rutasClubhouse: true }));
      console.log(`✅ Ruta ${tipoRuta} activada para: ${propiedadUsuario}`);
    } else {
      console.warn(`⚠️ No se encontró ruta ${tipoRuta} para: ${propiedadUsuario}`);
    }
  };

  const mostrarRutaDePropiedad = (nombrePropiedad) => {
    const rutasActuales = tipoRuta === 'peatonal' ? rutasPeatonales : rutasVehiculares;
    if (!rutasActuales) return;
    
    const ruta = rutasActuales.features.find((f) => {
      const nombreRuta = f.properties?.Propiedad || 
                         f.properties?.nombre || 
                         f.properties?.name;
      return nombreRuta?.toUpperCase() === nombrePropiedad.toUpperCase();
    });
    
    if (ruta) {
      setRutaActiva({
        type: 'FeatureCollection',
        features: [ruta]
      });
      setCapasVisibles(prev => ({ ...prev, rutasClubhouse: true }));
    }
  };

  const cambiarTipoRuta = (nuevoTipo) => {
    setTipoRuta(nuevoTipo);
    // La ruta se actualizará automáticamente por el useEffect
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

  const propiedadesAMostrar = propiedadFiltrada || propiedades;

  return (
    <div style={{ position: 'fixed', inset: 0, height: '100vh', width: '100vw' }}>
      {typeof window !== 'undefined' && (() => {
        window.mostrarRutaPropiedad = mostrarRutaDePropiedad;
        return null;
      })()}
      
      <MapContainer
        center={coordenadasPropiedad || [-6.43, -76.44]}
        zoom={coordenadasPropiedad ? 18 : 17}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
        attributionControl={false}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        {coordenadasPropiedad && <CentrarEnPropiedad coordenadas={coordenadasPropiedad} />}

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
        {propiedadesAMostrar && (
          <GeoJSON 
            key={propiedadFiltrada ? 'filtrada' : 'todas'}
            data={propiedadesAMostrar}
            pointToLayer={(feature, latlng) => {
              return L.marker(latlng, {
                icon: L.divIcon({
                  html: `<div style="
                    background: #059669;
                    color: white;
                    border-radius: 50%;
                    width: 32px;
                    height: 32px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: bold;
                    font-size: 13px;
                    border: 2px solid white;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                  ">🏠</div>`,
                  className: '',
                  iconSize: [32, 32],
                  iconAnchor: [16, 16]
                })
              });
            }}
            onEachFeature={(feature, layer) => {
              const nombre = feature.properties?.Propiedad || feature.properties?.nombre || 'Tu Propiedad';
              
              layer.on('click', () => mostrarRutaDePropiedad(nombre));
              
              layer.bindPopup(`
                <div style="min-width: 180px; padding: 4px;">
                  <h3 style="margin: 0 0 8px 0; color: #059669; font-size: 15px;">${nombre}</h3>
                  ${!propiedadFiltrada ? `<button onclick="window.mostrarRutaPropiedad('${nombre}')" style="
                    width: 100%;
                    padding: 8px;
                    background: #ea580c;
                    color: white;
                    border: none;
                    border-radius: 6px;
                    cursor: pointer;
                    font-size: 14px;
                    font-weight: 500;
                  ">🗺️ Ver ruta al clubhouse</button>` : ''}
                </div>
              `);
            }}
          />
        )}

        {/* RUTA ACTIVA */}
        {capasVisibles.rutasClubhouse && rutaActiva && (
          <GeoJSON 
            key={JSON.stringify(rutaActiva) + tipoRuta}
            data={rutaActiva}
            style={{
              color: tipoRuta === 'peatonal' ? '#ea580c' : '#eab308',
              weight: 3,
              opacity: 0.85,
              dashArray: tipoRuta === 'peatonal' ? '8, 6' : '0',
              lineCap: 'round'
            }}
            onEachFeature={(feature, layer) => {
              const nombre = feature.properties?.Propiedad || feature.properties?.nombre || 'Ruta';
              const distancia = feature.properties?.['Distancia (m)'] || feature.properties?.distancia;
              const tiempo = feature.properties?.['Tiempo (min)'] || feature.properties?.tiempo;
              
              layer.bindPopup(`
                <div style="text-align: center; padding: 4px;">
                  <h4 style="margin: 0 0 6px 0; color: ${tipoRuta === 'peatonal' ? '#ea580c' : '#eab308'}; font-size: 14px;">
                    ${tipoRuta === 'peatonal' ? '🚶‍♂️' : '🚗'} Ruta ${tipoRuta === 'peatonal' ? 'Peatonal' : 'Vehicular'}
                  </h4>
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
              weight: 1.5,
              opacity: 0.5
            }}
          />
        )}

        {/* VÍAS VEHICULARES */}
        {capasVisibles.viasVehiculares && viasVehiculares && (
          <GeoJSON 
            data={viasVehiculares}
            style={{
              color: '#ca8a04',
              weight: 2,
              opacity: 0.6
            }}
          />
        )}
      </MapContainer>

      {/* Toggle tipo de ruta */}
      {rutaActiva && (
        <div style={{
          position: 'absolute',
          top: '12px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1000,
          display: 'flex',
          gap: '8px',
          background: 'white',
          padding: '4px',
          borderRadius: '10px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
        }}>
          <button
            onClick={() => cambiarTipoRuta('peatonal')}
            style={{
              background: tipoRuta === 'peatonal' ? '#ea580c' : 'white',
              color: tipoRuta === 'peatonal' ? 'white' : '#666',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 16px',
              fontSize: '15px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            🚶‍♂️ A pie
          </button>
          <button
            onClick={() => cambiarTipoRuta('vehicular')}
            style={{
              background: tipoRuta === 'vehicular' ? '#eab308' : 'white',
              color: tipoRuta === 'vehicular' ? 'white' : '#666',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 16px',
              fontSize: '15px',
              fontWeight: '500',
              cursor: 'pointer',
              transition: 'all 0.2s'
            }}
          >
            🚗 En carro
          </button>
          <button
            onClick={limpiarRuta}
            style={{
              background: '#dc2626',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              padding: '10px 12px',
              fontSize: '15px',
              cursor: 'pointer'
            }}
          >
            ✕
          </button>
        </div>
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
        <div>🔵 Tu ubicación GPS</div>
        <div>🏛️ Clubhouse principal</div>
        <div>🏠 {propiedadFiltrada ? 'Tu propiedad' : 'Propiedades'}</div>
        {propiedadUsuario && <div style={{ marginTop: '4px', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.3)', fontSize: '11px' }}>📍 {propiedadUsuario}</div>}
      </div>
    </div>
  );
}