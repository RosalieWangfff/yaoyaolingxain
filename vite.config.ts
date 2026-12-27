import { readFileSync } from 'node:fs';
import { relativeLinks } from './vite.links';
import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  base: './',
  plugins: [{
    name: 'phone-layout',
    transform(source, id) {
      if (id.includes('/src/') && id.endsWith('.ts')) return relativeLinks(source);
    },
    transformIndexHtml(html, ctx) {
      const page = ctx.filename.replace(/\\/g, '/').split('/').pop()?.split('.')[0];
      return relativeLinks(html).replace('<html ', '<html data-page="' + page + '" ')
        .replace('</head>', '<style>' + readFileSync('src/baidu.css', 'utf8') + '</style></head>');
    },
  }],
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
        review: resolve(__dirname, 'review.html'),
        studies: resolve(__dirname, 'studies.html'),
        booth: resolve(__dirname, 'booth.html'),
        wheel: resolve(__dirname, 'wheel.html'),
        main: resolve(__dirname, 'index.html'),
        glaze: resolve(__dirname, 'glaze.html'),
        kiln: resolve(__dirname, 'kiln.html'),
        archive: resolve(__dirname, 'archive.html'),
        showcase: resolve(__dirname, 'showcase.html'),
      },
    },
  },
});
