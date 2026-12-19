import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' lets the built site work from any path (GitHub Pages project sites, Firebase Hosting).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
