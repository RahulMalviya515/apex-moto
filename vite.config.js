import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: 'public',
  server: { open: true },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0
  }
});
