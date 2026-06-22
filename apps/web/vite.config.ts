import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // sockjs-client (usado em useSocket.ts) referencia `global`, que o Vite nao
  // define no browser. Sem isso, o optimizeDeps quebra a app em dev.
  define: {
    global: 'globalThis',
  },
  server: {
    host: true,
  },
  resolve: {
    // Forca uma unica copia de React no monorepo (evita "Invalid hook call /
    // multiple copies of React" quando o cache do optimizeDeps se desalinha).
    dedupe: ['react', 'react-dom'],
    alias: {
      '@': '/src',
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          redux: ['@reduxjs/toolkit', 'react-redux'],
          recharts: ['recharts'],
          radix: [
            '@radix-ui/react-dialog',
            '@radix-ui/react-separator',
            '@radix-ui/react-slot',
            '@radix-ui/react-switch',
            '@radix-ui/react-tooltip',
            '@radix-ui/react-label',
          ],
        },
      },
    },
  },
});
