// pour pouvoir faire mes calls a gitlab (CAR BIEN EVIDEMMENT J'AI DES ERREURS CORS) je vais setup un petit proxy pour autoriser les calls a gitlab pour recup les json de cobblemon

import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'


export default defineConfig({
  plugins: [react()],

  server: {
    proxy: {
      "/gitlab": {
        target: "https://gitlab.com",
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/gitlab/, ""),
      },
    },
  }
})
