import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

export default defineConfig({
  base: '/mapa/',  // Agregar base para servir la aplicación desde una subcarpeta 
  plugins: [react()],
  //server: { host: '0.0.0.0',  // <- Esto permite conexiones desde otros dispositivos en la red
  //port: 5173        // Puedes cambiarlo si prefieres otro puerto
  //},
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});