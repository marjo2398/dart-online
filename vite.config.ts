import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { copyFileSync } from 'node:fs';
import { copyPublicApi } from './tools/public-api.mjs';
import path from 'path';
import { defineConfig } from 'vite';

const publicFiles = () => ({
  name: 'public-files',
  apply: 'build' as const,
  writeBundle() {
    const dist = path.resolve(__dirname, 'dist');
    copyFileSync(path.resolve(__dirname, 'public/.htaccess'), path.join(dist, '.htaccess'));
    copyFileSync(path.resolve(__dirname, 'src/brand/Barlow-LICENSE.txt'), path.join(dist, 'assets/Barlow-LICENSE.txt'));
    copyPublicApi(__dirname, path.join(dist, 'api'));
  },
});

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [react(), tailwindcss(), publicFiles()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8080',
    },
  },
});
