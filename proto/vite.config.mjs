// The webOS build: the React Native app through react-native-web, as one classic script (webOS
// packaged apps load from file://, where module scripts are blocked).
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const extensions = ['.web.tsx', '.web.ts', '.web.js', '.tsx', '.ts', '.mjs', '.js', '.jsx', '.json'];

export default defineConfig({
  root: 'web',
  base: './',
  plugins: [
    react(),
    {
      name: 'classic-script',
      transformIndexHtml: html => html.replace(/<script type="module" crossorigin/g, '<script defer').replace(/<link rel="modulepreload"[^>]*>/g, ''),
    },
  ],
  define: { global: 'globalThis', __DEV__: 'false', 'process.env.NODE_ENV': '"production"' },
  resolve: { alias: { 'react-native': 'react-native-web' }, extensions },
  optimizeDeps: { esbuildOptions: { resolveExtensions: extensions, loader: { '.js': 'jsx' } } },
  build: {
    outDir: '../dist-web',
    emptyOutDir: true,
    modulePreload: false,
    target: 'chrome79',
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true, entryFileNames: 'app.js', assetFileNames: '[name][extname]' } },
  },
});
