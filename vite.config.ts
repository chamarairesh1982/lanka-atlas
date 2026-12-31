import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'atlas-map-preload',
      apply: 'build',
      transformIndexHtml(_html, { bundle }) {
        // Start the default map alongside React without charging list/SVG visits for it.
        const files = Object.values(bundle ?? {})
          .filter((entry) => entry.type === 'chunk' && ['MapView', 'maplibre'].includes(entry.name))
          .map((entry) => './' + entry.fileName);
        return [{
          tag: 'script',
          injectTo: 'head-prepend',
          children: `
            if (!['list', 'svg'].includes(new URLSearchParams(location.search).get('view'))) {
              const tiles = document.createElement('link');
              tiles.rel = 'preconnect';
              tiles.href = 'https://server.arcgisonline.com';
              tiles.crossOrigin = 'anonymous';
              document.head.append(tiles);
              for (const href of ${JSON.stringify(files)}) {
                const link = document.createElement('link');
                link.rel = 'modulepreload';
                link.href = href;
                document.head.append(link);
              }
            }
          `,
        }];
      },
    },
  ],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          maplibre: ['maplibre-gl'],
          react: ['react', 'react-dom'],
          'atlas-corpus': ['./data/atlas-sites.json', './data/atlas-routes.json', './data/districts-summary.json'],
        },
      },
    },
  },
});
