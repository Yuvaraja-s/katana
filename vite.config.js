import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    // three.js + React Three Fiber form one lazy chunk (~920 kB, ~245 kB gzipped)
    // fetched only near the blade section or after the intro, never for the first shot.
    chunkSizeWarningLimit: 1000,
  },
})
