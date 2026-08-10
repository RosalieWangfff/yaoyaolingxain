import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  server: {
    port: 5000,
    host: '0.0.0.0',
    allowedHosts: true,
    hmr: {
      overlay: true,
      path: '/hot/vite-hmr',
      port: 6000,
      clientPort: 443,
      timeout: 30000,
    },
    watch: {
      usePolling: true,
      interval: 100,
    }
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        glaze: resolve(__dirname, 'glaze.html'),
        kiln: resolve(__dirname, 'kiln.html'),
        archive: resolve(__dirname, 'archive.html'),
        showcase: resolve(__dirname, 'showcase.html'),
      },
    },
  },
});
