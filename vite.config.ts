import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite sozlamasi. "base: './'" — tayyor fayllarni istalgan papkadan ochish uchun.
// VITE_DEMO=1 bo'lsa: serversiz demo sahifa (dist-demo), katta fayllar .txt nomi bilan (hosting faqat ma'lum turlarni oladi).
const demo = !!process.env.VITE_DEMO;
const ver = JSON.parse(readFileSync('package.json', 'utf8')).version as string, build = Date.now().toString(36);
export default defineConfig({
  define: { __VER__: JSON.stringify(ver), __BUILD__: JSON.stringify(build) },
  plugins: [react(), { name: 'versiya', generateBundle() { (this as unknown as { emitFile: (f: object) => void }).emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ ver, build }) }); } }, ...(demo ? [{ name: 'klassik-skript', enforce: 'post' as const,
    generateBundle() { (this as unknown as { emitFile: (f: object) => void }).emitFile({ type: 'asset', fileName: 'assets/maplibre-worker.js', source: readFileSync('node_modules/maplibre-gl/dist/maplibre-gl-csp-worker.js', 'utf8').replace(/\/\/# sourceMappingURL.*/, '') }); },
    transformIndexHtml: (h: string) => h.replace(/<script type="module" crossorigin/g, '<script defer').replace(/ crossorigin/g, '').replace(/\s*<link rel="manifest"[^>]*>/, '') }] : [])],
  base: './',
  resolve: demo ? { alias: [{ find: /^maplibre-gl$/, replacement: 'maplibre-gl/dist/maplibre-gl-csp.js' }] } : undefined,
  server: { port: 5173 },
  build: demo ? {
    outDir: 'dist-demo', assetsInlineLimit: 0, modulePreload: false,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true, entryFileNames: 'app.js',
      assetFileNames: (a) => { const n = a.names?.[0] ?? ''; return /\.(pbf|pmtiles|ugr|ugv)$/.test(n) ? 'data/[name]-[hash].txt' : 'assets/[name]-[hash][extname]'; } } },
  } : undefined,
});
