import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

// The API the dev server forwards to. Set BACKEND_URL in .env.local to use a deployed one.
const backend = loadEnv('development', import.meta.dirname, 'BACKEND_').BACKEND_URL || 'http://localhost:3000';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      // The lessons app has its own small page, so phones don't download the whole website. The hosting does the same.
      name: 'learn-paths',
      configureServer: (server) => void server.middlewares.use((req, _res, next) => {
        if (/^\/learn(\/|\?|$)/.test(req.url ?? '')) req.url = '/learn.html';
        next();
      }),
    },
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: backend, changeOrigin: true },
      '/uploads': { target: backend, changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      // The website, and the lessons app opened inside Telegram.
      input: { index: 'index.html', learn: 'learn.html' },
      output: {
        manualChunks: { 'react-dom': ['react', 'react-dom'], react: ['react-router'] },
        // Many hosts don't know .mjs and send it as a download, which browsers refuse to run (the PDF reader's worker).
        assetFileNames: (asset) => `assets/[name]-[hash]${asset.names[0]?.endsWith('.mjs') ? '.js' : '[extname]'}`,
      },
    },
  },
});
