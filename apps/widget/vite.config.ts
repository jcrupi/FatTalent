import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'GeniTalentAssessment',
      fileName: 'talent-assessment',
      formats: ['iife'],
    },
    outDir: 'dist',
    emptyOutDir: true,
    minify: false,
    rollupOptions: {
      output: {
        extend: true,
        entryFileNames: 'talent-assessment.js',
      },
    },
  },
});
