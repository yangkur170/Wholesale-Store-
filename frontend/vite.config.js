import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite dev server. The /api and /uploads proxy forwards requests to the
// Node backend (port 5000) so the frontend can call it without CORS issues
// during development.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000',
    },
  },
});
