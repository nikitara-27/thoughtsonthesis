import { defineConfig } from 'vite';

export default defineConfig({
  base: './', // relative paths, so the built site works from any folder or host
  server: { host: true },
  preview: { host: true },
  build: { chunkSizeWarningLimit: 800 },
});
