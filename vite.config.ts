import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// One app, one build. `vite build` writes straight into pb_public/, which PocketBase serves
// on the same port as the API. `vite` (dev) runs on :5173 and talks to PocketBase on :8090.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'pb_public',
    emptyOutDir: true,
  },
  server: { port: 5173, strictPort: true, host: true },
})
