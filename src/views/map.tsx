// Función para toggle de capas
  const toggleCapa = (nombreCapa: keyof typeof capasVisibles) => {
    setCapasVisibles(prev => ({
      ...prev,
      [nombreCapa]: !prev[nombreCapa]
    }));
    
    // Si desactivan la capa de rutas, limpiar la ruta activa
    if (nombreCapa === 'rutasClubhouse' && capasVisibles.rutasClubhouse) {
      limpiarRuta();
    }
  };import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap, CircleMarker, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import proj4 from 'proj4';
import 'leaflet/dist/leaflet.css';

// Arreglar iconos por defecto de Leaflet (siempre necesario)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// 🔥 DEFINIR LOS SISTEMAS DE COORDENADAS
// UTM Zone 18S (EPSG:32718) - El sistema que usan tus rutas
proj4.defs("EPSG:32718", "+proj=utm +zone=18 +south +datum=WGS84 +units=m +no_defs");
// WGS84 (EPSG:4326) - El sistema que usa Leaflet
proj4.defs("EPSG:4326", "+proj=longlat +datum=WGS84 +no_defs");

// 🔧 FUNCIÓN PARA CONVERTIR COORDENADAS UTM → LAT/LNG
function convertirUTMaLatLng(geojson: any): any {
  if (!geojson || !geojson.features) return geojson;
  
  const geojsonConvertido = JSON.parse(JSON.stringify(geojson)); // Clonar
  
  geojsonConvertido.features.forEach((feature: any) => {
    if (feature.geometry.type === 'LineString') {
      feature.geometry.coordinates = feature.geometry.coordinates.map((coord: number[]) => {
        // Convertir [x_utm, y_utm] → [lng, lat]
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

interface Ubicacion {
  id: number;
  nombre: string;
  descripcion?: string;
  lat: number;
  lng: number;
}

/** 🔵 GPS en tiempo real (funciona solo en HTTPS o localhost) */
function UbicacionUsuario() {
  const [pos, setPos] = useState<[number, number] | null>(null);
  const [error, setError] = useState<string>('');
  const map = useMap();

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('GPS no disponible');
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const coords: [number, number] = [latitude, longitude];
        setPos(coords);
        // Solo centra el mapa la primera vez
        if (!pos) map.setView(coords, 16);
      },
      (err) => setError(`Error GPS: ${err.message}`),
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [map]);

  if (error) {
    return (
      <div style={{
        position: 'absolute', 
        top: 10, 
        left: 10, 
        background: 'rgba(255,0,0,0.8)', 
        color: 'white', 
        padding: '5px 10px', 
        borderRadius: 5, 
        zIndex: 1000,
        fontSize: 12
      }}>
        {error}
      </div>
    );
  }

  return pos ? (
    <>
      {/* Punto central azul */}
      <CircleMarker
        center={pos}
        radius={6}
        pathOptions={{
          color: '#0066FF',
          fillColor: '#0066FF',
          fillOpacity: 1,
          weight: 2,
        }}
      />
      {/* Círculo de precisión */}
      <CircleMarker
        center={pos}
        radius={25}
        pathOptions={{
          color: '#0066FF',
          fillColor: '#0066FF',
          fillOpacity: 0.1,
          weight: 1,
        }}
      />
    </>
  ) : null;
}

/** 🗺️ El mapa completo que tus huéspedes van a usar */
export default function MapaHuesped() {
  // Estados para cada capa GeoJSON
  const [clubhouse, setClubhouse] = useState<any>(null);
  const [propiedades, setPropiedades] = useState<any>(null);
  const [rutasClubhouse, setRutasClubhouse] = useState<any>(null);
  const [viasPeatonales, setViasPeatonales] = useState<any>(null);
  const [viasVehiculares, setViasVehiculares] = useState<any>(null);
  
  // Estado para controlar capas visibles
  const [capasVisibles, setCapasVisibles] = useState({
    clubhouse: true,
    propiedades: true,
    rutasClubhouse: true,
    viasPeatonales: true,
    viasVehiculares: true
  });

  // Estado para la propiedad seleccionada y su ruta
  const [propiedadSeleccionada, setPropiedadSeleccionada] = useState<string | null>(null);
  const [rutaActiva, setRutaActiva] = useState<any>(null);

  // Cargar todos los GeoJSON con mejor manejo de errores
  useEffect(() => {
    const cargarGeoJSON = async () => {
      // Clubhouse
      try {
        const clubhouseRes = await fetch('/Clubhouse.geojson');
        if (clubhouseRes.ok) {
          const clubhouseData = await clubhouseRes.json();
          setClubhouse(clubhouseData);
          console.log('✅ Clubhouse cargado');
        } else {
          console.warn('⚠️ Clubhouse.geojson no encontrado');
        }
      } catch (error) {
        console.error('❌ Error cargando clubhouse:', error);
      }

      // Propiedades
      try {
        const propiedadesRes = await fetch('/propiedades-octubre.geojson');
        if (propiedadesRes.ok) {
          const propiedadesData = await propiedadesRes.json();
          setPropiedades(propiedadesData);
          console.log('✅ Propiedades cargadas');
        } else {
          console.warn('⚠️ propiedades-octubre.geojson no encontrado');
        }
      } catch (error) {
        console.error('❌ Error cargando propiedades:', error);
      }

      // Rutas al clubhouse - CON CONVERSIÓN UTM
      try {
        const rutasRes = await fetch('/rutas-al-clubhouse-octubre.geojson');
        if (rutasRes.ok) {
          const rutasData = await rutasRes.json();
          console.log('🔍 Datos de rutas ORIGINALES (UTM):', rutasData.features[0]); 
          
          // 🚀 CONVERTIR COORDENADAS UTM → LAT/LNG
          const rutasConvertidas = convertirUTMaLatLng(rutasData);
          console.log('✅ Datos de rutas CONVERTIDOS (Lat/Lng):', rutasConvertidas.features[0]);
          
          setRutasClubhouse(rutasConvertidas);
          console.log('✅ Rutas al clubhouse cargadas y convertidas');
        } else {
          console.warn('⚠️ rutas-al-clubhouse-octubre.geojson no encontrado - Status:', rutasRes.status);
        }
      } catch (error) {
        console.error('❌ Error cargando rutas al clubhouse:', error);
      }

      // Vías peatonales
      try {
        const peatonalesRes = await fetch('/Vias-peatonales-nuevas.geojson');
        if (peatonalesRes.ok) {
          const peatonalesData = await peatonalesRes.json();
          setViasPeatonales(peatonalesData);
          console.log('✅ Vías peatonales cargadas');
        } else {
          console.warn('⚠️ Vias-peatonales-nuevas.geojson no encontrado');
        }
      } catch (error) {
        console.error('❌ Error cargando vías peatonales:', error);
      }

      // Vías vehiculares
      try {
        const vehicularesRes = await fetch('/Vias-vehiculares-nuevas.geojson');
        if (vehicularesRes.ok) {
          const vehicularesData = await vehicularesRes.json();
          setViasVehiculares(vehicularesData);
          console.log('✅ Vías vehiculares cargadas');
        } else {
          console.warn('⚠️ Vias-vehiculares-nuevas.geojson no encontrado');
        }
      } catch (error) {
        console.error('❌ Error cargando vías vehiculares:', error);
      }
    };

    cargarGeoJSON();
  }, []);

  // Función para mostrar la ruta de una propiedad específica
  const mostrarRutaDePropiedad = (nombrePropiedad: string) => {
    if (!rutasClubhouse) return;
    
    // Buscar la ruta que corresponde a esta propiedad
    const ruta = rutasClubhouse.features.find((f: any) => 
      f.properties?.Propiedad === nombrePropiedad ||
      f.properties?.nombre === nombrePropiedad ||
      f.properties?.name === nombrePropiedad
    );
    
    if (ruta) {
      // Crear un nuevo GeoJSON con solo esta ruta
      setRutaActiva({
        type: 'FeatureCollection',
        features: [ruta]
      });
      setPropiedadSeleccionada(nombrePropiedad);
      console.log(`✅ Mostrando ruta para: ${nombrePropiedad}`);
    } else {
      console.warn(`⚠️ No se encontró ruta para: ${nombrePropiedad}`);
    }
  };

  // Función para limpiar la ruta activa
  const limpiarRuta = () => {
    setRutaActiva(null);
    setPropiedadSeleccionada(null);
  };

  return (
    <div style={{ 
      position: 'fixed', 
      inset: 0, 
      height: '100vh', 
      width: '100vw' 
    }}>
      {/* Exponer función al window para que funcione desde el popup */}
      {typeof window !== 'undefined' && (() => {
        (window as any).mostrarRutaPropiedad = mostrarRutaDePropiedad;
        return null;
      })()}
      
      <MapContainer
        center={[-6.43, -76.44]} // Coordenadas del resort
        zoom={16}
        style={{ height: '100%', width: '100%' }}
        zoomControl={true}
        attributionControl={false}
      >
        {/* Capa base satelital */}
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          attribution="&copy; Esri"
        />

        {/* GPS del usuario */}
        <UbicacionUsuario />

        {/* CLUBHOUSE - Marcador especial rojo */}
        {capasVisibles.clubhouse && clubhouse && (
          <GeoJSON 
            data={clubhouse}
            pointToLayer={(feature, latlng) => {
              return L.marker(latlng, {
                icon: L.divIcon({
                  html: `<div style="
                    background: #dc2626;
                    color: white;
                    border-radius: 50%;
                    width: 30px;
                    height: 30px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: bold;
                    font-size: 16px;
                    border: 2px solid white;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                  ">🏛️</div>`,
                  className: 'custom-marker',
                  iconSize: [30, 30],
                  iconAnchor: [15, 15]
                })
              });
            }}
            onEachFeature={(feature, layer) => {
              layer.bindPopup(`
                <div style="text-align: center;">
                  <h3 style="margin: 0 0 8px 0; color: #dc2626;">🏛️ CLUBHOUSE</h3>
                  <p style="margin: 0; font-size: 14px;">Punto central del resort</p>
                </div>
              `);
            }}
          />
        )}

        {/* PROPIEDADES - Marcadores numerados verdes */}
        {capasVisibles.propiedades && propiedades && (
          <GeoJSON 
            data={propiedades}
            pointToLayer={(feature, latlng) => {
              const index = propiedades.features.findIndex((f: any) => f === feature) + 1;
              return L.marker(latlng, {
                icon: L.divIcon({
                  html: `<div style="
                    background: #059669;
                    color: white;
                    border-radius: 50%;
                    width: 24px;
                    height: 24px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-weight: bold;
                    font-size: 12px;
                    border: 2px solid white;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.3);
                  ">${index}</div>`,
                  className: 'custom-marker',
                  iconSize: [24, 24],
                  iconAnchor: [12, 12]
                })
              });
            }}
            onEachFeature={(feature, layer) => {
              const nombre = feature.properties?.Propiedad || feature.properties?.nombre || feature.properties?.name || 'Propiedad';
              const descripcion = feature.properties?.descripcion || feature.properties?.description || '';
              
              // Agregar click en el marcador para mostrar su ruta
              layer.on('click', () => {
                mostrarRutaDePropiedad(nombre);
              });
              
              layer.bindPopup(`
                <div style="min-width: 200px;">
                  <h3 style="margin: 0 0 8px 0; color: #059669;">${nombre}</h3>
                  ${descripcion ? `<p style="margin: 0; font-size: 14px;">${descripcion}</p>` : ''}
                  <div style="display: flex; gap: 8px; margin-top: 8px;">
                    <button onclick="window.mostrarRutaPropiedad && window.mostrarRutaPropiedad('${nombre}')" style="
                      flex: 1;
                      padding: 6px 12px;
                      background: #ea580c;
                      color: white;
                      border: none;
                      border-radius: 4px;
                      cursor: pointer;
                      font-size: 12px;
                    ">🗺️ Ver ruta</button>
                  
                  </div>
                </div>
              `);
            }}
          />
        )}

        {/* RUTAS AL CLUBHOUSE - Solo la ruta activa */}
        {capasVisibles.rutasClubhouse && rutaActiva && (
          <GeoJSON 
            key={JSON.stringify(rutaActiva)} // Fuerza re-render cuando cambian los datos
            data={rutaActiva}
            style={(feature) => {
              return {
                color: '#ea580c',
                weight: 5,
                opacity: 1,
                dashArray: '10, 5',
                lineCap: 'round'
              };
            }}
            onEachFeature={(feature, layer) => {
              const nombre = feature.properties?.Propiedad || 
                           feature.properties?.nombre ||
                           feature.properties?.name || 
                           feature.properties?.NOMBRE ||
                           'Ruta al Clubhouse';
              
              const distancia = feature.properties?.['Distancia (m)'] || feature.properties?.distancia;
              const tiempo = feature.properties?.['Tiempo (min)'] || feature.properties?.tiempo;
              
              layer.bindPopup(`
                <div style="text-align: center;">
                  <h4 style="margin: 0 0 4px 0; color: #ea580c;">🚶‍♂️ ${nombre}</h4>
                  ${distancia ? `<p style="margin: 2px 0; font-size: 12px;">📏 ${distancia.toFixed(0)}m</p>` : ''}
                  ${tiempo ? `<p style="margin: 2px 0; font-size: 12px;">⏱️ ${tiempo.toFixed(1)} min</p>` : ''}
                  <small style="color: #666;">Ruta sugerida al clubhouse</small>
                </div>
              `);
              
              // Agregar evento hover para destacar
              layer.on('mouseover', () => {
                layer.setStyle({
                  color: '#fb923c',
                  weight: 7,
                  opacity: 1
                });
              });
              
              layer.on('mouseout', () => {
                layer.setStyle({
                  color: '#ea580c',
                  weight: 5,
                  opacity: 1
                });
              });
            }}
          />
        )}

        {/* VÍAS PEATONALES - Líneas azules */}
        {capasVisibles.viasPeatonales && viasPeatonales && (
          <GeoJSON 
            data={viasPeatonales}
            style={{
              color: '#0891b2',
              weight: 2,
              opacity: 0.7
            }}
          />
        )}

        {/* VÍAS VEHICULARES - Líneas amarillas */}
        {capasVisibles.viasVehiculares && viasVehiculares && (
          <GeoJSON 
            data={viasVehiculares}
            style={{
              color: '#eab308',
              weight: 3,
              opacity: 0.8
            }}
          />
        )}
      </MapContainer>

      {/* Botón para limpiar ruta activa */}
      {rutaActiva && (
        <div style={{
          position: 'absolute',
          top: 10,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 1000
        }}>
          <button 
            onClick={limpiarRuta}
            style={{
              background: '#dc2626',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              padding: '8px 16px',
              fontSize: '14px',
              cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            ✕ Ocultar ruta
          </button>
        </div>
      )}

      {/* Panel de control de capas */}
      <div style={{
        position: 'absolute',
        top: 10,
        right: 10,
        background: 'rgba(255,255,255,0.95)',
        padding: '12px',
        borderRadius: '8px',
        boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
        zIndex: 1000,
        fontSize: '12px',
        minWidth: '180px'
      }}>
        <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', fontWeight: 'bold' }}>
          🗺️ Capas del Mapa
        </h4>
        
        <label style={{ display: 'block', margin: '4px 0', cursor: 'pointer' }}>
          <input 
            type="checkbox" 
            checked={capasVisibles.clubhouse}
            onChange={() => toggleCapa('clubhouse')}
            style={{ marginRight: '6px' }}
          />
          🏛️ Clubhouse
        </label>
        
        <label style={{ display: 'block', margin: '4px 0', cursor: 'pointer' }}>
          <input 
            type="checkbox" 
            checked={capasVisibles.propiedades}
            onChange={() => toggleCapa('propiedades')}
            style={{ marginRight: '6px' }}
          />
          🏠 Propiedades
        </label>
        
        <label style={{ display: 'block', margin: '4px 0', cursor: 'pointer' }}>
          <input 
            type="checkbox" 
            checked={capasVisibles.rutasClubhouse}
            onChange={() => toggleCapa('rutasClubhouse')}
            style={{ marginRight: '6px' }}
          />
          🚶‍♂️ Rutas al Club
        </label>
        
        <label style={{ display: 'block', margin: '4px 0', cursor: 'pointer' }}>
          <input 
            type="checkbox" 
            checked={capasVisibles.viasPeatonales}
            onChange={() => toggleCapa('viasPeatonales')}
            style={{ marginRight: '6px' }}
          />
          🚶 Senderos
        </label>
        
        <label style={{ display: 'block', margin: '4px 0', cursor: 'pointer' }}>
          <input 
            type="checkbox" 
            checked={capasVisibles.viasVehiculares}
            onChange={() => toggleCapa('viasVehiculares')}
            style={{ marginRight: '6px' }}
          />
          🚗 Carreteras
        </label>
      </div>

      {/* Leyenda */}
      <div style={{
        position: 'absolute',
        bottom: 20,
        left: 10,
        background: 'rgba(0,0,0,0.7)',
        color: 'white',
        padding: '8px 12px',
        borderRadius: '6px',
        fontSize: '11px',
        zIndex: 1000
      }}>
        <div>🔵 Tu ubicación GPS</div>
        <div>🏛️ Clubhouse principal</div>
        <div>🏠 Propiedades numeradas</div>
        <div style={{borderTop: '1px solid rgba(234,88,12,0.5)', marginTop: '4px', paddingTop: '4px'}}>
          <span style={{color: '#ea580c'}}>━━━</span> Rutas al clubhouse
        </div>
      </div>

      {/* Botón de ayuda */}
      <div style={{
        position: 'absolute',
        bottom: 20,
        right: 10,
        zIndex: 1000
      }}>
        <button 
          onClick={() => alert('Toca cualquier punto verde para ver detalles y obtener direcciones.\n\nLas líneas naranjas punteadas muestran las rutas recomendadas al clubhouse desde cada propiedad.\n\nUsa los controles de la esquina superior derecha para mostrar/ocultar capas.')}
          style={{
            background: '#059669',
            color: 'white',
            border: 'none',
            borderRadius: '50%',
            width: '40px',
            height: '40px',
            fontSize: '18px',
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)'
          }}
        >
          ❓
        </button>
      </div>
    </div>
  );
}