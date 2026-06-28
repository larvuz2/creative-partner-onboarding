import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/creative-partner-onboarding/',
  build: {
    outDir: 'docs',
    emptyOutDir: true,
  },
});
