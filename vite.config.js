import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

export default defineConfig({
  plugins: [react()],
  //server: { 
  //  host: '0.0.0.0',  // Permite conexiones desde otros dispositivos
  //  port: 5173        // Puedes cambiar el puerto si prefieres otro
  //},
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
