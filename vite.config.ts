import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(async ({ command }) => {
  const plugins = [react(), tailwindcss()];
  if (command === 'serve') {
    const { localApiPlugin } = await import('./server/localVitePlugin.mjs');
    plugins.push(localApiPlugin());
  }
  return {
    plugins,
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
  };
});
