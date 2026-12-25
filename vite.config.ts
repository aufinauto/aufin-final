import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({isSsrBuild}) => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
    },
    // Vykreslení stránek do HTML při buildu (src/entry-server.tsx) – knihovna nemá korektní ESM pro Node.
    ssr: { noExternal: ['react-helmet-async'] },
    build: isSsrBuild ? { copyPublicDir: false } : {
      // Rozdělení kódu řeší dynamické importy (stránky, Firebase, administrace) – ručně se neskládá,
      // jinak by se velké knihovny stahovaly i tam, kde nejsou potřeba.
      chunkSizeWarningLimit: 700,
    },
  };
});
