import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      // Permite acceder desde cualquier dominio (necesario para usar ngrok).
      allowedHosts: true as const,
      // El chat de IA llama a "/api/..." y Vite lo reenvia al servidor de IA (npm run server, puerto 3001).
      // Asi funciona tambien por ngrok o desde el celular, sin abrir otro puerto.
      proxy: {
        '/api': { target: 'http://localhost:3001', changeOrigin: false },
      },
    },
  };
});
