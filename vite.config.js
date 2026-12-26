import { defineConfig } from 'vite';

// Noms fixes : l'export d'un jeu relit ces fichiers pour les mettre dans une seule page.
export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 0, rollupOptions: { output: { entryFileNames: 'assets/cartanima-[hash].js' } } },
});
