import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { localApiPlugin } from './server/localVitePlugin.mjs';

export default defineConfig({
  plugins: [react(), tailwindcss(), localApiPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
