import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Chromebook/tablet/phone target — no exotic build features needed.
// In production the Node server serves the built client from one origin;
// in dev, Vite proxies socket traffic to the game server on :4000.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true, // expose on LAN so classroom devices can reach the dev build
    proxy: {
      '/socket.io': { target: 'http://localhost:4000', ws: true },
    },
  },
  build: {
    rollupOptions: {
      // jsPDF dynamically imports these for its .html()/SVG rendering path,
      // which this app never calls — the Command Center's PDF only uses
      // autoTable. Marking them external skips a real, unused dependency
      // instead of pulling in canvg/html2canvas just to satisfy a bundler.
      external: ['canvg', 'html2canvas'],
    },
  },
});
