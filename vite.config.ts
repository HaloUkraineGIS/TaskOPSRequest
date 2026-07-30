import { defineConfig } from "vite";

// Репозиторій: HaloUkraineGIS/TaskOPSRequest
// GitHub Pages URL: https://haloukrainegis.github.io/TaskOPSRequest/
// base ОБОВ'ЯЗКОВО має співпадати з назвою репозиторію (з урахуванням регістру в шляху),
// інакше після деплою всі шляхи до JS/CSS будуть зламані (404).
export default defineConfig({
  base: "/TaskOPSRequest/",
  build: {
    outDir: "dist",
    target: "es2020",
    sourcemap: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 4000
  },
  server: {
    port: 5173
  }
});
