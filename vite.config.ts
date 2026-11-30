import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative base so it works at any path (GitHub Pages serves it at /Ai/).
export default defineConfig({
  base: './',
  plugins: [react()],
})
