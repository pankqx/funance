import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the built site works on GitHub Pages (any repo name) or any static host.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { sourcemap: false, target: 'es2022', chunkSizeWarningLimit: 900 },
});
